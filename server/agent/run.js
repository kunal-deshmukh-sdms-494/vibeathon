// runAgent(trigger): perceive -> (Claude tool runner | rules fallback) -> act -> verify -> log.
// Guardrails: run lock + queue, 25 s timeout, max_iterations, tool allowlist, fallback on any error.
import Anthropic from '@anthropic-ai/sdk';
import { log, db } from '../store.js';
import { perceive, snapshot } from './perceive.js';
import { runRules } from './fallback.js';
import { buildTools } from './tools.js';
import { hhmm, seatFit } from '../actions.js';

const MODEL = 'claude-opus-5-5'; // pinned. Never a Fable model.
const TIMEOUT_MS = 25000;
const MAX_ITERATIONS = 8;

const SYSTEM = `You are the Host Agent for Saffron Table, a busy restaurant in Pune, running the floor during Saturday dinner service.
Goal: keep every seat filled at peak without the human host doing paperwork.

You act through tools; do not just describe. Work only from data the tools return: never invent bookings, tables or guests. Guests are referred to by IDs; names and phone numbers are redacted.

Autonomy policy:
- AUTO (do it yourself): parse free-text booking requests, suggest_tables then create_booking (6 or fewer guests), find_table_combinations (over 6), confirmation, reminder, running-late and wait-quote messages, seating a waiting walk-in at a table that is free now.
- NEEDS APPROVAL (queue it, the host decides): release_no_show (a late booking past the 15-minute grace; the guest may still come) and combine_tables (parties over 6: joined tables are never booked or confirmed before the host approves).

How to decide:
- Requests: read the messy text (English or Hinglish), extract party size, time tonight and needs (anniversary, wheelchair, quiet, birthday...). Pick the smallest table that fits, matching zone to needs where you can (Window is quiet; Main hall is step-free for wheelchairs). If nothing fits, offer the nearest time with alt_time.
- Parties over 6: never create_booking. Call find_table_combinations. If it returns options, propose options[0] with combine_tables, putting guest needs in tags. If it returns nearestLaterSlot, offer that time with alt_time. If it says the request is with the host, stop. Never say a joined-table booking is confirmed.
- Late bookings: at 10+ minutes late send one running_late message. Past the 15-minute grace AND 5+ minutes after that message with no arrival, propose release_no_show (never again if the host rejected it) and pick the waitlist party that best fits that table (same or slightly smaller size; prefer the longest wait).
- Free tables: seat the longest-waiting party that fits with at most 2 empty seats.
- Batch messages into one send_guest_messages call. Messages: warm, short, Indian-English hospitality tone, use {guest} for the name.
- Each tool call needs a one-line reason. Finish with ONE plain sentence (max 30 words) on what you did; no lists, no markdown.`;

let client = null;
function getClient() {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  if (!client) client = new Anthropic({ maxRetries: 1 });
  return client;
}

let running = false;
const queue = [];

export function agentBusy() { return running; }

export async function runAgent(trigger) {
  queue.push(trigger);
  if (running) return { queued: true };
  running = true;
  try {
    while (queue.length) {
      // merge queued triggers into one run: the agent perceives the whole floor anyway
      const batch = queue.splice(0, queue.length);
      await runOnce(batch);
    }
  } finally { running = false; }
  return { ok: true };
}

async function runOnce(triggers) {
  const s = db();
  const label = triggers.map((t) => t.label || t.type).join(' + ');
  const p = perceive();
  if (!p.work) {
    if (triggers.some((t) => !['tick', 'approval'].includes(t.type))) log({ kind: 'perceive', mode: 'system', tool: 'perceive', summary: `${label}: floor checked, nothing needs action`, reason: 'All guests handled within cadence limits' });
    return;
  }
  log({ kind: 'perceive', mode: 'system', tool: 'perceive', summary: `${label} at ${hhmm(s.clock)}: ${describe(p)}`, reason: 'Code pre-selected items needing attention (cadence limits applied)' });

  const c = getClient();
  if (!c || process.env.AGENT_MODE === 'rules' || s.aiOff) {
    if (s.aiOff) log({ kind: 'fallback', mode: 'fallback', tool: 'fallback', summary: 'AI is switched off (outage drill): rules engine is handling this', reason: 'Demo never breaks: same actions, no LLM' });
    runRules(triggers, !c ? 'Fallback (no API key)' : s.aiOff ? 'Fallback' : 'Rules mode');
    return finish('fallback');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const runner = c.beta.messages.toolRunner({
      model: MODEL,
      max_tokens: 4000,
      max_iterations: MAX_ITERATIONS,
      output_config: { effort: 'low' },
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: [{ model: 'claude-opus-4-8' }],
      system: SYSTEM,
      tools: buildTools(),
      messages: [{ role: 'user', content: `Trigger: ${label}.\nFloor snapshot (JSON):\n${JSON.stringify(snapshot(p))}\n\nHandle everything that needs action now.` }],
    }, { signal: controller.signal });
    const final = await runner.runUntilDone();
    clearTimeout(timer);
    if (final.stop_reason === 'refusal') throw new Error('model refused');
    const text = final.content.filter((b) => b.type === 'text').map((b) => b.text).join(' ').trim();
    // verify: anything still pending that rules can safely finish (idempotent)
    const left = perceive();
    if (left.newRequests.length || left.noShows.length) runRules(triggers, 'Verify step (rules finished leftovers)');
    finish('claude', text);
  } catch (err) {
    clearTimeout(timer);
    const why = controller.signal.aborted ? 'timed out after 25 s' : (err?.status ? `API error ${err.status}` : (err?.message || 'error')).slice(0, 80);
    log({ kind: 'fallback', mode: 'fallback', tool: 'fallback', summary: `Claude unavailable (${why}): rules engine took over`, reason: 'Demo never breaks: same actions, no LLM' });
    runRules(triggers, 'Fallback');
    finish('fallback');
  }
}

function describe(p) {
  const bits = [];
  if (p.newRequests.length) bits.push(`${p.newRequests.length} new request(s)`);
  if (p.noShows.length) bits.push(`${p.noShows.length} booking(s) past grace`);
  if (p.toNudge.length) bits.push(`${p.toNudge.length} guest(s) running late`);
  if (p.seatable.length) bits.push(`${p.seatable.length} free table(s) with walk-ins waiting`);
  if (p.needQuote.length) bits.push(`${p.needQuote.length} walk-in(s) need a wait quote`);
  if (p.reminders.length) bits.push(`${p.reminders.length} reminder(s) due`);
  return bits.join(', ');
}

function finish(mode, text) {
  log({ kind: 'done', mode, tool: 'done', summary: text || `Done. Seat-fit now ${seatFit()}%.`, reason: mode === 'claude' ? `${MODEL}, effort low` : 'Rules engine' });
}
