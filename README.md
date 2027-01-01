# daviPKit

Meu kit para começar e evoluir projetos. Com o executável `dp`, você leva rules, skills, componentes e bases de backend para qualquer projeto, prontos para usar com agentes de IA.

> Em construção: por enquanto funcionam `dp list` e `dp add`, com as rules e as skills.

## Instalar

É só um executável. Não precisa instalar Go nem mais nada.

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

## Usar

Dentro do projeto:

```sh
dp list                        # mostra tudo o que o kit tem
dp add rule general            # adiciona todas as rules gerais
dp add rule management/money   # adiciona uma rule só
dp add skill new-module        # adiciona uma skill
```

**Rules** são normas que o agente segue sempre. Vão para `.claude/rules` e entram na lista do `AGENTS.md`.

**Skills** são tarefas que o agente executa quando você pede, como "cria o módulo de clientes". Por padrão vão só para o Claude Code. Para incluir o Codex, use `--agents claude,codex` uma vez, e o projeto guarda a escolha.

Se um arquivo do projeto estiver diferente do kit, ele é mantido. Use `--force` para trocar e `--dry-run` para só ver o que seria feito.

## O que tem no kit

| Parte | Conteúdo | Situação |
| --- | --- | --- |
| Rules | Gerais e de sistemas de gestão | Pronto |
| Skills | `start-frontend`, `start-backend`, `start-database` e `new-module` | Pronto |
| `dp new` | Projeto completo com login e PostgreSQL | A fazer |
| Componentes | Next.js, Vue e Angular | A fazer |

As skills atendem Next.js, Vue e Angular no front, e NestJS, Spring Boot e FastAPI no back.

## Contribuir

1. Faça um fork e crie uma branch.
2. Mude o que quiser. O conteúdo do kit fica em `kit/` e não exige mexer no código Go.
3. Rode `go test ./...` e teste com `go run ./cmd/dp list`. Aqui sim precisa do Go.
4. Abra um pull request.

## Licença

[MIT](LICENSE)
