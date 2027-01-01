package cli

import (
	"errors"
	"fmt"
	"io"
	"os"
	"slices"
	"strings"
	"time"

	"charm.land/huh/v2"
	"github.com/spf13/cobra"
	"golang.org/x/term"

	"github.com/daviPeter07/daviPKit/internal/catalog"
	"github.com/daviPeter07/daviPKit/internal/install"
	"github.com/daviPeter07/daviPKit/internal/project"
	"github.com/daviPeter07/daviPKit/kit"
)

// labels are how each choice appears in the questions.
var labels = map[string]string{
	"management": "Sistema de gestão", "general": "Geral",
	"next": "Next.js", "vue": "Vue", "angular": "Angular", "nest": "NestJS com PostgreSQL", "spring": "Spring Boot com PostgreSQL", "fastapi": "FastAPI com PostgreSQL", "none": "Nenhum por enquanto",
	"claude": "Claude Code", "codex": "Codex",
}

func newNew(version string, run project.Runner) *cobra.Command {
	var opt project.Options
	var dir string
	var yes, dryRun, asJSON bool
	cmd := &cobra.Command{
		Use:   "new [nome] [opções]",
		Short: "Cria um projeto",
		Long: "Cria um projeto com front, backend, banco, rules e skills.\n\n" +
			"Sem opções, pergunta cada escolha. Com --yes, usa o padrão no que você não informar.",
		Example: "  dp new\n" +
			"  dp new estoque-facil --yes\n" +
			"  dp new estoque-facil --type management --front next --back nest --auth --agents claude,codex --yes",
		DisableFlagsInUseLine: true,
		Args: func(_ *cobra.Command, args []string) error {
			if len(args) > 1 {
				return fmt.Errorf("informe um nome só, sem espaços, como em: dp new estoque-facil")
			}
			return nil
		},
		RunE: func(cmd *cobra.Command, args []string) error {
			if len(args) == 1 {
				opt.Name = args[0]
			}
			for _, c := range []struct {
				flag, value string
				allowed     []string
			}{{"type", opt.Type, project.Types}, {"front", opt.Front, project.Fronts}, {"back", opt.Back, project.Backs}} {
				if c.value != "" && !slices.Contains(c.allowed, c.value) {
					return fmt.Errorf("--%s %s não existe, use: %s", c.flag, c.value, strings.Join(c.allowed, ", "))
				}
			}
			if err := checkAgents(&opt.Agents); err != nil {
				return err
			}
			if opt.Name != "" {
				if err := project.CheckName(opt.Name); err != nil {
					return err
				}
			}

			askAuth := !cmd.Flags().Changed("auth")
			if terminal := term.IsTerminal(int(os.Stdin.Fd())) && !asJSON; !yes && (incomplete(opt) || askAuth && terminal) {
				if !terminal {
					return errors.New("faltam escolhas e não há um terminal para perguntar: informe o nome e use --yes para aceitar o padrão no resto")
				}
				if err := ask(&opt, askAuth); errors.Is(err, huh.ErrUserAborted) {
					return errors.New("cancelado, nada foi criado")
				} else if err != nil {
					return err
				}
			}
			if opt.Name == "" {
				return errors.New("informe o nome do projeto, como em: dp new estoque-facil --yes")
			}
			setDefault(&opt.Type, project.Types)
			setDefault(&opt.Front, project.Fronts)
			setDefault(&opt.Back, project.Backs)
			if len(opt.Agents) == 0 {
				opt.Agents = []string{"claude"}
			}

			cat, err := catalog.Load(kit.FS)
			if err != nil {
				return err
			}
			parent, err := folder(dir)
			if err != nil {
				return err
			}
			p, err := project.New(parent, version, cat, opt, run)
			if err != nil {
				return err
			}
			if dryRun {
				return showPlan(cmd.OutOrStdout(), p, asJSON)
			}
			return create(cmd, p, asJSON)
		},
	}
	cmd.Flags().StringVar(&opt.Type, "type", "", "`tipo` de projeto: "+strings.Join(project.Types, ", "))
	cmd.Flags().StringVar(&opt.Front, "front", "", "`front`: "+strings.Join(project.Fronts, ", "))
	cmd.Flags().StringVar(&opt.Back, "back", "", "`backend`: "+strings.Join(project.Backs, ", "))
	cmd.Flags().BoolVar(&opt.Auth, "auth", false, "adiciona login, papéis de acesso e usuários (padrão: sem login)")
	cmd.Flags().StringSliceVar(&opt.Agents, "agents", nil, "`agentes` que recebem as skills: "+strings.Join(install.AgentNames, ", "))
	cmd.Flags().StringVar(&dir, "dir", "", "`pasta` onde o projeto será criado (padrão: a atual)")
	cmd.Flags().BoolVarP(&yes, "yes", "y", false, "não pergunta, usa o padrão no que faltar")
	cmd.Flags().BoolVar(&dryRun, "dry-run", false, "só mostra o que seria feito")
	cmd.Flags().BoolVar(&asJSON, "json", false, "responde em JSON")
	return cmd
}

func incomplete(opt project.Options) bool {
	return opt.Name == "" || opt.Type == "" || opt.Front == "" || opt.Back == "" || len(opt.Agents) == 0
}

