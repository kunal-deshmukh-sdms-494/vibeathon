# TableTurn presenter guide

Keep this file open while you present. It has the commands, a tour of every button, the script and the answers for judges.

---

## 1. Commands

All commands run from the project folder:
```bash
cd /home/stark/workspace/vibeathon
```

| You want to… | Run this |
|---|---|
| **Start the app** | `npm run dev` (API on :4000 and web on :5173; leave this terminal open) |
| **Stop the app** | Press `Ctrl+C` in the terminal running `npm run dev` |
| **Restart the app** | `Ctrl+C`, then `npm run dev` again |
| **"Port already in use" error** | `fuser -k 4000/tcp 5173/tcp` then `npm run dev`. This stops whatever holds TableTurn's two ports, for example a copy started by Claude |
| **Reset the demo data (app running)** | Click **Reset demo** in the app, or `curl -X POST localhost:4000/api/reset` |
| **Reset the demo data (app stopped)** | `npm run seed`. Only use this when the app is stopped: a running server keeps its own copy and would overwrite it |
| **Full clean restart** (before presenting) | `fuser -k 4000/tcp 5173/tcp; npm run seed && npm run dev` |
| **Run without Claude** (no internet or no key) | `AGENT_MODE=rules npm run dev`. The rules engine does everything |
| **Find the phone URL** | `hostname -I \| awk '{print $1}'`, then open `http://<that-IP>:5173` on a phone on the same Wi-Fi |
| **Check the app still builds** | `npm --prefix client run build` |
| **Open the pitch deck** | `xdg-open presentation/TableTurn-Pitch.pptx` |
| **First time on another laptop** | `git clone https://github.com/kunal-deshmukh-sdms-494/vibeathon.git && cd vibeathon && npm run setup`, then put `ANTHROPIC_API_KEY=your-key-here` in a `.env` file and run `npm run dev` |

