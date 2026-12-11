// Builds presentation/TableTurn-Pitch.pptx (Stark Digital theme, 10 slides).
// Run: NODE_PATH=/home/stark/ppt-tools/node_modules node presentation/build-pitch.cjs
// Demo-slide images in presentation/assets/ are docs/screenshots 01-03 (new "service ledger" UI),
// cropped to x 312-1468, y 0-732 (keeps the clock, counters, T7 tile and approval panel readable).
const path = require("path");
const PptxGenJS = require("pptxgenjs");

const W = 13.333, H = 7.5;
const C = {
  black: "1A1A1A", card: "2A2A2A", card2: "1C1C1C", orange: "F36C21", orangeLight: "FFB380",
  orangeDeep: "C8521A", light: "F0F0F0", white: "FFFFFF", text: "333333", mid: "666666",
  lightMid: "AAAAAA", green: "2E7D32",
};
const F = "Arial"; // Stark brand fallback font: same metrics on every presenter laptop
const ROOT = path.join(__dirname, "..");
const SHOT = (n) => path.join(__dirname, "assets", n); // cropped copies of docs/screenshots

const pres = new PptxGenJS();
pres.layout = "LAYOUT_WIDE";
pres.title = "TableTurn: an AI host that fills every seat at peak";
pres.author = "Stark Vibe-a-thon 2026";
pres.company = "Stark Digital Media Services Pvt. Ltd.";

const none = { type: "none" };
function bar(s) { s.addShape("rect", { x: 0, y: H - 0.08, w: W, h: 0.08, fill: { color: C.orange }, line: none }); }
function mark(s) {
  s.addText("STARK DIGITAL", { x: W - 3.3, y: H - 0.4, w: 3.0, h: 0.28, fontFace: F, fontSize: 10, bold: true, color: C.orange, align: "right", valign: "middle" });
}
function dots(s, x0, y0) {
  for (let r = 0; r < 5; r++) for (let k = 0; k < 5; k++)
    s.addShape("ellipse", { x: x0 + k * 0.32, y: y0 + r * 0.32, w: 0.07, h: 0.07, fill: { color: C.orange, transparency: 30 }, line: none });
}
function header(s, eyebrow, title, dark) {
  s.addText(eyebrow.toUpperCase(), { x: 0.6, y: 0.42, w: 10, h: 0.3, fontFace: F, fontSize: 12, bold: true, color: C.orange, charSpacing: 2 });
  s.addText(title, { x: 0.6, y: 0.74, w: 12.1, h: 0.7, fontFace: F, fontSize: 30, bold: true, color: dark ? C.white : C.text, valign: "top", fit: "none" });
  s.addShape("rect", { x: 0.6, y: 1.5, w: 0.6, h: 0.05, fill: { color: C.orange }, line: none });
}
function content(dark) {
  const s = pres.addSlide();
  s.background = { color: dark ? C.black : C.light };
  return s;
}
function finish(s, notes) { bar(s); mark(s); s.addNotes(notes); }
function circleNum(s, x, y, d, n, fill = C.orange, color = C.white, size = 16) {
  s.addShape("ellipse", { x, y, w: d, h: d, fill: { color: fill }, line: none });
  s.addText(String(n), { x, y, w: d, h: d, fontFace: F, fontSize: size, bold: true, color, align: "center", valign: "middle" });
}

