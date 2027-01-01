# daviPKit

Meu kit para começar e evoluir projetos. Com o executável `dp`, você leva rules, skills, componentes e bases de backend para qualquer projeto, prontos para usar com agentes de IA.

## Instalar

É só um executável. Não precisa instalar Go.

1. Baixe o arquivo do seu sistema em [Releases](https://github.com/daviPeter07/daviPKit/releases/latest):

   | Sistema | Arquivo |
   | --- | --- |
   | Windows | `dp-windows-amd64.zip` |
   | Linux | `dp-linux-amd64.tar.gz` |
   | macOS (Apple Silicon) | `dp-darwin-arm64.tar.gz` |

2. Extraia e coloque o executável em uma pasta do PATH.

   Windows, no PowerShell, dentro da pasta extraída:

   ```powershell
   mkdir -Force $HOME\bin
   Move-Item dp.exe $HOME\bin
   [Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path", "User") + ";$HOME\bin", "User")
   ```

   Linux e macOS:

   ```sh
   sudo mv dp /usr/local/bin/
   ```

3. Abra um terminal novo e confira com `dp --version`.

## Criar um projeto

```sh
dp new
```

Ele pergunta o nome, o tipo, o front, o backend, se você quer login e os agentes que você usa. Em poucos minutos entrega o projeto com banco, um módulo de exemplo da tabela à tela, testes, rules e skills.

Login é opcional. O `dp` pergunta `Adicionar login? (y/N)`, e o padrão é não. Com ele, o projeto vem também com usuários, papéis de acesso e rotas protegidas. Sem ele, a API fica aberta para quem chegar nela.

Para pular as perguntas, como em scripts e agentes:

```sh
dp new estoque-facil --type management --front next --back nest --auth --agents claude,codex --yes
```

Sem `--auth`, o projeto vem sem login.

Precisa do Git, do Node.js 22.18 ou mais novo e do Docker, que roda o banco. Com `--front angular`, o Node.js precisa ser o 22.22.3, o 24.15 ou um mais novo. Com `--back spring`, também do Java 21 ou mais novo. Com `--back fastapi`, do [uv](https://docs.astral.sh/uv), que instala o Python.

## Usar em um projeto que já existe

Dentro do projeto:

```sh
dp list                        # mostra tudo o que o kit tem
dp add rule general            # adiciona todas as rules gerais
dp add rule management/money   # adiciona uma rule só
dp add skill new-module        # adiciona uma skill
dp add component data-table    # adiciona um componente de tela
```

**Rules** são normas que o agente segue sempre. Vão para `.claude/rules` e entram na lista do `AGENTS.md`.

**Skills** são tarefas que o agente executa quando você pede, como "cria o módulo de clientes". Por padrão vão só para o Claude Code. Para incluir o Codex, use `--agents claude,codex` uma vez, e o projeto guarda a escolha.

**Componentes** são as peças das telas de gestão, feitas sobre o shadcn do seu front (no Angular, o spartan). Vão para `components/kit`, dentro do front, e passam a ser seus. No fim, o `dp` mostra o que falta instalar para eles funcionarem.

Se um arquivo do projeto estiver diferente do kit, ele é mantido. Use `--force` para trocar e `--dry-run` para só ver o que seria feito.

## O que tem no kit

| Parte | Conteúdo |
| --- | --- |
| Rules | Gerais e de sistemas de gestão |
| Skills | `start-frontend`, `start-backend`, `start-database` e `new-module` |
| `dp new` | Next.js, Vue ou Angular, com NestJS, Spring Boot ou FastAPI e PostgreSQL. Login opcional |
| Componentes | Next.js, Vue e Angular: menu lateral, tabela com filtros, formulário, confirmação de exclusão e estados de carregando, vazio e erro |

As skills atendem Next.js, Vue e Angular no front, e NestJS, Spring Boot e FastAPI no back.

## Contribuir

1. Faça um fork e crie uma branch.
2. Mude o que quiser. O conteúdo do kit fica em `kit/`, e quase nunca é preciso mexer no código Go.
3. Rode `go test ./...` e teste com `go run ./cmd/dp list`. Aqui sim precisa do Go.
4. Abra um pull request.

## Licença

[MIT](LICENSE)
