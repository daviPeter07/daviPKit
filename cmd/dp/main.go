// Command dp adds daviPKit content to projects.
package main

import (
	"fmt"
	"os"
	"runtime/debug"

	"github.com/daviPeter07/daviPKit/internal/cli"
)

// version is set when a release is built.
var version = ""

func main() {
	if err := cli.New(currentVersion()).Execute(); err != nil {
		fmt.Fprintln(os.Stderr, "Erro:", err)
		os.Exit(1)
	}
}

func currentVersion() string {
	if version != "" {
		return version
	}
	if info, ok := debug.ReadBuildInfo(); ok && info.Main.Version != "" && info.Main.Version != "(devel)" {
		return info.Main.Version
	}
	return "dev"
}
