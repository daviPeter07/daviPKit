package catalog

import (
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

// The kit that ships in the binary has to load and stay short enough to be read.
func TestShippedKit(t *testing.T) {
	c, err := Load(kit.FS)
	if err != nil {
		t.Fatal(err)
	}
	groups := map[string]int{}
	for _, it := range c.Items {
		groups[it.Group]++
		if n := lines(it.Content); n > 45 {
			t.Errorf("%s has %d lines, keep rules under 45", it.Name, n)
		}
	}
	if groups["general"] != 5 || groups["management"] != 7 {
		t.Errorf("unexpected groups: %v", groups)
	}
}

func lines(b []byte) int {
	n := 0
	for _, c := range b {
		if c == '\n' {
			n++
		}
	}
	return n
}
