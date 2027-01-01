package project

import (
	"os"
	"path/filepath"
)

// The kit has the whole project. uv installs the newest versions that
// pyproject.toml accepts, and also Python itself when it is missing.
func (p *Project) createFastAPI() error {
	api := p.app("api")
	if err := p.copyArchitecture("fastapi", api); err != nil {
		return err
	}
	if err := copyEnv(api); err != nil {
		return err
	}
	return p.commands(api, []string{"uv", "sync"})
}

// copyEnv creates the .env of this computer from the example.
func copyEnv(dir string) error {
	env, err := os.ReadFile(filepath.Join(dir, ".env.example"))
	if err != nil {
		return err
	}
	return writeFile(filepath.Join(dir, ".env"), string(env))
}
