// Perceive: deterministic code selects what needs attention (cadence limits applied here),
// and builds a redacted snapshot for the model: IDs, party sizes, times, tags. No names or phones.
import { db } from '../store.js';
import { hhmm, tableFreeAt, waitQuotes, seatFit, occupantOf } from '../actions.js';
import { NUDGE_MIN, GRACE_MIN } from '../seed.js';

const RECENT = 10; // service minutes: skip items handled this recently

export function redact(text, name) {
  let t = String(text).replace(/(\+?91[\s-]?)?\b\d{5}[\s-]?\d{5}\b/g, '[PHONE]').replace(/\b\d{10}\b/g, '[PHONE]').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[EMAIL]');
  if (name) t = t.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[GUEST]');
  return t;
}

export function perceive() {
  const s = db();
  const pendingKeys = new Set(s.approvals.filter((a) => a.status === 'pending').map((a) => a.key));
  const recent = (x) => x.handledAt !== null && x.handledAt !== undefined && s.clock - x.handledAt < RECENT;

  const newRequests = s.requests.filter((r) => r.status === 'new');
  const late = s.bookings.filter((b) => b.status === 'late');
  const toNudge = late.filter((b) => s.clock - b.time >= NUDGE_MIN && !b.msgs?.running_late);
  const noShows = late.filter((b) => s.clock - b.time >= GRACE_MIN && b.msgs?.running_late !== undefined && s.clock - b.msgs.running_late >= 5 && !pendingKeys.has(`release:${b.id}`) && !b.releaseRejected);
  const reminders = s.bookings.filter((b) => b.status === 'booked' && b.time - s.clock > 0 && b.time - s.clock <= 60 && !b.msgs?.reminder && !recent(b));
  const waitingList = s.waitlist.filter((w) => w.status === 'waiting').sort((a, b) => a.addedAt - b.addedAt);
  const freeNow = s.tables.filter((t) => t.status === 'free' && tableFreeAt(t.id, s.clock).ok);
  const seatable = freeNow.filter((t) => waitingList.some((w) => w.party <= t.seats));
  const needQuote = waitingList.filter((w) => !w.msgs?.wait_update);

  const work = newRequests.length + toNudge.length + noShows.length + reminders.length + seatable.length + needQuote.length;
  return { s, newRequests, toNudge, noShows, reminders, waitingList, freeNow, seatable, needQuote, work };
}

export function snapshot(p) {
  const { s } = p;
  const quotes = waitQuotes();
  return {
    clock: hhmm(s.clock),
    seatFitPercent: seatFit(),
    rules: { graceMinutes: GRACE_MIN, nudgeAfterMinutes: NUDGE_MIN, turnMinutes: 90 },
    newRequests: p.newRequests.map((r) => ({ requestId: r.id, channel: r.channel, text: redact(r.text, r.from.name) })),
    lateBookings: s.bookings.filter((b) => b.status === 'late').map((b) => ({ bookingId: b.id, party: b.party, bookedFor: hhmm(b.time), table: b.tableId, minutesLate: s.clock - b.time, runningLateMessageSent: !!b.msgs?.running_late, pastGrace: s.clock - b.time >= GRACE_MIN, minutesSinceRunningLateMessage: b.msgs?.running_late !== undefined ? s.clock - b.msgs.running_late : null, releaseRejectedByHost: !!b.releaseRejected, history: b.notes || undefined })),
    remindersDue: p.reminders.map((b) => ({ bookingId: b.id, party: b.party, time: hhmm(b.time) })),
    waitlist: p.waitingList.map((w) => ({ waitlistId: w.id, party: w.party, waitedMinutes: s.clock - w.addedAt, quoteMinutes: quotes[w.id], quoteMessageSent: !!w.msgs?.wait_update, notes: w.notes || undefined })),
    freeTablesNow: p.freeNow.map((t) => ({ table: t.id, seats: t.seats, zone: t.zone })),
    occupiedTables: s.tables.filter((t) => t.status === 'seated').map((t) => ({ table: t.id, seats: t.seats, covers: occupantOf(t)?.party, freeAround: occupantOf(t)?.endAt ? hhmm(occupantOf(t).endAt) : undefined })),
    pendingApprovals: s.approvals.filter((a) => a.status === 'pending').map((a) => a.summary),
  };
}
