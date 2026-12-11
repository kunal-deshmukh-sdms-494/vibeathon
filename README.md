# TableTurn: an AI host agent for restaurant reservations and seating

Solo entry for the Stark Vibe-a-thon, 11 December 2026. Built in 90 minutes.

> **Problem statement:** Design a solution to improve restaurant table reservations and seating management.

![Host stand after the agent rescued a no-show](docs/screenshots/03-rescued.png)

## The problem
At peak hours, booked tables sit empty while walk-ins are turned away. One host juggles the phone, WhatsApp, a paper register and the door, so no-shows go unnoticed, 2 guests end up at a 6-seat table, and wait times are guesses. For a mid-size Pune restaurant (20 tables, 72 seats) we estimate **≈ ₹90,000/month lost to no-shows, ≈ 90 host hours/month on booking admin and ≈ ₹80,000/month in walk-aways**. The maths is in [PROBLEM.md](PROBLEM.md).

## The solution
TableTurn is a host-stand screen with an **AI Host Agent** (Claude Opus 5.5) that runs the floor on its own. It does the work. The human host only approves the risky moves.

| The agent does this on its own | The host approves |
|---|---|
| Reads booking messages in English or Hinglish, picks the best-fit table and books it | Releasing a late guest's table to someone else |
| Sends confirmations, reminders and honest wait-time quotes | Joining tables for a party of more than 6 |
| Seats walk-ins as soon as a fitting table is free | |
| Messages late guests ("running late?"), and past the grace period proposes giving the table to the best-fitting walk-in | |

## Key features
- **Live floor map:** tables are drawn with chairs, and a filled chair is a seated guest, so a table with empty seats stands out. Colours show seated, held for a booking, late and free.
- **Agent Activity Feed:** every step the agent takes, showing what it saw, what it did and why, plus whether Claude, the rules engine or the host did it.
- **Approvals inbox:** one-click Approve or Reject, with the agent's reason. If you reject, the agent keeps holding the table and doesn't ask again.
- **Impact counters:** Auto-handled, Sent to you, No-shows rescued (₹), Host time saved, and Seat-fit % (69% at 19:30; the target is 85%).
- **Demo controls:** Simulate a new booking message, a walk-in, a late guest or 5 minutes passing. You can also type your own booking message, turn on Auto mode (the agent checks the floor every 20 s), or run the **outage drill** (switch Claude off live and the rules engine takes over).
- **Service Pressure and Needs attention:**
  - The host picks Normal, Busy or Short-staffed.
  - The host can start a service watch on any seated table, then tap Order taken and Food served.
  - A table whose current step runs past its demo alert target appears in Needs attention, with a one-tap next step.
  - The targets are 8/15, 6/12 and 5/10 minutes for awaiting order and awaiting food. They're demo targets, not industry standards.
  - Steps are entered by the host; the app does not detect kitchen progress.
