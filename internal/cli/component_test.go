package cli

import (
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"strings"
	"testing"
)

func web(t *testing.T, files map[string]string) string {
	t.Helper()
	root := t.TempDir()
	for name, content := range files {
		p := filepath.Join(root, filepath.FromSlash(name))
		if err := os.MkdirAll(filepath.Dir(p), 0o755); err != nil {
			t.Fatal(err)
		}
		if err := os.WriteFile(p, []byte(content), 0o644); err != nil {
			t.Fatal(err)
		}
	}
	return root
}

func addComponent(t *testing.T, args ...string) []string {
	t.Helper()
	out, err := run(append([]string{"add", "component", "--json"}, args...)...)
	if err != nil {
		t.Fatal(err)
	}
	var got struct{ Next []string }
	if err := json.Unmarshal([]byte(out), &got); err != nil {
		t.Fatalf("%v in %s", err, out)
	}
	return got.Next
}

func TestAddComponentInsideApps(t *testing.T) {
	root := web(t, map[string]string{
		"apps/api/package.json":                `{"dependencies":{"@nestjs/core":"12"}}`,
		"apps/web/package.json":                `{"dependencies":{"next":"16"}}`,
		"apps/web/src/components/ui/table.tsx": "",
	})
	next := addComponent(t, "data-table", "record-form", "--dir", root)
	want := []string{"cd apps/web", "npx shadcn@4 add button empty input label native-select skeleton", "npm install lucide-react nuqs@2 zod@4"}
	if !reflect.DeepEqual(next, want) {
		t.Errorf("next = %q", next)
	}
	for _, f := range []string{"data-table.tsx", "states.tsx", "record-form.tsx"} { // the table needs the states
		if _, err := os.Stat(filepath.Join(root, "apps/web/src/components/kit", f)); err != nil {
			t.Error(err)
		}
	}
	// Adding something else later keeps the components in the list of the project.
	if _, err := run("add", "rule", "money", "--dir", root); err != nil {
		t.Fatal(err)
	}
	data, err := os.ReadFile(filepath.Join(root, ".dpkit.json"))
	if err != nil || !strings.Contains(string(data), `"dir": "apps/web/src/components/kit"`) || !strings.Contains(string(data), "next/states") {
		t.Errorf("%v in %s", err, data)
	}
}

func TestAddComponentWithNothingMissing(t *testing.T) {
	root := web(t, map[string]string{
		"package.json":                   `{"dependencies":{"next":"16"}}`,
		"components/ui/alert-dialog.tsx": "", "components/ui/button.tsx": "",
	})
	if next := addComponent(t, "confirm-delete", "--dir", root); len(next) != 0 {
		t.Errorf("next = %q", next)
	}
	if _, err := os.Stat(filepath.Join(root, "components/kit/confirm-delete.tsx")); err != nil {
		t.Error(err)
	}
}

func TestAddComponentToVue(t *testing.T) {
	root := web(t, map[string]string{
		"package.json":                        `{"dependencies":{"vue":"3","vue-router":"5"}}`,
		"src/components/ui/button/Button.vue": "", "src/components/ui/alert-dialog/index.ts": "",
	})
	if next := addComponent(t, "confirm-delete", "--dir", root); len(next) != 0 {
		t.Errorf("next = %q", next)
	}
	next := addComponent(t, "data-table", "--dir", root)
	want := []string{"npx shadcn-vue@2 add empty input label native-select skeleton table", "npm install @lucide/vue"}
	if !reflect.DeepEqual(next, want) {
		t.Errorf("next = %q", next)
	}
	for _, f := range []string{"ConfirmDelete.vue", "DataTable.vue", "EmptyState.vue"} {
		if _, err := os.Stat(filepath.Join(root, "src/components/kit", f)); err != nil {
			t.Error(err)
		}
	}
}

func TestAddComponentToAngular(t *testing.T) {
	root := web(t, map[string]string{
		"apps/web/package.json":            `{"dependencies":{"@angular/core":"22","@angular/forms":"22"}}`,
		"apps/web/src/main.ts":             "",
		"apps/web/libs/ui/button/index.ts": "", "apps/web/libs/ui/input/index.ts": "", "apps/web/libs/ui/label/index.ts": "",
	})
	next := addComponent(t, "record-form", "--dir", root)
	want := []string{
		"cd apps/web", "npm install -D @spartan-ng/cli@1", "npx ng g @spartan-ng/cli:init --theme=neutral --defaults",
		"npx ng g @spartan-ng/cli:ui native-select --defaults", "npm install zod@4",
	}
	if !reflect.DeepEqual(next, want) {
		t.Errorf("next = %q", next)
	}
	if _, err := os.Stat(filepath.Join(root, "apps/web/src/app/components/kit/record-form.ts")); err != nil {
		t.Error(err)
	}
	if _, err := os.Stat(filepath.Join(root, "apps/web/components.json")); err != nil {
		t.Error("the generator of spartan would stop to ask:", err)
	}
}

func TestAddComponentErrors(t *testing.T) {
	for want, files := range map[string]map[string]string{
		"não encontrei um front": {"README.md": ""},
		"há mais de um front":    {"apps/a/package.json": `{"dependencies":{"next":"16"}}`, "apps/b/package.json": `{"dependencies":{"next":"16"}}`},
	} {
		root := web(t, files)
		if _, err := run("add", "component", "data-table", "--dir", root); err == nil || !strings.Contains(err.Error(), want) {
			t.Errorf("err = %v, want %q", err, want)
		}
		if _, err := os.Stat(filepath.Join(root, ".dpkit.json")); err == nil {
			t.Errorf("%s: something was written", want)
		}
	}
}
