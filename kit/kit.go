// Package kit embeds the reusable content that ships inside the dp binary.
package kit

import (
	"embed"
	"io/fs"
)

//go:embed rules skills components all:architectures
var FS embed.FS

// Architecture returns the files that go on top of a project made by the
// official create tool: base, next or nest.
func Architecture(name string) (fs.FS, error) {
	return fs.Sub(FS, "architectures/"+name)
}
