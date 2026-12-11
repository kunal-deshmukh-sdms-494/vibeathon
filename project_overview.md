# TableTurn: project overview

A single document explaining what we built, why, how it is different, which AI models it uses, and what everything costs. All money figures are **estimates** for one made-up restaurant ("Saffron Table", 20 tables, 72 seats, Koregaon Park, Pune). The data in the app is made up too.

---

## 1. The problem in one breath
At peak dinner time, booked tables sit empty because of no-shows and bad fits, while walk-ins are turned away. One host is juggling the phone, WhatsApp, a paper register and the door. No person can watch every booking and every table every minute.

**Who feels it**

| Who | Their bad night |
|---|---|
| Host at the front desk | Phones ringing, a queue at the door, guessed wait times, a double-booked table |
| Guest | Told "15 minutes", waits 40; the booked table isn't ready |
| Owner or GM (the buyer) | Empty tables at 8 PM while walk-ins leave; pays booking apps ₹50-100 per guest |

---

## 2. What we built: TableTurn
**An AI host agent that runs the floor. The host just approves.**

TableTurn is a host-stand screen with an AI agent (Claude Opus 5.5) working behind it. The agent doesn't just chat: it changes real things in the app, such as bookings, seating and messages, and it shows every step it takes.

| The agent does this on its own | The host approves with one tap |
|---|---|
| Reads booking messages in English or Hinglish, picks the best table, books it, confirms | Giving a late guest's table to someone waiting |
| Sends reminders, "running late?" messages and honest wait-time quotes | Joining tables for a party of more than 6 |
| Seats waiting walk-ins the moment a table that fits is free | |
| For big parties, finds tables that can be joined, or offers the nearest later time | |

**What the host sees on one screen**
- **The floor map.** Every table shows a word (Seated, Held, Late, Free) as well as a colour. Chairs fill in as guests sit.
- **"Needs your decision".** The approvals inbox: each card shows the proposal, the agent's reason and its checks.
- **The agent activity feed.** Each step shows what it saw, what it did and why, and whether Claude, the rules engine or the host did it.
- **Impact counters.** Handled by the agent, Waiting for you, No-shows rescued (₹), Host time saved, and Seat-fit (69% at the start; the target is 85%).
- **Extra tools for the owner:**
  - a demand forecast of tonight's bookings, in 15-minute slots;
  - a service watch, where the host taps Order taken and Food served;
  - a Needs attention list for slow tables, with Normal, Busy and Short-staffed settings.
- **Demo controls.** Simulate a booking message, a walk-in, a late guest or time passing, or type your own guest message. You can also turn on Auto mode, or run the Outage drill to switch Claude off live.

---

## 3. How the agent works (the story)
1. **Something happens:** a booking message arrives, a walk-in is added, a table is cleared, or the timer ticks, every 20 seconds in Auto mode.
2. **Plain code checks the floor first.** It finds what needs attention: late bookings, free tables, reminders due. If nothing needs attention, the AI isn't called at all, so that costs nothing.
3. **Claude decides,** using 8 tools. Each tool is a real app function with a typed, checked input, and each call carries a one-line reason:
   - read the floor;
   - suggest tables;
   - book a table (6 guests or fewer);
   - find tables that can be joined;
   - send guest messages;
   - seat a waiting party;
   - release a no-show's table *(needs approval)*;
   - join tables *(needs approval)*.
4. **Risky moves only go to the inbox.** Nothing changes until the host taps Approve, and the proposal is checked again at that moment.
5. **Everything is logged** in the activity feed, and the counters update.

**The "wow" moment.** The Kulkarni family (4 guests, table T7, 19:30) don't arrive.
- At 19:40 the agent sends one "running late?" message.
- At 19:45, past the 15-minute grace period and 5 minutes after that message, it asks: "Release T7 and seat the Shah family, who have waited 25 minutes?"
- One tap. Shah is seated, 1 no-show is rescued and ₹3,000 recovered.
- If the host says no, the agent never asks again.

**Safety rails**
- Only the tools on a fixed list can be used, and every input is checked against a schema.
- At most 8 tool rounds per run, and a 25-second timeout.
- A run lock means two runs never overlap.
- At most one message of each kind per guest.
- Each approval is queued only once.
- **Privacy:** Claude never sees guest names, phone numbers or emails, only IDs, party sizes, times and needs. The host's screen adds the names back. This follows the data-minimisation idea in India's DPDP Act 2023.
- **Fallback:** if Claude is slow, down or switched off, a rules engine calls the *same* functions, so service never stops.

---

## 4. What we did, step by step (11 December 2026)

