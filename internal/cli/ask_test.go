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
