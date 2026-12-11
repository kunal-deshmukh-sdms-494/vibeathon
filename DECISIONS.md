# Decisions: TableTurn, an AI Host Agent for reservations and seating

## Options
| Option | What users lose | Impact | Build risk | Demo risk |
|---|---|---|---|---|
| A. Adopt a product (District/Dineout, EazyDiner, OpenTable, SevenRooms) | ₹50-100/cover; aggregator owns guest data; no-shows and walk-ins still manual | Med | None | n/a |
| B. Digital register + floor map (no AI) | Host still types every request and watches for late guests | Low-Med | Low | Low |
| C. WhatsApp booking chatbot | Floor, no-shows and waitlist stay manual | Med | Med | Med |
| **D. Host Agent runs the floor (chosen)** | Needs trust; risky moves still need a tap | **High** | Med | Med (fallback) |

**Why D:** the biggest leak (no-shows + walk-aways, ≈ ₹1.7L/month) is a *timing* problem no host can watch all night; an agent can. **Priority:** 1) no-show rescue (biggest ₹, the wow), 2) free-text booking intake (most host hours), 3) seat-fit (needs 1 and 2 first).

## Trade-offs accepted
| Decision | Gave up | Why OK |
|---|---|---|
| JSON file store | Multi-outlet scale | One restaurant demo |
| Opus 5.5, effort `low` | Speed, cost | Understands messy Hinglish requests and weighs trade-offs; ~4 s per step; rules fallback |
| Simulated messages, aggregators, service clock | Real WhatsApp/APIs | Deterministic demo; same action functions plug into real APIs later |
| No logins | Roles, audit per user | Single host station |

## Must-haves (end to end)
1. **Live floor map, bookings, waitlist.**
2. **Agent intake:** free text → best-fit table → confirmation.
3. **Agent no-show rescue** with approval.

## Agent design
**Goal:** keep every seat filled at peak. Manual → automatic: typing bookings, picking tables, confirmation/reminder messages, chasing late guests, matching freed tables to the waitlist, wait quotes (when the k-th fitting table frees, `waitQuotes()`).

**Why an LLM:** rules flag late bookings and rank tables; Claude reads messy free text, picks which waitlist party fits a freed table, and writes the messages.

**Triggers:** new request (event, scripted or typed in), walk-in added (event), host marks table cleared (event), Auto-mode tick every 20 s that advances the simulated service clock 5 min (late guests, reminders).

**Tools** (Zod, each with `reason`):
| Tool | Risk |
|---|---|
| `get_floor_state` (read, IDs only) | auto |
| `suggest_tables(partySize, time)`: code ranks best-fit tables | auto |
| `create_booking(requestId, …, tableId)` party ≤ 6 | auto |
| `send_guest_messages(messages[])` batch, 6 templates | auto, rate-limited |
| `seat_waitlist_party(waitlistId, tableId)` | auto |
| `release_no_show(bookingId, waitlistId)`: only past grace and 5 min after the running-late message | **approval** |
| `find_table_combinations` + `combine_tables(requestId, tableIds[])` party > 6: joinable pairs from the floor plan, free for the whole turn; checked when queued and again on approval | **approval** |

**Human in the loop:** releasing a booked table and combining tables only. Approvals inbox: one-click Approve/Reject; Approve calls the same action, no LLM.

**Visible:** Agent Activity Feed (saw → decided → did, with reason, `mode: claude|fallback`). Counters: **Auto-handled**, **Escalated**, **No-shows rescued x/y (₹ at ₹750/cover)**, **Host minutes saved (3 min per auto task: booking, seating or message batch; estimate)**, **Seat-fit %** (seated covers ÷ seats at occupied tables).

**Guardrails:** allowlist, Zod inputs, `max_iterations` 8, 25 s timeout, run lock, rules fallback on error. **Cadence:** max 1 reminder and 1 running-late message per booking; tick skips items handled in the last 10 service-minutes; actions check state first and approvals are keyed (nothing done twice); mid-run triggers merge; ≤ 1 Claude run per tick (code pre-selects late bookings, model decides). **Data minimisation:** Claude gets IDs, party sizes, times, tags; names, phones and emails redacted from free text. The host's screen adds names back.

**Vs CRUD/chatbot:** they wait to be asked; the agent acts unprompted.

## The wow moment
Kulkarni ×4 (T7, 19:30) hasn't arrived. 19:40: agent sends a running-late message. 19:45: queues "Release T7 → seat Shah ×4 (waiting 25 min)". Host taps Approve → table-ready sent, **No-shows rescued +₹3,000**, Seat-fit rises.

## Out of scope
Deposits, real WhatsApp/aggregator APIs, multi-outlet, rostering, logins, billing.

## Stack
CLAUDE.md defaults, `agentic-builder` layout.

## Phases (T0 = 16:29)
| Time | Phase (working app at end) |
|---|---|
| 16:40-16:55 | Store, seed, floor map, bookings, waitlist |
| 16:55-17:10 | Actions, approvals, feed, simulate, rules fallback |
| 17:10-17:19 | Claude agent via tool runner (**core done T0+50**) |
| 17:19-17:39 | Auto-mode tick, counters, seat-fit, polish (**freeze T0+70**) |
| 17:39-17:59 | Judge fixes, PPT, README, push |

## Demo data (made up)
"Saffron Table", Koregaon Park, Pune. 20 tables (8×2, 8×4, 4×6 = 72 seats); 30 Saturday bookings 19:00-22:30; 4 waitlist walk-ins (incl. Shah ×4); 4 late-risk bookings 19:30-20:00 (12% of 30, incl. Kulkarni ×4 at T7); 3 scripted free-text requests (incl. a party of 8 birthday); 3 mis-fit seatings so Seat-fit starts at 69%. Counters start at 0.

## Risks and cut order
| Risk | Mitigation |
|---|---|
| Wow event mis-handled live | No-show scenario pinned in rules fallback; seeded, deterministic |
| API slow/down | 25 s timeout → fallback, logged |

**Cut order:** message tone variants → seat-fit chart → `combineTables` (party of 8 then goes to Approvals as "host to arrange"). Never cut: floor map, simulate, releaseNoShow, wait quotes, approvals, feed, counters. **If the core isn't done by 17:19, drop `combineTables` and the seat-fit chart.**

## Decision log
- 16:29 T0, problem recorded.
- 16:31 Plan written: option D, no-show rescue as the wow.
- 16:31 Judge 17/20; fixed Seat-fit, LLM role, cut order, redaction.
- 16:33 Plan approved; build started.
- 16:42 Core flow live on Claude (T0+13). Tailwind components, no shadcn (faster).
- 16:44 Outage drill: host switches Claude off live; rules keep running.
- 16:46 Judge 36/50; fixed Reject, nudge-then-release timing, combine validation, task counter; added a type-your-own request box.
- 17:09 Service watch is host-entered (Order taken, Food served): we have no kitchen data, so the app never claims to detect a slow kitchen. Deliberately not agent-driven yet.
- 17:15 Demand forecast covers tonight's known bookings only and warns, never blocks: no multi-night history, and blocking bookings would change the agent's behaviour. Deliberately not agent-driven yet.
- 17:24 Large parties: an explicit JOINABLE floor plan (never inferred from table numbers or zones) and one shared `checkCombo`/`findTableCombos` for Claude, the rules engine and approval, so all three apply the same rules.
- 17:24 Two Claude Code sessions in parallel (server / UI), agreeing data fields by message and committing only their own files.
- 17:36 Final judge 43/50; a release approval now re-checks that the waiting party can still take the table.
