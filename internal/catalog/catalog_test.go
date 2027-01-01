package catalog

import (
	"bytes"
	"maps"
	"regexp"
	"testing"
	"testing/fstest"

	"github.com/daviPeter07/daviPKit/kit"
)

func file(s string) *fstest.MapFile { return &fstest.MapFile{Data: []byte(s)} }

func TestLoadReadsRules(t *testing.T) {
	c, err := Load(fstest.MapFS{
		"rules/general/commits.md": file("---\ndescription: Commit rules\n---\n\n# Commits\n"),
		"rules/general/testing.md": file("---\r\ndescription: Test rules\r\npaths:\r\n  - \"**/*.test.ts\"\r\n---\r\n\r\n# Testing\r\n"),
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(c.Items) != 2 {
		t.Fatalf("got %d items, want 2", len(c.Items))
	}
	got := c.Items[1]
	if got.Type != "rule" || got.Name != "general/testing" || got.Group != "general" ||
		got.Description != "Test rules" || len(got.Paths) != 1 || got.Paths[0] != "**/*.test.ts" {
		t.Errorf("unexpected item: %+v", got)
	}
}

func TestLoadRejectsRuleWithoutDescription(t *testing.T) {
	for name, body := range map[string]string{
		"no frontmatter": "# Commits\n",
		"empty":          "---\ndescription: \"\"\n---\n# Commits\n",
		"unclosed":       "---\ndescription: x\n# Commits\n",
	} {
		t.Run(name, func(t *testing.T) {
			if _, err := Load(fstest.MapFS{"rules/general/commits.md": file(body)}); err == nil {
				t.Error("want an error")
			}
		})
	}
}

func TestLoadReadsSkills(t *testing.T) {
	c, err := Load(fstest.MapFS{
		"skills/start/start-web/SKILL.md":           file("---\nname: start-web\ndescription: Starts a site. Use when asked.\n---\n\n# Start\n"),
		"skills/start/start-web/references/next.md": file("# Next\r\n"),
	})
	if err != nil {
		t.Fatal(err)
	}
	if len(c.Items) != 1 {
		t.Fatalf("got %d items, want 1", len(c.Items))
	}
	it := c.Items[0]
	if it.Type != "skill" || it.Name != "start/start-web" || it.Short() != "start-web" || it.Group != "start" || len(it.Files) != 2 {
		t.Errorf("unexpected item: %+v", it)
	}
	if f := it.Files[1]; f.Name != "references/next.md" || string(f.Content) != "# Next\n" {
		t.Errorf("unexpected file: %+v", f)
	}
}

func TestLoadRejectsSkillWithAnotherName(t *testing.T) {
	_, err := Load(fstest.MapFS{"skills/start/start-web/SKILL.md": file("---\nname: web\ndescription: x\n---\n")})
	if err == nil {
		t.Error("agents ignore a skill whose name is not the folder name, want an error")
	}
}

func TestFind(t *testing.T) {
	c := &Catalog{Items: []Item{
		{Type: "rule", Name: "general/commits", Group: "general"},
		{Type: "rule", Name: "general/testing", Group: "general"},
		{Type: "rule", Name: "management/money", Group: "management"},
	}}
	for name, want := range map[string]int{
		"general": 2, "management/money": 1, "money": 1, "general/": 2, "Management/Money": 1,
		"nope": 0, "": 0, "../general": 0, "gen": 0,
	} {
		if got := len(c.Find("rule", name)); got != want {
			t.Errorf("Find(%q) = %d items, want %d", name, got, want)
		}
	}
	if got := len(c.Find("skill", "general")); got != 0 {
		t.Errorf("wrong type found %d items", got)
	}
}

var reference = regexp.MustCompile(`references/[a-z-]+\.md`)

// The kit that ships in the binary has to load, stay short enough to be read
// and point only to files that exist.
func TestShippedKit(t *testing.T) {
	c, err := Load(kit.FS)
	if err != nil {
		t.Fatal(err)
	}
	limit := map[string]int{"rule": 45, "skill": 250, "component": 250}
	groups := map[string]int{}
	for _, it := range c.Items {
		groups[it.Type+"/"+it.Group]++
		names := map[string]bool{}
		for _, f := range it.Files {
			names[f.Name] = true
			if n := bytes.Count(f.Content, []byte("\n")); n > limit[it.Type] {
				t.Errorf("%s: %s has %d lines, the limit is %d", it.Name, f.Name, n, limit[it.Type])
			}
		}
		if it.Type != "skill" {
			continue
		}
		if len(it.Description) > 1024 {
			t.Errorf("%s: the description has more than 1024 characters", it.Name)
		}
		for _, f := range it.Files {
			for _, name := range reference.FindAllString(string(f.Content), -1) {
				if !names[name] {
					t.Errorf("%s: %s points to %s, which does not exist", it.Name, f.Name, name)
				}
			}
		}
	}
	want := map[string]int{"component/angular": 5, "component/next": 5, "component/vue": 5, "rule/general": 5, "rule/management": 7, "skill/project": 1, "skill/start": 3}
	if !maps.Equal(groups, want) {
		t.Errorf("groups = %v, want %v", groups, want)
	}
}
