// Package kit embeds the reusable content that ships inside the dp binary.
package kit

import "embed"

//go:embed rules skills
var FS embed.FS
