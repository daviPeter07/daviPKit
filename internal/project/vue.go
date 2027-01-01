package project

import (
	"os"
	"path/filepath"
)

// The major version of each tool is fixed because the files of the kit go on
// top of what it writes.
func (p *Project) createVue() error {
	web := p.app("web")
	// Inside apps: with apps/web as the name, the tool asks for another one.
	err := p.commands(filepath.Dir(web), []string{"npx", "create-vue@3", "web", "--ts", "--router", "--vitest", "--eslint", "--prettier", "--bare"})
	if err != nil {
		return err
	}
	err = p.commands(web,
		[]string{"npm", "install", "@fontsource-variable/geist@5", "@tanstack/vue-query@5", "zod@4"},
		[]string{"npm", "install", "-D", "tailwindcss@4", "@tailwindcss/vite@4", "@testing-library/vue@8", "@testing-library/jest-dom@8"},
		[]string{"npm", "pkg", "set", "scripts.test=vitest run"},
	)
	if err != nil {
		return err
	}

	// shadcn-vue only accepts a project with Tailwind and the alias in place.
	if err := edit(filepath.Join(web, "vite.config.ts"),
		"import vue from '@vitejs/plugin-vue'\n", "import tailwindcss from '@tailwindcss/vite'\nimport vue from '@vitejs/plugin-vue'\n",
		"// https://vite.dev/config/\n", `// The browser only talks to this origin, so the session cookie just works. In
// production, the server that delivers the files has to do the same.
const proxy = { '/api': process.env.API_URL ?? 'http://localhost:3001' }

// https://vite.dev/config/
`,
		"    vue(),\n", "    vue(),\n    tailwindcss(),\n",
		"  resolve: {\n", "  server: { port: 3000, proxy },\n  preview: { port: 3000, proxy },\n  resolve: {\n"); err != nil {
		return err
	}
	if err := edit(filepath.Join(web, "tsconfig.json"), "{\n  \"files\": [],\n", `{
  // The same alias of tsconfig.app.json. shadcn-vue only looks here.
  "compilerOptions": { "paths": { "@/*": ["./src/*"] } },
  "files": [],
`); err != nil {
		return err
	}
	css := filepath.Join(web, "src", "assets", "main.css")
	if err := writeFile(css, "@import 'tailwindcss';\n"); err != nil {
		return err
	}
	err = p.commands(web,
		[]string{"npx", "shadcn-vue@2", "init", "-d", "-y"},
		append(append([]string{"npx", "shadcn-vue@2", "add"}, p.baseComponents("vue")...), "-y"),
		// Only the build reads its CSS. In production, the tool itself is just weight.
		[]string{"npm", "install", "-D", "shadcn-vue@2"},
	)
	if err != nil {
		return err
	}

	// The theme asks for Geist Variable, a name that the file of Google does not have.
	if err := edit(css, "@import url('https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&display=swap');", "@import '@fontsource-variable/geist';"); err != nil {
		return err
	}
	if err := edit(filepath.Join(web, "eslint.config.ts"), "  skipFormatting,\n)", `  skipFormatting,

  {
    // Written by shadcn-vue.
    files: ['src/components/ui/**/*.vue'],
    rules: { 'vue/multi-word-component-names': 'off' },
  },
)`); err != nil {
		return err
	}
	if err := edit(filepath.Join(web, "vitest.config.ts"), "      environment: 'jsdom',\n", "      environment: 'jsdom',\n      setupFiles: './src/vitest-setup.ts',\n"); err != nil {
		return err
	}
	if err := edit(filepath.Join(web, "index.html"), `lang=""`, `lang="pt-BR"`, "<title>Vite App</title>", "<title>"+p.Name+"</title>"); err != nil {
		return err
	}
	if err := os.RemoveAll(filepath.Join(web, "src", "__tests__")); err != nil {
		return err
	}
	if err := remove(web, "README.md"); err != nil {
		return err
	}
	if err := translate(filepath.Join(web, "src", "components", "ui")); err != nil {
		return err
	}
	return p.copyArchitecture("vue", web)
}