// ---------------------------------------------------------------- 1. Cover
{
  const s = pres.addSlide();
  s.background = { color: C.black };
  s.addText("STARK VIBE-A-THON 2026", { x: 0.7, y: 0.9, w: 3.9, h: 0.45, fontFace: F, fontSize: 12, bold: true, color: C.orange, charSpacing: 3, align: "center", valign: "middle", line: { color: C.orange, width: 1.5 } });
  s.addText("TableTurn", { x: 0.7, y: 1.6, w: 8.6, h: 1.5, fontFace: F, fontSize: 88, bold: true, color: C.white, valign: "top" });
  s.addText("An AI host that fills every seat at peak", { x: 0.7, y: 3.2, w: 8.8, h: 0.6, fontFace: F, fontSize: 28, bold: true, color: C.orange, valign: "top" });
  s.addText("It reads every booking message, seats walk-ins, chases late guests and gives no-show tables to waiting walk-ins. The human host only approves the risky moves.",
    { x: 0.7, y: 4.1, w: 8.2, h: 1.1, fontFace: F, fontSize: 16, color: C.white, valign: "top", lineSpacingMultiple: 1.3 });
  // anchor block
  s.addShape("rect", { x: 10.0, y: 1.9, w: 2.6, h: 4.2, fill: { color: C.orange }, line: none });
  s.addShape("rect", { x: 9.6, y: 2.3, w: 2.6, h: 4.2, fill: { color: C.card }, line: none });
  s.addText("DEMO RESTAURANT", { x: 9.7, y: 2.55, w: 2.4, h: 0.35, fontFace: F, fontSize: 11, bold: true, color: C.orangeLight, charSpacing: 2, align: "center" });
  s.addText("72", { x: 9.7, y: 2.95, w: 2.4, h: 1.1, fontFace: F, fontSize: 60, bold: true, color: C.white, align: "center", valign: "middle" });
  s.addText("seats · 20 tables\nSaturday dinner", { x: 9.7, y: 4.1, w: 2.4, h: 0.75, fontFace: F, fontSize: 13, color: C.orangeLight, align: "center", valign: "top" });
  s.addShape("line", { x: 10.2, y: 5.0, w: 1.4, h: 0, line: { color: C.orangeLight, width: 1 } });
  s.addText("Saffron Table,\nKoregaon Park, Pune\n(made-up demo data)", { x: 9.7, y: 5.15, w: 2.4, h: 0.9, fontFace: F, fontSize: 11, italic: true, color: C.white, align: "center", valign: "top" });
  dots(s, W - 2.4, 0.3);
  s.addText("STARK DIGITAL MEDIA SERVICES PVT. LTD.", { x: 0.7, y: H - 0.65, w: 8, h: 0.3, fontFace: F, fontSize: 11, bold: true, color: C.orange, charSpacing: 2 });
  bar(s);
  s.addNotes(`Good evening. I'm presenting TableTurn: an AI host that fills every seat at a restaurant's busiest hour.

Our demo restaurant is Saffron Table in Koregaon Park, Pune: 20 tables, 72 seats, a Saturday dinner rush. It's made-up data, but the problem is very real.

In one line: the AI agent does the host's busywork, and the human host only approves the risky moves.`);
}

// ---------------------------------------------------------------- 2. Problem
{
  const s = content(false);
  header(s, "The problem", "Saturday, 8 PM. One host. Four jobs at once.", false);
  const items = [
    ["The phone", "Booking calls keep coming while the queue at the door grows."],
    ["WhatsApp", "Messages pile up unread, half of them in Hinglish."],
    ["Paper register", "Double bookings. Nobody notices the 7:30 table never came."],
    ["The door", "Walk-ins hear “15 minutes”, wait 40, and leave."],
  ];
  const cw = 2.9, gap = 0.173, y = 1.9, ch = 3.05;
  items.forEach(([t, d], i) => {
    const x = 0.6 + i * (cw + gap);
    s.addShape("rect", { x, y, w: cw, h: ch, fill: { color: C.white }, line: { color: "DDDDDD", width: 0.75 } });
    s.addShape("rect", { x, y, w: cw, h: 0.07, fill: { color: C.orange }, line: none });
    circleNum(s, x + 0.3, y + 0.35, 0.6, i + 1);
    s.addText(t, { x: x + 0.3, y: y + 1.1, w: cw - 0.5, h: 0.5, fontFace: F, fontSize: 19, bold: true, color: C.text, valign: "top" });
    s.addText(d, { x: x + 0.3, y: y + 1.65, w: cw - 0.55, h: 1.25, fontFace: F, fontSize: 14, color: C.mid, valign: "top", lineSpacingMultiple: 1.2 });
  });
  s.addShape("rect", { x: 0.6, y: 5.2, w: 12.13, h: 1.6, fill: { color: C.black }, line: none });
  s.addShape("rect", { x: 0.6, y: 5.2, w: 0.12, h: 1.6, fill: { color: C.orange }, line: none });
  s.addText("Booked tables sit empty while walk-ins walk away.", { x: 1.0, y: 5.35, w: 11.5, h: 0.6, fontFace: F, fontSize: 24, bold: true, color: C.white, valign: "middle" });
  s.addText("The host isn't the problem. One person can't watch the clock, the phone and the floor all night.", { x: 1.0, y: 5.95, w: 11.5, h: 0.6, fontFace: F, fontSize: 15, color: C.orangeLight, valign: "middle" });
  finish(s, `Picture the host at Saffron Table at 8 PM on a Saturday.

The phone is ringing with bookings. WhatsApp is full of messages, half of them in Hinglish. Bookings live in a paper register, so nobody notices that the 7:30 table never showed up. And at the door, walk-ins are told "15 minutes", wait 40, and leave.

So the restaurant has empty booked tables and turned-away guests at the same time. The host isn't doing a bad job. No single person can watch the clock, the phone and the floor all night.`);
}

