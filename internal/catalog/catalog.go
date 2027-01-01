// Package catalog reads the items the kit offers.
package catalog

import (
	"bytes"
	"fmt"
	"io/fs"
	"path"
	"strings"

	"go.yaml.in/yaml/v3"
)

// Item is one piece of the kit that can be added to a project.
type Item struct {
	Type        string   `json:"type"`
	Name        string   `json:"name"` // group/item, such as "general/commits"
	Group       string   `json:"group"`
	Description string   `json:"description"`
	Paths       []string `json:"paths,omitempty"` // files a rule applies to; empty means always
	Files       []File   `json:"-"`

	// Only for components.
	Shadcn []string `json:"shadcn,omitempty"` // components of the base that it uses
	NPM    []string `json:"npm,omitempty"`    // packages that it uses
	Needs  []string `json:"needs,omitempty"`  // other components of the kit, by short name
	Note   string   `json:"note,omitempty"`   // what the person still has to do by hand
}

// File is one file of an item. Its name is relative to where the item goes:
// the rules folder, or the folder of the skill.
type File struct {
	Name    string
	Content []byte
}

// Short returns the name without the group.
func (it Item) Short() string {
	_, short, _ := strings.Cut(it.Name, "/")
	return short
}

type Catalog struct {
	Items []Item
}

// Load reads every item in fsys, sorted by type and name.
func Load(fsys fs.FS) (*Catalog, error) {
	c := &Catalog{}
	for _, load := range []func(fs.FS) ([]Item, error){loadRules, loadSkills, loadComponents} {
		items, err := load(fsys)
		if err != nil {
			return nil, err
		}
		c.Items = append(c.Items, items...)
	}
	return c, nil
}

// loadRules reads rules/<group>/<name>.md.
func loadRules(fsys fs.FS) ([]Item, error) {
	paths, err := fs.Glob(fsys, "rules/*/*.md")
	if err != nil {
		return nil, err
	}
	var items []Item
	for _, p := range paths {
		content, err := readLF(fsys, p)
		if err != nil {
			return nil, err
		}
		meta, err := readFrontmatter(content)
		if err != nil {
			return nil, fmt.Errorf("%s: %w", p, err)
		}
		file := strings.TrimPrefix(p, "rules/")
		group, _, _ := strings.Cut(file, "/")
		items = append(items, Item{
			Type: "rule", Name: strings.TrimSuffix(file, ".md"), Group: group,
			Description: meta.Description, Paths: meta.Paths,
			Files: []File{{Name: file, Content: content}},
		})
	}
	return items, nil
}

// loadSkills reads skills/<group>/<name>/SKILL.md and the files next to it.
func loadSkills(fsys fs.FS) ([]Item, error) {
	paths, err := fs.Glob(fsys, "skills/*/*/SKILL.md")
	if err != nil {
		return nil, err
	}
	var items []Item
	for _, p := range paths {
		dir := path.Dir(p)
		name := strings.TrimPrefix(dir, "skills/")
		group, short, _ := strings.Cut(name, "/")
		item := Item{Type: "skill", Name: name, Group: group}

		err := fs.WalkDir(fsys, dir, func(p string, d fs.DirEntry, err error) error {
			if err != nil || d.IsDir() {
				return err
			}
			content, err := readLF(fsys, p)
			item.Files = append(item.Files, File{Name: strings.TrimPrefix(p, dir+"/"), Content: content})
			return err
		})
		if err != nil {
			return nil, err
		}
		content, err := readLF(fsys, p)
		if err != nil {
			return nil, err
		}
		meta, err := readFrontmatter(content)
		if err != nil {
			return nil, fmt.Errorf("%s: %w", p, err)
		}
		if meta.Name != short {
			return nil, fmt.Errorf("%s: name é %q, mas a pasta é %q", p, meta.Name, short)
		}
		item.Description = meta.Description
		items = append(items, item)
	}
	return items, nil
}

// loadComponents reads components/<front>/<name>/component.yaml and the files
// next to it. The group of a component is the front.
func loadComponents(fsys fs.FS) ([]Item, error) {
	paths, err := fs.Glob(fsys, "components/*/*/component.yaml")
	if err != nil {
		return nil, err
	}
	var items []Item
	for _, p := range paths {
		dir := path.Dir(p)
		name := strings.TrimPrefix(dir, "components/")
		group, _, _ := strings.Cut(name, "/")
		content, err := readLF(fsys, p)
		if err != nil {
			return nil, err
		}
		var meta struct {
			Description        string
			Note               string
			Shadcn, NPM, Needs []string
		}
		if err := yaml.Unmarshal(content, &meta); err != nil {
			return nil, fmt.Errorf("%s: %w", p, err)
		}
		if meta.Description == "" {
			return nil, fmt.Errorf("%s: falta description", p)
		}
		item := Item{Type: "component", Name: name, Group: group, Description: meta.Description,
			Shadcn: meta.Shadcn, NPM: meta.NPM, Needs: meta.Needs, Note: meta.Note}
		files, err := fs.ReadDir(fsys, dir)
		if err != nil {
			return nil, err
		}
		for _, f := range files {
			if f.Name() == "component.yaml" {
				continue
			}
			content, err := readLF(fsys, dir+"/"+f.Name())
			if err != nil {
				return nil, err
			}
			item.Files = append(item.Files, File{Name: f.Name(), Content: content})
		}
		items = append(items, item)
	}
	return items, nil
}

func readLF(fsys fs.FS, name string) ([]byte, error) {
	b, err := fs.ReadFile(fsys, name)
	return bytes.ReplaceAll(b, []byte("\r\n"), []byte("\n")), err
}

type frontmatter struct {
	Name        string
	Description string
	Paths       []string
}

func readFrontmatter(content []byte) (frontmatter, error) {
	var meta frontmatter
	rest, ok := bytes.CutPrefix(content, []byte("---\n"))
	if !ok {
		return meta, fmt.Errorf("falta o cabeçalho com description")
	}
	head, _, ok := bytes.Cut(rest, []byte("\n---\n"))
	if !ok {
		return meta, fmt.Errorf("o cabeçalho não foi fechado com ---")
	}
	if err := yaml.Unmarshal(head, &meta); err != nil {
		return meta, err
	}
	if meta.Description == "" {
		return meta, fmt.Errorf("falta description no cabeçalho")
	}
	return meta, nil
}

// Find returns the items that match a group ("general"), a full name
// ("general/commits") or an item name alone ("commits").
func (c *Catalog) Find(typ, name string) []Item {
	name = strings.ToLower(strings.TrimSuffix(name, "/"))
	var found []Item
	for _, it := range c.Items {
		if it.Type == typ && name != "" && (name == it.Group || name == it.Name || name == it.Short()) {
			found = append(found, it)
		}
	}
	return found
}

// WithNeeds adds to items the components that they use, and returns everything once.
func (c *Catalog) WithNeeds(items []Item) []Item {
	var all []Item
	seen := map[string]bool{}
	var add func(Item)
	add = func(it Item) {
		if key := it.Type + " " + it.Name; !seen[key] {
			seen[key] = true
			all = append(all, it)
		}
		for _, short := range it.Needs {
			for _, need := range c.Find(it.Type, it.Group+"/"+short) {
				if !seen[need.Type+" "+need.Name] {
					add(need)
				}
			}
		}
	}
	for _, it := range items {
		add(it)
	}
	return all
}
