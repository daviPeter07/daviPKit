#!/usr/bin/env bash
# Reads the changed files, one per line, and answers what the CI has to check:
#
#   code     if the tests of the CLI run
#   stacks   the fronts and backs to create and test
#   os       where. Windows takes long, so it only runs when it may be different
#
# A file that no line knows checks everything.
set -euo pipefail

all="next vue angular nest spring fastapi"
code=false
windows=false
stacks=""

while IFS= read -r file; do
  case "$file" in
    '') ;;
    .github/workflows/ci.yml | .github/changed.sh) code=true windows=true stacks="$all" ;;
    # What people read, and the release, which only runs with a tag.
    *.md | LICENSE | .gitignore | .github/* | .goreleaser.yaml)
      # The kit has Markdown that goes inside the executable.
      [[ "$file" == kit/* ]] && code=true ;;
    kit/rules/* | kit/skills/* | *_test.go | internal/cli/add.go | internal/cli/list.go) code=true ;;
    kit/components/*/* | kit/architectures/*/*)
      code=true
      stack=$(cut -d/ -f3 <<<"$file")
      [[ " $all " == *" $stack "* ]] || stack="$all"
      stacks+=" $stack" ;;
    internal/project/shadcn.go) code=true windows=true stacks+=" next vue angular" ;;
    internal/project/*.go)
      code=true windows=true
      stack=$(basename "$file" .go)
      [[ " $all " == *" $stack "* ]] || stack="$all"
      stacks+=" $stack" ;;
    test/contract/*) stacks+=" nest spring fastapi" ;;
    *) code=true windows=true stacks="$all" ;;
  esac
done

list=""
for stack in $all; do
  [[ " $stacks " == *" $stack "* ]] && list+="${list:+,}\"$stack\""
done
os='"ubuntu-latest"'
[[ "$windows" == true ]] && os+=',"windows-latest"'

echo "code=$code"
echo "stacks=[$list]"
echo "os=[$os]"
