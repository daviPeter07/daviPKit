package install

import (
	"bytes"
	"fmt"
	"strings"

	"github.com/daviPeter07/daviPKit/internal/catalog"
)

const (
	agentsFile = "AGENTS.md"
	startMark  = "<!-- dp:rules:start -->"
	endMark    = "<!-- dp:rules:end -->"
)

// planAgents updates the list of rules in AGENTS.md. Agents that do not read
// .claude/rules find the rules there. Text outside the marks is never changed.
func planAgents(root string, items []catalog.Item) (File, error) {
	old, err := readFile(root, agentsFile)
	if err != nil {
		return File{}, err
	}
	text := string(toLF(old))
	block := rulesBlock(items)

	start, end := strings.Index(text, startMark), strings.Index(text, endMark)
	switch {
	case start < 0 && end < 0:
		if text = strings.TrimRight(text, "\n"); text != "" {
			text += "\n\n"
		}
		text += block + "\n"
	case start >= 0 && end > start:
		text = text[:start] + block + text[end+len(endMark):]
	default:
		return File{}, fmt.Errorf("as marcas %s e %s em %s estão incompletas, corrija ou apague as duas", startMark, endMark, agentsFile)
	}

	data := []byte(text)
	if bytes.Contains(old, []byte("\r\n")) {
		data = bytes.ReplaceAll(data, []byte("\n"), []byte("\r\n"))
	}
	return replaced(agentsFile, old, data), nil
}

func rulesBlock(items []catalog.Item) string {
	var b strings.Builder
	b.WriteString(startMark + "\n## Rules\n\n")
	b.WriteString("Read each rule that applies before you write or change code.\n\n")
	for _, it := range items {
		fmt.Fprintf(&b, "- [%s](%s): %s", it.Name, target(it), it.Description)
		if len(it.Paths) > 0 {
			fmt.Fprintf(&b, " Applies to `%s`.", strings.Join(it.Paths, "`, `"))
		}
		b.WriteString("\n")
	}
	b.WriteString(endMark)
	return b.String()
}
