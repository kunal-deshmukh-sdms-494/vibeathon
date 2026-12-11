// Domain actions: the real state changes. The agent tools, the rules fallback and the
// approval buttons all call these same functions.
import { db, save, log } from './store.js';
import { TURN_MIN, GRACE_MIN, RUPEES_PER_COVER, MINUTES_PER_TASK, scriptedRequests, scriptedWalkins, JOINABLE } from './seed.js';

export const hhmm = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
export const toMin = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + (m || 0); };

const table = (id) => db().tables.find((t) => t.id === id);
const booking = (id) => db().bookings.find((b) => b.id === id);
const waiting = (id) => db().waitlist.find((w) => w.id === id);
const HOLDING = ['booked', 'late'];

export function occupantOf(t) {
  if (!t.occupant) return null;
  const s = db();
  if (t.occupant.kind === 'booking') return s.bookings.find((b) => b.id === t.occupant.id);
  if (t.occupant.kind === 'waitlist') return s.waitlist.find((w) => w.id === t.occupant.id);
  return s.seatedWalkins.find((w) => w.id === t.occupant.id);
}

// Is table free for a party from `start` for one turn? Seated tables are free after their expected end.
export function tableFreeAt(tableId, start, ignoreBookingId = null) {
  const s = db();
  const t = table(tableId);
  if (!t) return { ok: false, why: 'no such table' };
  if (t.status === 'seated') {
    const occ = occupantOf(t);
    const end = occ?.endAt ?? s.clock + TURN_MIN;
    if (end > start) return { ok: false, why: `occupied until ~${hhmm(end)}` };
  }
  const clash = s.bookings.find((b) => b.id !== ignoreBookingId && HOLDING.includes(b.status)
    && (b.tableId === tableId || (b.extraTables || []).includes(tableId))
    && b.time < start + TURN_MIN && b.time + TURN_MIN > start);
  if (clash) return { ok: false, why: `held for booking ${clash.id} at ${hhmm(clash.time)}` };
  return { ok: true };
}

export function suggestTables(party, time) {
  const start = typeof time === 'number' ? time : toMin(time);
  return db().tables
    .filter((t) => t.seats >= party && tableFreeAt(t.id, start).ok)
    .map((t) => ({ tableId: t.id, seats: t.seats, zone: t.zone, emptySeats: t.seats - party }))
    .sort((a, b) => a.emptySeats - b.emptySeats)
    .slice(0, 5);
}

export function seatFit() {
  const occ = db().tables.filter((t) => t.status === 'seated');
  const seats = occ.reduce((a, t) => a + t.seats, 0);
  const covers = occ.reduce((a, t) => a + (occupantOf(t)?.party || 0), 0);
  return seats ? Math.round((covers / seats) * 100) : 0;
}

// Wait quote = when the k-th fitting table frees up, k = position among waiting parties it fits.
export function waitQuotes() {
  const s = db();
  const waitingList = s.waitlist.filter((w) => w.status === 'waiting').sort((a, b) => a.addedAt - b.addedAt);
  const used = new Set();
  const quotes = {};
  for (const w of waitingList) {
    const slots = s.tables.filter((t) => t.seats >= w.party && t.seats <= w.party + 2 && !used.has(t.id)).map((t) => {
      let at = s.clock;
      if (t.status === 'seated') at = Math.max(s.clock, occupantOf(t)?.endAt ?? s.clock + 60);
      // skip forward past bookings that would clash
      for (let i = 0; i < 12 && !tableFreeAt(t.id, at).ok; i++) at += 15;
      return { id: t.id, at };
    }).sort((a, b) => a.at - b.at);
    const best = slots[0];
    if (best) used.add(best.id);
    quotes[w.id] = best ? Math.max(5, Math.round((best.at - s.clock) / 5) * 5) : 60;
  }
  return quotes;
}

function bumpAuto(n = 1) { const c = db().counters; c.autoHandled += n; }

// ---------- messages (rate-limited) ----------
const TEMPLATES = {
  confirm: 'Hi {guest}, your table for {party} at {time} tonight is confirmed at Saffron Table. Reply C to cancel.',
  reminder: 'Hi {guest}, see you at {time} tonight at Saffron Table! Running late? Just reply and we will hold your table.',
  running_late: 'Hi {guest}, your table for {party} was booked for {time}. Are you on your way? We can hold it for a few more minutes.',
  table_ready: 'Hi {guest}, your table {table} is ready! Please come to the host stand.',
  wait_update: "Hi {guest}, you're on the Saffron Table waitlist. Estimated wait: about {quote} min. We'll message you when your table is ready.",
  alt_time: 'Hi {guest}, {time} is full tonight, but we can seat you at {alt}. Shall we book it?',
};
const COOLDOWN = { wait_update: 15 }; // service minutes; others: once per guest

