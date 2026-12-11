# TableTurn: an AI host agent for restaurant reservations and seating

**Every seat filled at peak. The agent runs the floor; the host just approves.**

Solo entry for the Stark Vibe-a-thon, 11 December 2026. Built in 90 minutes.

> **Problem statement:** Design a solution to improve restaurant table reservations and seating management.

![Host stand after the agent rescued a no-show](docs/screenshots/03-rescued.png)

## The problem
At peak hours, booked tables sit empty while walk-ins are turned away. One host juggles the phone, WhatsApp, a paper register and the door. So no-shows go unnoticed, 2 guests end up at a 6-seat table, and wait times are guesses.

For a mid-size Pune restaurant (20 tables, 72 seats) we estimate:
- **≈ ₹90,000 a month** lost to no-shows;
- **≈ 90 host hours a month** spent on booking admin;
- **≈ ₹80,000 a month** in walk-aways.

The maths is in [PROBLEM.md](PROBLEM.md).

## The solution
TableTurn is a host-stand screen with an **AI Host Agent** (Claude Opus 5.5) that does the floor work itself. The human host only approves the risky moves.

| The agent does this on its own | The host approves (one tap) |
|---|---|
| Reads booking messages in English or Hinglish, picks the best-fit table, books it and confirms | Releasing a late guest's table to someone waiting |
| Sends reminders, "running late?" messages and honest wait-time quotes | Joining tables for a party of more than 6 |
| Seats waiting walk-ins as soon as a table that fits is free | |
| Finds tables that can be joined for large parties, or offers the nearest later time | |

## How the AI agent works
```
 TRIGGERS                       AGENT LOOP (server only)                          HOST SCREEN
 new booking message ─┐   perceive: code picks what needs attention      ┌─▶ Activity feed: saw / did / why
 walk-in arrives      ├─▶ (late guests, free tables, due reminders)  ──▶ ├─▶ Approvals inbox: Approve / Reject
 table cleared        │   decide: Claude Opus 5.5 calls typed tools      └─▶ Counters: rescued ₹, time saved, seat-fit
 auto-mode tick (20s) ┘   act: tools change real app state
                          verify: rules engine finishes any leftovers
```
- **Tools** (8, typed with Zod, each with a one-line reason shown in the feed):
  - **Automatic:** read the floor, suggest tables, book a table (6 or fewer guests), find tables that can be joined, send guest messages, seat a waiting party.
  - **Approval needed:** release a no-show's table, join tables. These tools only add a card to the Approvals inbox. Nothing changes until the host taps Approve, and every proposal is checked again at that moment.
- **Guardrails:**
  - only the tools on a fixed list, and every input is schema-checked;
  - at most 8 tool rounds per run, and a 25-second timeout;
  - a run lock, so runs never overlap;
  - one message of each kind per guest;
  - the release step waits 15 minutes plus 5 minutes after the running-late message, and never asks again once the host rejects;
  - each approval is queued only once.
- **Fallback:** if Claude is slow, down or switched off with the **Outage drill** button, a rules engine calls the *same* action functions, so the demo and the restaurant never stop.
- **Privacy:** Claude sees booking IDs, party sizes, times and needs. Guest names, phone numbers and emails are removed first, and the host's screen adds the names back.

## Key features
- **Live floor map:**
  - every table shows a status word (Seated, Held, Late, Free) as well as a colour;
  - chairs fill in as guests sit, so tables with empty seats stand out;
  - tables proposed for joining are outlined.
- **Approvals inbox ("Needs your decision"):** each card shows the proposal, the agent's reason and its checks. Examples: "Release T7 → seat Shah", or "Join T17 + T18: 6 + 6 seats for 8 guests at 21:00 (birthday, cake)".
- **Agent activity feed:** every step, showing what it saw, what it did and why, and whether Claude, the rules engine or the host did it.
- **Impact counters:** Handled by the agent, Waiting for you, No-shows rescued (₹), Host time saved, and Seat-fit (69% at 19:30; the target is 85%).
- **Large parties:**
  - The agent uses an explicit floor plan of which tables staff can push together. It never assumes tables join because their numbers are next to each other.
  - Every table must be free for the full 90-minute turn. It proposes two tables, and three only when no pair fits.
  - If nothing fits, it offers the nearest later 15-minute slot, or hands the request to the host.
