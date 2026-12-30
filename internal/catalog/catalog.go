// Package catalog reads the items the kit offers.
package catalog

import (
	"bytes"
	"fmt"
	"io/fs"
	"strings"

	"go.yaml.in/yaml/v3"
)

// Item is one piece of the kit that can be added to a project.
type Item struct {
	Type        string   `json:"type"`
	Name        string   `json:"name"` // group/file, such as "general/commits"
	Group       string   `json:"group"`
	Description string   `json:"description"`
	Paths       []string `json:"paths,omitempty"` // files the item applies to; empty means always
	Content     []byte   `json:"-"`
}

type Catalog struct {
	Items []Item
}

// Load reads every item in fsys, sorted by name.
func Load(fsys fs.FS) (*Catalog, error) {
	files, err := fs.Glob(fsys, "rules/*/*.md")
	if err != nil {
		return nil, err
	}
	c := &Catalog{}
	for _, file := range files {
		content, err := fs.ReadFile(fsys, file)
		if err != nil {
			return nil, err
		}
		content = bytes.ReplaceAll(content, []byte("\r\n"), []byte("\n"))
		name := strings.TrimSuffix(strings.TrimPrefix(file, "rules/"), ".md")
		group, _, _ := strings.Cut(name, "/")
		item := Item{Type: "rule", Name: name, Group: group, Content: content}
		if err := readFrontmatter(&item); err != nil {
			return nil, fmt.Errorf("%s: %w", file, err)
		}
		c.Items = append(c.Items, item)
	}
	return c, nil
}

func readFrontmatter(item *Item) error {
	rest, ok := bytes.CutPrefix(item.Content, []byte("---\n"))
	if !ok {
		return fmt.Errorf("falta o cabeçalho com description")
	}
	head, _, ok := bytes.Cut(rest, []byte("\n---\n"))
	if !ok {
		return fmt.Errorf("o cabeçalho não foi fechado com ---")
	}
	var meta struct {
		Description string
		Paths       []string
	}
	if err := yaml.Unmarshal(head, &meta); err != nil {
		return err
	}
	if meta.Description == "" {
		return fmt.Errorf("falta description no cabeçalho")
	}
	item.Description, item.Paths = meta.Description, meta.Paths
	return nil
}

// Find returns the items that match a group ("general"), a full name
// ("general/commits") or a file name alone ("commits").
func (c *Catalog) Find(typ, name string) []Item {
	name = strings.ToLower(strings.TrimSuffix(name, "/"))
	var found []Item
	for _, it := range c.Items {
		_, short, _ := strings.Cut(it.Name, "/")
		if it.Type == typ && name != "" && (name == it.Group || name == it.Name || name == short) {
			found = append(found, it)
		}
	}
	return found
}