export function guestFor(targetId) {
  return booking(targetId) || waiting(targetId) || db().requests.find((r) => r.id === targetId) || null;
}

export function sendMessages(messages, mode = 'rules', { count = true } = {}) {
  const s = db();
  const sent = []; const skipped = [];
  for (const m of messages) {
    const g = guestFor(m.targetId);
    if (!g) { skipped.push(`${m.targetId}: unknown guest`); continue; }
    g.msgs = g.msgs || {};
    const last = g.msgs[m.template];
    const cd = COOLDOWN[m.template];
    if (last !== undefined && (cd === undefined || s.clock - last < cd)) { skipped.push(`${m.targetId}: ${m.template} already sent`); continue; }
    const name = g.name || g.from?.name || 'there';
    const vars = { guest: name, party: g.party, time: hhmm(g.time ?? s.clock), table: g.tableId || '', quote: waitQuotes()[g.id] ?? '', alt: m.alt || '' };
    let text = (m.text && m.text.trim()) ? m.text : TEMPLATES[m.template];
    text = text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
    g.msgs[m.template] = s.clock;
    s.outbox.unshift({ id: `M${s.outbox.length + 1}`, clock: s.clock, ts: Date.now(), to: name, targetId: m.targetId, channel: g.channel || 'WhatsApp', template: m.template, text, mode });
    sent.push(`${m.targetId} (${m.template})`);
  }
  if (sent.length && count) bumpAuto(1);
  save();
  return { sent, skipped };
}

// ---------- bookings ----------
export function createBooking({ requestId, partySize, time, tableId, tags = [], notes = '' }, mode = 'rules') {
  const s = db();
  const req = s.requests.find((r) => r.id === requestId);
  if (!req) return { ok: false, error: `No request ${requestId}` };
  if (req.status !== 'new') return { ok: false, error: `Request ${requestId} already ${req.status}` };
  if (partySize > 6) return { ok: false, error: 'Party over 6: use combine_tables (needs approval)' };
  const t = table(tableId); const start = toMin(time);
  if (!t || t.seats < partySize) return { ok: false, error: `Table ${tableId} does not seat ${partySize}` };
  const free = tableFreeAt(tableId, start);
  if (!free.ok) return { ok: false, error: `Table ${tableId} not free at ${time}: ${free.why}` };
  const id = `B${100 + s.bookings.length + 1}`;
  s.bookings.push({ id, name: req.from.name, phone: req.from.phone, party: partySize, time: start, tableId, source: req.channel, channel: req.channel,
    status: 'booked', tags, notes, lateRisk: false, arriveAt: start + 3, seatedAt: null, endAt: null, msgs: {}, handledAt: s.clock, fromRequest: requestId });
  req.status = 'booked'; req.bookingId = id;
  s.counters.requestsHandled++;
  bumpAuto();
  save();
  return { ok: true, bookingId: id, summary: `Booked ${id}: ${partySize} at ${time}, table ${tableId}` };
}

// ---------- joined tables for parties over 6 (one helper for Claude's tools, the rules fallback and approval) ----------
const JOIN = new Map();
for (const [a, b] of JOINABLE) for (const [x, y] of [[a, b], [b, a]]) { if (!JOIN.has(x)) JOIN.set(x, new Set()); JOIN.get(x).add(y); }
const byTable = (a, b) => Number(a.slice(1)) - Number(b.slice(1));
export const joinsOf = (id) => [...(JOIN.get(id) || [])].sort(byTable);
// every table in the set must be reachable through joinable neighbours inside the set
const joinedUp = (ids) => {
  const seen = new Set([ids[0]]); const queue = [ids[0]];
  while (queue.length) for (const n of JOIN.get(queue.pop()) || []) if (ids.includes(n) && !seen.has(n)) { seen.add(n); queue.push(n); }
  return seen.size === ids.length;
};
const comboInfo = (ids, party) => {
  const seatsEach = ids.map((id) => table(id).seats);
  const totalSeats = seatsEach.reduce((a, n) => a + n, 0);
  return { tableIds: ids, seatsEach, totalSeats, extraSeats: totalSeats - party, zone: [...new Set(ids.map((id) => table(id).zone))].join(' + ') };
};

