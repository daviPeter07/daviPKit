package project

import "strings"

// Next returns the commands that start the project, by terminal.
func (p *Project) Next() [][]string {
	var terminals [][]string
	if p.Back == "nest" {
		terminals = append(terminals, []string{"cd " + p.Name + "/apps/api", "docker compose up -d --wait", "npm run db:deploy", "npm run start:dev"})
	}
	if p.Front == "next" {
		terminals = append(terminals, []string{"cd " + p.Name + "/apps/web", "npm run dev"})
	}
	return terminals
}

func (p *Project) readme() string {
	var b strings.Builder
	b.WriteString("# " + p.Name + "\n\n")
	if p.Front == "none" && p.Back == "none" {
		b.WriteString("Base criada com o [daviPKit](https://github.com/daviPeter07/daviPKit). Ainda não há front nem backend: peça ao agente para começar, e ele usa as skills `start-frontend`, `start-backend` e `start-database`.\n")
		return b.String()
	}
	b.WriteString("| Pasta | O que é | Endereço |\n| --- | --- | --- |\n")
	if p.Front == "next" {
		b.WriteString("| `apps/web` | Front em Next.js | http://localhost:3000 |\n")
	}
	if p.Back == "nest" {
		b.WriteString("| `apps/api` | API em NestJS, com Prisma e PostgreSQL | http://localhost:3001 |\n")
	}
	b.WriteString("\n## Rodar\n\n")
	if p.Back == "nest" {
		b.WriteString("Precisa do Node.js 22.18 ou mais novo e do Docker. Na primeira vez depois de clonar, rode `npm install` em cada pasta e copie `apps/api/.env.example` para `apps/api/.env`.\n\nAPI:\n\n```sh\ncd apps/api\ndocker compose up -d --wait   # banco\nnpm run db:deploy             # cria as tabelas\nnpm run start:dev\n```\n\n")
	} else {
		b.WriteString("Precisa do Node.js 22.18 ou mais novo. Na primeira vez depois de clonar, rode `npm install` em `apps/web`. A API é esperada em `API_URL`.\n\n")
	}
	if p.Front == "next" {
		b.WriteString("Front:\n\n```sh\ncd apps/web\nnpm run dev\n```\n\n")
	}
	b.WriteString("## Testar\n\n```sh\n")
	if p.Back == "nest" {
		b.WriteString("cd apps/api && npm run test:e2e   # usa um banco descartável no Docker\n")
	}
	if p.Front == "next" {
		b.WriteString("cd apps/web && npm test\n")
	}
	b.WriteString("```\n")
	if p.Back == "nest" {
		b.WriteString("\n## Mudar o banco\n\nEdite `apps/api/prisma/schema.prisma` e rode:\n\n```sh\nnpm run db:migrate -- --name o_que_mudou\n```\n\n## Atenção\n\nAinda não há login: todas as rotas da API são públicas.\n")
	}
	return b.String()
}

// agentsGuide is the part of AGENTS.md about the project. The list of rules is
// added after it.
func (p *Project) agentsGuide() string {
	var b strings.Builder
	b.WriteString("# " + p.Name + "\n\n")
	if p.Front == "none" && p.Back == "none" {
		b.WriteString("There is no frontend or backend yet. Start them with the skills `start-frontend`, `start-backend` and `start-database`.\n")
		return b.String()
	}
	b.WriteString("Text that users see is in Brazilian Portuguese. Code, comments and commits are in English.\n\n")
	if p.Front == "next" {
		b.WriteString(`## apps/web: Next.js

- Routes in ` + "`src/app`" + ` only compose what comes from ` + "`src/modules/<domain>`" + `. What two or more domains use goes to ` + "`src/shared`" + `. ` + "`src/components/ui`" + ` comes from shadcn.
- Server Components read with ` + "`apiGet`" + `. The browser sends with ` + "`send`" + `, to ` + "`/api/...`" + ` on its own origin.
- Check: ` + "`npm run lint && npm test && npm run build`" + `

`)
	}
	if p.Back == "nest" {
		b.WriteString(`## apps/api: NestJS, Prisma and PostgreSQL

- One folder per domain in ` + "`src/modules`" + `. What two or more domains use goes to ` + "`src/shared`" + `.
- Everything is under ` + "`/api`" + `, except ` + "`/health`" + `. Errors are ` + "`application/problem+json`" + `, and invalid data is 422 with ` + "`errors: [{ field, message }]`" + `. Lists answer ` + "`{ items, page, pageSize, total }`" + `. Money is text, such as ` + "`\"10.50\"`" + `.
- Prisma 7. Ignore the notices about version 8.
- There is no login yet: every route is public.
- Check: ` + "`npm run lint && npm run build && npm run test:e2e`" + ` (the tests need Docker)

`)
	}
	b.WriteString("## Example module\n\n`products` shows how a module is made, from the table to the screen. Copy its structure in new modules. Delete it when the project has its own.\n")
	return b.String()
}
