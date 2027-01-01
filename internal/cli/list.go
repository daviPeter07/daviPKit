package cli

import (
	"fmt"
	"strings"
	"text/tabwriter"

	"github.com/spf13/cobra"

	"github.com/daviPeter07/daviPKit/internal/catalog"
	"github.com/daviPeter07/daviPKit/kit"
)

func newList() *cobra.Command {
	var typ, group string
	var asJSON bool
	cmd := &cobra.Command{
		Use:                   "list [opções]",
		Short:                 "Mostra o que o kit tem",
		Example:               "  dp list\n  dp list --type skill\n  dp list --group management",
		DisableFlagsInUseLine: true,
		Args: func(_ *cobra.Command, args []string) error {
			if len(args) > 0 {
				return fmt.Errorf("dp list não recebe nomes, filtre com --type ou --group")
			}
			return nil
		},
		RunE: func(cmd *cobra.Command, _ []string) error {
			if typ != "" {
				t, err := checkType(typ)
				if err != nil {
					return err
				}
				typ = t
			}
			cat, err := catalog.Load(kit.FS)
			if err != nil {
				return err
			}
			items := []catalog.Item{}
			for _, it := range cat.Items {
				if (typ == "" || it.Type == typ) && (group == "" || strings.EqualFold(it.Group, group)) {
					items = append(items, it)
				}
			}
			if len(items) == 0 {
				return fmt.Errorf("não há nada no grupo %q com esse filtro, veja tudo com: dp list", group)
			}
			if asJSON {
				return printJSON(cmd.OutOrStdout(), map[string]any{"items": items})
			}
			w := tabwriter.NewWriter(cmd.OutOrStdout(), 0, 0, 2, ' ', 0)
			fmt.Fprintln(w, "TIPO\tNOME\tDESCRIÇÃO")
			for _, it := range items {
				fmt.Fprintf(w, "%s\t%s\t%s\n", it.Type, it.Name, firstSentence(it.Description))
			}
			return w.Flush()
		},
	}
	cmd.Flags().StringVar(&typ, "type", "", "mostra só um `tipo`: "+strings.Join(types, ", "))
	cmd.Flags().StringVar(&group, "group", "", "mostra só um `grupo`, como general ou management")
	cmd.Flags().BoolVar(&asJSON, "json", false, "responde em JSON")
	return cmd
}

// firstSentence keeps the list short: a skill also describes when agents use it.
func firstSentence(s string) string {
	first, _, more := strings.Cut(s, ". ")
	if more {
		first += "."
	}
	return first
}
