package cli

import (
	"fmt"
	"io"
	"os"
	"path/filepath"
	"slices"
	"strings"

	"github.com/spf13/cobra"

	"github.com/daviPeter07/daviPKit/internal/catalog"
	"github.com/daviPeter07/daviPKit/internal/install"
	"github.com/daviPeter07/daviPKit/kit"
)

func newAdd(version string) *cobra.Command {
	var opt install.Options
	var dir string
	var asJSON bool
	cmd := &cobra.Command{
		Use:   "add <tipo> <nome>... [opções]",
		Short: "Adiciona itens do kit ao projeto atual",
		Long: "Adiciona itens do kit ao projeto atual.\n\n" +
			"O nome pode ser um grupo inteiro (general) ou um item só (management/money).\n" +
			"As rules vão para .claude/rules e entram na lista do AGENTS.md.\n" +
			"As skills vão para a pasta de skills de cada agente.",
		Example:               "  dp add rule general\n  dp add rule management/money --dry-run\n  dp add skill new-module --agents claude,codex",
		DisableFlagsInUseLine: true,
		Args: func(_ *cobra.Command, args []string) error {
			if len(args) < 2 {
				return fmt.Errorf("informe o tipo e o nome, como em: dp add rule general")
			}
			return nil
		},
		RunE: func(cmd *cobra.Command, args []string) error {
			typ, err := checkType(args[0])
			if err != nil {
				return err
			}
			if err := checkAgents(&opt.Agents); err != nil {
				return err
			}
			cat, err := catalog.Load(kit.FS)
			if err != nil {
				return err
			}
			var items []catalog.Item
			for _, name := range args[1:] {
				found := cat.Find(typ, name)
				if len(found) == 0 {
					return fmt.Errorf("não encontrei %q, veja os nomes com: dp list", name)
				}
				for _, it := range found {
					if !slices.ContainsFunc(items, func(o catalog.Item) bool { return o.Name == it.Name }) {
						items = append(items, it)
					}
				}
			}
			root, err := projectRoot(dir)
			if err != nil {
				return err
			}
			res, err := install.Add(root, version, cat, items, opt)
			if err != nil {
				return err
			}
			if asJSON {
				return printJSON(cmd.OutOrStdout(), res)
			}
			printResult(cmd.OutOrStdout(), res)
			return nil
		},
	}
	cmd.Flags().BoolVar(&opt.Force, "force", false, "sobrescreve arquivos diferentes dos do kit")
	cmd.Flags().StringSliceVar(&opt.Agents, "agents", nil, "`agentes` que recebem as skills: claude, codex (padrão: os já usados no projeto, ou claude)")
	cmd.Flags().BoolVar(&opt.DryRun, "dry-run", false, "só mostra o que seria feito")
	cmd.Flags().StringVar(&dir, "dir", "", "`pasta` do projeto (padrão: o projeto onde você está)")
	cmd.Flags().BoolVar(&asJSON, "json", false, "responde em JSON")
	return cmd
}

func checkAgents(agents *[]string) error {
	for _, a := range *agents {
		if !slices.Contains(install.AgentNames, a) {
			return fmt.Errorf("o agente %q não existe, use: %s", a, strings.Join(install.AgentNames, ", "))
		}
	}
	slices.Sort(*agents)
	*agents = slices.Compact(*agents)
	return nil
}

func projectRoot(dir string) (string, error) {
	root, err := folder(dir)
	if err != nil || dir != "" {
		return root, err
	}
	return install.FindRoot(root), nil
}

// folder returns the absolute path of dir, or of the current folder.
func folder(dir string) (string, error) {
	dir, err := filepath.Abs(dir)
	if err != nil {
		return "", err
	}
	if info, err := os.Stat(dir); err != nil || !info.IsDir() {
		return "", fmt.Errorf("a pasta %s não existe", dir)
	}
	return dir, nil
}

func printResult(w io.Writer, res install.Result) {
	labels := map[install.Action]string{
		install.Created: "criado", install.Updated: "atualizado",
		install.Unchanged: "já estava igual", install.Skipped: "mantido, diferente do kit",
	}
	fmt.Fprintf(w, "Projeto: %s\n\n", res.Root)
	skipped := false
	for _, f := range res.Files {
		fmt.Fprintf(w, "  %s (%s)\n", f.Path, labels[f.Action])
		skipped = skipped || f.Action == install.Skipped
	}
	if skipped {
		fmt.Fprintln(w, "\nPara trocar os arquivos mantidos pela versão do kit, use --force.")
	}
	if res.DryRun {
		fmt.Fprintln(w, "\nNada foi gravado, porque você usou --dry-run.")
	}
}
