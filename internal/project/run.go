package project

import (
	"bytes"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"regexp"
	"strconv"
	"strings"
)

// Runner runs a command in dir and returns everything it printed.
type Runner func(dir, name string, args ...string) (string, error)

// Exec is the real Runner. The commands cannot ask anything.
func Exec(dir, name string, args ...string) (string, error) {
	cmd := exec.Command(name, args...)
	cmd.Dir = dir
	cmd.Env = append(os.Environ(), "CI=1", "NO_COLOR=1", "npm_config_yes=true", "npm_config_audit=false",
		"npm_config_fund=false", "npm_config_update_notifier=false", "NG_CLI_ANALYTICS=false")
	var out bytes.Buffer
	cmd.Stdout, cmd.Stderr = &out, &out
	err := cmd.Run()
	return out.String(), err
}

// CommandError is a command that failed, with what it printed.
type CommandError struct {
	Command string
	Output  string
	Err     error
}

func (e *CommandError) Error() string {
	lines := strings.Split(strings.TrimSpace(e.Output), "\n")
	if len(lines) > 25 {
		lines = lines[len(lines)-25:]
	}
	return fmt.Sprintf("o comando falhou (%v): %s\n\n%s", e.Err, e.Command, strings.Join(lines, "\n"))
}

func (e *CommandError) Unwrap() error { return e.Err }

var nodeVersion = regexp.MustCompile(`v(\d+)\.(\d+)\.(\d+)`)

// nodeNeeded is which Node.js the project asks for. Angular refuses to run in others.
func (p *Project) nodeNeeded() string {
	if p.Front == "angular" {
		return "22.22.3, 24.15 ou mais novo"
	}
	return "22.18 ou mais novo"
}

func (p *Project) nodeWorks(major, minor, patch int) bool {
	if p.Front == "angular" {
		return major == 22 && (minor > 22 || minor == 22 && patch >= 3) || major == 24 && minor >= 15 || major >= 26
	}
	return major > 22 || major == 22 && minor >= 18
}

// CheckTools confirms, before anything is written, that what the project needs
// is installed. Docker and Java are only warnings: the project is created without them.
func (p *Project) CheckTools() (warning string, err error) {
	if _, err := p.run(".", "git", "--version"); err != nil {
		return "", errors.New("o Git não está instalado: https://git-scm.com/downloads")
	}
	if p.Front == "none" && p.Back == "none" {
		return "", nil
	}
	var warnings []string
	if p.Back == "spring" {
		if out, err := p.run(".", "java", "-version"); err != nil || javaMajor(out) < 21 {
			warnings = append(warnings, "O Java 21 ou mais novo não está instalado. O projeto será criado, mas a API só roda com ele: https://adoptium.net")
		}
	}
	if p.Back == "fastapi" {
		if _, err := p.run(".", "uv", "--version"); err != nil {
			return "", errors.New("o uv, que instala o Python e as bibliotecas, não está instalado: https://docs.astral.sh/uv/getting-started/installation")
		}
	}
	if p.Back != "none" {
		if _, err := p.run(".", "docker", "--version"); err != nil {
			warnings = append(warnings, "O Docker não está instalado. O projeto será criado, mas o banco só sobe com ele: https://www.docker.com/get-started")
		}
	}
	warning = strings.Join(warnings, "\n\nAviso: ")
	if p.Front == "none" && p.Back != "nest" {
		return warning, nil
	}

	out, err := p.run(".", "node", "--version")
	v := nodeVersion.FindStringSubmatch(out)
	if err != nil || v == nil {
		return "", fmt.Errorf("o Node.js não está instalado, e o projeto precisa do %s: https://nodejs.org", p.nodeNeeded())
	}
	major, _ := strconv.Atoi(v[1])
	minor, _ := strconv.Atoi(v[2])
	patch, _ := strconv.Atoi(v[3])
	if !p.nodeWorks(major, minor, patch) {
		return "", fmt.Errorf("o Node.js instalado é o %s, e o projeto precisa do %s: https://nodejs.org", v[0], p.nodeNeeded())
	}
	return warning, nil
}

var javaVersion = regexp.MustCompile(`version "(\d+)`)

func javaMajor(out string) int {
	if v := javaVersion.FindStringSubmatch(out); v != nil {
		major, _ := strconv.Atoi(v[1])
		return major
	}
	return 0
}
