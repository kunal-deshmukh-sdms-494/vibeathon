---
description: Something is broken. Diagnose and fix it fast without adding features.
argument-hint: <what you see, e.g. "approve button does nothing" or "page is blank">
---

Problem reported by the user: $ARGUMENTS

Fix it fast and safely. **Do not add features or refactor.**
1. **Reproduce:** check the dev servers are running and read their recent output. Use the Playwright MCP to open the page, repeat the action, and read the browser console and network errors.
2. **Find the cause:** trace from the symptom to the exact file and line. Say the cause in one sentence.
3. **Fix** with the smallest change that solves it. If the fix is risky or takes more than 5 minutes, propose a safe workaround (for example, the rules fallback handles it, or hide the broken button) and ask the user to choose.
4. **Verify:** repeat the same action in Playwright and confirm it works, and that the main demo flow still works.
5. **Commit** `Fix: <what>` and reply in 3 lines: the cause, the fix, and that it's verified.
If the symptom is vague, ask ONE short question before starting.
