# TableTurn: pitch script, demo path and judge Q&A

Deck: `presentation/TableTurn-Pitch.pptx` (10 slides, speaker notes on every slide). Rebuild with
`NODE_PATH=/home/stark/ppt-tools/node_modules node presentation/build-pitch.cjs`.

---

## 2-minute speaking script

Speak slowly. Each agent step in the live demo takes about 5 to 15 seconds, so keep talking while it works.

**Hook (0:00 to 0:15)** *(slide 1)*
"Saturday, 8 PM, at a busy Pune restaurant. Table 7 is booked, and empty. At the door, a family of four is about to walk away. Both happen at the same time, every weekend. This is TableTurn: an AI host that fills every seat at peak."

**Problem (0:15 to 0:30)** *(slide 2)*
"One host is juggling the phone, WhatsApp, a paper register and the door. Nobody can watch the clock all night, so late guests go unchased and wait times are guesses."

**Impact (0:30 to 0:40)** *(slide 3)*
"For a 20-table restaurant we estimate about ₹90,000 a month lost to no-shows, ₹80,000 to walk-aways, and 90 hours of host time. Close to ₹2 lakh a month."

**Solution (0:40 to 0:50)** *(slide 4)*
"TableTurn is an AI agent that does the host's busywork: it books from messages, picks the best-fit table, seats walk-ins and chases late guests. The host only approves the risky moves. Let me show you."

**Live demo (0:50 to 1:35)**
[DEMO: switch to the app. Click **Reset demo**, then **New booking message**.]
"A booking message comes in. The agent reads it, picks a table, books it and confirms. Every step shows in this feed, with the reason."

[DEMO: click **New booking message** again. Point at the feed, then the **Bookings** tab.]
"This one is Hinglish and needs wheelchair access. The agent puts them at table T8, in the step-free main hall."