// Valid combinations at a time: two tables when any pair fits, three only when no pair does.
// Each table must be free for the full turn (tableFreeAt). Ranked by fewest spare seats, then table order.
export function findTableCombos(party, time, limit = 3) {
  const start = typeof time === 'number' ? time : toMin(time);
  const free = db().tables.filter((t) => tableFreeAt(t.id, start).ok).map((t) => t.id).sort(byTable);
  const fits = (ids) => ids.reduce((a, id) => a + table(id).seats, 0) >= party && joinedUp(ids);
  let out = [];
  for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) if (fits([free[i], free[j]])) out.push(comboInfo([free[i], free[j]], party));
  if (!out.length) for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) for (let k = j + 1; k < free.length; k++) {
    const ids = [free[i], free[j], free[k]]; if (fits(ids)) out.push(comboInfo(ids, party));
  }
  const order = (x, y) => { for (let i = 0; i < Math.min(x.length, y.length); i++) { const d = byTable(x[i], y[i]); if (d) return d; } return x.length - y.length; };
  return out.sort((x, y) => x.extraSeats - y.extraSeats || order(x.tableIds, y.tableIds)).slice(0, limit);
}

// Nearest later 15-minute slot (up to 90 min) with a valid combination
export function nextComboSlot(party, time) {
  const start = typeof time === 'number' ? time : toMin(time);
  for (let t = start + 15; t <= start + TURN_MIN; t += 15) { const c = findTableCombos(party, t, 1)[0]; if (c) return { time: hhmm(t), combo: c }; }
  return null;
}

// Re-check a proposed combination (used when queueing and again when the host approves)
export function checkCombo({ partySize, time, tableIds }) {
  const ids = [...new Set(tableIds || [])];
  const err = (error) => ({ ok: false, error });
  if (!(partySize > 6)) return err('Parties of 6 or fewer go on one table with create_booking');
  if (ids.length !== (tableIds || []).length || ids.length < 2 || ids.length > 3) return err('Join 2 different tables (3 only when no pair fits)');
  const missing = ids.find((id) => !table(id)); if (missing) return err(`There is no table ${missing}`);
  const seats = ids.reduce((a, id) => a + table(id).seats, 0);
  if (seats < partySize) return err(`${ids.join(' + ')} seat ${seats}, but the party is ${partySize}`);
  if (!joinedUp(ids)) return err(`${ids.join(' + ')} cannot be joined on this floor plan (${ids.map((id) => `${id} joins ${joinsOf(id).join('/') || 'nothing'}`).join('; ')})`);
  const start = toMin(time);
  for (const id of ids) { const f = tableFreeAt(id, start); if (!f.ok) return err(`${id} is not free for the 90-minute turn from ${time}: ${f.why}`); }
  if (ids.length === 3 && findTableCombos(partySize, start, 1)[0]?.tableIds.length === 2) return err('A two-table combination fits, so three tables are not needed');
  return { ok: true, ...comboInfo(ids.sort(byTable), partySize) };
}

// Host-facing proposal text and reason, shared by Claude's tool and the rules fallback
export const comboSummary = ({ partySize, time, requestId, tags = [] }, c) =>
  `Join ${c.tableIds.join(' + ')}: ${c.seatsEach.join(' + ')} seats for ${partySize} guests at ${time} (${requestId}${tags.length ? `; ${tags.join(', ')}` : ''})`;
export const comboReason = (why, { time }, c) =>
  `${why}. Checked: joinable on the floor plan, all free ${time}-${hhmm(toMin(time) + TURN_MIN)}, ${c.extraSeats} spare seat${c.extraSeats === 1 ? '' : 's'}`;

// No valid combination tonight: hand the request to the host (never claim a booking)
export function routeToHost(requestId, why, mode) {
  const s = db(); const req = s.requests.find((r) => r.id === requestId);
  if (!req || req.status !== 'new') return { ok: false, error: `Request ${requestId} is not new` };
  req.status = 'needs_host'; s.counters.requestsHandled++; s.counters.escalated++;
  log({ kind: 'queued', mode, tool: 'route_to_host', summary: `${requestId}: ${why}. Passed to the host to call the guest; nothing confirmed`, reason: 'No valid joined tables tonight' });
  save();
  return { ok: true };
}