// ---------------------------------------------------------------- 3. Why it matters
{
  const s = content(true);
  header(s, "Why it matters", "About ₹2 lakh a month slips away at one restaurant", true);
  const p = [
    ["₹90K", "No-shows a month", "About 4 booked tables a night sit empty on 10 busy nights."],
    ["₹80K", "Walk-aways a month", "Parties leave after a guessed wait time on weekend nights."],
    ["90 hrs", "Host time a month", "60 requests a day × 3 min of typing and calling (≈ ₹27K)."],
    ["69%", "Seat-fit at peak", "2 guests on a 4- or 6-seat table means fewer guests served."],
  ];
  const cw = 2.9, gap = 0.173, y = 1.95, ch = 3.75;
  p.forEach(([v, u, d], i) => {
    const x = 0.6 + i * (cw + gap);
    s.addShape("rect", { x, y, w: cw, h: ch, fill: { color: C.card }, line: none });
    s.addShape("rect", { x, y, w: cw, h: 0.07, fill: { color: C.orange }, line: none });
    s.addText(v, { x: x + 0.2, y: y + 0.35, w: cw - 0.4, h: 1.0, fontFace: F, fontSize: 48, bold: true, color: C.orange, valign: "middle" });
    s.addText(u, { x: x + 0.25, y: y + 1.45, w: cw - 0.4, h: 0.45, fontFace: F, fontSize: 15, bold: true, color: C.white, valign: "top" });
    s.addShape("line", { x: x + 0.25, y: y + 1.98, w: 0.4, h: 0, line: { color: C.orange, width: 1.5 } });
    s.addText(d, { x: x + 0.25, y: y + 2.12, w: cw - 0.5, h: 1.45, fontFace: F, fontSize: 14, color: C.lightMid, valign: "top", lineSpacingMultiple: 1.2 });
  });
  s.addText("All figures are estimates for a mid-size Pune restaurant (20 tables, 72 seats). Seat-fit = seated guests ÷ seats at occupied tables.",
    { x: 0.6, y: 6.0, w: 12.1, h: 0.4, fontFace: F, fontSize: 12, italic: true, color: C.lightMid, valign: "middle" });
  finish(s, `Here's what that costs, in rough numbers. These are estimates for a mid-size Pune restaurant, not audited figures.

No-shows: about 12% of 30 bookings, so 4 tables a night, 3 guests each, ₹750 per guest, on 10 busy nights. That's about ₹90,000 a month.

Walk-aways: about 5 parties a night leave after a bad wait quote, on 8 weekend nights. About ₹80,000.

Host time: 60 booking requests a day at 3 minutes each is 3 hours a day, about 90 hours a month.

And seat-fit is only 69% at peak, because two guests end up on a four- or six-seat table.

Together that's close to ₹2 lakh a month at one restaurant.`);
}

// ---------------------------------------------------------------- 4. Solution
{
  const s = content(false);
  header(s, "Our solution", "TableTurn: an AI host agent that runs the floor", false);
  s.addText("Guests message the way they always do. The AI agent does the work. The human host approves only the risky moves.",
    { x: 0.6, y: 1.8, w: 5.7, h: 1.05, fontFace: F, fontSize: 17, color: C.text, valign: "top", lineSpacingMultiple: 1.2 });
  // guest bubble
  s.addShape("roundRect", { x: 0.6, y: 3.0, w: 5.7, h: 1.3, fill: { color: C.white }, line: { color: "DDDDDD", width: 0.75 }, rectRadius: 0.12 });
  s.addText("GUEST, ON WHATSAPP", { x: 0.85, y: 3.1, w: 5.2, h: 0.3, fontFace: F, fontSize: 11, bold: true, color: C.mid, charSpacing: 1 });
  s.addText("“4 log ke liye 8:45 pe table milega? wheelchair access chahiye”", { x: 0.85, y: 3.4, w: 5.3, h: 0.8, fontFace: F, fontSize: 16, italic: true, color: C.text, valign: "top" });
  s.addShape("downArrow", { x: 3.2, y: 4.4, w: 0.5, h: 0.4, fill: { color: C.orange }, line: none });
  s.addShape("roundRect", { x: 0.6, y: 4.9, w: 5.7, h: 1.45, fill: { color: C.black }, line: none, rectRadius: 0.12 });
  s.addText("AI HOST AGENT, A FEW SECONDS LATER", { x: 0.85, y: 5.0, w: 5.2, h: 0.3, fontFace: F, fontSize: 11, bold: true, color: C.orange, charSpacing: 1 });
  s.addText("Booked T8 at 8:45 in the step-free main hall, for the wheelchair. Confirmation sent to the guest.", { x: 0.85, y: 5.32, w: 5.25, h: 0.95, fontFace: F, fontSize: 15, color: C.white, valign: "top", lineSpacingMultiple: 1.15 });
  // what it does
  s.addText("WHAT IT DOES, ON ITS OWN", { x: 6.9, y: 1.8, w: 5.8, h: 0.35, fontFace: F, fontSize: 12, bold: true, color: C.orange, charSpacing: 2 });
  const rows = [
    ["Books from any message", "English or Hinglish, best-fit table, confirmation sent"],
    ["Seats walk-ins", "the moment a table frees up"],
    ["Keeps guests informed", "reminders and honest wait times"],
    ["Chases late guests", "a polite “running late?” message"],
    ["Rescues no-show tables", "offers the table to the best-fitting walk-in, after you approve"],
  ];
  rows.forEach(([t, d], i) => {
    const y = 2.3 + i * 0.87;
    s.addShape("rect", { x: 6.9, y, w: 0.5, h: 0.5, fill: { color: C.orange }, line: none });
    s.addText(String(i + 1), { x: 6.9, y, w: 0.5, h: 0.5, fontFace: F, fontSize: 16, bold: true, color: C.white, align: "center", valign: "middle" });
    s.addText([
      { text: t, options: { bold: true, color: C.text, fontSize: 16, breakLine: true } },
      { text: d, options: { color: C.mid, fontSize: 13 } },
    ], { x: 7.6, y: y - 0.08, w: 5.1, h: 0.8, fontFace: F, valign: "top" });
  });
  finish(s, `Our answer is TableTurn, an AI host agent that runs the floor.

Guests keep messaging the way they always do. For example: "4 log ke liye 8:45 pe table milega? wheelchair access chahiye." The agent understands the Hinglish, picks table T8 in the step-free main hall, books it and sends the confirmation, in seconds and with no typing by the host.

On its own, it also seats walk-ins when a table frees, sends reminders and honest wait times, and chases guests who are running late. When a booked guest is a no-show, it offers that table to the best-fitting walk-in, but only after the host says yes.`);
}

