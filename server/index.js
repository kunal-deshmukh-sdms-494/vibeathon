import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(root, '.env'), quiet: true });

const { db, resetToSeed, log } = await import('./store.js');
const A = await import('./actions.js');
const { runAgent, agentBusy } = await import('./agent/run.js');
const { constants } = A;

const app = express();
app.use(express.json());

function view() {
  const s = db();
  const quotes = A.waitQuotes();
  const c = s.counters;
  return {
    restaurant: s.restaurant, clock: s.clock, clockLabel: A.hhmm(s.clock), autoMode: s.autoMode, agentBusy: agentBusy(),
    aiMode: process.env.ANTHROPIC_API_KEY && process.env.AGENT_MODE !== 'rules' && !s.aiOff ? 'claude' : 'rules', aiOff: !!s.aiOff,
    tables: s.tables.map((t) => {
      const occ = A.occupantOf(t);
      const next = s.bookings.filter((b) => ['booked', 'late'].includes(b.status) && (b.tableId === t.id || (b.extraTables || []).includes(t.id))).sort((a, b) => a.time - b.time)[0];
      const watch = t.status === 'seated' && t.watch ? { ...t.watch, stepLabel: A.STEP_LABEL[t.watch.step], elapsed: s.clock - t.watch.since, sinceLabel: A.hhmm(t.watch.since) } : null;
      return { ...t, watch, joinsWith: A.joinsOf(t.id), occupant: occ ? { id: occ.id, name: occ.name, party: occ.party, until: occ.endAt ? A.hhmm(occ.endAt) : null } : null,
        next: next ? { id: next.id, name: next.name, party: next.party, time: A.hhmm(next.time), status: next.status, minutesLate: s.clock - next.time } : null };
    }),
    bookings: s.bookings.map((b) => ({ id: b.id, name: b.name, party: b.party, time: A.hhmm(b.time), tableId: b.tableId, extraTables: b.extraTables || [], source: b.source, status: b.status, tags: b.tags, notes: b.notes, lateRisk: b.lateRisk, minutesLate: b.status === 'late' ? s.clock - b.time : 0, msgs: Object.keys(b.msgs || {}), fromRequest: b.fromRequest || null })),
    waitlist: s.waitlist.map((w) => ({ id: w.id, name: w.name, party: w.party, waited: (w.seatedAt ?? s.clock) - w.addedAt, quote: quotes[w.id] ?? null, status: w.status, tableId: w.tableId, notes: w.notes })),
    requests: s.requests.map((r) => ({ id: r.id, channel: r.channel, name: r.from.name, text: r.text, status: r.status, bookingId: r.bookingId || null })),
    outbox: s.outbox.slice(0, 40),
    counters: { ...c, minutesSaved: c.autoHandled * constants.MINUTES_PER_TASK, seatFit: A.seatFit(), seatFitStart: 69,
      requestsPct: c.requestsReceived ? Math.round((c.requestsHandled / c.requestsReceived) * 100) : null },
    pendingApprovals: s.approvals.filter((a) => a.status === 'pending').length,
    pressure: s.pressure || 'normal', pressureTargets: A.PRESSURE_TARGETS, serviceAlerts: A.serviceAlerts(),
    turnMinutes: constants.TURN_MIN, forecast: A.forecast(),
  };
}

app.get('/api/state', (_req, res) => res.json(view()));
// Claude only ever sees IDs. For the host's screen we add names back: "B111" -> "Kulkarni (B111)".
function named(text) {
  if (!text) return text;
  const s = db();
  return String(text).replace(/\b(B\d{3}|W\d{1,2}|R\d(?:-\d+)?)\b/g, (id) => {
    const g = s.bookings.find((b) => b.id === id) || s.waitlist.find((w) => w.id === id) || s.requests.find((r) => r.id === id);
    const name = g?.name || g?.from?.name;
    return name ? `${name} ${id}` : id;
  });
}
app.get('/api/activity', (_req, res) => res.json(db().activity.slice(0, 80).map((e) => ({ ...e, summary: named(e.summary), reason: named(e.reason) }))));
app.get('/api/approvals', (_req, res) => res.json(db().approvals.slice(0, 30).map((a) => ({ ...a, summary: named(a.summary), reason: named(a.reason) }))));

app.post('/api/approvals/:id/:decision', (req, res) => {
  const r = A.decideApproval(req.params.id, req.params.decision === 'approve');
  if (!r.ok) return res.status(400).json(r);
  res.json({ ...r, summary: named(r.summary) });
  // approving changes the floor: let the agent re-check (e.g. quotes, freed tables)
  runAgent({ type: 'approval', label: `Approval ${req.params.id}` }).catch(() => {});
});

