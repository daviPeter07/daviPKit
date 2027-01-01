package project

import (
	"os"
	"path/filepath"
	"strings"
)

func (p *Project) createNest() error {
	api := p.app("api")
	err := p.commands(p.Root, []string{"npx", "@nestjs/cli@12", "new", "api", "--directory", "apps/api",
		"--package-manager", "npm", "--strict", "--skip-git"})
	if err != nil {
		return err
	}
	// NestJS Observe is a commercial service that needs an account.
	err = p.commands(api,
		[]string{"npm", "uninstall", "@nestjs/observe", "@nestjs/mau"},
		[]string{"npm", "pkg", "delete", "scripts.deploy"},
		[]string{"npm", "install", "zod@4", "dotenv@18", "@prisma/client@7", "@prisma/adapter-pg@7"},
		[]string{"npm", "install", "-D", "prisma@7", "@testcontainers/postgresql@12"},
		[]string{"npm", "pkg", "set", "scripts.db:migrate=prisma migrate dev", "scripts.db:deploy=prisma migrate deploy", "scripts.postinstall=prisma generate"},
	)
	if err != nil {
		return err
	}
	if p.Auth {
		err := p.commands(api,
			[]string{"npm", "install", "@node-rs/argon2@2", "cookie-parser@1"},
			[]string{"npm", "install", "-D", "tsx@4", "@types/cookie-parser@1"},
			[]string{"npm", "pkg", "set", "scripts.user:create=tsx src/create-user.ts"},
		)
		if err != nil {
			return err
		}
	}
	if err := remove(api, "src/app.controller.ts", "src/app.controller.spec.ts", "src/app.service.ts", "README.md"); err != nil {
		return err
	}
	if err := dropObserveSection(filepath.Join(api, "AGENTS.md")); err != nil {
		return err
	}
	if err := p.copyArchitecture("nest", api); err != nil {
		return err
	}
	if err := copyEnv(api); err != nil {
		return err
	}
	return p.commands(api, []string{"npx", "prisma", "generate"})
}

// dropObserveSection removes from the guide that NestJS writes the part that
// tells agents to send the user to a paid service.
func dropObserveSection(path string) error {
	b, err := os.ReadFile(path)
	if err != nil {
		return err
	}
	text := strings.ReplaceAll(string(b), "\r\n", "\n")
	before, after, found := strings.Cut(text, "\n## Production data: NestJS Observe\n")
	if !found {
		return nil
	}
	if _, rest, more := strings.Cut(after, "\n## "); more {
		before += "\n## " + rest
	}
	return os.WriteFile(path, []byte(strings.TrimRight(before, "\n")+"\n"), 0o644)
}