| Time | What happened |
|---|---|
| Before the event | Set up the toolkit: project rules, slash commands (/kickoff, /checkpoint, /pitch, /finish, /demo and more), the rubric-judge agent, a build-check hook and a prompt-logger hook |
| 16:29 | **Kickoff.** Recorded the problem statement. Wrote PROBLEM.md (who hurts, ₹ cost, before→after targets) and DECISIONS.md (4 options compared, agent design, what to cut). The plan judge scored it **17/20** and its fixes were applied |
| 16:33-16:43 | **Build.** Data store and floor screen, then actions, approvals, feed and simulate, then the Claude agent with the rules fallback. The core flow worked on live Claude by 16:42 |
| 16:43-16:52 | **Checkpoint.** The judge scored **36/50**. Fixed its gaps: Reject now sticks, the release waits 5 minutes after the nudge, combinations are validated, the counter is accurate, and the docs match the code |
| 16:56-16:59 | **Polish.** A full "service ledger" redesign in ivory, aubergine, olive and brass, with status words on every table and urgent approval cards |
| 16:56-17:01 | **Pitch,** in parallel. A 10-slide business deck, a 2-minute script, a 30-second version and judge Q&A (presentation/) |
| 17:09 | Service Pressure setting, host-entered service watch and the Needs attention list |
| 17:15 | Demand forecast: arrival waves, crowd load and booking-pace guidance |
| 17:24 | **Large parties:** a floor plan of which tables can be joined, plus one shared checker for Claude, the rules engine and approval. The party of 8 gets T17 + T18 |
| 17:18-17:31 | A **second Claude Code session** worked on the UI in parallel (the joined-table card and the layout). The two sessions agreed data fields by message and each committed only its own files |
| 17:33-17:42 | **Finish.** README, prompt notes, final judge **43/50**, a bug fix (a release now re-checks that the waiting party can still take the table), then a re-check at **45/50**. Pushed to GitHub |
| 17:38 | **Demo dry run:** the full click path on live Claude, from a fresh start |

Repository: https://github.com/kunal-deshmukh-sdms-494/vibeathon (branch `kunal-deshmukh`)

---

## 5. What makes us different from competitors
The market players we compared: **District / Dineout, EazyDiner** (booking apps), **OpenTable, SevenRooms** (reservation platforms), a plain digital register, and a WhatsApp chatbot.

| | Booking apps (District/Dineout, EazyDiner) | Reservation platforms (OpenTable, SevenRooms) | WhatsApp chatbot | Digital register (no AI) | **TableTurn** |
|---|---|---|---|---|---|
| Who does the work | Guest books, host manages | Host manages with better tools | Bot takes bookings only | Host types everything | **The agent does it; host approves risky moves** |
| No-shows | Host notices and acts by hand | Mostly host-driven | Not handled | Not handled | **Agent nudges, then proposes re-seating; one tap** |
| Walk-ins and waitlist | Largely manual | Tools for the host | Not handled | Manual | **Auto-seated, with live wait quotes** |
| Messy messages (Hinglish) | Booking forms | Booking forms | Partly | Host types it in | **Reads free text, English or Hinglish** |
| Guest data | The app keeps it | The restaurant | The restaurant | The restaurant | **The restaurant; the AI never sees names or phone numbers** |
| Cost model | ₹50-100 per guest booked | Subscription | Subscription | Low | **AI cost per run; no per-guest fee (see section 7)** |
| If the AI or internet fails | n/a | n/a | Bot stops | n/a | **Rules engine keeps running (Outage drill)** |

*This comparison is from our own analysis for the pitch (DECISIONS.md), not a feature audit of each product.*

**Our unique points, in one line each**
1. **An agent, not a form.** It acts on events and on a timer, and it does the work. The host only approves the risky moves.
2. **No-show rescue end to end:** it detects the no-show, nudges the guest, matches the table to the best waiting party, and asks once. Money that's otherwise lost is recovered and shown in ₹.
3. **Guests use the channels they already have,** like WhatsApp and phone calls, even in Hinglish. There's no app to download.
4. **Explainable and safe:**
   - every step is shown with its reason, and risky steps wait for a human;
   - the AI never sees guest names or phone numbers;
   - a rules fallback takes over if the AI fails.
5. **The real floor plan.** Large parties only get tables that staff can actually push together and that are free for the whole 90 minutes.
6. **Built for the host stand:** status words as well as colours, one-tap decisions, it works on a phone over Wi-Fi, and the counters prove the value live.

---

## 6. The models we used

### Inside the product (TableTurn's agent)

| Model | Used for | Settings | List price (per million tokens) |
|---|---|---|---|
| **Claude Opus 5.5** (`claude-opus-5-5`) | The host agent: reads messages, decides, calls the 8 tools, writes the guest messages | effort `low` (faster and cheaper), at most 4,000 output tokens per call, at most 8 tool rounds, 25 s timeout | $4 input, $20 output |
| **Claude Opus 4.8** (`claude-opus-4-8`) | Only a refusal fallback: used if Opus 5.5 declines a request on safety grounds. Named explicitly so we know exactly which model it is | Same request | $5 input, $25 output |
| **Rules engine** (no AI) | Backup when Claude is slow, down or switched off (Outage drill). Uses the same app functions | Plain code | ₹0 |

