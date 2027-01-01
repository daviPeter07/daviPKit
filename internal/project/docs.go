package project

import (
	"runtime"
	"slices"
	"strings"
)

// withAuth removes, when the project has no login, each line of text that says
// so at the end.
func (p *Project) withAuth(text string) string { return chooseAuth(text, p.Auth) }

// Next returns the commands that start the project, by terminal.
func (p *Project) Next() [][]string {
	if p.Auth {
		return p.next()
	}
	terminals := p.next()
	for i, commands := range terminals {
		terminals[i] = slices.DeleteFunc(commands, func(c string) bool {
			return strings.Contains(c, "user:create") || strings.Contains(c, "create-user")
		})
	}
	return terminals
}

func (p *Project) next() [][]string {
	var terminals [][]string
	if p.Back == "nest" {
		terminals = append(terminals, []string{"cd " + p.Name + "/apps/api", "docker compose up -d --wait", "npm run db:deploy", "npm run user:create", "npm run start:dev"})
	}
	if p.Back == "spring" {
		mvnw := "./mvnw"
		if runtime.GOOS == "windows" {
			mvnw = `.\mvnw.cmd`
		}
		terminals = append(terminals, []string{"cd " + p.Name + "/apps/api", mvnw + " -q spring-boot:run -P create-user", mvnw + " spring-boot:run"})
	}
	if p.Back == "fastapi" {
		terminals = append(terminals, []string{"cd " + p.Name + "/apps/api", "docker compose up -d --wait", "uv run alembic upgrade head", "uv run create-user", "uv run fastapi dev --port 3001"})
	}
	if p.Front != "none" {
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
	if p.Front != "none" {
		b.WriteString("| `apps/web` | Front em " + map[string]string{"next": "Next.js", "vue": "Vue", "angular": "Angular"}[p.Front] + " | http://localhost:3000 |\n")
	}
	if p.Back == "nest" {
		b.WriteString("| `apps/api` | API em NestJS, com Prisma e PostgreSQL | http://localhost:3001 |\n")
	}
	if p.Back == "spring" {
		b.WriteString("| `apps/api` | API em Spring Boot, com JPA e PostgreSQL | http://localhost:3001 |\n")
	}
	if p.Back == "fastapi" {
		b.WriteString("| `apps/api` | API em FastAPI, com SQLAlchemy e PostgreSQL | http://localhost:3001 |\n")
	}
	b.WriteString("\n## Rodar\n\n")
	if p.Back == "nest" {
		b.WriteString("Precisa do Node.js " + p.nodeNeeded() + " e do Docker. Na primeira vez depois de clonar, rode `npm install` em cada pasta e copie `apps/api/.env.example` para `apps/api/.env`.\n\nAPI:\n\n```sh\ncd apps/api\ndocker compose up -d --wait   # banco\nnpm run db:deploy             # cria as tabelas\nnpm run user:create           # só na primeira vez: cria o administrador # dp:auth\nnpm run start:dev\n```\n\n")
	} else if p.Back == "spring" {
		b.WriteString("Precisa do Java 21 ou mais novo e do Docker. " + p.frontNeeds())
		b.WriteString("O banco sobe sozinho, e as tabelas são criadas quando a API inicia.\n\nAPI:\n\n```sh\ncd apps/api\n./mvnw -q spring-boot:run -P create-user   # só na primeira vez: cria o administrador # dp:auth\n./mvnw spring-boot:run\n```\n\nNo Windows, use `.\\mvnw.cmd` no lugar de `./mvnw`.\n\n")
	} else if p.Back == "fastapi" {
		b.WriteString("Precisa do [uv](https://docs.astral.sh/uv) e do Docker. O uv instala o Python sozinho. " + p.frontNeeds() + "Depois de clonar, copie também `apps/api/.env.example` para `apps/api/.env`.\n\nAPI:\n\n```sh\ncd apps/api\ndocker compose up -d --wait      # banco\nuv run alembic upgrade head      # cria as tabelas\nuv run create-user               # só na primeira vez: cria o administrador # dp:auth\nuv run fastapi dev --port 3001   # documentação em http://localhost:3001/docs\n```\n\n")
	} else {
		b.WriteString("Precisa do Node.js " + p.nodeNeeded() + ". Na primeira vez depois de clonar, rode `npm install` em `apps/web`. A API é esperada em `API_URL`.\n\n")
	}
	if p.Front != "none" {
		b.WriteString("Front:\n\n```sh\ncd apps/web\nnpm run dev\n```\n\n")
	}
	b.WriteString("## Testar\n\n```sh\n")
	if p.Back == "nest" {
		b.WriteString("cd apps/api && npm run test:e2e   # usa um banco descartável no Docker\n")
	}
	if p.Back == "spring" {
		b.WriteString("cd apps/api && ./mvnw verify   # usa um banco descartável no Docker\n")
	}
	if p.Back == "fastapi" {
		b.WriteString("cd apps/api && uv run pytest   # usa um banco descartável no Docker\n")
	}
	if p.Front != "none" {
		b.WriteString("cd apps/web && npm test\n")
	}
	b.WriteString("```\n")
	if p.Back == "nest" {
		b.WriteString("\n## Mudar o banco\n\nEdite `apps/api/prisma/schema.prisma` e rode:\n\n```sh\nnpm run db:migrate -- --name o_que_mudou\n```\n")
		b.WriteString(p.usersGuide("npm run user:create", "apps/api/src/modules/auth/permissions.ts"))
		b.WriteString("- Use HTTPS e rode a API com `NODE_ENV=production`: assim o cookie da sessão só trafega por HTTPS. <!-- dp:auth -->\n<!-- dp:no-auth| - Use HTTPS e rode a API com `NODE_ENV=production`. -->\n" + p.publishFront())
	}
	if p.Back == "spring" {
		b.WriteString("\n## Mudar o banco\n\nCrie em `apps/api/src/main/resources/db/migration` um arquivo com o próximo número, como `V" + map[bool]string{true: "3", false: "2"}[p.Auth] + "__o_que_mudou.sql`, e ajuste a entidade. A API aplica o arquivo quando inicia. Nunca mude um que já foi aplicado.\n")
		b.WriteString(p.usersGuide("./mvnw -q spring-boot:run -P create-user", "apps/api/src/main/java/com/"+javaPackage(p.Name)+"/auth/Role.java"))
		b.WriteString("- `./mvnw package` gera `target/api-0.0.1-SNAPSHOT.jar`, que roda com `java -jar`. Ele precisa de `DATABASE_URL` (como `jdbc:postgresql://servidor:5432/banco`), `DATABASE_USER` e `DATABASE_PASSWORD`.\n- Para criar o primeiro usuário no servidor: `java -jar api.jar --spring.profiles.active=create-user`. <!-- dp:auth -->\n- Use HTTPS: fora do desenvolvimento, o cookie da sessão só trafega por ele. <!-- dp:auth -->\n<!-- dp:no-auth| - Use HTTPS. -->\n" + p.publishFront())
	}
	if p.Back == "fastapi" {
		b.WriteString("\n## Mudar o banco\n\nEdite o `models.py` do módulo e rode, em `apps/api`:\n\n```sh\nuv run alembic revision --autogenerate -m \"o que mudou\"\nuv run alembic upgrade head\n```\n\nLeia o arquivo criado em `migrations/versions` antes de aplicar. Um módulo novo precisa ser importado em `migrations/env.py`.\n")
		b.WriteString(p.usersGuide("uv run create-user", "apps/api/src/app/auth/permissions.py"))
		b.WriteString("- Instale com `uv sync --no-dev` e rode com `uv run --no-dev fastapi run --port 3001`. A API precisa de `DATABASE_URL`, como `postgresql+psycopg://usuario:senha@servidor:5432/banco`.\n- Use HTTPS e não defina `DEVELOPMENT`: sem ela, o cookie da sessão só trafega por HTTPS e a página `/docs` não existe. <!-- dp:auth -->\n<!-- dp:no-auth| - Use HTTPS e não defina `DEVELOPMENT`: sem ela, a página `/docs` não existe. -->\n- A cada versão nova, rode `uv run --no-dev alembic upgrade head` antes de iniciar a API.\n" + p.publishFront())
	}
	return p.withAuth(b.String())
}

// frontNeeds is what the front asks for when the API does not use Node.js.
func (p *Project) frontNeeds() string {
	if p.Front == "none" {
		return ""
	}
	return "O front precisa do Node.js " + p.nodeNeeded() + " e, na primeira vez depois de clonar, de um `npm install` em `apps/web`. "
}

// publishFront says how the browser reaches the front and the API in production.
func (p *Project) publishFront() string {
	if p.Front == "next" || p.Front == "none" {
		return "- Só o front precisa ficar aberto para a internet. Ele repassa `/api` para a API, no endereço de `API_URL`.\n"
	}
	dist, files := "dist", "/assets/"
	if p.Front == "angular" {
		// The name of each of these files changes with its content.
		dist, files = "dist/web/browser", `~ \.(js|css|woff2)$`
	}
	return "- `npm run build`, em `apps/web`, gera a pasta `" + dist + "`. O servidor que a entrega precisa repassar `/api` para a API e abrir o `index.html` nos endereços que não são arquivos. No nginx:\n\n  ```nginx\n  root /caminho/de/" + dist + ";\n  location ^~ /api/ { proxy_pass http://localhost:3001; }\n  location " + files + " { expires 1y; }\n  location / { try_files $uri /index.html; add_header Cache-Control no-cache; }\n  ```\n"
}

// usersGuide ends at the start of the section about production.
func (p *Project) usersGuide(command, permissions string) string {
	if !p.Auth {
		return "\n## Colocar no ar\n\n- **A API não tem login: quem chega nela lê e altera tudo.** Crie o login antes de colocar na internet, ou deixe o acesso só na sua rede.\n"
	}
	return "\n## Usuários\n\n`" + command + "`, em `apps/api`, pergunta nome, e-mail, papel e senha. Os papéis são:\n\n| Papel | O que pode |\n| --- | --- |\n| `admin` | Tudo |\n| `operator` | Ver e alterar produtos |\n| `viewer` | Só ver |\n\nO que cada papel pode fica em `" + permissions + "`. Depois de 5 senhas erradas, o e-mail espera 15 minutos.\n\n## Colocar no ar\n\n"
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
- ` + "`src/components/kit`" + ` has the pieces of every screen: ` + "`DataTable`" + ` and ` + "`ListToolbar`" + `, ` + "`RecordForm`" + `, ` + "`ConfirmDelete`" + `, ` + "`AppShell`" + ` and the loading, empty and error states. Use them before writing another one.
- Server Components read with ` + "`apiGet`" + `. The browser reads with ` + "`getJson`" + ` and sends with ` + "`send`" + `, to ` + "`/api/...`" + ` on its own origin.
- Lists: nuqs keeps page, size, search and filters in the URL, and React Query keeps what came from the API. The server loads the first page (` + "`product-list.tsx`" + `) and the browser the next ones (` + "`product-table.tsx`" + `). Each module has its queries in one file, such as ` + "`product-queries.ts`" + `, and invalidates them after a change.
- Pages that need a login go in ` + "`src/app/(app)`" + `. Hide what the user cannot do with ` + "`can('permission')`" + `. The API refuses it anyway. <!-- dp:auth -->
<!-- dp:no-auth| - Every page goes in ` + "`src/app/(app)`" + `, which has the menu. There is no login. -->
- Check: ` + "`npm run lint && npm test && npm run build`" + `

`)
	}
	if p.Front == "vue" {
		b.WriteString(`## apps/web: Vue

- One folder per domain in ` + "`src/modules`" + `, with its pages and its ` + "`routes.ts`" + `, which ` + "`src/router/index.ts`" + ` includes. What two or more domains use goes to ` + "`src/shared`" + `. ` + "`src/components/ui`" + ` comes from shadcn-vue.
- ` + "`src/components/kit`" + ` has the pieces of every screen: ` + "`DataTable`" + ` and ` + "`ListToolbar`" + `, ` + "`RecordForm`" + ` with ` + "`FormField`" + ` and ` + "`SelectField`" + `, ` + "`ConfirmDelete`" + `, ` + "`AppShell`" + ` and the loading, empty and error states. Use them before writing another one.
- Read with ` + "`getJson`" + ` inside a query of TanStack Query, and send with ` + "`send`" + `, to ` + "`/api/...`" + ` on its own origin. Each module has its queries in one file, such as ` + "`product-queries.ts`" + `, and invalidates them after a change.
- Lists keep page, size, search and filters in the URL, with ` + "`useListQuery`" + `.
- Every page needs a login, unless its route has ` + "`meta: { public: true }`" + `. ` + "`meta: { permission: 'products:write' }`" + ` hides a page, and ` + "`can('products:write')`" + ` hides a part of it. The API refuses it anyway. <!-- dp:auth -->
<!-- dp:no-auth| - There is no login: every page and every route of the API is open. -->
- ` + "`<script setup lang=\"ts\">`" + ` and the Composition API. Tests are ` + "`*.spec.ts`" + `, next to what they test.
- Check: ` + "`npm run lint && npm test && npm run build`" + `

`)
	}
	if p.Front == "angular" {
		b.WriteString(`## apps/web: Angular

- One folder per domain in ` + "`src/app/modules`" + `, with its pages and its routes (` + "`product.routes.ts`" + `), which ` + "`src/app/app.routes.ts`" + ` includes. What two or more domains use goes to ` + "`src/app/shared`" + `. ` + "`libs/ui`" + ` comes from spartan, and is imported from ` + "`@spartan-ng/helm/<component>`" + `.
- ` + "`src/app/components/kit`" + ` has the pieces of every screen: ` + "`DataTable`" + ` and ` + "`ListToolbar`" + `, ` + "`RecordForm`" + ` with ` + "`TextField`" + ` and ` + "`SelectField`" + `, ` + "`ConfirmDelete`" + `, ` + "`AppShell`" + ` and the loading, empty and error states. Use them before writing another one.
- Read with ` + "`Api.get`" + ` inside a query of TanStack Query, and send with ` + "`Api.send`" + `, to ` + "`/api/...`" + ` on its own origin. Each module has its queries in one service, such as ` + "`products.ts`" + `, and invalidates them after a change.
- Lists keep page, size, search and filters in the URL, with ` + "`injectListQuery`" + `.
- Forms are Signal Forms validated with Zod: ` + "`zodForm(model, schema)`" + `.
- The routes inside ` + "`AppLayout`" + ` need a login. ` + "`canMatch: [allow('products:write')]`" + ` hides a page, and ` + "`can('products:write')`" + `, of ` + "`CurrentUser`" + `, hides a part of it. The API refuses it anyway. <!-- dp:auth -->
<!-- dp:no-auth| - There is no login: every page and every route of the API is open. -->
- Standalone components with the template in the same file, signals, ` + "`inject()`" + `, ` + "`input()`" + `, ` + "`@if`" + ` and ` + "`@for`" + `. Without NgModules, and RxJS only where Angular asks for it. Tests are ` + "`*.spec.ts`" + `, next to what they test, and replace a service with ` + "`provide`" + `, because ` + "`vi.mock`" + ` does not reach the files of the app.
- Import Zod as ` + "`import * as z from 'zod'`" + `. With ` + "`{ z }`" + `, the build takes the whole library.
- Check: ` + "`npm run lint && npm test && npm run build`" + `

`)
	}
	if p.Back == "nest" {
		b.WriteString(`## apps/api: NestJS, Prisma and PostgreSQL

- One folder per domain in ` + "`src/modules`" + `. What two or more domains use goes to ` + "`src/shared`" + `.
- Everything is under ` + "`/api`" + `, except ` + "`/health`" + `. Errors are ` + "`application/problem+json`" + `, and invalid data is 422 with ` + "`errors: [{ field, message }]`" + `. Lists answer ` + "`{ items, page, pageSize, total }`" + `. Money is text, such as ` + "`\"10.50\"`" + `.
- Prisma 7. Ignore the notices about version 8.
- Every route declares who may use it: ` + "`@Allow('products:read')`" + `, ` + "`@SignedIn()`" + ` or ` + "`@Public()`" + `. One that declares nothing answers 403. Permissions and roles are in ` + "`src/modules/auth/permissions.ts`" + `. <!-- dp:auth -->
- The user of the request comes from ` + "`@CurrentUser()`" + `, never from the body or the URL. <!-- dp:auth -->
<!-- dp:no-auth| - There is no login: every route is open. When the user asks for one, start from the backend, and a new route must be closed until it says who may use it. -->
- Check: ` + "`npm run lint && npm run build && npm run test:e2e`" + ` (the tests need Docker)

`)
	}
	if p.Back == "spring" {
		b.WriteString(`## apps/api: Spring Boot, JPA and PostgreSQL

- One package per domain in ` + "`com." + javaPackage(p.Name) + "`" + `. What two or more domains use goes to ` + "`shared`" + `. Classes are package-private unless another domain needs them.
- Everything is under ` + "`/api`" + `, except ` + "`/health`" + `. Errors are ` + "`application/problem+json`" + `, and invalid data is 422 with ` + "`errors: [{ field, message }]`" + `. Lists answer ` + "`{ items, page, pageSize, total }`" + `. Money is text, such as ` + "`\"10.50\"`" + `.
- To answer an error, throw ` + "`ResponseStatusException`" + ` with the message that the user reads.
- Every route declares who may use it: ` + "`@PreAuthorize(\"hasAuthority('products:read')\")`" + ` or ` + "`isAuthenticated()`" + `. The API does not start if one forgets. Permissions and roles are in ` + "`auth/Role.java`" + `, and public addresses in ` + "`auth/SecurityConfiguration.java`" + `. <!-- dp:auth -->
- The user of the request comes from ` + "`@AuthenticationPrincipal CurrentUser user`" + `, never from the body or the URL. <!-- dp:auth -->
<!-- dp:no-auth| - There is no login: every route is open. When the user asks for one, start from the backend, and a new route must be closed until it says who may use it. -->
- Flyway owns the tables: a change is a new file in ` + "`src/main/resources/db/migration`" + `. Never edit one that was applied.
- Check: ` + "`./mvnw verify`" + ` (the tests need Docker)

`)
	}
	if p.Back == "fastapi" {
		b.WriteString(`## apps/api: FastAPI, SQLAlchemy and PostgreSQL

- One package per domain in ` + "`src/app`" + `, with its ` + "`router.py`" + `, ` + "`service.py`" + `, ` + "`schemas.py`" + ` and ` + "`models.py`" + `. Include the router in ` + "`main.py`" + ` and import the models in ` + "`migrations/env.py`" + `. What two or more domains use goes to ` + "`src/app/shared`" + `.
- Everything is under ` + "`/api`" + `, except ` + "`/health`" + `. Errors are ` + "`application/problem+json`" + `, and invalid data is 422 with ` + "`errors: [{ field, message }]`" + `. Lists answer ` + "`{ items, page, pageSize, total }`" + `. Money is text, such as ` + "`\"10.50\"`" + `.
- To answer an error, raise ` + "`HTTPException`" + ` with the message that the user reads.
- Every route declares who may use it: ` + "`dependencies=[allow(\"products:read\")]`" + `, ` + "`[SIGNED_IN]`" + ` or ` + "`[PUBLIC]`" + `. The API does not start if one forgets. Permissions and roles are in ` + "`auth/permissions.py`" + `. <!-- dp:auth -->
- The user of the request comes from ` + "`user: CurrentUser`" + `, never from the body or the URL. <!-- dp:auth -->
<!-- dp:no-auth| - There is no login: every route is open. When the user asks for one, start from the backend, and a new route must be closed until it says who may use it. -->
- Routes use ` + "`def`" + `, not ` + "`async def`" + `. Each request is one transaction, which is undone when the route raises.
- Check: ` + "`uv run ruff check . && uv run ruff format --check . && uv run mypy && uv run pytest`" + ` (the tests need Docker)

`)
	}
	b.WriteString("## Example module\n\n`products` shows how a module is made, from the table to the screen. Copy its structure in new modules. Delete it when the project has its own.\n")
	return p.withAuth(b.String())
}
