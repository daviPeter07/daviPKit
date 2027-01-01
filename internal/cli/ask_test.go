package cli

import (
	"strings"
	"testing"

	"charm.land/huh/v2"
)

// The other tests use flags, and none of them sees the questions.
func TestAgentsQuestionShowsTheAgents(t *testing.T) {
	form := huh.NewForm(huh.NewGroup(agentsField(&[]string{"claude"}))).WithShowHelp(false)
	form.Init()
	for _, want := range []string{"Claude Code", "Codex"} {
		if got := form.View(); !strings.Contains(got, want) {
			t.Errorf("lacks %q:\n%s", want, got)
		}
	}
}

func TestLoginIsOnlyAddedWhenAsked(t *testing.T) {
	answer := ""
	form := huh.NewForm(huh.NewGroup(authField(&answer))).WithShowHelp(false)
	form.Init()
	if got := form.View(); !strings.Contains(got, "Adicionar login? (y/N)") {
		t.Errorf("unexpected question:\n%s", got)
	}
	for v, want := range map[string]bool{"": false, "n": false, "N": false, "não": false, "y": true, "Y": true, " sim ": true} {
		if isYes(v) != want {
			t.Errorf("%q = %v", v, !want)
		}
	}
}