**Why Opus 5.5 at low effort:** it understands messy Hinglish and weighs trade-offs well, like which waiting party best fits a freed table. Low effort keeps each step at about 4-8 seconds. **No Fable model is used anywhere;** this is a hard project rule.

### To build the project (development)

| Tool | Model | Role |
|---|---|---|
| Claude Code (main session) | Claude Opus 5.5 | Planned, built, tested and documented the whole app |
| Rubric judge (custom agent) | Opus | Scored the work against the official rubric at each checkpoint: 17/20 on the plan, then 36, 43 and 45 out of 50 |
| Pitch-deck helper agent | Claude Opus 5.5 | Built the 10-slide deck and the script in the background |
| Second Claude Code session | Claude | Worked on the UI in parallel with the server work |
| Playwright (browser tool) | n/a | Clicked through the demo like a judge and took the screenshots |

---

## 7. Costing

### 7a. What the problem costs the restaurant (estimates, from PROBLEM.md)

| Pain | The maths | Per month |
|---|---|---|
| No-shows | 30 bookings × 12% ≈ 4 tables × 3 guests × ₹750 × 10 busy nights | **≈ ₹90,000** |
| Host time on bookings | 60 requests/day × 3 min ≈ 3 h/day × 30 days | **≈ 90 hours (≈ ₹27,000)** |
| Walk-aways (bad wait quotes) | 5 parties × ₹2,000 × 8 weekend nights | **≈ ₹80,000** |
| **Total** | | **≈ ₹2 lakh a month** |

*Basis: the 12% no-show rate, ₹750 per guest and the request counts are our planning assumptions, not measured data. In a pilot, TableTurn's own counters replace them after the first month.*

**Numbers built into the app's counters:** ₹750 per guest rescued, 3 host minutes saved per task the agent handles, a 90-minute table turn, a 15-minute grace period, and a "running late?" message at 10 minutes.

### 7b. What the AI costs to run (an estimate, not yet measured)
Assumptions:
- one agent run ≈ 3 model rounds;
- ≈ 18,000 input tokens in total (instructions, the 8 tool definitions and the floor snapshot, resent each round);
- ≈ 1,500 output tokens;
- an assumed ₹88 per US$.

| Item | Maths | Cost |
|---|---|---|
| One agent run | 18,000 × $4/M + 1,500 × $20/M ≈ $0.10 | **≈ ₹9** |
| One busy night | 60-100 runs (booking messages plus timer ticks that find work; idle ticks cost nothing) | **≈ ₹550-900** |
| One month (30 nights) | | **≈ ₹16,000-27,000** before savings |

**How to bring it down** (next steps, not built yet):
- **Prompt caching:** the instructions and tool definitions are the same every time, and cached input costs $0.20/M instead of $4/M. That should cut the input cost sharply.
- The rules engine already handles a run for ₹0 whenever Claude is off.
- Measure the real cost by logging each run's token usage in a pilot.

### 7c. How that compares
- **Booking-app commission:** if all 30 nightly bookings (≈ 90 guests) came through an app at ₹50-100 per guest, that's ≈ ₹4,500-9,000 a night, or ≈ ₹1.35-2.7 lakh a month.
- **TableTurn's AI cost:** ≈ ₹16,000-27,000 a month before caching. It goes after ≈ ₹2 lakh a month of leakage.
- **Break-even:** rescuing about **1 no-show table of 4 guests a night (₹3,000)** more than pays for a night of AI runs.

We have **not** set a product price. That's a business decision for later; one option is a flat monthly fee, with no per-guest commission.

---

## 8. What we deliberately did not build (and why)
- **Real WhatsApp and booking-app connections:** simulated, so the demo is the same every time. The agent's actions are ordinary app functions, so real channels plug in later without changing the agent.
- **A separate guest booking page:** guests keep using WhatsApp, calls or booking apps, and the agent reads those messages.
- **Deposits, multiple outlets, staff rosters, logins and billing:** cut so we could finish the money-losing flow, the no-show rescue, from start to end.
- **A database:** a JSON file is enough for one restaurant's host stand.

## 9. What's next
1. Real WhatsApp Business and booking-app connections, and table status from the billing system, so "table cleared" is automatic.
2. Learn each guest's no-show risk from past nights, ask high-risk bookings for deposits, and base the forecast on real history.
3. Turn on prompt caching and log the real AI cost per night.
4. A dashboard for owners with several outlets, comparing seat-fit and table turns.

## 10. Where to find things
| What | Where |
|---|---|
| Problem analysis | `PROBLEM.md` |
| Options, trade-offs and decision log | `DECISIONS.md` |
| Run steps and demo walkthrough | `README.md` |
| Every prompt used, with "What it did" notes | `PROMPTS.md` |
| Pitch deck, script and judge Q&A | `presentation/TableTurn-Pitch.pptx`, `presentation/PITCH.md` |
| Screenshots | `docs/screenshots/` |
| The agent's code | `server/agent/` (run.js, tools.js, perceive.js, fallback.js) |