// ---------------------------------------------------------------- 5. Meet the agent
{
  const s = content(true);
  header(s, "Meet the AI host agent", "It does the busywork. You keep the final say.", true);
  const x0 = 0.6, cA = 3.55, cB = 4.05, rh = 0.6;
  s.addText("BEFORE: THE HOST DOES IT", { x: x0, y: 1.85, w: cA, h: 0.4, fontFace: F, fontSize: 11, bold: true, color: C.lightMid, charSpacing: 1, valign: "middle" });
  s.addText("NOW: THE AGENT DOES IT", { x: x0 + cA + 0.1, y: 1.85, w: cB, h: 0.4, fontFace: F, fontSize: 11, bold: true, color: C.orange, charSpacing: 1, valign: "middle" });
  const rows = [
    ["Types every booking into the register", "Reads the message, books it, confirms"],
    ["Guesses which table fits", "Picks the best-fit table"],
    ["Quotes wait times by gut", "Quotes waits from real table timings"],
    ["Watches the door for late guests", "Sends “running late?” at 10 minutes"],
    ["Decides when to give a table away", "Asks you at 15 minutes, with the reason"],
  ];
  rows.forEach(([a, b], i) => {
    const y = 2.32 + i * (rh + 0.08);
    s.addShape("rect", { x: x0, y, w: cA, h: rh, fill: { color: C.card2 }, line: none });
    s.addText(a, { x: x0 + 0.15, y, w: cA - 0.25, h: rh, fontFace: F, fontSize: 13, color: C.lightMid, valign: "middle" });
    s.addShape("rect", { x: x0 + cA + 0.1, y, w: cB, h: rh, fill: { color: C.card }, line: none });
    s.addShape("rect", { x: x0 + cA + 0.1, y, w: 0.06, h: rh, fill: { color: C.orange }, line: none });
    s.addText(b, { x: x0 + cA + 0.3, y, w: cB - 0.35, h: rh, fontFace: F, fontSize: 13, bold: true, color: C.white, valign: "middle" });
  });
  // control card
  const cx = 8.55, cw = 4.18;
  s.addShape("rect", { x: cx, y: 1.85, w: cw, h: 3.8, fill: { color: C.card }, line: { color: C.orange, width: 1.5 } });
  s.addText("YOU STAY IN CONTROL", { x: cx + 0.25, y: 2.0, w: cw - 0.5, h: 0.35, fontFace: F, fontSize: 12, bold: true, color: C.orange, charSpacing: 2 });
  s.addText("One tap to Approve or Reject:", { x: cx + 0.25, y: 2.4, w: cw - 0.5, h: 0.4, fontFace: F, fontSize: 15, bold: true, color: C.white });
  [["Giving a booked table away"], ["Joining tables for a party over 6"]].forEach(([t], i) => {
    const y = 2.9 + i * 0.6;
    s.addShape("roundRect", { x: cx + 0.25, y, w: cw - 0.5, h: 0.48, fill: { color: C.orange }, line: none, rectRadius: 0.08 });
    s.addText(t, { x: cx + 0.4, y, w: cw - 0.7, h: 0.48, fontFace: F, fontSize: 13, bold: true, color: C.white, valign: "middle" });
  });
  s.addText([
    { text: "A “no” sticks: it never asks again.", options: { breakLine: true } },
    { text: "Everything else runs on its own, and every step shows in a live activity feed with the reason." },
  ], { x: cx + 0.25, y: 4.15, w: cw - 0.5, h: 1.4, fontFace: F, fontSize: 13, color: C.lightMid, valign: "top", lineSpacingMultiple: 1.2, paraSpaceAfter: 6 });
  // counters strip
  s.addText("IMPACT COUNTERS, LIVE ON SCREEN", { x: 0.6, y: 5.85, w: 8, h: 0.3, fontFace: F, fontSize: 11, bold: true, color: C.orange, charSpacing: 2 });
  const ctr = ["Handled by the agent", "Waiting for you", "No-shows rescued (₹)", "Host time saved", "Seat-fit"];
  const kw = (12.13 - 4 * 0.12) / 5;
  ctr.forEach((t, i) => {
    const x = 0.6 + i * (kw + 0.12);
    s.addShape("rect", { x, y: 6.2, w: kw, h: 0.62, fill: { color: C.card2 }, line: { color: "444444", width: 0.75 } });
    s.addText(t, { x: x + 0.1, y: 6.2, w: kw - 0.2, h: 0.62, fontFace: F, fontSize: 12, bold: true, color: C.white, align: "center", valign: "middle" });
  });
  finish(s, `Here's the before and after for the host.

Before, the host typed every booking, guessed which table fits, quoted wait times by gut, watched the door for late guests, and decided alone when to give a table away.

Now the agent does all of that. It books from the message, picks the best-fit table, quotes waits from real table timings, sends a "running late?" message at 10 minutes, and at 15 minutes it asks the host whether to give the table away, with its reason.

The host stays in control. Only two moves need a tap: giving a booked table away, and joining tables for a party of more than six. If the host says no, the agent never asks again.

Everything it does shows in a live activity feed, and five counters show the impact: handled by the agent, waiting for you, no-shows rescued in rupees, host time saved, and seat-fit against the 85% target.`);
}

