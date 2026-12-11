// Agent tools = app actions, typed with Zod. Every input carries a one-line `reason` shown in the feed.
// Risk: auto tools change state directly; approval tools queue to the Approvals inbox.
import { betaZodTool } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { log, db } from '../store.js';
import { suggestTables, createBooking, sendMessages, seatWaitlistParty, queueApproval, hhmm, tableFreeAt, toMin } from '../actions.js';
import { perceive, snapshot } from './perceive.js';

const reason = z.string().describe('One short line: why you are doing this');
const HHMM = z.string().regex(/^\d{2}:\d{2}$/).describe('24h time tonight, e.g. 21:30');
const MODE = 'claude';
const act = (tool, summary, why, kind = 'act') => log({ kind, mode: MODE, tool, summary, reason: why });

export const TOOL_RISK = {
  get_floor_state: 'auto', suggest_tables: 'auto', create_booking: 'auto', send_guest_messages: 'auto',
  seat_waitlist_party: 'auto', release_no_show: 'approval', combine_tables: 'approval',
};

export function buildTools() {
  return [
    betaZodTool({
      name: 'get_floor_state',
      description: 'Read the live floor: clock, late bookings, waitlist with wait quotes, free and occupied tables, new requests. IDs only.',
      inputSchema: z.object({ reason }),
      run: async () => JSON.stringify(snapshot(perceive())),
    }),
    betaZodTool({
      name: 'suggest_tables',
      description: 'Rank tables free for one 90-minute turn from a given time, smallest fit first. Always call before booking.',
      inputSchema: z.object({ partySize: z.number().int().min(1).max(20), time: HHMM, reason }),
      run: async ({ partySize, time, reason: why }) => {
        const list = suggestTables(partySize, time);
        act('suggest_tables', `Checked tables for ${partySize} at ${time}: ${list.length ? list.map((t) => `${t.tableId} (${t.seats})`).join(', ') : 'none free'}`, why, 'perceive');
        return list.length ? JSON.stringify(list) : `No single table free for ${partySize} at ${time}. For parties over 6 try combine_tables; otherwise offer another time with send_guest_messages template alt_time.`;
      },
    }),
    betaZodTool({
      name: 'create_booking',
      description: 'AUTO. Book a parsed free-text request (party of 6 or fewer) onto a table from suggest_tables. Then send a confirm message.',
      inputSchema: z.object({ requestId: z.string(), partySize: z.number().int().min(1).max(6), time: HHMM, tableId: z.string(),
        tags: z.array(z.string()).describe('short guest needs, e.g. anniversary, wheelchair'), notes: z.string(), reason }),
      run: async (input) => {
        const r = createBooking(input, MODE);
        act('create_booking', r.ok ? r.summary : `Failed: ${r.error}`, input.reason, r.ok ? 'act' : 'error');
        return r.ok ? `${r.summary}. Now confirm it with send_guest_messages (targetId ${r.bookingId}).` : `Error: ${r.error}`;
      },
    }),
    betaZodTool({
      name: 'send_guest_messages',
      description: 'AUTO, batch. Send WhatsApp messages. Templates: confirm, reminder, running_late, table_ready, wait_update, alt_time. Write a warm, short text (max 220 chars) using {guest} where the name goes; the server fills names. Rate-limited: one per guest per template.',
      inputSchema: z.object({
        messages: z.array(z.object({ targetId: z.string().describe('booking, waitlist or request ID'),
          template: z.enum(['confirm', 'reminder', 'running_late', 'table_ready', 'wait_update', 'alt_time']),
          text: z.string(), alt: z.string().describe('for alt_time: the offered time, else empty') })).min(1).max(20),
        reason,
      }),
      run: async ({ messages, reason: why }) => {
        const r = sendMessages(messages, MODE);
        if (r.sent.length) act('send_guest_messages', `Sent ${r.sent.length}: ${r.sent.join(', ')}`, why);
        for (const m of messages) if (m.template === 'alt_time') { const q = db().requests.find((x) => x.id === m.targetId && x.status === 'new'); if (q) { q.status = 'offered_alt'; db().counters.requestsHandled++; } }
        return JSON.stringify(r);
      },
    }),
    betaZodTool({
      name: 'seat_waitlist_party',
      description: 'AUTO. Seat a waiting walk-in party at a table that is free now and not held for a booking. Sends table_ready automatically.',
      inputSchema: z.object({ waitlistId: z.string(), tableId: z.string(), reason }),
      run: async (input) => {
        const r = seatWaitlistParty(input);
        act('seat_waitlist_party', r.ok ? r.summary : `Failed: ${r.error}`, input.reason, r.ok ? 'act' : 'error');
        return r.ok ? r.summary : `Error: ${r.error}`;
      },
    }),
    betaZodTool({
      name: 'release_no_show',
      description: 'NEEDS HUMAN APPROVAL. Propose releasing a late booking past the grace period and seating a waitlist party there. Queued to the host; the guest may still be on the way.',
      inputSchema: z.object({ bookingId: z.string(), waitlistId: z.string().describe('waitlist party to seat, or empty'), reason }),
      run: async ({ bookingId, waitlistId, reason: why }) => {
        const s = db();
        const bk = s.bookings.find((b) => b.id === bookingId);
        if (!bk || bk.status !== 'late') return `Error: ${bookingId} is not a late booking`;
        if (s.clock - bk.time < 15) return `Error: ${bookingId} is only ${s.clock - bk.time} min late; grace is 15 min. Send running_late instead.`;
        if (bk.msgs?.running_late === undefined || s.clock - bk.msgs.running_late < 5) return `Error: give ${bookingId} 5 minutes to reply to a running_late message first.`;
        if (bk.releaseRejected) return `Error: the host already rejected releasing ${bookingId}. Keep holding it.`;
        const w = waitlistId ? s.waitlist.find((x) => x.id === waitlistId && x.status === 'waiting') : null;
        if (waitlistId && !w) return `Error: ${waitlistId} is not waiting`;
        if (w && w.party > s.tables.find((t) => t.id === bk.tableId).seats) return `Error: ${waitlistId} does not fit ${bk.tableId}`;
        const r = queueApproval({ tool: 'release_no_show', key: `release:${bookingId}`, mode: MODE, input: { bookingId, waitlistId: w?.id || null },
          summary: w ? `Release ${bk.tableId} (${bookingId}, ${bk.party} pax, ${s.clock - bk.time} min late) → seat ${w.id} (${w.party} pax, waiting ${s.clock - w.addedAt} min)` : `Release ${bk.tableId} (${bookingId} no-show)`,
          reason: why });
        return r.message;
      },
    }),
    betaZodTool({
      name: 'combine_tables',
      description: 'NEEDS HUMAN APPROVAL. For a request over 6 guests: propose joining 2 tables (each free at that time). Queued to the host.',
      inputSchema: z.object({ requestId: z.string(), partySize: z.number().int().min(7).max(20), time: HHMM, tableIds: z.array(z.string()).min(2).max(3), tags: z.array(z.string()), reason }),
      run: async (input) => {
        const seats = input.tableIds.reduce((a, id) => a + (db().tables.find((t) => t.id === id)?.seats || 0), 0);
        if (seats < input.partySize) return `Error: ${input.tableIds.join('+')} seat ${seats}, party is ${input.partySize}`;
        for (const id of input.tableIds) { const f = tableFreeAt(id, toMin(input.time)); if (!f.ok) return `Error: ${id} ${f.why}`; }
        const r = queueApproval({ tool: 'combine_tables', key: `combine:${input.requestId}`, mode: MODE,
          input: { requestId: input.requestId, partySize: input.partySize, time: input.time, tableIds: input.tableIds, tags: input.tags },
          summary: `Combine ${input.tableIds.join('+')} for party of ${input.partySize} at ${input.time} (${input.requestId}${input.tags.length ? `, ${input.tags.join(', ')}` : ''})`, reason: input.reason });
        return r.message;
      },
    }),
  ];
}

export const clockNow = () => hhmm(db().clock);
