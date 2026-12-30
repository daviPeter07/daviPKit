# daviPKit

Meu kit para começar e evoluir projetos. Com o executável `dp`, você leva rules, skills, componentes e bases de backend para qualquer projeto, prontos para usar com agentes de IA.

> Em construção: por enquanto funcionam `dp list` e `dp add`, com as rules.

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
```

As rules vão para `.claude/rules` e entram na lista do `AGENTS.md`, então funcionam no Claude Code e no Codex.

Se um arquivo do projeto estiver diferente do kit, ele é mantido. Use `--force` para trocar e `--dry-run` para só ver o que seria feito.

## O que tem no kit

| Parte | Conteúdo | Situação |
| --- | --- | --- |
| Rules | Gerais e de sistemas de gestão | Pronto |
| Skills | Início de projeto e módulo novo | A fazer |
| Front | Next.js, Vue e Angular | A fazer |
| Backend | NestJS, Spring Boot e FastAPI | A fazer |
| `dp new` | Projeto completo com login e PostgreSQL | A fazer |

## Contribuir

1. Faça um fork e crie uma branch.
2. Mude o que quiser. O conteúdo do kit fica em `kit/` e não exige mexer no código Go.
3. Rode `go test ./...` e teste com `go run ./cmd/dp list`. Aqui sim precisa do Go.
4. Abra um pull request.

## Licença

[MIT](LICENSE)