// ---------------------------------------------------------------- 6. Demo
{
  const s = content(false);
  header(s, "Demo: the wow moment", "A no-show table, re-seated in one tap", false);
  const shots = [
    ["01-floor-start.png", "19:30 · THE HOST STAND", "Floor map, live counters, approvals inbox and the agent’s activity feed."],
    ["02-no-show-approval.png", "19:45 · THE AGENT ASKS", "Kulkarni (4, T7) is 15 min late. “Needs your decision”: give T7 to Shah?"],
    ["03-rescued.png", "ONE TAP LATER", "Shah seated at T7, table-ready message sent. No-shows rescued 1/1, ₹3,000."],
  ];
  const iw = 3.9, ih = iw * 732 / 1156, gap = 0.215, y = 1.85;
  shots.forEach(([f, t, d], i) => {
    const x = 0.6 + i * (iw + gap);
    s.addShape("rect", { x: x - 0.03, y: y - 0.03, w: iw + 0.06, h: ih + 0.06, fill: { color: C.white }, line: { color: "CCCCCC", width: 0.75 } });
    s.addImage({ path: SHOT(f), x, y, w: iw, h: ih });
    circleNum(s, x, y + ih + 0.13, 0.4, i + 1, C.orange, C.white, 13);
    s.addText(t, { x: x + 0.5, y: y + ih + 0.15, w: iw - 0.5, h: 0.35, fontFace: F, fontSize: 13, bold: true, color: C.orange, charSpacing: 1 });
    s.addText(d, { x, y: y + ih + 0.5, w: iw, h: 0.85, fontFace: F, fontSize: 13, color: C.text, valign: "top", lineSpacingMultiple: 1.1 });
  });
  const by = 5.85, bh = 0.98;
  s.addShape("rect", { x: 0.6, y: by, w: 12.13, h: bh, fill: { color: C.black }, line: none });
  const res = [["1/1", "no-show rescued"], ["₹3,000", "recovered"], ["69% → 73%", "seat-fit"], ["1 tap", "by the host"]];
  const rw = 12.13 / 4;
  res.forEach(([v, l], i) => {
    const x = 0.6 + i * rw;
    s.addText([
      { text: v + "  ", options: { fontSize: 24, bold: true, color: C.orange } },
      { text: l, options: { fontSize: 14, color: C.white } },
    ], { x: x + 0.1, y: by, w: rw - 0.2, h: bh, fontFace: F, align: "center", valign: "middle" });
  });
  finish(s, `Let me show you the moment that matters. [Switch to the live app here; these screenshots are the backup.]

At 19:30 the host stand shows the floor, the counters, the approvals inbox and the agent's activity feed.

Kulkarni, a party of 4 booked at 7:30 on table T7, hasn't arrived. At 19:40 the agent sends a polite "running late?" message. At 19:45, past the 15-minute grace, a "Needs your decision" card asks the host: release T7 and seat the Shah family, who have waited 25 minutes. It shows its reason.

The host taps Approve. Shah is seated, the table-ready message goes out, and the counters jump: one no-show rescued, ₹3,000 recovered, seat-fit up from 69 to 73 percent. One tap from the host.`);
}