[DEMO: click **Kulkarni hasn't arrived**. Clock goes to 19:40.]
"7:40. Kulkarni, four people on table 7, hasn't arrived. The agent sends a polite 'running late?' message."

[DEMO: click **Kulkarni hasn't arrived** again. Clock goes to 19:45; the **Needs your decision** card appears.]
"7:45, past the grace period. Now it asks me: give table 7 to the Shah family, who've waited 25 minutes?"

[DEMO: click **Approve**. Point at the counters and the Seat-fit bar.]
"One tap. Shah is seated, the table-ready message is sent. One no-show rescued, ₹3,000 recovered, and seat-fit is up from 69 percent."

**Value and trust (1:35 to 1:50)** *(slide 7 or stay on the app)*
"The host gets hours back, guests get honest answers, and the owner wins back money. The AI never sees guest names or phone numbers, and if it goes down, a rules engine keeps the floor running."

**Close (1:50 to 2:00)** *(slide 10)*
"We built it with Claude Code and had an AI judge check us at every step. TableTurn: every seat filled at peak, and the host just approves. Thank you."

---

## 30-second version

"At peak, restaurants have booked tables sitting empty while walk-ins walk away, because one host is juggling the phone, WhatsApp, a paper register and the door. For one 20-table Pune restaurant we estimate that leaks about ₹2 lakh a month. TableTurn is an AI host agent. It reads booking messages in English or Hinglish, books the best-fit table, seats walk-ins, chases late guests, and offers no-show tables to people waiting. The host only approves the risky moves, in one tap. Every seat filled at peak."

---

## Demo click path

1. **Reset demo** (top right). The clock shows 19:30; "Handled by the agent", "Waiting for you", "No-shows rescued" and "Host time saved" are all 0. The Seat-fit bar shows 69% at 19:30, with the 85% target marked.
2. **New booking message**: the English request. Wait for the feed to show the booking and the confirmation.
3. **New booking message** again: the Hinglish request, "4 log ke liye 8:45 pe table milega? wheelchair access chahiye". Point at the feed, then open the **Bookings** tab: the guest is booked at T8 in the step-free main hall.
4. **Kulkarni hasn't arrived**: the clock moves to 19:40 and the agent sends Kulkarni a "running late?" message.
5. **Kulkarni hasn't arrived** again: the clock moves to 19:45, T7 turns red ("Late 15m"), "Waiting for you" shows 1, and the **Needs your decision** panel shows "Release T7 (Kulkarni, 4, 15 min late) → seat Shah (4, waiting 25 min)" with the reason.
6. **Approve**: Shah is seated at T7 and the table-ready message is sent. Counters: "No-shows rescued" 1/1 with ₹3,000 recovered, and the Seat-fit bar moves up from 69%.
7. *(Optional)* Type your own request in the box, for example "table for 3 at 10pm, one vegan", and click **Send**.
8. *(Optional)* Click **Outage drill** (top right) to switch Claude off, then **Walk-in arrives**. The rules engine seats or quotes the walk-in, and the feed marks it as the fallback. Click **Outage drill** again to switch Claude back on.
9. *(Optional, the joined-table moment)* Click **New booking message** a third time: Rohan, birthday, 8 guests at 21:00. T17 and T18 get a dashed brass outline on the floor, and the approval card shows the join chit: "T17 (6 seats) + T18 (6 seats) = 12 seats for 8 guests", 4 extra seats, "Floor plan: T17 and T18 can be pushed together", and birthday and cake. Click **Show on floor**, then **Approve**: the outline clears and the Bookings tab shows Rohan on T17+T18. (A pace warning also shows on the card; Approve still works.)
10. *(Optional, the guest side)* Click **Guest booking page** in the demo controls. Choose 4 guests and a time, enter a name and mobile number, click **Continue to advance payment**, keep **UPI**, enter `demo@upi`, and click **Pay ₹300 and book**. Within seconds the page shows "You're booked: Table T… ", and the booking appears in the host stand's Booking messages and Bookings tabs. Demo card: 4111 1111 1111 1111, 12/28, CVV 123.

### If something goes wrong
- **Anything looks off:** click **Reset demo**. It restores 19:30 with fresh data.
- **The agent is slow or the API fails:** use the outage drill. The rules engine handles the same events, so the story still works.
- **Waiting on a step:** each agent step takes about 5 to 15 seconds. Keep talking: explain what it is reading and why.
- **No "Needs your decision" card after step 5:** check the clock reads 19:45. If not, click **Kulkarni hasn't arrived** once more.
- **Backup:** slide 6 has screenshots of the whole no-show rescue.

---

## Judge Q&A

**1. Why this approach over the others?**
We looked at aggregator apps, a digital register and a WhatsApp chatbot. Aggregators charge ₹50 to 100 per guest, own the guest data and still leave no-shows to the host; a register and a chatbot only digitise one piece. The biggest leak is a timing problem: someone has to watch the clock all night, and an agent can do that while a person can't.

**2. What did you cut, and why?**
A real payment gateway (the ₹300 advance on the guest booking page is a demo checkout), real WhatsApp and aggregator connections, multi-outlet, staff rosters, logins and billing. We cut them on purpose to nail the one flow that loses the most money, the no-show rescue, from start to finish. The agent's actions are ordinary app functions, so real channels can plug in later without changing the agent.

**3. How did you use AI tools beyond generating code?**
Claude Code wrote the problem analysis and the decision record before any code. A separate AI judge agent scored us against the official rubric at each checkpoint: 17 out of 20 on the plan, 36 out of 50 after the first build. We fixed its top gaps in order. A build check ran after every change, a browser tool clicked through the demo like a judge and took the screenshots, and every prompt is logged in PROMPTS.md.

**4. How would it work in the real world, and scale?**
Messages would come and go through the WhatsApp Business API. Bookings would be imported from aggregators like District or EazyDiner, and table status would come from the POS, so "table cleared" is automatic. For many outlets, each restaurant gets its own floor and agent, with one owner dashboard, and the JSON file store moves to a proper database.

**5. What was the hardest part, and how did you solve it?**
Making the agent trustworthy. Plain code picks out what needs attention, like which bookings are past grace and which tables fit, and the AI decides what to do and writes the messages. Risky moves go to the "Needs your decision" panel for the host. Messages are limited to one per guest per type. If the AI is slow or down, a rules engine takes over, so the floor and the demo never break.

**6. What if the AI releases a table and the guest then shows up?**
It can't release a table on its own. It waits for the 15-minute grace period and 5 more minutes after the "running late?" message, then asks the host, and if the host says no it never asks again. The real-world next step is to offer that late guest the next free table and put them at the top of the waitlist.

**Be ready for: privacy.**
Guest names and phone numbers never go to the AI. It sees booking IDs, party sizes, times and needs like "wheelchair", and the host's screen adds the names back. Under the DPDP Act 2023 we'd take consent at booking and delete guest data after 90 days.

---

**"Is the ₹300 payment real?"**
"No, and the page says so. It's a demo checkout: it validates UPI IDs, card numbers and banks like a real one, but no money moves, and card, UPI and bank details never leave the guest's browser. Only the payment method and a reference go to the restaurant. Plugging in a real payment gateway is our next step, and the advance is what cuts no-shows at the source."

## Backup prompt for an external slides tool (for example Gamma)

Paste this if the PowerPoint file can't be used:

```
Create a 10-slide business pitch deck for "TableTurn", an AI host agent for restaurants. Audience: hackathon judges and restaurant owners. Tone: confident, simple, non-technical. Use a dark theme with orange accents, big numbers, few words per slide, and speaker notes.

1. Title: "TableTurn: an AI host that fills every seat at peak". Demo restaurant: Saffron Table, Koregaon Park, Pune (20 tables, 72 seats, Saturday dinner, made-up data).
2. The problem: Saturday 8 PM, one host juggles the phone, WhatsApp (half in Hinglish), a paper register and the door. Booked tables sit empty (no-shows, poor table fit) while walk-ins are told "15 minutes", wait 40, and leave.
3. Why it matters (label as estimates): no-shows about ₹90,000/month; walk-aways about ₹80,000/month; manual booking handling about 90 host hours/month (₹27,000); seat-fit only 69% at peak. Total close to ₹2 lakh a month for one restaurant.
4. Our solution: an AI host agent that runs the floor. Example: a guest writes "4 log ke liye 8:45 pe table milega? wheelchair access chahiye" and the agent books a table in the step-free hall and sends the confirmation. It also seats walk-ins when a table frees, sends reminders and honest wait times, and chases late guests. Guests can also book on a simple web page and pay a ₹300 advance by UPI, card or netbanking; the agent picks their table.
5. Meet the agent: before (host types bookings, guesses table fit and wait times, watches the door) vs after (agent does it). The human approves only two risky moves: giving a booked table away, and joining tables for a party over 6. A "no" is final. Live counters: handled by the agent, waiting for you, no-shows rescued (₹), host time saved, seat-fit (69% at 19:30, target 85%).
6. The wow moment: 19:40 Kulkarni (party of 4, table 7) is late, so the agent sends "running late?". 19:45 the agent asks: release table 7 to the Shah family, waiting 25 minutes? The host taps Approve: Shah seated, 1/1 no-show rescued, ₹3,000 recovered, seat-fit up from 69%.
7. Benefits: host gets about 3 hours a day back; guests get instant, honest answers in English or Hinglish; owner re-seats no-show tables, avoids ₹50-100 per guest aggregator fees and keeps guest data. Targets: no-show tables re-seated 0% to 60%; booking requests handled by the agent 0% to 80%; seat-fit 69% to 85%.
8. Why this approach: compared aggregator apps (District/Dineout, EazyDiner, OpenTable, SevenRooms), a digital register and a WhatsApp chatbot; chose the AI host agent because no-shows are a timing problem no person can watch all night. Key decisions: start with the biggest leak, human approves anything risky, a rules engine keeps the floor running if the AI is off, the AI never sees guest names or phone numbers. Cut on purpose: a real payment gateway (the ₹300 advance is a demo checkout), real WhatsApp links, multi-outlet, staff rosters, logins, billing.
9. How we used AI to build it: Claude Code (Claude Opus 5.5) planned and built it end to end in 90 minutes; an AI judge scored the work on the official rubric at each checkpoint (17/20 on the plan, 36/50 after the first build, gaps fixed); automatic checks after every change; a browser robot tested the demo and took screenshots; every prompt logged. Headline: "Faster, verified, higher quality".
10. What's next: real WhatsApp Business and aggregator connections, a real payment gateway for the ₹300 booking advance, learning no-show risk from history, a multi-outlet dashboard with seat-fit and table-turn forecasts. Closing line: "Every seat filled at peak. The host just approves."
```
