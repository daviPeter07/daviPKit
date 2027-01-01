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
			"As skills vão para a pasta de skills de cada agente.\n" +
			"Os componentes vão para components/kit, dentro do front do projeto.",
		Example:               "  dp add rule general\n  dp add rule management/money --dry-run\n  dp add skill new-module --agents claude,codex\n  dp add component data-table",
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
			root, err := projectRoot(dir)
			if err != nil {
				return err
			}
			var front install.Front
			if typ == "component" {
				if front, err = install.FindFront(root); err != nil {
					return err
				}
				if len(cat.Find(typ, front.Name)) == 0 {
					return fmt.Errorf("o kit ainda não tem componentes para %s", front.Name)
				}
				opt.Components = front.Components()
			}
			var items []catalog.Item
			for _, name := range args[1:] {
				found := cat.Find(typ, name)
				if typ == "component" {
					// The same piece exists for more than one front.
					found = slices.DeleteFunc(found, func(it catalog.Item) bool { return it.Group != front.Name })
				}
				if len(found) == 0 {
					return fmt.Errorf("não encontrei %q, veja os nomes com: dp list", name)
				}
				for _, it := range found {
					if !slices.ContainsFunc(items, func(o catalog.Item) bool { return o.Name == it.Name }) {
						items = append(items, it)
					}
				}
			}
			items = cat.WithNeeds(items)
			res, err := install.Add(root, version, cat, items, opt)
			if err != nil {
				return err
			}
			next, notes := []string{}, []string{}
			if typ == "component" {
				next = missing(root, front, items)
				for _, it := range items {
					if it.Note != "" {
						notes = append(notes, it.Note)
					}
				}
			}
			if asJSON {
				return printJSON(cmd.OutOrStdout(), struct {
					install.Result
					Next  []string `json:"next"`  // commands still to run
					Notes []string `json:"notes"` // what has to be done by hand
				}{res, next, notes})
			}
			printResult(cmd.OutOrStdout(), res)
			if len(next) > 0 {
				fmt.Fprintln(cmd.OutOrStdout(), "\nFalta instalar o que eles usam:")
				for _, c := range next {
					fmt.Fprintln(cmd.OutOrStdout(), "  "+c)
				}
			}
			for _, n := range notes {
				fmt.Fprintln(cmd.OutOrStdout(), "\nAtenção: "+n)
			}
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

// shadcn is the tool that installs the components of the base in each front.
var shadcn = map[string]string{"next": "shadcn@4", "vue": "shadcn-vue@2"}

// missing returns the commands that install what the components use and the app
// does not have. dp does not run them: they download code from elsewhere.
func missing(root string, front install.Front, items []catalog.Item) []string {
	var base, packages []string
	for _, it := range items {
		base = append(base, it.Shadcn...)
		packages = append(packages, it.NPM...)
	}
	var commands []string
	if front.Dir != "." {
		commands = append(commands, "cd "+front.Dir)
	}
	slices.Sort(base)
	if base = front.MissingBase(root, slices.Compact(base)); len(base) > 0 {
		commands = append(commands, "npx "+shadcn[front.Name]+" add "+strings.Join(base, " "))
	}
	slices.Sort(packages)
	if packages = front.MissingPackages(slices.Compact(packages)); len(packages) > 0 {
		commands = append(commands, "npm install "+strings.Join(packages, " "))
	}
	if len(commands) == 1 && front.Dir != "." {
		return []string{}
	}
	return commands
}