export function combineTables({ requestId, partySize, time, tableIds, tags = [] }) {
  const s = db();
  const req = s.requests.find((r) => r.id === requestId);
  if (!req || !['new', 'pending_approval'].includes(req.status)) return { ok: false, error: `Request ${requestId} not open` };
  const start = toMin(time);
  const chk = checkCombo({ partySize, time, tableIds });
  if (!chk.ok) return { ok: false, error: chk.error };
  tableIds = chk.tableIds;
  const id = `B${100 + s.bookings.length + 1}`;
  s.bookings.push({ id, name: req.from.name, phone: req.from.phone, party: partySize, time: start, tableId: tableIds[0], extraTables: tableIds.slice(1),
    source: req.channel, channel: req.channel, status: 'booked', tags, notes: `Joined ${tableIds.join(' + ')}`, lateRisk: false, arriveAt: start + 3,
    seatedAt: null, endAt: null, msgs: {}, handledAt: s.clock, fromRequest: requestId });
  req.status = 'booked'; req.bookingId = id;
  save();
  sendMessages([{ targetId: id, template: 'confirm' }], 'approval', { count: false });
  return { ok: true, bookingId: id, summary: `Booked ${id}: ${partySize} at ${time} across ${tableIds.join(' + ')}; confirmation sent` };
}

// ---------- seating ----------
export function seatWaitlistParty({ waitlistId, tableId }, { viaApproval = false } = {}) {
  const s = db();
  const w = waiting(waitlistId); const t = table(tableId);
  if (!w || w.status !== 'waiting') return { ok: false, error: `${waitlistId} is not waiting` };
  if (!t || t.seats < w.party) return { ok: false, error: `${tableId} does not seat ${w.party}` };
  if (t.status !== 'free') return { ok: false, error: `${tableId} is not free` };
  if (!viaApproval) { const f = tableFreeAt(tableId, s.clock); if (!f.ok) return { ok: false, error: `${tableId}: ${f.why}` }; }
  w.status = 'seated'; w.tableId = tableId; w.seatedAt = s.clock; w.endAt = s.clock + TURN_MIN;
  t.status = 'seated'; t.occupant = { kind: 'waitlist', id: w.id };
  if (!viaApproval) bumpAuto();
  save();
  sendMessages([{ targetId: w.id, template: 'table_ready' }], viaApproval ? 'approval' : 'rules', { count: false });
  return { ok: true, summary: `Seated ${w.id} (${w.party}) at ${tableId} after ${s.clock - w.addedAt} min wait` };
}

export function releaseNoShow({ bookingId, waitlistId }) {
  const s = db();
  const bk = booking(bookingId);
  if (!bk || !HOLDING.includes(bk.status)) return { ok: false, error: `${bookingId} is not an open booking` };
  if (waitlistId) { // re-check at approval: never release a table for a party that can no longer take it
    const w = waiting(waitlistId); const t = table(bk.tableId);
    if (!w || w.status !== 'waiting') return { ok: false, error: `${waitlistId} is no longer waiting; nothing released` };
    if (!t || t.seats < w.party || t.status !== 'free') return { ok: false, error: `${bk.tableId} can't take ${waitlistId} now; nothing released` };
  }
  bk.status = 'no_show';
  const out = { ok: true, summary: `Released ${bk.tableId} (${bookingId} no-show)` };
  if (waitlistId) {
    const r = seatWaitlistParty({ waitlistId, tableId: bk.tableId }, { viaApproval: true });
    if (r.ok) {
      const w = waiting(waitlistId);
      s.counters.rescued++; s.counters.rescuedRupees += w.party * RUPEES_PER_COVER;
      out.summary += `; ${r.summary}`;
    } else out.summary += `; could not seat ${waitlistId}: ${r.error}`;
  }
  save();
  return out;
}

// ---------- approvals ----------
export const APPROVAL_ACTIONS = { release_no_show: releaseNoShow, combine_tables: combineTables };

export function queueApproval({ tool, input, summary, reason, mode, key }) {
  const s = db();
  if (s.approvals.some((a) => a.key === key && a.status === 'pending')) return { queued: false, message: `Already waiting for approval: ${summary}` };
  const a = { id: `AP${s.approvals.length + 1}`, key, tool, input, summary, reason, mode, status: 'pending', clock: s.clock, ts: Date.now() };
  s.approvals.unshift(a);
  s.counters.escalated++;
  if (tool === 'combine_tables') { const r = s.requests.find((x) => x.id === input.requestId); if (r) { r.status = 'pending_approval'; s.counters.requestsHandled++; } }
  log({ kind: 'queued', mode, tool, summary: `Needs your approval: ${summary}`, reason });
  save();
  return { queued: true, message: `Queued for human approval (${a.id}): ${summary}` };
}