// Simulate incoming events (demo control)
app.post('/api/simulate', async (req, res) => {
  const type = req.body?.type || 'request';
  const s = db();
  let label = '';
  if (type === 'request') { const custom = String(req.body?.text || '').trim().slice(0, 400); const r = A.addRequest(custom ? { text: custom, name: String(req.body?.name || 'Guest').slice(0, 40) } : null); label = `New ${r.channel} request ${r.id}`; log({ kind: 'event', mode: 'system', tool: 'event', summary: `📩 ${label}: “${r.text}”`, reason: 'Incoming message' }); }
  else if (type === 'walkin') { const w = A.addWalkin(); label = `Walk-in ${w.id} (${w.party} pax)`; log({ kind: 'event', mode: 'system', tool: 'event', summary: `🚶 ${label} joined the waitlist`, reason: 'Host added walk-in' }); }
  else if (type === 'no_show') {
    const k = s.bookings.find((b) => b.name === 'Kulkarni' && ['booked', 'late'].includes(b.status));
    if (!k) return res.status(400).json({ error: 'Kulkarni booking already handled. Reset the demo to replay.' });
    // step 1: jump to +10 min (agent sends running-late); step 2: jump to +15 min / 5 min after it (agent proposes release)
    const target = k.msgs?.running_late === undefined ? k.time + 10 : Math.max(k.time + constants.GRACE_MIN, k.msgs.running_late + 5);
    const mins = Math.max(0, target - s.clock);
    if (mins) A.advanceClock(mins);
    label = `Clock ${A.hhmm(s.clock)}: ${k.name} is ${s.clock - k.time} min late`;
    log({ kind: 'event', mode: 'system', tool: 'event', summary: `⏰ Clock ${A.hhmm(s.clock)}: ${k.id} (party of ${k.party}, ${k.tableId}) still not here, ${s.clock - k.time} min late`, reason: 'Service clock' });
  } else if (type === 'tick') { const ev = A.advanceClock(5); label = `Agent tick ${A.hhmm(s.clock)}`; for (const e of ev) if (e.type === 'table_cleared') log({ kind: 'event', mode: 'system', tool: 'event', summary: `🧹 ${e.id} cleared (guests left)`, reason: 'Service clock' }); }
  else return res.status(400).json({ error: 'unknown type' });
  res.json({ ok: true, label });
  runAgent({ type, label }).catch((e) => console.error('agent error', e.message));
});

// Host taps a seated table: guests left -> table cleared -> agent seats the waitlist
app.post('/api/tables/:id/clear', (req, res) => {
  const t = A.clearTable(req.params.id);
  if (!t) return res.status(400).json({ error: 'Table is not seated' });
  log({ kind: 'event', mode: 'human', tool: 'event', summary: `🧹 Host cleared ${t.id} (${t.seats} seats)`, reason: 'Host tap' });
  res.json({ ok: true });
  runAgent({ type: 'table_cleared', label: `${t.id} cleared` }).catch(() => {});
});

// Service Pressure setting and host-entered service watch
app.post('/api/pressure', (req, res) => {
  const r = A.setPressure(String(req.body?.mode || ''));
  if (!r.ok) return res.status(400).json(r);
  log({ kind: 'event', mode: 'human', tool: 'pressure', summary: `Service pressure set to ${A.PRESSURE_TARGETS[r.mode].label}`, reason: 'Host setting' });
  res.json(r);
});
const WATCH_WORDS = { start: 'started a service watch on', order_taken: 'recorded order taken at', food_served: 'recorded food served at' };
app.post('/api/tables/:id/watch', (req, res) => {
  const action = String(req.body?.action || '');
  if (!WATCH_WORDS[action]) return res.status(400).json({ error: 'Unknown service step' });
  const r = A.updateWatch(req.params.id, action);
  if (!r.ok) return res.status(400).json(r);
  log({ kind: 'event', mode: 'human', tool: 'service_watch', summary: `Host ${WATCH_WORDS[action]} ${req.params.id}`, reason: 'Host-entered service step' });
  res.json(r);
});

app.post('/api/agent/run', (_req, res) => { res.json({ ok: true }); runAgent({ type: 'manual', label: 'Manual run' }).catch(() => {}); });

let tick = null;
function setAuto(on) {
  db().autoMode = on;
  clearInterval(tick);
  if (on) tick = setInterval(() => {
    if (agentBusy()) return; // never overlap runs
    const ev = A.advanceClock(5);
    for (const e of ev) if (e.type === 'table_cleared') log({ kind: 'event', mode: 'system', tool: 'event', summary: `🧹 ${e.id} cleared (guests left)`, reason: 'Service clock' });
    runAgent({ type: 'tick', label: `Agent tick ${A.hhmm(db().clock)}` }).catch(() => {});
  }, 20000);
}
app.post('/api/auto-mode', (req, res) => { setAuto(!!req.body?.on); log({ kind: 'event', mode: 'human', tool: 'auto_mode', summary: `Auto mode ${req.body?.on ? 'ON: agent ticks every 20 s (+5 service min)' : 'OFF'}`, reason: 'Host toggle' }); res.json({ autoMode: db().autoMode }); });
app.post('/api/ai-off', (req, res) => { db().aiOff = !!req.body?.off; log({ kind: 'event', mode: 'human', tool: 'ai_off', summary: req.body?.off ? 'Outage drill: Claude switched off. The rules engine takes over.' : 'Claude switched back on', reason: 'Host toggle' }); res.json({ aiOff: db().aiOff }); });
app.post('/api/reset', (_req, res) => { if (agentBusy()) return res.status(409).json({ error: 'The agent is finishing a step. Press Reset again in a few seconds.' }); setAuto(false); resetToSeed(); log({ kind: 'event', mode: 'human', tool: 'reset', summary: 'Demo reset: Saturday 19:30, Saffron Table', reason: 'Host' }); res.json({ ok: true }); });

// Serve the built client if present
app.use(express.static(path.join(root, 'client', 'dist')));

if (db().autoMode) setAuto(true);
const PORT = Number(process.env.PORT) || 4000;
app.listen(PORT, '0.0.0.0', () => console.log(`TableTurn API on http://0.0.0.0:${PORT} (agent: ${process.env.ANTHROPIC_API_KEY ? 'claude-opus-5-5' : 'rules fallback'})`));
