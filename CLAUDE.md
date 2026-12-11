# Vibe-a-thon project rules

A solo, 90-minute build. Same problem for everyone. Judged out of 50:
Problem understanding 8, **Thinking and approach 12**, Use of AI tools 8, **Working solution 12**, Creativity and usability 6, Presentation 4.
Ties go to Thinking and approach, then Working solution.

## Hard rules
- Never use a Fable model, for the main session, for subagents, or in app code. The API key can reach Fable models, so pin the app model explicitly: `claude-opus-5-5` (allowed: "up to Opus"), with `output_config.effort` set explicitly (`low` for snappy agent steps, `medium` for planning). For refusal fallbacks use the array form naming `claude-opus-4-8`, never `fallbacks: "default"` (it may route to a model we cannot check).
- The Anthropic API key is in the repo-root `.env` (gitignored). Use it only on the server, never in browser code, and never print or log it.
- No client data or company code. Use realistic but made-up demo data.
- Work on the `kunal-deshmukh` branch. Commit after every working feature with a clear message. Never force-push.

## Workflow
0. The user starts with `/kickoff <problem statement>`. It records the statement, switches prompt logging on, and writes PROBLEM.md and DECISIONS.md. If the problem is pasted without `/kickoff`, follow `.claude/commands/kickoff.md` anyway.
1. **Understand (10 min):** write `PROBLEM.md`: the problem in plain words, who is affected, the pain and its cost, what success looks like, and assumptions.
2. **Approach (5 min):** write `DECISIONS.md`: 2-3 options with trade-offs, the chosen one and why, and what is deliberately out of scope. Wait for the user to approve.
3. **Build in phases** (the `agentic-builder` build order): a working app at the end of every phase. Store and domain screen → actions, approvals, feed and simulate (rules) → Claude agent → auto-mode, counters, polish. Run `/checkpoint` after each phase.
4. **PPT:** `/pitch` builds the business deck (non-technical), a 2-minute speaking script, and judge Q&A. Start it in parallel once the core flow works.
5. **Finish (last 10 min):** `/finish` (README, prompt notes, final judge, push), then `/demo` just before presenting.
6. **Helpers any time:** `/status` (time left and the next step), `/fix <symptom>` (diagnose and fix, no new features), `/polish` (10-min UI pass), `/explain [part]` (plain-English walkthrough and quiz so the user can answer judges).

## Live judging
- A Stop hook (`.claude/hooks/quality-gate.sh`) builds the app every time Claude finishes a turn. If it reports QUALITY GATE errors, fix them before anything else.
- Run the `rubric-judge` agent **in the background** at each checkpoint (`/checkpoint` does this): after the plan, after each build phase, and before the final push. Keep building while it runs, then fix its top gaps in order of marks gained per minute.

## Agentic-first (NON-NEGOTIABLE)
Every solution is an **AI agent that does the work**. Humans only set goals and approve risky actions. A chatbot or a "summarise" button alone is NOT enough.
- **Triggers:** the agent acts on its own on events (a new record, form, upload or message) and on a timer ("agent tick"), not only when asked.
- **Loop:** perceive (read app data through tools) → plan → act (tools that change real app state: create, update, assign, draft, notify) → verify → log.
- **Tools = app functions.** Use typed tools (Zod) that read and write our own data, so answers are grounded. No invented facts.
- **Autonomy levels:** low-risk actions run automatically. Medium and high-risk actions go to an **Approvals inbox** with one-click Approve or Reject (human in the loop).
- **Visible:** an **Agent Activity Feed** in the UI shows each step: what it saw, decided and did, and why. Also show **impact counters**: tasks auto-handled, escalated, and time or ₹ saved.
- **Demo control:** an "Auto mode" toggle and a "Simulate incoming event" button so judges watch the agent work live.
- **Guardrails:** a tool allowlist, schema-validated inputs, `max_iterations`, per-call timeouts, and a **rule-based fallback** so the demo never breaks without the API.
- **Multi-agent only if it clearly helps** (for example triage agent → action agent → reviewer). One solid agent beats three shaky ones.

## Claude API implementation
- Load the `claude-api` skill before writing Claude code and follow its TypeScript docs (our JS uses the same SDK). Never guess SDK names.
- Default: `@anthropic-ai/sdk` **tool runner** (`client.beta.messages.toolRunner` + `betaZodTool` from `@anthropic-ai/sdk/helpers/beta/zod`, with `max_iterations`). Put the approval check inside each risky tool's `run()`: queue the action to the Approvals inbox and return "queued for human approval". Use the manual loop only if the runner can't do something.
- Opus 5.5 rejects forced `tool_choice` (`any`/`tool`). Use `auto`, `strict: true` tools, or structured outputs (`output_config.format`), and steer from the prompt. No assistant prefill.
- All Claude calls run in `server/agent/` (key from repo-root `.env` via dotenv). The browser never sees the key.

## Stack defaults
Vite + React + Tailwind + shadcn/ui (use the shadcn MCP), lucide-react icons, and recharts for charts. An Express backend is always included, because it hosts the agent and keeps the API key server-side. **Ports:** API on 4000 and Vite on 5173 (with `server.host: true` and an `/api` proxy). Never use 3000/3100, which are taken by other Docker containers on this machine. Never stop containers we didn't start. Follow the `agentic-builder` skill for layout, routes and build order. No database unless the problem demands one: use JSON files or localStorage. Check library APIs with the Context7 MCP when unsure. Use the `frontend-design` skill for all UI work, aiming for a distinctive, polished look rather than generic AI styling.

## Testing
Before each checkpoint, use the Playwright MCP (system Google Chrome) to click through the main demo flow like a judge would. Fix any broken step, and save 3-4 clean screenshots to `docs/screenshots/` for the PPT and README.

## README must contain
The problem, the solution, key features, how to run it (copy-paste commands), the demo walkthrough, the approach and decisions, and how AI was used (Claude Code, MCPs, agents, hooks, prompt log).