export function decideApproval(id, approve) {
  const s = db();
  const a = s.approvals.find((x) => x.id === id);
  if (!a || a.status !== 'pending') return { ok: false, error: 'Approval not pending' };
  if (!approve) {
    a.status = 'rejected'; s.counters.rejected++;
    if (a.tool === 'combine_tables') { const r = s.requests.find((x) => x.id === a.input.requestId); if (r) r.status = 'needs_host'; }
    if (a.tool === 'release_no_show') { const bk = booking(a.input.bookingId); if (bk) bk.releaseRejected = true; }
    log({ kind: 'rejected', mode: 'human', tool: a.tool, summary: `Host rejected: ${a.summary}`, reason: 'Human decision' });
    save();
    return { ok: true };
  }
  const result = APPROVAL_ACTIONS[a.tool](a.input);
  a.status = result.ok ? 'approved' : 'failed';
  if (!result.ok && a.tool === 'combine_tables') {
    const r = s.requests.find((x) => x.id === a.input.requestId); if (r && r.status === 'pending_approval') r.status = 'needs_host';
    result.error = `${result.error}. Nothing was booked; the request is back with the host.`;
  }
  if (result.ok) s.counters.approved++;
  log({ kind: result.ok ? 'approved' : 'error', mode: 'human', tool: a.tool, summary: result.ok ? `Host approved → ${result.summary}` : `Approve failed: ${result.error}`, reason: a.reason });
  save();
  return result;
}

// ---------- host taps & simulation ----------
export function clearTable(tableId) {
  const s = db(); const t = table(tableId);
  if (!t || t.status !== 'seated') return null;
  const occ = occupantOf(t);
  if (occ) { occ.status = 'done'; occ.endAt = s.clock; }
  t.status = 'free'; t.occupant = null; t.watch = null;
  save();
  return t;
}

export function addRequest(custom = null) {
  const s = db();
  if (custom) {
    const id = `R${s.requests.length + 1}-web`;
    const req = { id, channel: 'Web form', from: { name: custom.name, phone: '' }, text: custom.text, status: 'new', receivedAt: s.clock };
    s.requests.unshift(req); s.counters.requestsReceived++; save();
    return req;
  }
  const src = scriptedRequests[s.nextRequest % scriptedRequests.length];
  const n = Math.floor(s.nextRequest / scriptedRequests.length);
  s.nextRequest++;
  const req = { ...src, id: n ? `${src.id}-${n + 1}` : src.id, status: 'new', receivedAt: s.clock };
  s.requests.unshift(req);
  s.counters.requestsReceived++;
  save();
  return req;
}

export function addWalkin() {
  const s = db();
  const src = scriptedWalkins[s.nextWalkin % scriptedWalkins.length];
  s.nextWalkin++;
  const id = `W${s.waitlist.length + 1}`;
  const w = { id, name: src.name, phone: '98' + String(10000000 + s.waitlist.length * 1237).slice(0, 8), party: src.party, addedAt: s.clock, notes: src.notes, status: 'waiting', tableId: null, seatedAt: null, msgs: {} };
  s.waitlist.push(w);
  save();
  return w;
}

// Advance the service clock; guests arrive and leave on their own. Returns events for the agent.
export function advanceClock(minutes = 5) {
  const s = db();
  const events = [];
  const target = s.clock + minutes;
  while (s.clock < target) {
    s.clock += 1;
    for (const bk of s.bookings) {
      if (bk.status === 'booked' && bk.time < s.clock - 1) bk.status = 'late';
      if (HOLDING.includes(bk.status) && bk.arriveAt !== null && bk.arriveAt <= s.clock) {
        const t = table(bk.tableId);
        if (t.status === 'free') { bk.status = 'seated'; bk.seatedAt = s.clock; bk.endAt = s.clock + TURN_MIN; t.status = 'seated'; t.occupant = { kind: 'booking', id: bk.id }; }
      }
      if (bk.status === 'late' && !bk.pastGrace && s.clock - bk.time >= GRACE_MIN) { bk.pastGrace = true; s.counters.noShows++; events.push({ type: 'no_show', id: bk.id }); }
    }
    for (const t of s.tables) {
      if (t.status !== 'seated') continue;
      const occ = occupantOf(t);
      if (occ?.endAt && occ.endAt <= s.clock) { clearTable(t.id); events.push({ type: 'table_cleared', id: t.id }); }
    }
  }
  save();
  return events;
}