func setDefault(value *string, allowed []string) {
	if *value == "" {
		*value = allowed[0]
	}
}

// ask shows only the questions that the flags did not answer.
func ask(opt *project.Options, askAuth bool) error {
	var fields []huh.Field
	var login *huh.Group
	answer := ""
	if opt.Name == "" {
		fields = append(fields, huh.NewInput().Title("Nome do projeto").Placeholder("estoque-facil").
			Value(&opt.Name).Validate(project.CheckName))
	}
	choose := func(title string, value *string, allowed []string) {
		if *value == "" {
			fields = append(fields, huh.NewSelect[string]().Title(title).Description("As setas escolhem, Enter confirma").Options(choices(allowed)...).Value(value))
		}
	}
	choose("Tipo", &opt.Type, project.Types)
	choose("Front", &opt.Front, project.Fronts)
	choose("Backend", &opt.Back, project.Backs)
	if askAuth {
		login = huh.NewGroup(authField(&answer)).
			WithHideFunc(func() bool { return opt.Front == "none" && opt.Back == "none" })
	}
	afterLogin := len(fields)
	if len(opt.Agents) == 0 {
		opt.Agents = []string{"claude"}
		fields = append(fields, agentsField(&opt.Agents))
	}
	var groups []*huh.Group
	for _, f := range fields {
		groups = append(groups, huh.NewGroup(f))
	}
	if login != nil {
		groups = slices.Insert(groups, afterLogin, login)
	}
	// The built-in help is in English. The descriptions say what is needed.
	err := huh.NewForm(groups...).WithShowHelp(false).Run()
	if askAuth {
		opt.Auth = isYes(answer)
	}
	return err
}

// authField is a question of the terminal: Enter takes the capital letter.
func authField(answer *string) huh.Field {
	return huh.NewInput().Title("Adicionar login? (y/N)").Description("Com usuários e papéis de acesso. Enter responde não").
		CharLimit(3).Value(answer).
		Validate(func(v string) error {
			if v = strings.ToLower(strings.TrimSpace(v)); isYes(v) || v == "" || v == "n" || v == "no" || v == "não" || v == "nao" {
				return nil
			}
			return errors.New("responda y ou n")
		})
}

func isYes(v string) bool {
	return slices.Contains([]string{"y", "yes", "s", "sim"}, strings.ToLower(strings.TrimSpace(v)))
}

func agentsField(value *[]string) huh.Field {
	return huh.NewMultiSelect[string]().Title("Agentes que você usa").Description("Espaço marca ou desmarca, Enter confirma").
		Options(choices(install.AgentNames)...).Value(value).
		// The title, the description and the options. Without it, huh hides the options.
		Height(2 + len(install.AgentNames)).
		Validate(func(v []string) error {
			if len(v) == 0 {
				return errors.New("marque pelo menos um")
			}
			return nil
		})
}

func choices(values []string) []huh.Option[string] {
	var options []huh.Option[string]
	for _, v := range values {
		options = append(options, huh.NewOption(labels[v], v))
	}
	return options
}

func showPlan(w io.Writer, p *project.Project, asJSON bool) error {
	titles := []string{}
	for _, s := range p.Steps() {
		titles = append(titles, s.Title)
	}
	if asJSON {
		return printJSON(w, map[string]any{"root": p.Root, "dryRun": true, "steps": titles})
	}
	fmt.Fprintf(w, "Projeto: %s\n\n", p.Root)
	for _, t := range titles {
		fmt.Fprintln(w, "  "+t)
	}
	fmt.Fprintln(w, "\nNada foi criado, porque você usou --dry-run.")
	return nil
}

func create(cmd *cobra.Command, p *project.Project, asJSON bool) error {
	// Progress goes to stderr, so that --json leaves only JSON in stdout.
	progress := cmd.ErrOrStderr()
	warning, err := p.CheckTools()
	if err != nil {
		return err
	}
	if warning != "" {
		fmt.Fprintf(progress, "Aviso: %s\n\n", warning)
	}
	fmt.Fprintf(progress, "Criando %s. Leva alguns minutos, porque baixa as dependências.\n\n", p.Root)
	for _, s := range p.Steps() {
		fmt.Fprintf(progress, "  %s... ", s.Title)
		start := time.Now()
		if err := s.Run(); err != nil {
			fmt.Fprintln(progress, "falhou")
			return fmt.Errorf("%w\n\nO que já foi criado ficou em %s. Apague a pasta antes de tentar de novo", err, p.Root)
		}
		fmt.Fprintf(progress, "pronto (%ds)\n", int(time.Since(start).Seconds()))
	}

	next := p.Next()
	if asJSON {
		if next == nil {
			next = [][]string{}
		}
		return printJSON(cmd.OutOrStdout(), map[string]any{"root": p.Root, "dryRun": false, "next": next})
	}
	w := cmd.OutOrStdout()
	fmt.Fprintln(w, "\nProjeto criado.")
	for i, commands := range next {
		if i == 0 {
			fmt.Fprintln(w, "\nPara rodar:")
		} else {
			fmt.Fprintln(w, "\nEm outro terminal:")
		}
		for _, c := range commands {
			fmt.Fprintln(w, "  "+c)
		}
	}
	return nil
}
