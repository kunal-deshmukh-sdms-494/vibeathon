#!/usr/bin/env bash
# Stop hook: before Claude hands control back, check that the app still builds.
# If a build or syntax check fails, block the stop and send the errors back so
# Claude fixes them first. It does nothing until the project has a package.json.
input="$(cat)"
[ "$(printf '%s' "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
repo="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "$0")/../.." && pwd)}"
errors=""
while IFS= read -r pkg; do
  dir="$(dirname "$pkg")"
  rel="${dir#"$repo"}"; rel="${rel#/}"; [ -z "$rel" ] && rel="."
  [ -d "$dir/node_modules" ] || continue
  if jq -e '.scripts.build' "$pkg" >/dev/null 2>&1; then
    out="$(cd "$dir" && timeout 90 npm run build --silent 2>&1)" || errors+=$'\n'"[$rel] npm run build failed:"$'\n'"$(printf '%s' "$out" | tail -25)"$'\n'
  else
    main="$(jq -r '.main // empty' "$pkg")"
    if [ -n "$main" ] && [ -f "$dir/$main" ]; then
      out="$(node --check "$dir/$main" 2>&1)" || errors+=$'\n'"[$rel] syntax error in $main:"$'\n'"$out"$'\n'
    fi
  fi
done < <(find "$repo" -maxdepth 3 -name package.json -not -path '*/node_modules/*' 2>/dev/null)
[ -z "$errors" ] && exit 0
jq -n --arg r "QUALITY GATE: the app is broken. Fix these before handing back to the user:$errors" '{decision:"block", reason:$r}'
