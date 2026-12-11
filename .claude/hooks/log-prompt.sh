#!/usr/bin/env bash
# Appends each user prompt to PROMPTS.md, but only while logging is switched on
# (the file .logging-on exists in the repo root). Logging is switched on when the problem
# statement is given, so only prompts used for the task are recorded.
repo="$(cd "$(dirname "$0")/../.." && pwd)"
[ -f "$repo/.logging-on" ] || exit 0
prompt="$(jq -r '.prompt // empty')"
[ -n "$prompt" ] || exit 0
# Skip messages Claude Code injects itself (background agent results, system notes):
# only what the user typed belongs in the log.
case "$(printf '%s' "$prompt" | sed -e 's/^[[:space:]]*//' | head -c 40)" in
  "<task-notification>"*|"<system-reminder>"*|"<local-command"*|"<command-"*|"<bash-"*) exit 0 ;;
esac
log="$repo/PROMPTS.md"
n=$(( $(grep -c '^## Prompt ' "$log") + 1 ))
printf '\n## Prompt %d (%s)\n\n~~~~text\n%s\n~~~~\n' "$n" "$(date '+%H:%M')" "$prompt" >> "$log"
exit 0
