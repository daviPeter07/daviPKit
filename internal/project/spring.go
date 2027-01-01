package project

import (
	"os"
	"path/filepath"
	"slices"
	"strings"
)

// The kit has the whole project, and not only what goes on top of the official
// tool: start.spring.io stops offering each version of Spring Boot after a while.
func (p *Project) createSpring() error {
	api := p.app("api")
	if err := p.copyArchitecture("spring", api); err != nil {
		return err
	}
	return os.Chmod(filepath.Join(api, "mvnw"), 0o755)
}

// javaPackage is the last part of the package: estoque-facil is com.estoquefacil.
func javaPackage(name string) string {
	name = strings.ReplaceAll(name, "-", "")
	if slices.Contains(javaWords, name) {
		return name + "app"
	}
	return name
}

// javaWords cannot be part of a package.
var javaWords = strings.Fields(`abstract assert boolean break byte case catch char class const continue default do
	double else enum extends false final finally float for goto if implements import instanceof int interface long
	native new null package private protected public return short static strictfp super switch synchronized this
	throw throws transient true try void volatile while`)
