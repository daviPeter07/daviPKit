# Como contribuir

Toda ajuda vale: relatar um erro, sugerir uma ideia, melhorar um texto ou mandar código. Seja gentil com as outras pessoas, e pronto.

Para mudanças grandes, como uma stack nova, abra antes uma [issue](https://github.com/daviPeter07/daviPKit/issues/new/choose). Assim combinamos o caminho antes de você gastar tempo.

## Preparar

Precisa do Go, na versão do `go.mod`. O resto depende da stack que você vai mexer.

```sh
git clone https://github.com/SEU-USUARIO/daviPKit
cd daviPKit
go test ./...
go run ./cmd/dp list
```

Para ver sua mudança em um projeto de verdade:

```sh
go run ./cmd/dp new teste --dir /tmp
```

## Onde fica cada coisa

| Pasta | O que tem |
| --- | --- |
| `kit/rules` e `kit/skills` | Textos para os agentes de IA, em inglês |
| `kit/components` | As peças de tela de cada front. O `SPEC.md` diz como todas se comportam |
| `kit/architectures` | Os arquivos que o `dp new` coloca em cada projeto |
| `internal` e `cmd` | O código da CLI, em Go |
| `test/contract` | O que as três APIs precisam responder igual |

Quase tudo se muda em `kit/`, sem mexer em Go.

## Regras do kit

- **Uma peça muda nos três fronts.** Se a tabela ganha um recurso no Next.js, ganha também no Vue e no Angular, e o `SPEC.md` é atualizado.
- **As três APIs seguem o mesmo contrato.** Uma rota ou resposta nova entra nas três e nos testes de `test/contract`.
- **Código e comentários em inglês.** O que a pessoa lê na tela e as mensagens do `dp` são em português.
- **Login é opcional.** O que só existe com ele tem uma marca em comentário, e o `dp` tira a marca ou a linha:

  ```ts
  import { Allow } from './permissions'; // dp:auth
  // dp:auth {
  // várias linhas
  // dp:auth }
  // dp:no-auth| o que fica no lugar quando não há login
  ```

  Arquivos inteiros do login ficam em pastas `auth` ou na lista de `internal/project/auth.go`.

## Mandar a mudança

1. Faça um fork e crie uma branch.
2. Mude uma coisa por pull request. Os pequenos são revisados mais rápido.
3. Escreva os commits em inglês, no formato [Conventional Commits](https://www.conventionalcommits.org/pt-br), como `fix: keep the search when the page changes`.
4. Rode `go test ./...`.
5. Abra o pull request e conte o que testou. Se mudou uma tela, mande uma imagem.

O CI cria projetos de verdade só das stacks que você mexeu. Mudança só de texto leva segundos.
