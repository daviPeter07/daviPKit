// Package cli defines the dp commands.
package cli

import (
	"encoding/json"
	"fmt"
	"io"
	"strings"

	"github.com/spf13/cobra"

	"github.com/daviPeter07/daviPKit/internal/project"
)

const usage = `Uso:
  {{.UseLine}}{{if .HasAvailableSubCommands}} <comando>

Comandos:{{range .Commands}}{{if .IsAvailableCommand}}
  {{rpad .Name .NamePadding}} {{.Short}}{{end}}{{end}}{{end}}{{if .HasExample}}

Exemplos:
{{.Example}}{{end}}{{if .HasAvailableLocalFlags}}

Opções:
{{.LocalFlags.FlagUsages | trimTrailingWhitespaces}}{{end}}{{if .HasAvailableSubCommands}}

Para saber mais sobre um comando: {{.CommandPath}} <comando> --help{{end}}
`

// New returns the dp command. Errors are returned, not printed.
func New(version string) *cobra.Command {
	// On Windows, shown when someone double-clicks the executable.
	cobra.MousetrapHelpText = "O dp é usado pelo terminal.\n\nAbra o PowerShell e rode: dp new\n"

	root := &cobra.Command{
		Use:   "dp",
		Short: "Cria projetos e leva rules e skills para eles",
		Long:  "dp cria projetos e leva as rules e skills do daviPKit para eles, prontas para agentes de IA.",
		Example: "  dp new\n" +
			"  dp list\n" +
			"  dp add rule general\n" +
			"  dp add skill new-module",
		Version:               version,
		SilenceErrors:         true,
		SilenceUsage:          true,
		DisableFlagsInUseLine: true,
		CompletionOptions:     cobra.CompletionOptions{DisableDefaultCmd: true},
		Args: func(cmd *cobra.Command, args []string) error {
			if len(args) > 0 {
				return fmt.Errorf("o comando %q não existe, veja os comandos com: dp --help", args[0])
			}
			return nil
		},
		RunE: func(cmd *cobra.Command, _ []string) error { return cmd.Help() },
	}
	root.SetUsageTemplate(usage)
	root.SetVersionTemplate("dp {{.Version}}\n")
	root.SetHelpCommand(&cobra.Command{Hidden: true})
	root.SetFlagErrorFunc(func(cmd *cobra.Command, err error) error {
		return fmt.Errorf("opção inválida (%w), veja as opções com: %s --help", err, cmd.CommandPath())
	})
	root.AddCommand(newNew(version, project.Exec), newAdd(version), newList())

	root.Flags().BoolP("version", "v", false, "mostra a versão")
	for _, cmd := range append(root.Commands(), root) {
		cmd.Flags().BoolP("help", "h", false, "mostra esta ajuda")
	}
	return root
}

func printJSON(w io.Writer, v any) error {
	enc := json.NewEncoder(w)
	enc.SetIndent("", "  ")
	enc.SetEscapeHTML(false)
	return enc.Encode(v)
}

// types are the kinds of item that the kit has today.
var types = []string{"rule", "skill", "component"}

func checkType(typ string) (string, error) {
	for _, t := range types {
		if typ == t || typ == t+"s" {
			return t, nil
		}
	}
	return "", fmt.Errorf("o tipo %q não existe, use: %s", typ, strings.Join(types, ", "))
}
