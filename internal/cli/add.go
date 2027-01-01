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
				if err := install.ConfigureSpartan(front, &res); err != nil {
					return err
				}
				next = missing(root, front, items)
				for _, it := range items {
					if it.Note != "" {
						notes = append(notes, it.Note)
					}
				}
				// Angular builds every test together: one that does not build stops them all.
				if front.Name == "angular" && len(front.MissingPackages([]string{"@testing-library/dom", "@testing-library/jest-dom"})) > 0 {
					notes = append(notes, "Os testes do kit (*.spec.ts) usam @testing-library/dom e @testing-library/jest-dom, com import '@testing-library/jest-dom/vitest' em um arquivo de setupFiles do angular.json. Sem isso, apague esses testes, porque eles impedem os outros de rodar.")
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

// baseCommands installs the components of the base, which each front has in its own tool.
func baseCommands(front install.Front, names []string) []string {
	switch front.Name {
	case "next":
		return []string{"npx shadcn@4 add " + strings.Join(names, " ")}
	case "vue":
		return []string{"npx shadcn-vue@2 add " + strings.Join(names, " ")}
	}
	var commands []string
	if len(front.MissingPackages([]string{"@spartan-ng/cli"})) > 0 {
		commands = append(commands, "npm install -D @spartan-ng/cli@1")
	}
	if len(front.MissingPackages([]string{"@spartan-ng/brain"})) > 0 {
		commands = append(commands, "npx ng g @spartan-ng/cli:init --theme=neutral --defaults")
	}
	for _, n := range names { // it takes one at a time
		commands = append(commands, "npx ng g @spartan-ng/cli:ui "+n+" --defaults")
	}
	return commands
}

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
		commands = append(commands, baseCommands(front, base)...)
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
