// Rule-based fallback: handles the same situations with the SAME action functions, no LLM.
// The wow scenario (Kulkarni no-show -> seat Shah after approval) is pinned here so the demo never breaks.
import { log, db } from '../store.js';
import { suggestTables, createBooking, sendMessages, seatWaitlistParty, queueApproval, hhmm, toMin, findTableCombos, nextComboSlot, checkCombo, comboSummary, comboReason, routeToHost } from '../actions.js';
import { perceive } from './perceive.js';

export function parseRequest(req) {
  if (req.pinned) return { ...req.pinned };
  const text = req.text.replace(/\b\d{5}\s?\d{5}\b/g, '');
  const pm = text.match(/(\d+)\s*(people|pax|log|guests|persons|of us)/i) || text.match(/for\s+(\d+)/i);
  const tm = text.match(/(\d{1,2})(?::|\.)(\d{2})/) || text.match(/(\d{1,2})\s*(pm|baje)/i);
  let h = tm ? Number(tm[1]) : 20; const m = tm && /^\d{2}$/.test(tm[2] || '') ? Number(tm[2]) : 0;
  if (h < 12) h += 12;
  return { party: pm ? Number(pm[1]) : 2, time: hhmm(h * 60 + m), tags: [] };
}


export function runRules(trigger, reasonPrefix = 'Rules') {
  const p = perceive();
  const mode = 'fallback';
  const did = [];
  const R = (r) => `${reasonPrefix}: ${r}`;

  // 1. Free-text requests -> parse -> best-fit table -> book + confirm (party > 6 -> approval)
  for (const req of p.newRequests) {
    const parsed = parseRequest(req);
    log({ kind: 'perceive', mode, tool: 'parse_request', summary: `${req.id} (${req.channel}): party ${parsed.party} at ${parsed.time}${parsed.tags.length ? `, ${parsed.tags.join(', ')}` : ''}`, reason: R('parsed free text') });
    if (parsed.party > 6) {
      // same flow as Claude: valid joined tables -> host approval; else nearest later slot; else the host
      const input = { requestId: req.id, partySize: parsed.party, time: parsed.time, tags: parsed.tags };
      const best = findTableCombos(parsed.party, parsed.time, 1)[0];
      const chk = best && checkCombo({ ...input, tableIds: best.tableIds });
      if (chk?.ok) {
        queueApproval({ tool: 'combine_tables', key: `combine:${req.id}`, mode, input: { ...input, tableIds: chk.tableIds, seatsEach: chk.seatsEach, extraSeats: chk.extraSeats },
          summary: comboSummary(input, chk), reason: comboReason(R(`party of ${parsed.party} is over the largest table (6)`), input, chk) });
        did.push('combine queued'); continue;
      }
      const later = nextComboSlot(parsed.party, parsed.time);
      if (later) {
        sendMessages([{ targetId: req.id, template: 'alt_time', alt: later.time }], mode);
        req.status = 'offered_alt'; db().counters.requestsHandled++;
        log({ kind: 'act', mode, tool: 'send_guest_messages', summary: `${req.id}: no joinable tables for ${parsed.party} at ${parsed.time}; offered ${later.time} (${later.combo.tableIds.join(' + ')} free then)`, reason: R('nearest later slot with valid joined tables; nothing booked') });
        did.push('alt offered'); continue;
      }
      routeToHost(req.id, `no joinable tables free for ${parsed.party} at ${parsed.time} or in the next 90 minutes`, mode);
      did.push('to host'); continue;
    }
    const best = suggestTables(parsed.party, parsed.time)[0];
    if (best) {
      const r = createBooking({ requestId: req.id, partySize: parsed.party, time: parsed.time, tableId: best.tableId, tags: parsed.tags }, mode);
      if (r.ok) {
        log({ kind: 'act', mode, tool: 'create_booking', summary: r.summary, reason: R(`smallest free table that fits (${best.emptySeats} empty seats)`) });
        sendMessages([{ targetId: r.bookingId, template: 'confirm' }], mode);
        log({ kind: 'act', mode, tool: 'send_guest_messages', summary: `Confirmation sent for ${r.bookingId}`, reason: R('confirm every booking') });
        did.push(r.bookingId); continue;
      }
    }
    // no table: offer the nearest free slot
    let alt = null;
    for (let d = 15; d <= 90 && !alt; d += 15) { const t = toMin(parsed.time) + d; if (suggestTables(parsed.party, t).length) alt = hhmm(t); }
    sendMessages([{ targetId: req.id, template: 'alt_time', alt: alt || 'a later time' }], mode);
    req.status = 'offered_alt'; db().counters.requestsHandled++;
    log({ kind: 'act', mode, tool: 'send_guest_messages', summary: `${req.id}: ${parsed.time} full, offered ${alt}`, reason: R('no table fits; nearest slot offered') });
  }

  // 2. Free tables -> longest-waiting party that fits best
  for (const t of p.freeNow.sort((a, b) => a.seats - b.seats)) {
    const w = db().waitlist.filter((x) => x.status === 'waiting' && x.party <= t.seats && t.seats - x.party <= 2).sort((a, b) => a.addedAt - b.addedAt)[0];
    if (!w) continue;
    const r = seatWaitlistParty({ waitlistId: w.id, tableId: t.id });
    if (r.ok) { log({ kind: 'act', mode, tool: 'seat_waitlist_party', summary: r.summary, reason: R('longest-waiting party that fits this table') }); did.push(w.id); }
  }

  // 3. Wait quotes for new walk-ins
  const quoteFor = db().waitlist.filter((w) => w.status === 'waiting' && !w.msgs?.wait_update);
  if (quoteFor.length) {
    const r = sendMessages(quoteFor.map((w) => ({ targetId: w.id, template: 'wait_update' })), mode);
    if (r.sent.length) log({ kind: 'act', mode, tool: 'send_guest_messages', summary: `Wait quotes sent: ${r.sent.join(', ')}`, reason: R('every walk-in gets an honest wait estimate') });
  }

  // 4. Reminders (batch)
  if (p.reminders.length) {
    const r = sendMessages(p.reminders.map((b) => ({ targetId: b.id, template: 'reminder' })), mode);
    if (r.sent.length) log({ kind: 'act', mode, tool: 'send_guest_messages', summary: `Reminders: ${r.sent.join(', ')}`, reason: R('booking within 60 min, max 1 reminder each') });
  }

  // 5. Running-late nudges
  if (p.toNudge.length) {
    const r = sendMessages(p.toNudge.map((b) => ({ targetId: b.id, template: 'running_late' })), mode);
    if (r.sent.length) log({ kind: 'act', mode, tool: 'send_guest_messages', summary: `Running-late check: ${r.sent.join(', ')}`, reason: R('guest 10+ min late, max 1 message each') });
  }

  // 6. No-shows past grace -> propose release to the best waitlist match (approval)
  for (const bk of p.noShows) {
    const t = db().tables.find((x) => x.id === bk.tableId);
    const w = db().waitlist.filter((x) => x.status === 'waiting' && x.party <= t.seats).sort((a, b) => (t.seats - a.party) - (t.seats - b.party) || a.addedAt - b.addedAt)[0];
    queueApproval({ tool: 'release_no_show', key: `release:${bk.id}`, mode,
      input: { bookingId: bk.id, waitlistId: w?.id || null },
      summary: w ? `Release ${bk.tableId} (${bk.id}, ${bk.party} pax, ${db().clock - bk.time} min late) → seat ${w.id} (${w.party} pax, waiting ${db().clock - w.addedAt} min)` : `Release ${bk.tableId} (${bk.id} no-show)`,
      reason: R('past the 15-min grace and no reply 5 min after the running-late message') });
    did.push(`release ${bk.id}`);
  }
  return did;
}
