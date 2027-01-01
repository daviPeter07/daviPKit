package cli

import (
	"bytes"
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func run(args ...string) (string, error) {
	var out bytes.Buffer
	cmd := New("test")
	cmd.SetOut(&out)
	cmd.SetErr(&out)
	cmd.SetArgs(args)
	err := cmd.Execute()
	return out.String(), err
}

func TestListJSON(t *testing.T) {
	out, err := run("list", "--group", "management", "--json")
	if err != nil {
		t.Fatal(err)
	}
	var got struct {
		Items []struct{ Type, Name, Group, Description string }
	}
	if err := json.Unmarshal([]byte(out), &got); err != nil {
		t.Fatalf("%v in %s", err, out)
	}
	if len(got.Items) != 7 || got.Items[0].Group != "management" || got.Items[0].Description == "" {
		t.Errorf("unexpected list: %s", out)
	}
}

func TestListWithoutResultsIsAnError(t *testing.T) {
	if _, err := run("list", "--group", "nope"); err == nil || !strings.Contains(err.Error(), "nope") {
		t.Errorf("err = %v", err)
	}
}

func TestAddJSON(t *testing.T) {
	root := t.TempDir()
	out, err := run("add", "rule", "general/commits", "money", "--dir", root, "--json")
	if err != nil {
		t.Fatal(err)
	}
	var got struct {
		DryRun bool
		Files  []struct{ Path, Action string }
	}
	if err := json.Unmarshal([]byte(out), &got); err != nil {
		t.Fatalf("%v in %s", err, out)
	}
	if len(got.Files) != 4 || got.Files[0].Action != "created" || strings.Contains(got.Files[0].Path, `\`) {
		t.Errorf("unexpected result: %s", out)
	}
	if _, err := os.Stat(filepath.Join(root, ".claude/rules/management/money.md")); err != nil {
		t.Error(err)
	}
}

func TestAddSkillForTwoAgents(t *testing.T) {
	root := t.TempDir()
	if _, err := run("add", "skill", "start", "new-module", "--agents", "claude,codex", "--dir", root); err != nil {
		t.Fatal(err)
	}
	for _, dir := range []string{".claude", ".agents"} {
		for _, name := range []string{"start-frontend", "start-backend", "start-database", "new-module"} {
			if _, err := os.Stat(filepath.Join(root, dir, "skills", name, "SKILL.md")); err != nil {
				t.Error(err)
			}
		}
	}
}

func TestListShowsOnlyTheFirstSentence(t *testing.T) {
	out, err := run("list", "--type", "skill")
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(out, "project/new-module") || strings.Contains(out, "general/commits") || strings.Contains(out, "Use when") {
		t.Errorf("unexpected list:\n%s", out)
	}
}

func TestNewDryRun(t *testing.T) {
	dir := t.TempDir()
	out, err := run("new", "estoque-facil", "--yes", "--dry-run", "--json", "--dir", dir)
	if err != nil {
		t.Fatal(err)
	}
	var got struct {
		Root   string
		DryRun bool
		Steps  []string
	}
	if err := json.Unmarshal([]byte(out), &got); err != nil {
		t.Fatalf("%v in %s", err, out)
	}
	if got.Root != filepath.Join(dir, "estoque-facil") || !got.DryRun || len(got.Steps) != 4 {
		t.Errorf("unexpected plan: %s", out)
	}
	if entries, _ := os.ReadDir(dir); len(entries) != 0 {
		t.Errorf("dry run wrote %v", entries)
	}
}

func TestErrorsAreInPortuguese(t *testing.T) {
	root := t.TempDir()
	for want, args := range map[string][]string{
		`não encontrei "nope"`:         {"add", "rule", "general", "nope", "--dir", root},
		`tipo "widget" não existe`:     {"add", "widget", "x"},
		"informe o tipo e o nome":      {"add", "rule"},
		`comando "lsit" não existe`:    {"lsit"},
		"opção inválida":               {"list", "--nope"},
		`o agente "cursor" não existe`: {"add", "skill", "start", "--agents", "cursor", "--dir", root},
		"use um nome com letras":       {"new", "Estoque Fácil", "--yes"},
		"--front angular não existe":   {"new", "x", "--front", "angular"},
		"informe um nome só":           {"new", "estoque", "facil"},
		"faltam escolhas":              {"new", "x", "--json"},
		"informe o nome do projeto":    {"new", "--yes"},
		"a pasta":                      {"add", "rule", "general", "--dir", filepath.Join(root, "missing")},
	} {
		_, err := run(args...)
		if err == nil || !strings.Contains(err.Error(), want) {
			t.Errorf("%v: err = %v, want %q", args, err, want)
		}
	}
	if entries, _ := os.ReadDir(root); len(entries) != 0 {
		t.Errorf("a failed add wrote %v", entries)
	}
}

func TestHelpHasNoEnglish(t *testing.T) {
	for _, args := range [][]string{{}, {"--help"}, {"add", "--help"}, {"list", "-h"}, {"new", "--help"}} {
		out, err := run(args...)
		if err != nil {
			t.Fatal(err)
		}
		for _, bad := range []string{"Usage", "Flags:", "Available", "help for", "Use \"", "Examples"} {
			if strings.Contains(out, bad) {
				t.Errorf("%v has %q:\n%s", args, bad, out)
			}
		}
	}
}
