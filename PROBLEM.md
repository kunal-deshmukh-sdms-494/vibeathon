# Problem: restaurant reservations and seating

**In one sentence:** At peak, booked tables sit empty (no-shows, bad fit) while walk-ins are turned away, because one host juggles phone, WhatsApp, a paper register and the door.

## Who is affected
| Who | A bad day |
|---|---|
| **Host / front desk** | Phones ringing, queue at the door, double-booked table, guessed wait times |
| **Guest** | Told "15 minutes", waits 40; booked table not ready |
| **Owner / GM (buyer)** | Empty tables at 8 PM while walk-ins leave; pays aggregators ₹50-100/cover |

**The real need:** every seat filled at peak, no host paperwork. "Finally!" = the no-show table is re-seated before the host notices.

## Impact and cost (estimates, mid-size Pune restaurant, 20 tables / 72 seats)
| Pain | Maths | Cost / month |
|---|---|---|
| No-shows | 30 bookings × 12% ≈ 4 tables × 3 covers × ₹750 × 10 busy nights | ≈ ₹90,000 |
| Manual booking handling | 60 requests/day × 3 min ≈ 3 h/day × 30 | ≈ 90 h (₹27,000) |
| Walk-aways (bad wait quotes) | 5 parties × ₹2,000 × 8 weekend nights | ≈ ₹80,000 |
| Bad table fit (2 guests at a 6-top) | Seat-fit 68% at peak | lost covers, longer waits |

## Success (before → after), each proven by an in-app counter
| Outcome | Before → After | Counter |
|---|---|---|
| No-show tables re-seated | 0% → 60% | **No-shows rescued x/y (₹ recovered)** |
| Requests handled by the agent | 0% → 80% (auto, or host taps once to approve) | **Auto-handled / Escalated + host minutes saved** |
| Seat-fit (seated covers ÷ seats at occupied tables) | 68% → 85% | **Seat-fit %** |

## Assumptions
- Requests arrive as free text (WhatsApp, web form, or a call the host types in one line); simulated.
- The host taps a table to mark seated/cleared: the only manual input.
- Guest messages go to an in-app outbox; guests opted in when booking.
- Aggregator bookings arrive by import (simulated).
- Adoption: one screen replaces the paper register; hosts gain time on day one.

## Edge cases a judge might ask
1. **Privacy (DPDP Act 2023):** names and contacts stay on our server; Claude gets guest IDs, party sizes and times (names, phones, emails redacted). Deleted after 90 days.
2. **AI wrong:** schema-validated tools, risky moves need approval, rules fallback if the API fails.
3. Late guest after release: next free table, top of waitlist.
4. Party of 8: combining tables needs approval.
5. Two requests for the last table: server-side lock, first wins.