- **Demand forecast:**
  - Tonight's known bookings in 15-minute slots: guests arriving, and how full the room will be.
  - A reference pace (72 seats ÷ 90-minute turn × 15 min = 12 guests a slot), which the owner can lower with a slider.
  - Busy slots are highlighted with a calmer slot to offer instead. It only warns; it never blocks a booking.
- **Service watch and Needs attention:**
  - The host can track Order taken and Food served on any table.
  - Tables that run past the demo target appear in Needs attention.
  - The targets change with the Normal, Busy or Short-staffed setting.
- **Demo controls:** simulate a booking message, a walk-in, a late guest, or 5 minutes passing. You can also type your own guest message, turn on Auto mode, or run the Outage drill.

## Run it
```bash
git clone https://github.com/kunal-deshmukh-sdms-494/vibeathon.git && cd vibeathon
git checkout kunal-deshmukh
npm run setup                                   # installs server and client packages
echo "ANTHROPIC_API_KEY=your-key-here" > .env   # optional: without a key the rules engine runs the agent
npm run seed                                    # reset demo data to Saturday 19:30
npm run dev                                     # API on :4000, web on :5173
```
Open http://localhost:5173. To use a phone on the same Wi-Fi, open http://<laptop-LAN-IP>:5173; Vite prints the Network URL when it starts.

## Demo walkthrough (about 2 minutes)
1. Click **Reset demo**. It's Saturday 19:30 at Saffron Table, and Seat-fit is 69%.
2. Click **New booking message**. Ananya writes on WhatsApp: "Table for 2 around 9:30? It's our anniversary, a quiet corner would be lovely." The agent books a quiet window table and sends the confirmation.
3. Click it again. A Hinglish phone request arrives: "4 log ke liye 8:45 pe table milega? … wheelchair access chahiye". The agent books T8 in the step-free Main hall.
4. Click it a third time. Rohan writes: "Birthday dinner for 8 at 9pm." No table seats 8, so the agent proposes **Join T17 + T18: 6 + 6 seats for 8 guests at 21:00**. Click **Approve**: one booking now covers both tables, and the confirmation is sent.
5. Click **Kulkarni hasn't arrived**. At 19:40 the agent sends a "running late?" message.
6. Click it again. At 19:45, past the grace period, the agent asks to release T7 and seat Shah, who has waited 25 minutes. Click **Approve**. No-shows rescued shows **1/1 (₹3,000)** and Seat-fit goes up.
7. Optional:
   - Click **Outage drill**, then **Walk-in arrives**: the rules engine takes over.
   - Open the **Demand forecast** tab and drag the pace slider.

| Start of service | Agent asks before releasing a table | Joining tables for 8 |
|---|---|---|
| ![](docs/screenshots/01-floor-start.png) | ![](docs/screenshots/02-no-show-approval.png) | ![](docs/screenshots/08-join-chit.png) |
| **Bookings and feed** | **Demand forecast** | **Needs attention** |
| ![](docs/screenshots/04-bookings-and-feed.png) | ![](docs/screenshots/06-demand-forecast.png) | ![](docs/screenshots/05-needs-attention.png) |

## Approach and decisions
Full reasoning is in [PROBLEM.md](PROBLEM.md) and [DECISIONS.md](DECISIONS.md).

**Options compared:**
- adopt District/Dineout, EazyDiner, OpenTable or SevenRooms: they charge ₹50-100 a guest, own the guest data, and leave no-shows manual;
- a plain digital register;
- a WhatsApp chatbot;
- **an agent that runs the floor (chosen).** The biggest money leak is a timing problem that no person can watch all night.

