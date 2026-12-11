---
name: agentic-builder
description: Blueprint for building the Vibe-a-thon solution as an agentic AI app (Express + Claude tool runner + React). Use when implementing the agent, its tools, the approvals inbox, the activity feed, triggers or the fallback, or whenever DECISIONS.md describes an agent.
---

# Agentic app blueprint (90-minute version)

This is a pattern guide, not pre-built code. Write everything fresh for the problem. Before writing Claude API code, load the `claude-api` skill and follow its TypeScript docs: `@anthropic-ai/sdk` 1.x, the tool runner `client.beta.messages.toolRunner`, and `betaZodTool` from `@anthropic-ai/sdk/helpers/beta/zod` with zod 4. These were checked against the npm cache on 11 Dec. Never guess SDK names.

## Layout
```
package.json            "dev": concurrently server + client; "seed": reset demo data
server/
  index.js              Express app, dotenv from ../.env, routes below, listen on 0.0.0.0:4000 (port 3000 is taken by another project's Docker container; Vite stays on 5173 and proxies /api to 4000)
  store.js              JSON-file store (data/db.json), load/save, resetToSeed()
  seed.js               realistic made-up demo data (Indian names, ₹, cities)
  agent/
    tools.js            app actions as betaZodTool; each has risk: "auto" | "approval"
    run.js              runAgent(trigger): tool runner, lock, timeout, activity logging
    fallback.js         rule engine that calls the SAME action functions without the LLM
    triggers.js         autoMode timer tick + event hooks (new record → runAgent)
client/                 Vite + React + Tailwind + shadcn (frontend-design skill)
```

## Routes (keep this set small)
`GET /api/state` (domain data, counters, autoMode) · `GET /api/activity` · `GET /api/approvals` · `POST /api/approvals/:id/approve|reject` · `POST /api/simulate` (inject a realistic event) · `POST /api/agent/run` · `POST /api/auto-mode` · `POST /api/reset`

## Agent core rules
- **Every tool input includes `reason: z.string()`** (one line on why). The activity feed shows it, so judges see the agent's reasoning without exposing its internal thinking.
- **Separate the action from the tool.** `actions.assign(input)` holds the real state change. The tool's `run()` calls it directly when risk is "auto". When risk is "approval", it saves `{id, tool, input, reason, status:"pending"}` to approvals and returns `"Queued for human approval: <summary>"`. Approve calls the same action function (no LLM), then logs it.
- **Read tools first** (getX, findY) so the agent perceives real data. Never let it invent records.
- **Bulk work: code selects, the model decides.** For sweeps over many records (overdue dues, SLA breaches), deterministic code picks the eligible items by rule (cadence and limits). The model gets a short list and acts through **batch tools** (for example `sendReminders(flatIds[], tone, reason)`). Never loop the LLM over hundreds of items one tool call at a time. State the API calls per tick.
- **Rules-first where rules suffice** (for example a gate pass match). Use the model where judgement or language matters (triage, wording, escalation proposals), and say so in DECISIONS.md.
- **System prompt:** role, goal, autonomy policy (what is auto vs approval), "use tools to act, do not just describe", "one short reason per action", domain constraints. Keep it stable so prompt caching works. Put the changing event or data in the user message.
- **Model:** `claude-opus-5-5`, with `output_config.effort` set explicitly (`low` for ticks). `max_iterations` is about 8. Never `tool_choice` any/tool (400 on Opus 5.5). Never a Fable ID.
- **Safety:** use a module-level `running` lock so ticks don't overlap. Wrap each run in a timeout of about 25 s (`Promise.race`), check the claude-api README for the SDK per-request timeout option. On any error, missing key or timeout → `fallback.js` handles the same event and logs `mode:"fallback"`.
- **Activity entry:** `{id, ts, trigger, kind:"perceive|act|queued|approved|rejected|fallback|done", tool, summary, reason}`. Append it to the store and cap it at about 200.
- **Counters:** autoHandled, escalated, approved, minutesSaved (an estimated minutes-per-task constant, labelled as an estimate in the UI), optionally ₹ saved.

## UI must-haves
1. **Command center:** impact counters at the top, an "Auto mode" switch, and "Simulate event" and "Reset demo" buttons.
2. **Agent Activity Feed:** a live timeline (poll every 2 s) with icons per kind, the tool name, the summary and the reason.
3. **Approvals inbox:** cards with what, why and an Approve/Reject pair, plus a toast on decision.
4. **The domain screen(s)** for the problem itself, such as a queue, tickets or orders, updating live as the agent acts.
Handle empty, loading and error states. It must work on a phone over the LAN IP.

## Build order (each step leaves a working app)
1. Store + seed + `GET /api/state` + domain screen (no AI).
2. Actions + approvals + activity feed + simulate (fallback rules drive it, so the demo already works).
3. Claude agent through the tool runner, replacing the rules on the happy path (the fallback stays).
4. Auto-mode tick, counters, polish. Then Playwright run-through and screenshots.

## Demo script the app must support
Reset → Auto mode ON → Simulate 2-3 events → the feed shows the agent perceiving and acting → one risky action lands in Approvals → the human approves → the counters rise. Optional: a turn-off-the-key moment that shows the fallback keeps working.
