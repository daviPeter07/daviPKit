// Package project creates a new project: it runs the official create tools and
// puts the files of the kit on top of what they wrote.
package project

import (
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/daviPeter07/daviPKit/internal/catalog"
	"github.com/daviPeter07/daviPKit/internal/install"
	"github.com/daviPeter07/daviPKit/kit"
)

// What a project can be made of today. The first of each list is the default.
var (
	Types  = []string{"management", "general"}
	Fronts = []string{"next", "vue", "angular", "none"}
	Backs  = []string{"nest", "spring", "fastapi", "none"}
)

type Options struct {
	Name   string
	Type   string
	Front  string
	Back   string
	Auth   bool // login, roles and permissions
	Agents []string
}

// Step is one visible part of the work.
type Step struct {
	Title string
	Run   func() error
}

// Project is a project about to be created at Root.
type Project struct {
	Options
	Root    string
	version string
	catalog *catalog.Catalog
	run     Runner
}

func New(parent, version string, cat *catalog.Catalog, opt Options, run Runner) (*Project, error) {
	if err := CheckName(opt.Name); err != nil {
		return nil, err
	}
	p := &Project{Options: opt, Root: filepath.Join(parent, opt.Name), version: version, catalog: cat, run: run}
	entries, err := os.ReadDir(p.Root)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return nil, fmt.Errorf("não consegui usar %s: %w", p.Root, err)
	}
	if len(entries) > 0 {
		return nil, fmt.Errorf("a pasta %s já existe e não está vazia, escolha outro nome", p.Root)
	}
	return p, nil
}

var validName = regexp.MustCompile(`^[a-z][a-z0-9]*(-[a-z0-9]+)*$`)

// CheckName accepts only what works as a folder, an npm package and a Docker
// Compose project at the same time.
func CheckName(name string) error {
	if len(name) <= 60 && validName.MatchString(name) {
		return nil
	}
	return errors.New("use um nome com letras minúsculas sem acento, números e hífens, como estoque-facil")
}

// Steps returns what Create does, in order.
func (p *Project) Steps() []Step {
	steps := []Step{{"Criar a base do projeto", p.createBase}}
	if p.Front == "next" {
		steps = append(steps, Step{"Criar o front em Next.js", p.createNext})
	}
	if p.Front == "vue" {
		steps = append(steps, Step{"Criar o front em Vue", p.createVue})
	}
	if p.Front == "angular" {
		steps = append(steps, Step{"Criar o front em Angular", p.createAngular})
	}
	if p.Back == "nest" {
		steps = append(steps, Step{"Criar a API em NestJS com PostgreSQL", p.createNest})
	}
	if p.Back == "spring" {
		steps = append(steps, Step{"Criar a API em Spring Boot com PostgreSQL", p.createSpring})
	}
	if p.Back == "fastapi" {
		steps = append(steps, Step{"Criar a API em FastAPI com PostgreSQL", p.createFastAPI})
	}
	return append(steps, Step{"Adicionar rules, skills e componentes", p.addKit})
}

func (p *Project) createBase() error {
	if err := os.MkdirAll(filepath.Join(p.Root, "apps"), 0o755); err != nil {
		return err
	}
	if p.Front == "none" && p.Back == "none" {
		if err := os.Remove(filepath.Join(p.Root, "apps")); err != nil {
			return err
		}
	}
	// Before the create tools, so that they do not start repositories of their own.
	if _, err := p.run(p.Root, "git", "rev-parse", "--is-inside-work-tree"); err != nil {
		if _, err := p.run(p.Root, "git", "init", "--initial-branch=main"); err != nil {
			return err
		}
	}
	if err := p.copyArchitecture("base", p.Root); err != nil {
		return err
	}
	if err := writeFile(filepath.Join(p.Root, "README.md"), p.readme()); err != nil {
		return err
	}
	return writeFile(filepath.Join(p.Root, "AGENTS.md"), p.agentsGuide())
}

func (p *Project) addKit() error {
	groups := []string{"general"}
	if p.Type == "management" {
		groups = append(groups, "management")
	}
	var items []catalog.Item
	for _, g := range groups {
		items = append(items, p.catalog.Find("rule", g)...)
	}
	skills := []string{"new-module"}
	if p.Front == "none" {
		skills = append(skills, "start-frontend")
	}
	if p.Back == "none" {
		skills = append(skills, "start-backend", "start-database")
	}
	for _, s := range skills {
		items = append(items, p.catalog.Find("skill", s)...)
	}
	opt := install.Options{Agents: p.Agents}
	if p.Front != "none" {
		items = append(items, p.catalog.Find("component", p.Front)...)
		opt.Components = "apps/web/src/components/kit"
		if p.Front == "angular" {
			opt.Components = "apps/web/src/app/components/kit"
		}
	}
	_, err := install.Add(p.Root, p.version, p.catalog, items, opt)
	return err
}

func (p *Project) app(name string) string { return filepath.Join(p.Root, "apps", name) }

// commands runs each line in dir and stops at the first that fails.
func (p *Project) commands(dir string, lines ...[]string) error {
	for _, l := range lines {
		if out, err := p.run(dir, l[0], l[1:]...); err != nil {
			return &CommandError{Command: strings.Join(l, " "), Output: out, Err: err}
		}
	}
	return nil
}

// copyArchitecture writes the files of the kit over dir.
func (p *Project) copyArchitecture(name, dir string) error {
	src, err := kit.Architecture(name)
	if err != nil {
		return err
	}
	return fs.WalkDir(src, ".", func(file string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() || !p.Auth && onlyForAuth(file) {
			return err
		}
		content, err := fs.ReadFile(src, file)
		if err != nil {
			return err
		}
		names := strings.NewReplacer("\r\n", "\n", "__NAME__", p.Name, "__PACKAGE__", javaPackage(p.Name))
		return writeFile(filepath.Join(dir, filepath.FromSlash(names.Replace(file))), chooseAuth(names.Replace(string(content)), p.Auth))
	})
}

func writeFile(path, content string) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	return os.WriteFile(path, []byte(content), 0o644)
}

// edit changes a file written by a create tool. Each pair is the text to find,
// which must be there exactly once, and its replacement: if the tool changed
// what it writes, it is better to stop than to deliver half a project.
func edit(path string, pairs ...string) error {
	b, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	text := strings.ReplaceAll(string(b), "\r\n", "\n")
	for i := 0; i < len(pairs); i += 2 {
		if strings.Count(text, pairs[i]) != 1 {
			return fmt.Errorf("%s não está como o daviPKit espera (faltou %q): a ferramenta oficial mudou, e o kit precisa ser atualizado", filepath.Base(path), pairs[i])
		}
		text = strings.Replace(text, pairs[i], pairs[i+1], 1)
	}
	return os.WriteFile(path, []byte(text), 0o644)
}

func remove(dir string, files ...string) error {
	for _, f := range files {
		if err := os.Remove(filepath.Join(dir, filepath.FromSlash(f))); err != nil && !errors.Is(err, fs.ErrNotExist) {
			return err
		}
	}
	return nil
}