- **Demand forecast (tonight's known bookings):** 15-minute slots from the service clock to the last booking.
  - Each slot shows guests arriving and the crowd load: seated guests until their expected end, plus booked guests for one 90-minute turn, divided by the 72 seats.
  - Walk-ins waiting are counted once, separately.
  - The reference pace is a planning estimate: 72 seats ÷ 90-minute turn × 15 min = 12 guests per slot. The owner can lower it with a slider.
  - Slots over the pace are highlighted, with the nearest slot that has room. A large-party approval shows a pace warning before the host approves.
  - It only warns: bookings are never blocked, and the AI's booking behaviour is unchanged.
  - No walk-in or multi-night forecasting yet, because there is no history.
- **Privacy:** Claude sees only IDs, party sizes, times and needs. Guest names, phone numbers and emails are removed before anything is sent, and the host's screen adds the names back.

## How to run
```bash
git clone <this repo> && cd vibeathon
git checkout kunal-deshmukh
npm run setup                 # installs server and client packages
echo "ANTHROPIC_API_KEY=sk-ant-..." > .env   # optional: without a key the rules engine runs the agent
npm run dev                   # API on :4000, web on :5173
```
Open http://localhost:5173 on the laptop. On a phone on the same Wi-Fi, use http://<laptop-LAN-IP>:5173. `npm run seed` resets the demo data.

## Demo walkthrough (about 2 minutes)
1. **Reset demo.** It's Saturday 19:30 at Saffron Table, and Seat-fit is 69%.
2. Click **New booking message**. Ananya writes on WhatsApp: "Table for 2 tonight around 9:30? It's our anniversary, a quiet corner would be lovely". The agent books a quiet window table and sends the confirmation. It also seats a waiting walk-in and sends wait quotes.
3. Click it again for the Hinglish phone message: "4 log ke liye 8:45 pe table milega? … wheelchair access chahiye". The agent books a step-free table in the Main hall.
4. Click **Kulkarni hasn't arrived**. At 19:40, Kulkarni's table T7 is empty, so the agent sends a "running late?" message.
5. Click it again. At 19:45, past the 15-minute grace period, the agent asks: *Release T7 → seat Shah (4, waiting 25 min)*.
6. Click **Approve**. Shah is seated and gets a table-ready message. No-shows rescued shows **1/1 (₹3,000)** and Seat-fit goes up.
7. Optional:
   - Type your own message, for example "table for 3 at 10pm, one vegan".
   - Click **New booking message** a third time for a party of 8. Joining two tables goes to Approvals.
   - Run the **outage drill**, then **Walk-in arrives**, to see the fallback.

| Start of service | Agent asks before releasing a table | Bookings and feed |
|---|---|---|
| ![](docs/screenshots/01-floor-start.png) | ![](docs/screenshots/02-no-show-approval.png) | ![](docs/screenshots/04-bookings-and-feed.png) |

## Approach and decisions
Full reasoning is in [PROBLEM.md](PROBLEM.md) and [DECISIONS.md](DECISIONS.md). In short:
- **Options compared:**
  - adopt District/Dineout, EazyDiner, OpenTable or SevenRooms (₹50-100 per guest, the aggregator owns the guest data, and no-shows are still manual);
  - a plain digital register;
  - a WhatsApp chatbot;
  - **an agent that runs the floor (chosen)**: the biggest money leak is a timing problem no person can watch all night.
- **Priority order:** no-show rescue first (most ₹, and the wow moment), then free-text booking intake (most host hours), then seat-fit.
- **Code selects, the model decides.** Deterministic code finds what needs attention: late bookings, free tables, reminders that are due, with rate limits applied. Claude decides what to do and writes the messages, using the tools listed below.
- **Guardrails:**
  - a fixed list of allowed tools, and each tool's inputs are checked against a schema;
  - at most 8 tool-use rounds per run, and a 25 s timeout;
  - a run lock, so runs never overlap; events that arrive mid-run merge into the next run;
  - rate limits: one message of each kind per guest;
  - the release step waits 15 minutes plus 5 minutes after the running-late message;
  - keyed approvals, so the same request is never queued twice;
  - a **rules fallback** that calls the same functions, so the demo never breaks without the API.
- **Cut on purpose:** deposits, real WhatsApp and aggregator connections, multiple outlets, rostering, logins and billing.

### Architecture (for the curious)
```
client/  Vite + React + Tailwind: host stand (floor, lists, approvals, feed), polls /api every 1.5 s
server/
  index.js        Express :4000, routes, simulate events, auto-mode tick, names added back for the host
  actions.js      the real state changes (book, seat, release, combine, message), used by agent, rules and approvals
  seed.js         made-up Saturday-night data: 20 tables, 30 bookings, 4 walk-ins, 3 scripted messages
  agent/perceive.js  code picks what needs attention, builds the redacted snapshot
  agent/tools.js     7 typed Zod tools (betaZodTool), approval tools queue to the inbox
  agent/run.js       Claude tool runner: claude-opus-5-5, effort low, max_iterations 8, 25 s timeout, fallback
  agent/fallback.js  rules engine, same actions, no LLM
data/db.json      JSON store (gitignored, rebuilt from the seed)
```
The model is pinned to `claude-opus-5-5` with `output_config.effort: "low"`. A server-side refusal fallback names `claude-opus-4-8`. The API key stays on the server.

## How AI was used
- **Claude Code (Claude Opus 5.5)** built the whole thing. It went from a written problem analysis ([PROBLEM.md](PROBLEM.md)) and decision record ([DECISIONS.md](DECISIONS.md)) to a phased build, with a commit after each working feature.
- **Custom slash commands** in `.claude/commands/` (`/kickoff`, `/checkpoint`, `/pitch`, `/finish`, `/demo` and more) and an `agentic-builder` skill that holds the agent blueprint.
- **Rubric judge:** an AI agent (`.claude/agents/rubric-judge.md`) scored the work against the official rubric at each checkpoint. It gave 17/20 on the plan and 36/50 after the first build, and we fixed its top gaps: a Reject bug, the nudge-then-release timing, docs that didn't match the code, and an inflated counter.
- **Hooks:** a build check (`.claude/hooks/quality-gate.sh`) runs after every Claude turn, and a prompt logger (`.claude/hooks/log-prompt.sh`) writes every prompt to [PROMPTS.md](PROMPTS.md).
- **MCP servers:**
  - Playwright clicked through the demo like a judge and took the screenshots;
  - the Claude API skill and docs were used to check the SDK calls (tool runner, effort, refusal fallbacks).
- **Inside the product:** Claude Opus 5.5 is the agent itself, using the tool runner with typed tools.

All data is made up. No client data or company code was used.
