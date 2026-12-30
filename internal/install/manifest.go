package install

import (
	"bytes"
	"encoding/json"
	"fmt"
	"slices"
	"strings"

	"github.com/daviPeter07/daviPKit/internal/catalog"
)

const manifestFile = ".dpkit.json"

// manifest records what came from the kit, and from which version.
type manifest struct {
	Version string  `json:"version"`
	Items   []entry `json:"items"`
}

type entry struct {
	Type string `json:"type"`
	Name string `json:"name"`
}

func readManifest(root string) (*manifest, []byte, error) {
	data, err := readFile(root, manifestFile)
	if err != nil {
		return nil, nil, err
	}
	m := &manifest{}
	if data != nil {
		if err := json.Unmarshal(data, m); err != nil {
			return nil, nil, fmt.Errorf("%s está inválido, corrija ou apague o arquivo: %w", manifestFile, err)
		}
	}
	return m, data, nil
}

func (m *manifest) add(it catalog.Item) {
	e := entry{it.Type, it.Name}
	if !slices.Contains(m.Items, e) {
		m.Items = append(m.Items, e)
	}
}

// keepInstalled drops the items whose file was deleted from the project and
// returns the rest as the catalog describes them.
func (m *manifest) keepInstalled(root string, cat *catalog.Catalog, planned []File) ([]catalog.Item, error) {
	var kept []entry
	var items []catalog.Item
	for _, it := range cat.Items {
		e := entry{it.Type, it.Name}
		if !slices.Contains(m.Items, e) {
			continue
		}
		path := target(it)
		if !slices.ContainsFunc(planned, func(f File) bool { return f.Path == path }) {
			data, err := readFile(root, path)
			if err != nil {
				return nil, err
			}
			if data == nil {
				continue
			}
		}
		kept = append(kept, e)
		items = append(items, it)
	}
	slices.SortFunc(kept, func(a, b entry) int { return strings.Compare(a.Type+a.Name, b.Type+b.Name) })
	m.Items = kept
	return items, nil
}

func (m *manifest) plan(version string, old []byte) (File, error) {
	m.Version = version
	data, err := json.MarshalIndent(m, "", "  ")
	if err != nil {
		return File{}, err
	}
	data = append(data, '\n')
	return replaced(manifestFile, old, data), nil
}

// replaced plans a file that dp owns, or a part of one, so it may overwrite it.
func replaced(path string, old, data []byte) File {
	f := File{Path: path, Action: Updated, data: data}
	switch {
	case old == nil:
		f.Action = Created
	case bytes.Equal(toLF(old), toLF(data)):
		f.Action = Unchanged
	}
	return f
}