// ---------------------------------------------------------------- 7. Benefits
{
  const s = content(true);
  header(s, "Benefits and value", "Good for the host, the guest and the owner", true);
  const cards = [
    ["FOR THE HOST", "≈ 3 hours back a day", ["No paper register, no phone juggling", "The agent handles bookings, seating and messages", "Taps only for the two risky moves"]],
    ["FOR THE GUEST", "An instant, honest answer", ["Replies in English or Hinglish", "Real wait times, not “15 minutes”", "A nudge before a late table is given away"]],
    ["FOR THE OWNER", "More guests, less leakage", ["No-show tables re-seated, not left empty", "No ₹50-100 per guest aggregator fee", "Guest data stays with the restaurant"]],
  ];
  const cw = (12.13 - 2 * 0.2) / 3, y = 1.9, ch = 3.45;
  cards.forEach(([e, h, b], i) => {
    const x = 0.6 + i * (cw + 0.2);
    s.addShape("rect", { x, y, w: cw, h: ch, fill: { color: C.card }, line: none });
    s.addShape("rect", { x, y, w: cw, h: 0.07, fill: { color: C.orange }, line: none });
    s.addText(e, { x: x + 0.3, y: y + 0.25, w: cw - 0.6, h: 0.3, fontFace: F, fontSize: 12, bold: true, color: C.orange, charSpacing: 2 });
    s.addText(h, { x: x + 0.3, y: y + 0.6, w: cw - 0.5, h: 0.85, fontFace: F, fontSize: 21, bold: true, color: C.white, valign: "top" });
    s.addText(b.map((t) => ({ text: t, options: { bullet: { indent: 15 }, breakLine: true } })),
      { x: x + 0.3, y: y + 1.55, w: cw - 0.5, h: 1.8, fontFace: F, fontSize: 14, color: C.lightMid, valign: "top", paraSpaceAfter: 8, lineSpacingMultiple: 1.1 });
  });
  s.addText("OUR TARGETS: BEFORE → AFTER", { x: 0.6, y: 5.55, w: 8, h: 0.3, fontFace: F, fontSize: 11, bold: true, color: C.orange, charSpacing: 2 });
  const t = [["0% → 60%", "of no-show tables re-seated"], ["0% → 80%", "of booking requests handled by the agent"], ["69% → 85%", "seat-fit at peak"]];
  t.forEach(([v, l], i) => {
    const x = 0.6 + i * (cw + 0.2);
    s.addShape("rect", { x, y: 5.9, w: cw, h: 0.95, fill: { color: C.card2 }, line: { color: "444444", width: 0.75 } });
    s.addText(v, { x: x + 0.2, y: 5.9, w: 1.95, h: 0.95, fontFace: F, fontSize: 22, bold: true, color: C.orange, valign: "middle" });
    s.addText(l, { x: x + 2.15, y: 5.9, w: cw - 2.3, h: 0.95, fontFace: F, fontSize: 13, color: C.white, valign: "middle" });
  });
  finish(s, `Who wins?

The host gets about three hours a day back: no paper register, no phone juggling, and only two kinds of decisions to tap.

The guest gets an instant, honest answer in English or Hinglish, real wait times, and a polite nudge before a late booking is given away.

The owner gets more guests served and less leakage: no-show tables re-seated instead of left empty, no ₹50-100 per guest aggregator fee, and the guest data stays with the restaurant.

Our targets: re-seat 60% of no-show tables, have the agent handle 80% of booking requests, and lift seat-fit from 69% to 85%. Every one of these has a live counter in the app.`);
}