**Priority:** no-show rescue first (the most ₹, and the wow moment), then booking intake (the most host hours), then seat-fit.

**Top trade-offs:**
- **Code selects, the model decides.** Plain code finds late bookings, free tables and which tables can be joined. Claude reads messy messages, picks the action and writes the guest messages.
- **Simulated channels and clock**, not real WhatsApp or booking-app connections. This keeps the demo the same every time, and the same action functions plug into real APIs later.
- **A JSON file, not a database, and no logins.** That's enough for one restaurant's host stand.

**Cut on purpose:** a real payment gateway (the ₹300 advance on the guest booking page is a demo checkout), real WhatsApp and booking-app connections, multiple outlets, staff rosters, logins and billing. Guests can also book on a simple web page (`/#book`, linked from the demo controls) with a ₹300 advance by UPI, card or netbanking; the agent picks their table.

### Architecture
```
client/  Vite + React + Tailwind: host stand (floor, approvals, feed, lists, forecast), polls /api every 1.5 s
server/
  index.js           Express :4000: routes, simulate events, auto-mode tick, names added back for the host
  actions.js         the real state changes (book, seat, release, join tables, message, forecast, service watch)
  seed.js            made-up Saturday data: 20 tables, joinable pairs, 30 bookings, 4 walk-ins, 3 scripted messages
  agent/perceive.js  code picks what needs attention; builds the redacted snapshot
  agent/tools.js     8 typed Zod tools (betaZodTool); approval tools queue to the inbox
  agent/run.js       Claude tool runner: claude-opus-5-5, effort low, max_iterations 8, 25 s timeout
  agent/fallback.js  rules engine: same actions, no LLM
data/db.json         JSON store (gitignored, rebuilt from the seed)
```
The model is pinned to `claude-opus-5-5` with `output_config.effort: "low"`. A server-side refusal fallback names `claude-opus-4-8`, and the API key stays on the server.

## How AI was used to build it
- **Claude Code (Claude Opus 5.5)** built everything. It worked from a written problem analysis and a decision record, then built in phases, with a commit after each working feature. Every prompt is in [PROMPTS.md](PROMPTS.md), each with a "What it did" note.
- **Custom slash commands** (`.claude/commands/`):
  - `/kickoff` wrote the plan, `/checkpoint` tested and judged it, `/polish` redesigned the UI, and `/pitch` built the deck;
  - `/explain` prepared the presenter for judges' questions, and `/finish` produced this README.
  - An `agentic-builder` skill holds the agent blueprint.
- **Rubric judge:** an AI agent (`.claude/agents/rubric-judge.md`) scored the work against the official rubric at every checkpoint. It gave 17/20 on the plan and 36/50 after the first build, and its top gaps were fixed in order: a Reject bug, the nudge-then-release timing, docs that didn't match the code, and an inflated counter.
- **Hooks:**
  - a quality gate (`.claude/hooks/quality-gate.sh`) builds the app after every Claude turn;
  - a prompt logger (`.claude/hooks/log-prompt.sh`) writes every prompt to PROMPTS.md.
- **Subagents and parallel sessions:**
  - a background agent built the business deck ([presentation/](presentation/)) while the app was being built;
  - near the end, two Claude Code sessions worked in parallel, one on the server and one on the UI. They agreed on data fields by message and each committed only its own files.
- **Skills and MCP servers:**
  - the frontend-design skill guided the "service ledger" redesign;
  - the Playwright MCP clicked through the demo like a judge and took the screenshots;
  - the Claude API skill was used to check the SDK calls (tool runner, effort, refusal fallbacks).
- **Inside the product:** Claude Opus 5.5 is the agent itself.

## What's next
- Real WhatsApp Business and booking-app connections, and table status from the billing system, so "table cleared" is automatic.
- Learning no-show risk from past nights, with a real payment gateway for the booking advance, and a forecast that uses real history across nights and outlets.

All data is made up. No client data or company code was used.