export const constants = { TURN_MIN, GRACE_MIN, RUPEES_PER_COVER, MINUTES_PER_TASK };

// ---------- demand forecast: tonight's known bookings only (no history, no external model) ----------
export function forecast() {
  const s = db();
  const SLOT = 15;
  const start = s.clock - (s.clock % SLOT);
  const capacity = s.tables.reduce((a, t) => a + t.seats, 0);
  // open reservations only: finished, cancelled, rejected, no-show and already-seated bookings are excluded
  const open = s.bookings.filter((b) => HOLDING.includes(b.status));
  const due = (b) => Math.max(b.time, s.clock); // a late booking is still expected: due now
  // seated parties (bookings, walk-ins, waitlist) count once, as occupants, until their expected end
  const occupants = s.tables.filter((t) => t.status === 'seated').map((t) => { const o = occupantOf(t); return { party: o?.party || 0, end: o?.endAt ?? s.clock + TURN_MIN }; });
  const last = Math.max(start, ...open.map(due));
  const slots = [];
  for (let t = start; t <= last; t += SLOT) {
    const arriving = open.filter((b) => due(b) >= t && due(b) < t + SLOT);
    const seatedCovers = occupants.filter((o) => o.end > t).reduce((a, o) => a + o.party, 0);
    const bookedCovers = open.filter((b) => due(b) < t + SLOT && due(b) + TURN_MIN > t).reduce((a, b) => a + b.party, 0);
    const projected = seatedCovers + bookedCovers;
    slots.push({ start: hhmm(t), arrivals: arriving.reduce((a, b) => a + b.party, 0), parties: arriving.length, projected, load: Math.round((projected / capacity) * 100) });
  }
  const waitingList = s.waitlist.filter((w) => w.status === 'waiting');
  return {
    slotMinutes: SLOT, turnMinutes: TURN_MIN, capacity,
    referencePace: Math.round((capacity / TURN_MIN) * SLOT), // planning estimate: seats ÷ turn × slot
    slots,
    waiting: { parties: waitingList.length, covers: waitingList.reduce((a, w) => a + w.party, 0) },
  };
}

// ---------- service watch (host-entered steps; the app does not detect kitchen progress) ----------
// Demo alert targets in service-clock minutes, not industry standards.
export const PRESSURE_TARGETS = {
  normal: { label: 'Normal', awaiting_order: 8, awaiting_food: 15 },
  busy: { label: 'Busy', awaiting_order: 6, awaiting_food: 12 },
  short: { label: 'Short-staffed', awaiting_order: 5, awaiting_food: 10 },
};
export const STEP_LABEL = { awaiting_order: 'Awaiting order', awaiting_food: 'Awaiting food', served: 'Food served' };

export function setPressure(mode) {
  if (!PRESSURE_TARGETS[mode]) return { ok: false, error: `Unknown service pressure "${mode}"` };
  db().pressure = mode; save();
  return { ok: true, mode };
}

export function updateWatch(tableId, action) {
  const s = db(); const t = table(tableId);
  if (!t || t.status !== 'seated') return { ok: false, error: `${tableId} has no seated guests to watch` };
  const step = t.watch?.step;
  if (action === 'start') t.watch = { step: 'awaiting_order', since: s.clock, startedAt: s.clock };
  else if (action === 'order_taken' && step === 'awaiting_order') t.watch = { ...t.watch, step: 'awaiting_food', since: s.clock };
  else if (action === 'food_served' && step === 'awaiting_food') t.watch = { ...t.watch, step: 'served', since: s.clock };
  else return { ok: false, error: `Can't record "${action.replace('_', ' ')}" on ${tableId} while it is ${STEP_LABEL[step] || 'not watched'}` };
  save();
  return { ok: true, step: t.watch.step };
}

export function serviceAlerts() {
  const s = db();
  const targets = PRESSURE_TARGETS[s.pressure || 'normal'];
  return s.tables
    .filter((t) => t.status === 'seated' && t.watch && targets[t.watch.step] !== undefined)
    .map((t) => ({ tableId: t.id, step: t.watch.step, stepLabel: STEP_LABEL[t.watch.step], elapsed: s.clock - t.watch.since, target: targets[t.watch.step], guest: occupantOf(t)?.name || '' }))
    .filter((a) => a.elapsed >= a.target)
    .sort((a, b) => (b.elapsed - b.target) - (a.elapsed - a.target));
}