// ---------------------------------------------------------------- 8. Why this approach
{
  const s = content(false);
  header(s, "Why this approach", "Four options. Only one fixes the real leak.", false);
  const opts = [
    ["Aggregator apps", "District/Dineout, EazyDiner, OpenTable, SevenRooms: ₹50-100 per guest, they own the guest data, no-shows still manual"],
    ["Digital register", "Neater records, but the host still does every step"],
    ["WhatsApp chatbot", "Only the front door is automated; the floor stays manual"],
    ["AI host agent", "Watches the clock all night and runs the whole floor; the host approves risky moves"],
  ];
  const ow = 7.35, oh = 1.14;
  opts.forEach(([t, d], i) => {
    const y = 1.9 + i * (oh + 0.13);
    const chosen = i === 3;
    s.addShape("rect", { x: 0.6, y, w: ow, h: oh, fill: { color: chosen ? C.black : C.white }, line: chosen ? none : { color: "DDDDDD", width: 0.75 } });
    s.addShape("rect", { x: 0.6, y, w: 0.08, h: oh, fill: { color: chosen ? C.orange : "BBBBBB" }, line: none });
    s.addText(t, { x: 0.85, y, w: 2.05, h: oh, fontFace: F, fontSize: 15, bold: true, color: chosen ? C.orange : C.text, valign: "middle" });
    s.addText(d, { x: 2.9, y, w: chosen ? 3.75 : 4.9, h: oh, fontFace: F, fontSize: 12.5, color: chosen ? C.white : C.mid, valign: "middle" });
    if (chosen) s.addText("CHOSEN", { x: 6.8, y: y + (oh - 0.38) / 2, w: 0.95, h: 0.38, fontFace: F, fontSize: 10, bold: true, color: C.white, align: "center", valign: "middle", fill: { color: C.orange } });
  });
  const rx = 8.2, rw = 4.53;
  s.addShape("rect", { x: rx, y: 1.9, w: rw, h: 2.75, fill: { color: C.white }, line: { color: "DDDDDD", width: 0.75 } });
  s.addText("KEY DECISIONS", { x: rx + 0.25, y: 2.0, w: rw - 0.5, h: 0.35, fontFace: F, fontSize: 12, bold: true, color: C.orange, charSpacing: 2 });
  s.addText([
    "Start with the biggest leak: no-show tables",
    "A human approves anything risky",
    "Never breaks: if the AI is off, a rules engine keeps the floor running",
    "Private: the AI never sees guest names or phone numbers",
  ].map((t) => ({ text: t, options: { bullet: { indent: 14 }, breakLine: true } })),
    { x: rx + 0.25, y: 2.42, w: rw - 0.45, h: 2.15, fontFace: F, fontSize: 14, color: C.text, valign: "top", paraSpaceAfter: 7 });
  s.addShape("rect", { x: rx, y: 4.82, w: rw, h: 2.03, fill: { color: C.black }, line: none });
  s.addText("CUT ON PURPOSE (FOR NOW)", { x: rx + 0.25, y: 4.92, w: rw - 0.5, h: 0.35, fontFace: F, fontSize: 12, bold: true, color: C.orange, charSpacing: 2 });
  const chips = ["Payment gateway", "Real WhatsApp links", "Multi-outlet", "Staff rosters", "Logins", "Billing"];
  const chw = (rw - 0.5 - 0.15) / 2;
  chips.forEach((t, i) => {
    const x = rx + 0.25 + (i % 2) * (chw + 0.15), y = 5.35 + Math.floor(i / 2) * 0.48;
    s.addShape("roundRect", { x, y, w: chw, h: 0.38, fill: { color: C.card }, line: { color: "555555", width: 0.75 }, rectRadius: 0.08 });
    s.addText(t, { x, y, w: chw, h: 0.38, fontFace: F, fontSize: 12, color: C.white, align: "center", valign: "middle" });
  });
  finish(s, `We looked at four options before building.

Aggregator apps like District/Dineout, EazyDiner, OpenTable or SevenRooms cost ₹50 to 100 per guest, they own the guest data, and no-shows are still handled by hand. A digital register is neater, but the host still does every step. A WhatsApp chatbot automates only the front door.

The biggest leak, no-shows and walk-aways, is a timing problem: someone has to watch the clock all night. A person can't, an agent can. So we chose the AI host agent.

Key decisions: start with the biggest leak, no-show tables. A human approves anything risky. It never breaks: if the AI is switched off, a rules engine keeps the floor running. And it's private: the AI never sees guest names or phone numbers.

We cut a real payment gateway (the ₹300 booking advance is a demo checkout), real WhatsApp connections, multi-outlet, staff rosters, logins and billing on purpose, to get the core money leak right first.`);
}

