package project

import (
	"io/fs"
	"os"
	"path/filepath"
	"slices"
	"strings"
)

// baseComponents returns every component of shadcn that the project uses.
func (p *Project) baseComponents(front string) []string {
	names := []string{"badge"}
	for _, it := range p.catalog.Find("component", front) {
		names = append(names, it.Shadcn...)
	}
	slices.Sort(names)
	return slices.Compact(names)
}

// englishTexts are what shadcn writes for who uses a screen reader.
var englishTexts = strings.NewReplacer(
	"Toggle Sidebar", "Abrir ou fechar o menu",
	">Sidebar</SheetTitle>", ">Menu</SheetTitle>",
	"Displays the mobile sidebar.", "Páginas do sistema.",
	`sr-only">Close<`, `sr-only">Fechar<`,
	// The same texts in spartan, which is the shadcn of Angular.
	"input<string>('Sidebar')", "input<string>('Menu')",
	"input<string>('Close')", "input<string>('Fechar')",
)

// translate changes these texts in the components of dir. One that is not there
// anymore is not an error.
func translate(dir string) error {
	return filepath.WalkDir(dir, func(path string, d fs.DirEntry, err error) error {
		if err != nil || d.IsDir() {
			return err
		}
		content, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		if changed := englishTexts.Replace(string(content)); changed != string(content) {
			return os.WriteFile(path, []byte(changed), 0o644)
		}
		return nil
	})
}
