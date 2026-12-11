# Problem: restaurant reservations and seating

**In one sentence:** On busy nights restaurants lose money twice: booked tables sit empty (no-shows, bad table fit) while walk-ins are turned away, because one stressed host juggles phone, WhatsApp, a paper register and the door.

## Who is affected
| Who | A bad day |
|---|---|
| **Host / front desk** | Phone and WhatsApp ringing, a queue at the door, a table double-booked, guessing wait times |
| **Guest** | Told "15 minutes", waits 40; booked table not ready |
| **Owner / GM (buyer)** | Empty tables at 8 PM while walk-ins leave; pays aggregators ₹50-100 per cover |

**The real need:** every seat filled at peak without the host doing paperwork. "Finally!" = the no-show table is already re-seated before the host notices.

## Impact and cost (estimates, mid-size Pune restaurant, 20 tables / 72 seats)
| Pain | Maths | Cost / month |
|---|---|---|
| No-shows | 30 bookings × 12% ≈ 4 tables × 3 covers × ₹750 × 10 busy nights | ≈ ₹90,000 |
| Manual booking handling | 60 requests/day × 3 min ≈ 3 h/day × 30 | ≈ 90 h (₹27,000) |
| Walk-aways (bad wait quotes) | 5 parties × ₹2,000 × 8 weekend nights | ≈ ₹80,000 |
| Bad table fit (2 guests at a 6-top) | seat-fit 68% at peak | lost covers, longer waits |
| Errors | ~2 double-bookings/week | bad reviews |

## Success (before → after), each proven by an in-app counter
| Outcome | Before → After | Counter |
|---|---|---|
| No-show tables re-seated | 0% → 60% | **No-shows rescued (₹ recovered)** |
| Requests handled without the host | 0% → 80% auto-handled **or queued for approval** | **Auto-handled / Escalated + host minutes saved** |
| Seat-fit at peak | 68% → 85% | **Seat-fit %** |

## Assumptions
- Requests arrive as free text (WhatsApp, web form, or a call the host types in one line); simulated in the demo.
- The host taps a table on the floor map to mark seated/cleared; this is the only manual input.
- Guest messages go to an in-app outbox (no real WhatsApp); guests opted in when booking.
- Aggregator bookings arrive by import (simulated).
- Adoption: one screen replaces the paper register and cuts calls, so hosts gain time on day one.

## Edge cases a judge might ask
1. **Privacy (DPDP Act 2023):** names and phones stay on our server; Claude gets booking IDs, party size and times, with phones redacted from messages. Guest data deleted after 90 days.
2. **AI wrong:** schema-validated tools; risky moves need approval; the rules fallback runs if the API fails.
3. Late guest arrives after the table was released: offered the next free table, top of waitlist.
4. Party of 8 with no single table: combining tables needs approval.
5. Two requests for the last table: server-side lock, first wins.