// ---------------------------------------------------------------- 9. How we used AI
{
  const s = content(true);
  header(s, "How we used AI to build it", "Faster, verified, higher quality", true);
  const p = [
    ["01", "Thought first", "Claude Code wrote the problem analysis and compared options before a line was built."],
    ["02", "Built end to end", "Claude Code, running Claude Opus 5.5, built the working app inside the 90 minutes."],
    ["03", "Judged live", "An AI judge scored the work on the official rubric at each checkpoint: 17/20 on the plan, 36/50 after the first build. We fixed the gaps."],
    ["04", "Tested like a judge", "An automatic check ran after every change. A browser robot clicked through the demo and took these screenshots."],
  ];
  const cw = 2.9, gap = 0.173, y = 1.9, ch = 3.65;
  p.forEach(([n, t, d], i) => {
    const x = 0.6 + i * (cw + gap);
    s.addShape("rect", { x, y, w: cw, h: ch, fill: { color: C.card }, line: none });
    s.addShape("rtTriangle", { x: x + cw - 0.5, y, w: 0.5, h: 0.5, fill: { color: C.orange }, line: none, flipH: true, rotate: 180 });
    s.addText(n, { x: x + 0.25, y: y + 0.25, w: 1.2, h: 0.7, fontFace: F, fontSize: 36, bold: true, color: C.orange, valign: "middle" });
    s.addText(t, { x: x + 0.25, y: y + 1.05, w: cw - 0.45, h: 0.45, fontFace: F, fontSize: 18, bold: true, color: C.white, valign: "top" });
    s.addText(d, { x: x + 0.25, y: y + 1.55, w: cw - 0.45, h: 2.0, fontFace: F, fontSize: 13.5, color: C.lightMid, valign: "top", lineSpacingMultiple: 1.2 });
  });
  s.addShape("rect", { x: 0.6, y: 5.8, w: 12.13, h: 1.05, fill: { color: C.card2 }, line: { color: C.orange, width: 1 } });
  s.addText([
    { text: "Every prompt is logged for the judges.  ", options: { bold: true, color: C.white } },
    { text: "Inside the product, Claude Opus 5.5 is the host agent, with a rules engine as its safety net.", options: { color: C.orangeLight } },
  ], { x: 0.85, y: 5.8, w: 11.7, h: 1.05, fontFace: F, fontSize: 15, valign: "middle" });
  finish(s, `How did one person build this in 90 minutes? With AI as the whole team, not just as a code generator.

First, Claude Code wrote the problem analysis and compared the options before anything was built. Then Claude Code, running Claude Opus 5.5, built the working app end to end.

An AI judge agent scored our work against the official rubric at every checkpoint: 17 out of 20 on the plan, 36 out of 50 after the first build. We fixed the gaps it found.

An automatic check ran after every change, and a browser robot clicked through the demo like a judge would and took the screenshots you saw. Every prompt is logged.

And inside the product, Claude Opus 5.5 is the host agent, with a rules engine as its safety net.`);
}

// ---------------------------------------------------------------- 10. What's next + close
{
  const s = pres.addSlide();
  s.background = { color: C.black };
  s.addText("WHAT’S NEXT", { x: 0.6, y: 0.7, w: 8, h: 0.45, fontFace: F, fontSize: 14, bold: true, color: C.orange, charSpacing: 3 });
  s.addText("Every seat filled at peak.\nThe host just approves.", { x: 0.6, y: 1.2, w: 10, h: 1.9, fontFace: F, fontSize: 42, bold: true, color: C.white, valign: "top", lineSpacingMultiple: 1.1 });
  const d = [
    ["Real channels", "WhatsApp Business and aggregator bookings flow straight in."],
    ["Real payments", "Collect the ₹300 advance through a real gateway."],
    ["Spots no-shows", "Uses past visits to spot who may not show."],
    ["Multi-outlet view", "One dashboard, with seat-fit and table-turn forecasts."],
  ];
  const cw = 2.9, gap = 0.173, y = 3.45, ch = 2.55;
  d.forEach(([t, x2], i) => {
    const x = 0.6 + i * (cw + gap);
    s.addShape("rect", { x, y, w: cw, h: ch, fill: { color: C.card2 }, line: { color: "333333", width: 0.75 } });
    s.addShape("rect", { x, y, w: cw, h: 0.06, fill: { color: C.orange }, line: none });
    s.addText(t, { x: x + 0.25, y: y + 0.3, w: cw - 0.5, h: 0.5, fontFace: F, fontSize: 18, bold: true, color: C.white, valign: "top" });
    s.addShape("line", { x: x + 0.25, y: y + 0.9, w: 0.4, h: 0, line: { color: C.orange, width: 1.5 } });
    s.addText(x2, { x: x + 0.25, y: y + 1.05, w: cw - 0.5, h: 1.35, fontFace: F, fontSize: 14, color: C.lightMid, valign: "top", lineSpacingMultiple: 1.25 });
  });
  s.addShape("rect", { x: 0, y: H - 0.95, w: W, h: 0.95, fill: { color: C.orange }, line: none });
  s.addText("TABLETURN", { x: 0.6, y: H - 0.88, w: 8, h: 0.42, fontFace: F, fontSize: 15, bold: true, color: C.white, charSpacing: 2, valign: "middle" });
  s.addText("An AI host that fills every seat at peak", { x: 0.6, y: H - 0.47, w: 8, h: 0.36, fontFace: F, fontSize: 12, italic: true, color: C.white, valign: "middle" });
  s.addText("Thank you", { x: W - 5.2, y: H - 0.85, w: 4.9, h: 0.7, fontFace: F, fontSize: 24, bold: true, color: C.white, align: "right", valign: "middle" });
  dots(s, W - 2.4, 0.3);
  s.addNotes(`What's next? Connect the real channels: WhatsApp Business and aggregator bookings flowing straight in. Collect the ₹300 booking advance through a real payment gateway. Learn no-show risk from past visits. And a multi-outlet dashboard with seat-fit and table-turn forecasts.

The idea stays simple: every seat filled at peak, and the host just approves.

Thank you. Happy to take questions.`);
}

const out = path.join(__dirname, "TableTurn-Pitch.pptx");
pres.writeFile({ fileName: out }).then((f) => console.log("Wrote", f));
