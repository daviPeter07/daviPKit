package project

import (
	"path"
	"regexp"
	"slices"
	"strings"
)

// The kit has each project with login, and marks what goes away without it, in
// a comment of whatever language the file is in:
//
//	import { Allow } from './permissions' // dp:auth
//	// dp:auth {
//	several lines
//	// dp:auth }
//	// dp:no-auth| what takes their place
//
// Whole files that only the login needs are in the folders called auth or in
// authFiles.
const (
	opener = `(?://|#|<!--|\{?/\*)`
	closer = `[ \t]*(?:-->|\*/\}?)?[ \t]*$`
)

var (
	authStart = regexp.MustCompile(`^[ \t]*` + opener + ` dp:auth \{` + closer)
	authEnd   = regexp.MustCompile(`^[ \t]*` + opener + ` dp:auth \}` + closer)
	authLine  = regexp.MustCompile(`[ \t]*` + opener + ` dp:auth` + closer)
	// Only the comments that have an end lose it: the code may have one of its own.
	withoutAuth = regexp.MustCompile(`^([ \t]*)(?:(?://|#) dp:no-auth\| ?(.*)|(?:<!--|\{?/\*) dp:no-auth\| ?(.*?)[ \t]*(?:-->|\*/\}?)[ \t]*)$`)
)

var authFiles = []string{
	// NestJS
	"src/create-user.ts", "prisma/migrations/20260101000001_create_users/migration.sql", "test/auth.e2e-spec.ts", "test/session.ts",
	// Spring Boot
	"src/main/resources/application-create-user.yaml", "src/main/resources/db/migration/V2__create_users.sql",
	// FastAPI
	"migrations/versions/0002_create_users.py", "tests/test_auth.py",
	// Next.js, Vue and Angular
	"src/proxy.ts", "src/app/login/page.tsx", "src/shared/full-load.ts", "src/app/shared/full-load.ts",
}

func onlyForAuth(file string) bool {
	return slices.Contains(authFiles, file) || slices.Contains(strings.Split(path.Dir(file), "/"), "auth")
}

// chooseAuth leaves in text only the lines of a project with or without login.
func chooseAuth(text string, auth bool) string {
	if !strings.Contains(text, " dp:") {
		return text
	}
	var out []string
	inside := false
	for _, line := range strings.Split(text, "\n") {
		if other := withoutAuth.FindStringSubmatch(line); other != nil {
			if !auth {
				out = append(out, strings.TrimRight(other[1]+other[2]+other[3], " \t"))
			}
			continue
		}
		switch {
		case authStart.MatchString(line):
			inside = true
		case authEnd.MatchString(line):
			inside = false
		case inside || authLine.MatchString(line):
			if auth {
				out = append(out, authLine.ReplaceAllString(line, ""))
			}
		default:
			out = append(out, line)
		}
	}
	return strings.Join(out, "\n")
}
