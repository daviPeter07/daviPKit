package install

import (
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github.com/daviPeter07/daviPKit/internal/catalog"
)

var (
	commits = catalog.Item{Type: "rule", Group: "general", Name: "general/commits", Description: "Commit rules", Content: []byte("# Commits\n")}
	tests   = catalog.Item{Type: "rule", Group: "general", Name: "general/testing", Description: "Test rules", Paths: []string{"**/*.test.ts"}, Content: []byte("# Testing\n")}
	all     = &catalog.Catalog{Items: []catalog.Item{commits, tests}}
)

const commitsPath = ".claude/rules/general/commits.md"

func add(t *testing.T, root string, opt Options, items ...catalog.Item) Result {
	t.Helper()
	r, err := Add(root, "1.0.0", all, items, opt)
	if err != nil {
		t.Fatal(err)
	}
	return r
}

func read(t *testing.T, root, name string) string {
	t.Helper()
	b, err := os.ReadFile(filepath.Join(root, filepath.FromSlash(name)))
	if err != nil {
		t.Fatal(err)
	}
	return string(b)
}

func put(t *testing.T, root, name, body string) {
	t.Helper()
	p := filepath.Join(root, filepath.FromSlash(name))
	if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(p, []byte(body), 0o644); err != nil {
		t.Fatal(err)
	}
}

func action(r Result, path string) Action {
	for _, f := range r.Files {
		if f.Path == path {
			return f.Action
		}
	}
	return ""
}

func TestAddWritesRuleIndexAndManifest(t *testing.T) {
	root := t.TempDir()
	r := add(t, root, Options{}, commits, tests)
	if action(r, commitsPath) != Created {
		t.Errorf("unexpected result: %+v", r)
	}
	if got := read(t, root, commitsPath); got != "# Commits\n" {
		t.Errorf("rule content = %q", got)
	}
	agents := read(t, root, "AGENTS.md")
	for _, want := range []string{commitsPath, "Commit rules", "**/*.test.ts"} {
		if !strings.Contains(agents, want) {
			t.Errorf("AGENTS.md lacks %q:\n%s", want, agents)
		}
	}
	if m := read(t, root, ".dpkit.json"); !strings.Contains(m, `"general/commits"`) || !strings.Contains(m, `"1.0.0"`) {
		t.Errorf("manifest = %s", m)
	}
}

func TestAddTwiceChangesNothing(t *testing.T) {
	root := t.TempDir()
	add(t, root, Options{}, commits)
	for _, f := range add(t, root, Options{}, commits).Files {
		if f.Action != Unchanged {
			t.Errorf("%s: %s, want unchanged", f.Path, f.Action)
		}
	}
}

func TestAddKeepsEditedFileUnlessForced(t *testing.T) {
	root := t.TempDir()
	put(t, root, commitsPath, "# Mine\n")
	if r := add(t, root, Options{}, commits); action(r, commitsPath) != Skipped {
		t.Errorf("unexpected result: %+v", r)
	}
	if got := read(t, root, commitsPath); got != "# Mine\n" {
		t.Errorf("edited file was overwritten: %q", got)
	}
	if r := add(t, root, Options{Force: true}, commits); action(r, commitsPath) != Updated {
		t.Errorf("unexpected result: %+v", r)
	}
	if got := read(t, root, commitsPath); got != "# Commits\n" {
		t.Errorf("--force did not overwrite: %q", got)
	}
}

// Git on Windows may check files out with CRLF; that is not an edit.
func TestAddIgnoresLineEndings(t *testing.T) {
	root := t.TempDir()
	add(t, root, Options{}, commits)
	for _, name := range []string{commitsPath, "AGENTS.md", ".dpkit.json"} {
		put(t, root, name, strings.ReplaceAll(read(t, root, name), "\n", "\r\n"))
	}
	for _, f := range add(t, root, Options{}, commits).Files {
		if f.Action != Unchanged {
			t.Errorf("%s: %s, want unchanged", f.Path, f.Action)
		}
	}
	add(t, root, Options{}, tests)
	if s := read(t, root, "AGENTS.md"); strings.Count(s, "\n") != strings.Count(s, "\r\n") {
		t.Errorf("mixed line endings: %q", s)
	}
}

func TestDryRunWritesNothing(t *testing.T) {
	root := t.TempDir()
	if r := add(t, root, Options{DryRun: true}, commits); action(r, commitsPath) != Created || !r.DryRun {
		t.Errorf("unexpected result: %+v", r)
	}
	if entries, _ := os.ReadDir(root); len(entries) != 0 {
		t.Errorf("dry run wrote %v", entries)
	}
}

func TestAddKeepsTheRestOfAgentsFile(t *testing.T) {
	root := t.TempDir()
	put(t, root, "AGENTS.md", "# My project\n\nRun `make`.")
	add(t, root, Options{}, commits)
	put(t, root, "AGENTS.md", read(t, root, "AGENTS.md")+"\n## After\n")
	add(t, root, Options{}, tests)
	s := read(t, root, "AGENTS.md")
	if !strings.HasPrefix(s, "# My project\n\nRun `make`.\n\n") || !strings.HasSuffix(s, "\n## After\n") {
		t.Errorf("user text changed:\n%s", s)
	}
	if strings.Count(s, startMark) != 1 || !strings.Contains(s, "general/testing.md") || !strings.Contains(s, "general/commits.md") {
		t.Errorf("bad block:\n%s", s)
	}
}

func TestRemovedRuleLeavesTheIndex(t *testing.T) {
	root := t.TempDir()
	add(t, root, Options{}, commits)
	if err := os.Remove(filepath.Join(root, filepath.FromSlash(commitsPath))); err != nil {
		t.Fatal(err)
	}
	add(t, root, Options{}, tests)
	if strings.Contains(read(t, root, "AGENTS.md"), "commits.md") || strings.Contains(read(t, root, ".dpkit.json"), "commits") {
		t.Error("a deleted rule is still listed")
	}
}

// Whatever is broken, it has to be reported before any file is written.
func TestAddStopsBeforeWriting(t *testing.T) {
	for name, setup := range map[string]func(t *testing.T, root string){
		"broken manifest": func(t *testing.T, root string) { put(t, root, ".dpkit.json", "{oops") },
		"unclosed block":  func(t *testing.T, root string) { put(t, root, "AGENTS.md", startMark+"\n") },
		"folder in place": func(t *testing.T, root string) { put(t, root, commitsPath+"/x", "") },
	} {
		t.Run(name, func(t *testing.T) {
			root := t.TempDir()
			setup(t, root)
			if _, err := Add(root, "1.0.0", all, []catalog.Item{tests, commits}, Options{}); err == nil {
				t.Fatal("want an error")
			}
			if _, err := os.Stat(filepath.Join(root, ".claude/rules/general/testing.md")); err == nil {
				t.Error("a file was written")
			}
		})
	}
}

func TestFindRoot(t *testing.T) {
	root := t.TempDir()
	sub := filepath.Join(root, "apps", "web")
	if err := os.MkdirAll(sub, 0o755); err != nil {
		t.Fatal(err)
	}
	if got := FindRoot(sub); got != sub {
		t.Errorf("without a project got %s, want the folder itself", got)
	}
	if err := os.Mkdir(filepath.Join(root, ".git"), 0o755); err != nil {
		t.Fatal(err)
	}
	if got := FindRoot(sub); got != root {
		t.Errorf("got %s, want %s", got, root)
	}
}
