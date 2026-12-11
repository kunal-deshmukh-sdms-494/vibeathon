# Vibe-a-thon project rules

A solo, 90-minute build. Same problem for everyone. Judged out of 50:
Problem understanding 8, **Thinking and approach 12**, Use of AI tools 8, **Working solution 12**, Creativity and usability 6, Presentation 4.
Ties go to Thinking and approach, then Working solution.

## Hard rules
- Never use a Fable model, for the main session, for subagents, or in app code. The API key can reach Fable models, so pin app model IDs explicitly: `claude-haiku-5-5` for fast chat features, `claude-sonnet-5-5` for heavier reasoning.
- The Anthropic API key is in the repo-root `.env` (gitignored). Use it only on the server, never in browser code, and never print or log it.
- No client data or company code. Use realistic but made-up demo data.
- Work on the `kunal-deshmukh` branch. Commit after every working feature with a clear message. Never force-push.

## Workflow
0. The user starts with `/kickoff <problem statement>`. It records the statement, switches prompt logging on, and writes PROBLEM.md and DECISIONS.md. If the problem is pasted without `/kickoff`, follow `.claude/commands/kickoff.md` anyway.
1. **Understand (10 min):** write `PROBLEM.md`: the problem in plain words, who is affected, the pain and its cost, what success looks like, and assumptions.
2. **Approach (5 min):** write `DECISIONS.md`: 2-3 options with trade-offs, the chosen one and why, and what is deliberately out of scope. Wait for the user to approve.
3. **Build in phases:** a working app at the end of every phase. Core flow first, then the standout feature, then polish (empty, loading and error states, mobile layout).
4. **PPT:** `/pitch` builds the business deck (non-technical), a 2-minute speaking script, and judge Q&A. Start it in parallel once the core flow works.
5. **Finish (last 10 min):** complete the README, do a final judge pass, and push.

## Live judging
- A Stop hook (`.claude/hooks/quality-gate.sh`) builds the app every time Claude finishes a turn. If it reports QUALITY GATE errors, fix them before anything else.
- Run the `rubric-judge` agent **in the background** at each checkpoint: after the plan, after the core build, and before the final push. Keep building while it runs, then fix its top gaps in order of marks gained per minute.

## Stack defaults
Vite + React + Tailwind + shadcn/ui (use the shadcn MCP), lucide-react icons, and recharts for charts. Add an Express backend only if needed. No database unless the problem demands one: use JSON files or localStorage. Check library APIs with the Context7 MCP when unsure. Use the `frontend-design` skill for all UI work, aiming for a distinctive, polished look rather than generic AI styling.

## Testing
Before each checkpoint, use the Playwright MCP (system Google Chrome) to click through the main demo flow like a judge would. Fix any broken step, and save 3-4 clean screenshots to `docs/screenshots/` for the PPT and README.

## README must contain
The problem, the solution, key features, how to run it (copy-paste commands), the demo walkthrough, the approach and decisions, and how AI was used (Claude Code, MCPs, agents, hooks, prompt log).
