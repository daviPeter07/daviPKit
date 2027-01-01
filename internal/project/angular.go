package project

import (
	"path/filepath"

	"github.com/daviPeter07/daviPKit/internal/install"
)

// The major version of each tool is fixed because the files of the kit go on
// top of what it writes.
func (p *Project) createAngular() error {
	web := p.app("web")
	err := p.commands(p.Root, []string{"npx", "@angular/cli@22", "new", "web", "--directory", "apps/web", "--style=tailwind", "--ssr=false", "--skip-git", "--defaults"})
	if err != nil {
		return err
	}
	// Without this file, the generator of spartan stops to ask where the components go.
	// Nova is the look of the other fronts.
	if err := writeFile(filepath.Join(web, "components.json"), install.SpartanConfig); err != nil {
		return err
	}
	commands := [][]string{
		{"npm", "install", "@fontsource-variable/geist@5", "@tanstack/angular-query@5", "zod@4"},
		{"npm", "install", "-D", "@spartan-ng/cli@1", "@testing-library/dom@10", "@testing-library/jest-dom@8"},
		{"npx", "ng", "g", "@spartan-ng/cli:init", "--theme=neutral", "--defaults"},
	}
	for _, c := range p.baseComponents("angular") { // it takes one at a time
		commands = append(commands, []string{"npx", "ng", "g", "@spartan-ng/cli:ui", c, "--defaults"})
	}
	commands = append(commands,
		[]string{"npx", "ng", "add", "angular-eslint@22", "--skip-confirmation"},
		[]string{"npm", "pkg", "set", "scripts.dev=ng serve", "scripts.test=ng test --watch=false"},
	)
	if err := p.commands(web, commands...); err != nil {
		return err
	}

	if err := edit(filepath.Join(web, "angular.json"),
		`"builder": "@angular/build:dev-server",`, `"builder": "@angular/build:dev-server",
          "options": { "port": 3000, "proxyConfig": "proxy.conf.mjs" },`,
		`"builder": "@angular/build:unit-test"`, `"builder": "@angular/build:unit-test",
          "options": { "setupFiles": ["src/test-setup.ts"] }`,
		// The menu, the router and the queries are in every page.
		`"maximumWarning": "500kB"`, `"maximumWarning": "800kB"`); err != nil {
		return err
	}
	if err := edit(filepath.Join(web, "tsconfig.json"), `"paths": {`, "\"paths\": {\n      \"@/*\": [\"./src/app/*\"],"); err != nil {
		return err
	}
	if err := edit(filepath.Join(web, "src", "styles.css"),
		"@import '@spartan-ng/brain/hlm-tailwind-preset.css';", "@import '@spartan-ng/brain/hlm-tailwind-preset.css';\n@import '@fontsource-variable/geist';",
		"-apple-system, BlinkMacSystemFont", "'Geist Variable', -apple-system, BlinkMacSystemFont"); err != nil {
		return err
	}
	if err := edit(filepath.Join(web, "src", "index.html"), `lang="en"`, `lang="pt-BR"`, "<title>Web</title>", "<title>"+p.Name+"</title>"); err != nil {
		return err
	}
	// The cache of the generator of spartan.
	if err := edit(filepath.Join(web, ".gitignore"), "/.angular/cache\n", "/.angular/cache\n/.nx\n"); err != nil {
		return err
	}
	if err := remove(web, "README.md", "src/app/app.html", "src/app/app.css", "src/app/app.spec.ts"); err != nil {
		return err
	}
	if err := translate(filepath.Join(web, "libs", "ui")); err != nil {
		return err
	}
	return p.copyArchitecture("angular", web)
}
