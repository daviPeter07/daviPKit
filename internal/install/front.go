package install

import (
	"encoding/json"
	"fmt"
	"maps"
	"os"
	"path"
	"path/filepath"
	"slices"
	"strings"
)

// Front is the web app of a project.
type Front struct {
	Name string // next, vue or angular
	Dir  string // relative to the project and with /; "." is the project itself
	src  string
	deps map[string]string
}

// frameworks says which package gives away each front.
var frameworks = []struct{ pkg, name string }{{"next", "next"}, {"@angular/core", "angular"}, {"vue", "vue"}}

// FindFront looks for the web app in the project and in its apps folder.
func FindFront(root string) (Front, error) {
	dirs := []string{"."}
	entries, _ := os.ReadDir(filepath.Join(root, "apps"))
	for _, e := range entries {
		dirs = append(dirs, "apps/"+e.Name())
	}
	var found []Front
	for _, dir := range dirs {
		data, err := readFile(root, dir+"/package.json")
		if err != nil || data == nil {
			continue
		}
		var pkg struct{ Dependencies, DevDependencies map[string]string }
		if err := json.Unmarshal(data, &pkg); err != nil {
			return Front{}, fmt.Errorf("%s/package.json está inválido: %w", dir, err)
		}
		for _, f := range frameworks {
			if _, ok := pkg.Dependencies[f.pkg]; !ok {
				continue
			}
			maps.Copy(pkg.Dependencies, pkg.DevDependencies)
			front := Front{Name: f.name, Dir: dir, deps: pkg.Dependencies}
			if info, err := os.Stat(filepath.Join(root, filepath.FromSlash(dir), "src")); err == nil && info.IsDir() {
				front.src = "src"
			}
			found = append(found, front)
			break
		}
	}
	switch len(found) {
	case 0:
		return Front{}, fmt.Errorf("não encontrei um front em Next.js, Vue ou Angular em %s", root)
	case 1:
		return found[0], nil
	}
	var names []string
	for _, f := range found {
		names = append(names, f.Dir)
	}
	return Front{}, fmt.Errorf("há mais de um front (%s), escolha com --dir", strings.Join(names, ", "))
}

// Components is the folder of the components of the kit.
func (f Front) Components() string {
	if f.Name == "angular" {
		return path.Join(f.Dir, "src", "app", "components", "kit")
	}
	return path.Join(f.Dir, f.src, "components", "kit")
}

// MissingPackages returns the packages, among names such as zod@4, that the app does not have yet.
func (f Front) MissingPackages(names []string) []string {
	return slices.DeleteFunc(slices.Clone(names), func(name string) bool {
		if i := strings.LastIndex(name, "@"); i > 0 {
			name = name[:i]
		}
		_, ok := f.deps[name]
		return ok
	})
}

// MissingBase returns the components of the base, among names, that the app does not have yet.
func (f Front) MissingBase(root string, names []string) []string {
	ui := path.Join(f.Dir, f.src, "components", "ui")
	if f.Name == "angular" {
		ui = path.Join(f.Dir, "libs", "ui")
	}
	return slices.DeleteFunc(slices.Clone(names), func(name string) bool {
		if f.Name == "next" { // a file there, a folder in the others
			name += ".tsx"
		}
		_, err := os.Stat(filepath.Join(root, filepath.FromSlash(path.Join(ui, name))))
		return err == nil
	})
}

// SpartanConfig is where the generator of spartan, the shadcn of Angular, reads
// what it would otherwise stop to ask.
const SpartanConfig = `{
  "componentsPath": "libs/ui",
  "importAlias": "@spartan-ng/helm",
  "style": "nova"
}
`

// ConfigureSpartan writes that file in an Angular app that does not have it.
func ConfigureSpartan(front Front, res *Result) error {
	file := path.Join(front.Dir, "components.json")
	full := filepath.Join(res.Root, filepath.FromSlash(file))
	if _, err := os.Stat(full); front.Name != "angular" || err == nil {
		return nil
	}
	res.Files = append(res.Files, File{Path: file, Action: Created})
	if res.DryRun {
		return nil
	}
	return os.WriteFile(full, []byte(SpartanConfig), 0o644)
}
