// Package kit embeds the reusable content that ships inside the dp binary.
package kit

import "embed"

//go:embed rules
var FS embed.FS