**URLs:**
- Laptop: http://localhost:5173
- Phone (today's Wi-Fi): http://192.168.30.65:5173

---

## 2. A tour of the screen

```
┌ HEADER: TableTurn · Saffron Table · 19:30 clock · "Claude Opus 5.5 is on duty" · Auto mode · Outage drill · Reset demo ┐
├ DEMO CONTROLS: [type a guest's message] [Send] [New booking message] [Walk-in arrives] [Kulkarni hasn't arrived] [+5 min] ┤
├ (red banner "1 waiting for you … Review" appears only when something needs your decision)                               ┤
├ COUNTERS: Handled by the agent │ Waiting for you │ No-shows rescued (₹) │ Host time saved │ Seat-fit bar (69% → 85%)    ┤
├──────────────── LEFT ────────────────────────────┬──────────────── RIGHT ──────────────────┤
│ Tonight's floor: Main hall, Window, Courtyard    │ Needs your decision (Approve / Reject)  │
│ Tap a table: details, Mark table cleared,        │ Needs attention (service pressure)      │
│   service watch                                  │ Agent activity (the feed)               │
│ Tabs: Waitlist · Bookings · Booking messages ·   │                                         │
│   Messages sent · Demand forecast                │                                         │
└──────────────────────────────────────────────────┴─────────────────────────────────────────┘
```

### Header
- **Clock (19:30):** the simulated service time. It moves only when you click a demo button or turn on Auto mode.
- **"Claude Opus 5.5 is on duty":** the AI is live. A spinner and the word "working" mean it is thinking. "Rules engine on duty (Claude off)" means the fallback is running.
- **Auto mode:** the agent checks the floor every 20 seconds, and each check moves the clock 5 minutes. Use it only at the end, to show "it runs on its own". Keep it **off** during the scripted demo.
- **Outage drill:** switches Claude off live, so the rules engine takes over. Click again to switch Claude back on.
- **Reset demo:** back to Saturday 19:30 with fresh data, and Auto mode off.

### Demo controls (each one simulates something happening in the restaurant)

| Button | What happens | What you'll see |
|---|---|---|
| **Type a message + Send** | A guest message arrives through the web form. Example: "table for 3 at 10pm, one vegan" | The agent books it and sends a confirmation. It doesn't pick up a name typed in the message, so leave names out |
| **New booking message** | The next scripted message. 1st: Ananya, anniversary, 2 at 9:30 (WhatsApp). 2nd: Deshpande, Hinglish, 4 at 8:45, wheelchair. 3rd: Rohan, birthday, 8 at 9pm | 1st → booked at T2, a quiet window table. 2nd → booked at T8, step-free Main hall. 3rd → card "Join T17 + T18 for Rohan, 8 guests at 21:00" (6 + 6 seats) |
| **Walk-in arrives** | A walk-in party joins the waitlist (Kulkarni-Rane 2, Bhosale 4 with a toddler, Lobo 2) | The agent seats them if a table fits now, or sends a wait-time quote |
| **Kulkarni hasn't arrived** | 1st click: the clock goes to 19:40. 2nd click: 19:45 | 19:40: the agent sends Kulkarni a "running late?" message. 19:45: T7 turns red, and the card "Release T7 → seat Shah" appears. It only works until the rescue is done |
| **+5 min** | The service clock moves 5 minutes | The agent does whatever is now due: reminders, seating, late guests |

### Counters
- **Handled by the agent:** tasks the agent did on its own (bookings, seatings, message batches).
- **Waiting for you:** decisions waiting for the host. It turns red when above 0.
- **No-shows rescued:** for example 1/1 and ₹3,000 recovered (4 guests × ₹750).
- **Host time saved:** 3 minutes per task the agent handled (an estimate).
- **Seat-fit:** seated guests ÷ seats at occupied tables. It starts at 69%, and the target line is at 85%.

### The floor
- Each table shows a status word as well as a colour:
  - **Seated** (green): guests are at the table;
  - **Held** (hatched): kept for a booking;
  - **Late** (red, pulsing): the booked guest hasn't arrived;
  - **Free** (dashed): nobody is there.
- **Dark chairs** are seated guests and **empty chairs** are free seats, so a half-empty table is easy to spot.
- A **dashed brass outline** means the agent has proposed joining that table with another. The strip above the floor has a **Decide** button.
- **Tap any table** to open its details: who is there, until when, and the next booking.
  - **Mark table cleared** frees the table, and the agent then seats someone from the waitlist.
  - **Start service watch**, then **Order taken**, then **Food served** track how service is going at that table. These steps are entered by the host.

### Right column
- **Needs your decision:** the approval cards. Each one shows the proposal, the agent's reason and its checks. Click **Approve** or **Reject** **once**, then wait; a second click shows an error. For a join card, **Show on floor** highlights the tables.
- **Needs attention:**
  - **Service pressure** is Normal, Busy or Short-staffed. The demo alert targets are order within 8/6/5 minutes and food within 15/12/10.
  - Tables on a service watch that run past their target show here, with a one-tap next step.
- **Agent activity:** the feed, newest first. "Saw" is what the agent noticed, "Did" is what it changed, "Event" is something that happened, "Summary" is its one-line wrap-up, and a red tint means "asked you". Each entry says who did it (Claude, the rules engine or the host) and why.

### Tabs under the floor
- **Waitlist:** walk-ins waiting, how long they've waited, and their quoted wait.
- **Bookings:** all bookings. A joined table shows as "T17+T18".
- **Booking messages:** incoming requests and their status: booked, waiting for your approval, offered another time, or needs the host.
- **Messages sent:** every message the agent sent to guests.
- **Demand forecast:**
  - tonight's bookings in 15-minute slots: guests arriving, and how full the room will be;
  - the **Comfortable pace** slider lowers the pace limit, and busy slots turn red with a calmer slot to offer instead;
  - it only warns, and never blocks a booking.

---

## 3. The demo: what to click and what to say (about 2 minutes 15 seconds)

**Before you start:** click **Reset demo**, check that Auto mode is off and the clock reads 19:30, and open slide 1.

Speak slowly. Each agent step takes about 5-15 seconds, so keep talking while it works.

**Hook (0:00)** *(slide 1)*
"Saturday, 8 PM, at a busy Pune restaurant. Table 7 is booked, and empty. At the door, a family of four is about to walk away. Both happen at the same time, every weekend. This is TableTurn: an AI host that fills every seat at peak."

**Problem (0:15)** *(slide 2)*
"One host is juggling the phone, WhatsApp, a paper register and the door. Nobody can watch the clock all night, so late guests go unchased and wait times are guesses."

**Impact (0:30)** *(slide 3)*
"For a 20-table restaurant we estimate about ₹90,000 a month lost to no-shows, ₹80,000 to walk-aways, and 90 hours of host time. Close to ₹2 lakh a month."

**Solution (0:40)** *(slide 4)*
"TableTurn is an AI agent that does the host's busywork: it books from messages, picks the best-fit table, seats walk-ins and chases late guests. The host only approves the risky moves. Let me show you."

**Live demo (0:50)**
1. **Click New booking message.**
   "A WhatsApp message comes in: an anniversary, 2 people, 9:30, a quiet corner. The agent reads it, picks the quiet window table, books it and confirms. Every step shows in this feed, with the reason."
2. **Click New booking message again.**
   "This one is Hinglish, and they need wheelchair access. The agent books table T8, in the step-free main hall."
3. **Click New booking message a third time, wait for the card, then click Approve.**
   "A birthday party of 8, but our biggest table seats 6. The agent checks our floor plan for tables that can actually be pushed together and are free for the full 90 minutes, and asks me: join T17 and T18? Nothing is booked until I approve. One tap, and it's booked across both tables, with the confirmation sent." *(Cut this step if you're short on time.)*
4. **Click Kulkarni hasn't arrived.**
   "7:40. Kulkarni, four people at table 7, hasn't arrived. The agent sends a polite 'running late?' message."
5. **Click Kulkarni hasn't arrived again.**
   "7:45, past the grace period. Table 7 turns red, and now it asks me: give table 7 to the Shah family, who've waited 25 minutes?"
6. **Click Approve, then point at the counters.**
   "One tap. Shah is seated, and the table-ready message is sent. One no-show rescued, ₹3,000 recovered, and seat-fit is up from 69 percent."

**Value and trust (1:50)** *(stay on the app)*
"The host gets hours back, guests get honest answers, and the owner wins back money. The AI never sees guest names or phone numbers. And if it goes down…" *(click **Outage drill**)* "…a rules engine keeps the floor running." *(Click **Outage drill** again to switch Claude back on.)*

**Close (2:05)** *(slide 10)*
"We built it with Claude Code, with an AI judge checking us against the rubric at every step. TableTurn: every seat filled at peak, and the host just approves. Thank you."

---

## 4. The 30-second version (if time is cut)
"At peak, restaurants have booked tables sitting empty while walk-ins walk away, because one host is juggling the phone, WhatsApp, a paper register and the door. For one 20-table Pune restaurant we estimate that leaks about ₹2 lakh a month. TableTurn is an AI host agent. It reads booking messages in English or Hinglish, books the best-fit table, seats walk-ins, chases late guests, and offers no-show tables to people waiting. The host only approves the risky moves, in one tap. Every seat filled at peak."

---

## 5. Judge questions: short answers

**Why an agent, and not a booking app or a chatbot?**
"The biggest loss is a timing problem: someone has to watch every booking and every table all night. Booking apps charge ₹50-100 a guest and still leave no-shows to the host. A chatbot only takes bookings. Our agent runs the floor, and the host stays in control of the risky moves."

**What if the AI is wrong?**
"It can't do anything risky on its own. Releasing a table or joining tables needs the host's tap, and the server checks the proposal again before acting. Every tool input is validated, and every step shows its reason. If Claude fails or is slow, a rules engine calls the same functions. I can show that live with the Outage drill."

**What if the late guest turns up after their table is given away?**
"The agent waits 15 minutes, plus 5 more after the 'running late?' message, then asks the host. If the host says no, it never asks again. The next step would be to offer the late guest the next free table at the top of the waitlist."

**Privacy?**
"Claude never sees names, phone numbers or emails, only booking IDs, party sizes, times and needs like 'wheelchair'. The host's screen adds the names back. That follows the data-minimisation idea in India's DPDP Act 2023."

**Which model, and what does it cost?**
"Claude Opus 5.5 on low effort: it understands messy Hinglish and weighs trade-offs, at about 5 seconds a step. Our estimate is about ₹9 per agent run, or roughly ₹16-27 thousand a month before caching. Rescuing one no-show table a night, worth ₹3,000, pays for a whole night of AI."

**How does a guest book? Is there a guest page?**
"Deliberately no new app. Guests message us on WhatsApp or call, as they do today, and the agent reads those messages, even Hinglish. In the demo, this message box stands in for WhatsApp. Next, we connect the WhatsApp Business API, and the agent doesn't change."

**What did you cut, and why?**
"Deposits, real WhatsApp and booking-app connections, multiple outlets, rosters, logins and billing. We cut them to nail the flow that loses the most money, the no-show rescue, from start to finish."

**How did you use AI to build it?**
"Claude Code planned and built it. It wrote the problem analysis and decisions first, then built in phases. A separate AI judge scored us against the rubric at every checkpoint: 17 out of 20 on the plan, then 36, 43 and 45 out of 50, and we fixed its gaps. A hook built the app after every change, a browser tool clicked through the demo, and every prompt is logged in PROMPTS.md."

**How would it scale?**
"Each restaurant gets its own floor and agent, with one owner dashboard on top. The JSON file becomes a database. Table status comes from the billing system, and bookings come from WhatsApp and the booking apps."

---

## 6. If something goes wrong

| Problem | Do this |
|---|---|
| Anything looks odd | Click **Reset demo** and start again from 19:30 |
| The agent seems stuck ("working" for more than 20 s) | Keep talking. It times out after 25 seconds and the rules engine finishes the job |
| Claude errors or no internet | Click **Outage drill**. The rules engine handles the same steps |
| No release card after the 2nd Kulkarni click | Check the clock says 19:45. If not, click **Kulkarni hasn't arrived** once more |
| "Approval not pending" error | You clicked Approve twice. Ignore it; the first click worked |
| The page won't load | In the terminal: `fuser -k 4000/tcp 5173/tcp; npm run dev`, then reload the page |
| Everything fails | Play your backup video, or show slide 6 (screenshots of the whole rescue) |

---

## 7. Checklist, 5 minutes before you present
1. The app is running: http://localhost:5173 loads and the header says "Claude Opus 5.5 is on duty".
2. Click **Reset demo**. The clock is 19:30, Auto mode is off, and Waiting for you is 0.
3. Close any other browser tabs or phones that have the app open, so nobody clicks during your demo.
4. The pitch deck is open on slide 1: `presentation/TableTurn-Pitch.pptx`.
5. The backup video is recorded (Ubuntu: `Ctrl+Shift+Alt+R` starts and stops screen recording).
6. Don't change any code now.
