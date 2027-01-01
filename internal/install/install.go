// Package install copies kit items into a project.
package install

import (
	"bytes"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"

	"github.com/daviPeter07/daviPKit/internal/catalog"
)

type Action string

const (
	Created   Action = "created"
	Updated   Action = "updated"
	Unchanged Action = "unchanged"
	Skipped   Action = "skipped" // the project has a different version of the file, which stays
)

type File struct {
	Path   string `json:"path"` // relative to the project, always with /
	Action Action `json:"action"`
	data   []byte
}

type Result struct {
	Root   string `json:"root"`
	DryRun bool   `json:"dryRun"`
	Files  []File `json:"files"`
}

// skillDirs says where each agent looks for skills.
var skillDirs = map[string]string{"claude": ".claude/skills", "codex": ".agents/skills"}

// AgentNames are the agents that dp knows.
var AgentNames = []string{"claude", "codex"}

type Options struct {
	// Agents that get the skills. Empty keeps the choice saved in the project,
	// or Claude Code when there is none.
	Agents []string
	// Components is the folder that gets the components, relative to the
	// project and with /.
	Components string
	Force      bool
	DryRun     bool
}

// FindRoot returns the closest folder, from dir up, that is a project.
// With none, dir itself is the project.
func FindRoot(dir string) string {
	for d := dir; ; {
		for _, mark := range []string{manifestFile, ".git"} {
			if _, err := os.Stat(filepath.Join(d, mark)); err == nil {
				return d
			}
		}
		parent := filepath.Dir(d)
		if parent == d {
			return dir
		}
		d = parent
	}
}

// Add copies items into the project at root.
// Rules are also listed in AGENTS.md.
// It works everything out first, so that an error leaves the project untouched.
func Add(root, version string, cat *catalog.Catalog, items []catalog.Item, opt Options) (Result, error) {
	res := Result{Root: root, DryRun: opt.DryRun}

	m, manifestOld, err := readManifest(root)
	if err != nil {
		return res, err
	}
	if len(opt.Agents) > 0 {
		m.Agents = opt.Agents
	}
	for _, a := range m.Agents {
		if skillDirs[a] == "" {
			return res, fmt.Errorf("%s tem um agente desconhecido: %q", manifestFile, a)
		}
	}
	for _, it := range items {
		if it.Type == "skill" && len(m.Agents) == 0 {
			m.Agents = []string{"claude"}
		}
		for _, dir := range targets(it, m.Agents, opt.Components) {
			for _, file := range it.Files {
				f, err := plan(root, dir+"/"+file.Name, file.Content, opt.Force)
				if err != nil {
					return res, err
				}
				res.Files = append(res.Files, f)
			}
		}
		m.add(it, opt.Components)
	}

	installed, err := m.keepInstalled(root, cat, res.Files)
	if err != nil {
		return res, err
	}
	if agents, ok, err := planAgents(root, installed); err != nil {
		return res, err
	} else if ok {
		res.Files = append(res.Files, agents)
	}
	manifest, err := m.plan(version, manifestOld)
	if err != nil {
		return res, err
	}
	res.Files = append(res.Files, manifest)

	if opt.DryRun {
		return res, nil
	}
	for _, f := range res.Files {
		if err := write(root, f); err != nil {
			return res, err
		}
	}
	return res, nil
}

const rulesDir = ".claude/rules"

// targets returns the folders that receive the files of it.
func targets(it catalog.Item, agents []string, components string) []string {
	switch it.Type {
	case "rule":
		return []string{rulesDir}
	case "component":
		return []string{components}
	}
	var dirs []string
	for _, a := range agents {
		dirs = append(dirs, skillDirs[a]+"/"+it.Short())
	}
	return dirs
}

func plan(root, path string, want []byte, force bool) (File, error) {
	have, err := readFile(root, path)
	if err != nil {
		return File{}, err
	}
	f := File{Path: path, data: want}
	switch {
	case have == nil:
		f.Action = Created
	case bytes.Equal(toLF(have), want):
		f.Action = Unchanged
	case force:
		f.Action = Updated
	default:
		f.Action = Skipped
	}
	return f, nil
}

func write(root string, f File) error {
	if f.Action != Created && f.Action != Updated {
		return nil
	}
	path := filepath.Join(root, filepath.FromSlash(f.Path))
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return fmt.Errorf("não consegui criar a pasta de %s: %w", f.Path, err)
	}
	if err := os.WriteFile(path, f.data, 0o644); err != nil {
		return fmt.Errorf("não consegui gravar %s: %w", f.Path, err)
	}
	return nil
}

// readFile returns nil when the file does not exist.
func readFile(root, path string) ([]byte, error) {
	b, err := os.ReadFile(filepath.Join(root, filepath.FromSlash(path)))
	if errors.Is(err, fs.ErrNotExist) {
		return nil, nil
	}
	if err != nil {
		return nil, fmt.Errorf("não consegui ler %s: %w", path, err)
	}
	if b == nil {
		b = []byte{}
	}
	return b, nil
}

func toLF(b []byte) []byte { return bytes.ReplaceAll(b, []byte("\r\n"), []byte("\n")) }
