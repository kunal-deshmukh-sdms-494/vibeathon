import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Eye, Zap, Hand, Check, X, LifeBuoy, Flag, Bell, AlertTriangle, MessageCircle, UserPlus, Clock, FastForward,
  RotateCcw, Loader2, Inbox, Utensils, Send, Power, Timer, Link2, MapPin, CalendarPlus,
} from 'lucide-react'

const api = async (path, opts = {}) => {
  const r = await fetch(`/api${path}`, { headers: { 'content-type': 'application/json' }, ...opts })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(body.error || `Request failed (${r.status})`)
  return body
}
const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// Scroll something into the middle of the screen and move keyboard focus to it (or to focusId)
function goTo(id, focusId) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' })
  document.getElementById(focusId || id)?.focus({ preventScroll: true })
}
const joinIds = (a) => a?.input?.tableIds || []
const isJoin = (a) => a.tool === 'combine_tables'

// Calm, one-time feedback for live changes: a new booking, a proposed join, a rescued no-show.
// Compares each poll with the previous one; nothing fires on first load.
function useMoments(state, approvals) {
  const prev = useRef(null)
  const [flash, setFlash] = useState({}) // tableId -> 'arrive' | 'spot' | 'rescue'
  const [rescueCell, setRescueCell] = useState(false)
  const [say, setSay] = useState('')
  const pulse = useCallback((ids, kind) => {
    setFlash((f) => ({ ...f, ...Object.fromEntries(ids.map((id) => [id, kind])) }))
    setTimeout(() => setFlash((f) => { const n = { ...f }; ids.forEach((id) => { if (n[id] === kind) delete n[id] }); return n }), 2600)
  }, [])
  useEffect(() => {
    if (!state) return
    const now = { bookings: new Set(state.bookings.map((b) => b.id)), pending: new Set(approvals.filter((a) => a.status === 'pending').map((a) => a.id)), rescued: state.counters.rescued }
    const p = prev.current
    prev.current = now
    if (!p) return
    const lines = []
    for (const b of state.bookings) {
      if (p.bookings.has(b.id)) continue
      const ids = [b.tableId, ...(b.extraTables || [])]
      pulse(ids, 'arrive')
      lines.push(`New booking: ${b.name}, ${b.party} guests at ${b.time}, ${ids.join(' + ')}.`)
    }
    for (const a of approvals) {
      if (a.status !== 'pending' || p.pending.has(a.id)) continue
      lines.push(isJoin(a) ? `The agent proposes joining ${joinIds(a).join(' + ')}. It needs your decision.` : 'A new decision is waiting for you.')
    }
    if (now.rescued > p.rescued) {
      const rel = approvals.find((a) => a.tool === 'release_no_show' && a.status === 'approved')
      const bk = rel && state.bookings.find((b) => b.id === rel.input?.bookingId)
      if (bk) pulse([bk.tableId], 'rescue')
      setRescueCell(true); setTimeout(() => setRescueCell(false), 2600)
      lines.push('No-show rescued: the waiting party is seated.')
    }
    if (lines.length) setSay(lines.join(' '))
  }, [state, approvals, pulse])
  return { flash, pulse, rescueCell, say }
}

export default function App() {
  const [state, setState] = useState(null)
  const [activity, setActivity] = useState([])
  const [approvals, setApprovals] = useState([])
  const [error, setError] = useState(null)
  const [toasts, setToasts] = useState([])
  const [selected, setSelected] = useState(null)
  const [tab, setTab] = useState('waitlist')
  const [busy, setBusy] = useState(null)
  // owner's comfortable booking pace (covers per 15-min slot); null = use the reference pace. Saved in this browser only.
  const [pace, setPaceRaw] = useState(() => Number(localStorage.getItem('tt-pace')) || null)
  const setPace = (v) => { setPaceRaw(v); localStorage.setItem('tt-pace', String(v)) }

  const toast = useCallback((text, tone = 'ok') => {
    const id = Math.random()
    setToasts((t) => [...t, { id, text, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500)
  }, [])

  const refresh = useCallback(async () => {
    try {
      const [s, a, p] = await Promise.all([api('/state'), api('/activity'), api('/approvals')])
      setState(s); setActivity(a); setApprovals(p); setError(null)
    } catch (e) { setError(e.message) }
  }, [])

  useEffect(() => { refresh(); const t = setInterval(refresh, 1500); return () => clearInterval(t) }, [refresh])
  const moments = useMoments(state, approvals)

  const run = async (key, fn, ok) => {
    setBusy(key)
    try { const r = await fn(); if (ok) toast(typeof ok === 'function' ? ok(r) : ok); await refresh() } catch (e) { toast(e.message, 'err') } finally { setBusy(null) }
  }

  if (!state) return <Loading error={error} />

  const pending = approvals.filter((a) => a.status === 'pending')
  const c = state.counters
  // Tables named in a pending join proposal -> that approval. Derived from live data, so it clears itself once decided.
  const joins = {}
  for (const a of pending) if (isJoin(a)) joinIds(a).forEach((id) => { joins[id] = a })
  const guestOf = (a) => state.requests.find((r) => r.id === a.input?.requestId)
  const showJoin = (a) => { const ids = joinIds(a); if (!ids.length) return; moments.pulse(ids, 'spot'); goTo(`tile-${ids[0]}`) }

  return (
    <div className="min-h-screen">
      <Header state={state} busy={busy} run={run} />
      <UrgentStrip pending={pending} guestOf={guestOf} />
      {error && <div role="alert" className="bg-oxblood text-white text-sm px-6 py-2">Lost connection to the host-stand server ({error}). Retrying every 2 seconds.</div>}
      <Ledger c={c} pending={pending.length} rescueCell={moments.rescueCell} />
      <main className="mx-auto max-w-[1500px] px-4 md:px-6 pb-12 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="min-w-0 space-y-6">
          <FloorMap tables={state.tables} selected={selected} onSelect={setSelected} joins={joins} flash={moments.flash} guestOf={guestOf} />
          {selected && <TableDetail t={state.tables.find((t) => t.id === selected)} onClose={() => setSelected(null)} busy={busy}
            onClear={(id) => run('clear', () => post(`/tables/${id}/clear`), `${id} marked cleared. The agent is checking the waitlist.`)}
            onWatch={(id, action) => recordStep(run, id, action)} />}
          <Lists state={state} tab={tab} setTab={setTab} pace={pace} setPace={setPace} />
        </section>
        <aside className="space-y-6 min-w-0">
          <Approvals pending={pending} recent={approvals.filter((a) => a.status !== 'pending').slice(0, 3)} run={run} forecast={state.forecast} pace={pace}
            tables={state.tables} guestOf={guestOf} onShow={showJoin} />
          <NeedsAttention state={state} run={run} busy={busy} onSelect={setSelected} />
          <Feed activity={activity} agentBusy={state.agentBusy} />
        </aside>
      </main>
      <p className="sr-only" aria-live="polite">{moments.say}</p>
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto space-y-2 z-50" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`drop px-4 py-3 rounded-lg shadow-lg text-sm sm:max-w-sm border ${t.tone === 'err' ? 'bg-oxblood text-white border-oxblood' : 'bg-aubergine text-white border-aubergine-2'}`}>{t.text}</div>
        ))}
      </div>
    </div>
  )
}

function Loading({ error }) {
  if (error) {
    return (
      <div className="min-h-screen grid place-items-center p-8 text-center">
        <div>
          <p className="font-display text-3xl font-semibold">The host stand can't reach its server</p>
          <p className="mt-2 text-ink-2">Start it with <code className="bg-sheet border border-rule px-2 py-0.5 rounded">npm run dev</code>. This page reconnects by itself.</p>
        </div>
      </div>
    )
  }
  return (
    <div className="min-h-screen" aria-busy="true" aria-label="Opening the host stand">
      <div className="h-28 bg-aubergine" />
      <div className="mx-auto max-w-[1500px] px-6 py-6 space-y-6 animate-pulse">
        <div className="h-24 rounded-xl bg-rule/60" />
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]"><div className="h-96 rounded-xl bg-rule/60" /><div className="h-96 rounded-xl bg-rule/60" /></div>
      </div>
    </div>
  )
}

/* ---------------- Urgent strip: the next decision, always one tap away ---------------- */
function joinTitle(a, guest) {
  return `Join ${joinIds(a).join(' + ')} for ${guest?.name || a.input?.requestId}, ${a.input?.partySize} guests at ${a.input?.time}`
}
function UrgentStrip({ pending, guestOf }) {
  if (!pending.length) return null
  const a = pending[pending.length - 1] // oldest waiting decision first
  return (
    <div className="sticky top-0 z-40 bg-oxblood-soft border-b border-oxblood/30 shadow-[0_1px_0_rgba(124,34,48,.08)]">
      <div className="mx-auto max-w-[1500px] px-4 md:px-6 py-2 flex items-center gap-3 text-sm text-oxblood">
        <Hand size={16} className="shrink-0" aria-hidden />
        <span className="font-semibold tnum shrink-0">{pending.length} waiting for you</span>
        <span className="truncate text-ink-2 hidden sm:inline">{isJoin(a) ? joinTitle(a, guestOf(a)) : a.summary}</span>
        <button onClick={() => goTo(`ap-${a.id}`)} className="ml-auto shrink-0 min-h-9 rounded-md bg-oxblood hover:bg-[#661B27] text-white font-semibold px-4">Review</button>
      </div>
    </div>
  )
}

/* ---------------- Header ---------------- */
function Header({ state, busy, run }) {
  const sim = [
    { type: 'request', label: 'New booking message', icon: MessageCircle, ok: 'Message delivered. Watch the agent handle it.' },
    { type: 'walkin', label: 'Walk-in arrives', icon: UserPlus, ok: 'Walk-in added to the waitlist.' },
    { type: 'no_show', label: "Kulkarni hasn't arrived", icon: Clock, ok: (r) => `${r.label}. The agent is checking T7.` },
    { type: 'tick', label: '+5 min', icon: FastForward, ok: 'Service clock moved 5 minutes.' },
  ]
  const claude = state.aiMode === 'claude'
  return (
    <header className="bg-aubergine text-[#F6EEDF]">
      <div className="mx-auto max-w-[1500px] px-4 md:px-6 pt-4 pb-3 flex flex-wrap items-end gap-x-8 gap-y-4">
        <div className="flex items-center gap-3 mr-auto">
          <div className="size-11 rounded-full border border-brass/70 grid place-items-center text-brass"><Utensils size={20} aria-hidden /></div>
          <div>
            <h1 className="font-display text-[34px] font-semibold leading-none tracking-tight">TableTurn</h1>
            <p className="text-sm text-[#F6EEDF]/70 mt-1">The host agent that keeps every seat filled</p>
          </div>
        </div>

        <div className="flex items-end gap-6">
          <div className="border-l border-brass/40 pl-4">
            <p className="font-display text-lg leading-tight">{state.restaurant.name}</p>
            <p className="text-xs text-[#F6EEDF]/65">{state.restaurant.area}</p>
          </div>
          <div className="border-l border-brass/40 pl-4" aria-label="Service clock">
            <p className="text-xs text-[#F6EEDF]/65">{state.restaurant.service}</p>
            <p className="font-display text-5xl font-semibold leading-none tnum">{state.clockLabel}</p>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2">
          <div className="flex items-center gap-2 text-sm" aria-live="polite">
            <span className={`size-2.5 rounded-full ${claude ? 'bg-[#9FB46A]' : 'bg-oxblood ring-2 ring-[#F6EEDF]/40'}`} aria-hidden />
            <span>{claude ? 'Claude Opus 5.5 is on duty' : 'Rules engine on duty (Claude off)'}</span>
            {state.agentBusy && <span className="inline-flex items-center gap-1 text-brass"><Loader2 size={14} className="animate-spin" aria-hidden /> working</span>}
          </div>
          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <button role="switch" aria-checked={state.autoMode}
                onClick={() => run('auto', () => post('/auto-mode', { on: !state.autoMode }), state.autoMode ? 'Auto mode off.' : 'Auto mode on: the agent checks the floor every 20 s (5 service minutes).')}
                className={`relative h-6 w-11 rounded-full transition-colors ${state.autoMode ? 'bg-brass' : 'bg-white/20'}`}>
                <span className={`absolute top-0.5 size-5 rounded-full bg-[#FFFCF5] transition-all ${state.autoMode ? 'left-5.5' : 'left-0.5'}`} />
              </button>
              <span>Auto mode</span>
            </label>
            <button onClick={() => run('aioff', () => post('/ai-off', { off: !state.aiOff }), state.aiOff ? 'Claude is back on duty.' : 'Claude switched off. Simulate an event: the rules engine keeps the floor running.')}
              className="inline-flex items-center gap-1 min-h-9 rounded-md px-2 -mx-2 text-[#F6EEDF]/75 hover:text-white hover:bg-white/5">
              <Power size={14} aria-hidden /> {state.aiOff ? 'Switch Claude back on' : 'Outage drill'}
            </button>
            <button onClick={() => run('reset', () => post('/reset'), 'Demo reset to 19:30.')} className="inline-flex items-center gap-1 min-h-9 rounded-md px-2 -mx-2 text-[#F6EEDF]/75 hover:text-white hover:bg-white/5">
              <RotateCcw size={14} aria-hidden /> Reset demo
            </button>
          </div>
        </div>
      </div>
      <div className="bg-aubergine-2/70 border-t border-brass/25">
        <div className="mx-auto max-w-[1500px] px-4 md:px-6 py-2.5 flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#F6EEDF]/60 mr-1">Demo controls</span>
          <CustomRequest run={run} />
          {sim.map((s) => (
            <button key={s.type} disabled={busy === s.type} onClick={() => run(s.type, () => post('/simulate', { type: s.type }), s.ok)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#F6EEDF]/25 hover:border-brass hover:bg-white/5 disabled:opacity-50 px-3 min-h-9 text-sm">
              <s.icon size={15} aria-hidden /> {s.label}
            </button>
          ))}
          <a href="/#book" target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-md border border-brass/60 text-brass hover:bg-white/5 px-3 min-h-9 text-sm">
            <CalendarPlus size={15} aria-hidden /> Guest booking page
          </a>
        </div>
      </div>
    </header>
  )
}

function CustomRequest({ run }) {
  const [text, setText] = useState('')
  const send = (e) => {
    e.preventDefault()
    if (!text.trim()) return
    run('custom', () => post('/simulate', { type: 'request', text, name: 'Guest' }), 'Message sent. Watch the agent read it.')
    setText('')
  }
  return (
    <form onSubmit={send} className="flex items-center gap-1.5 w-full md:w-auto">
      <label htmlFor="custom-req" className="sr-only">Type a booking message as a guest</label>
      <input id="custom-req" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a guest's message, e.g. table for 3 at 10pm, one vegan"
        className="w-full md:w-80 min-h-9 rounded-md bg-sheet text-ink placeholder:text-ink-3 px-3 text-sm" />
      <button className="inline-flex items-center gap-1 rounded-md bg-brass hover:bg-[#B9944A] text-aubergine px-3 min-h-9 text-sm font-semibold shrink-0"><Send size={14} aria-hidden /> Send</button>
    </form>
  )
}

/* ---------------- Service ledger (impact counters) ---------------- */
function Ledger({ c, pending, rescueCell }) {
  const rescued = c.rescued > 0
  return (
    <div className="mx-auto max-w-[1500px] px-4 md:px-6 py-6">
      <dl className="grid grid-cols-2 lg:grid-cols-[1fr_1fr_1.35fr_1fr_1.35fr] bg-sheet border border-rule-2 rounded-xl overflow-hidden shadow-[0_1px_0_#CFC2A6]">
        <Entry label="Handled by the agent" value={c.autoHandled} sub={c.requestsPct !== null ? `${c.requestsPct}% of booking messages handled` : 'bookings, seatings, message batches'} />
        <Entry label="Waiting for you" value={pending} urgent={pending > 0}
          sub={pending > 0 ? 'Decide in Approvals' : `${c.escalated} sent so far: ${c.approved} approved, ${c.rejected} rejected`} />
        <Entry label="No-shows rescued" value={<>{c.rescued}<span className="text-ink-3 text-2xl">/{c.noShows}</span></>} highlight={rescued} moment={rescueCell ? 'cell-rescue' : ''}
          sub={<><span className={`font-display text-xl font-semibold tnum ${rescued ? 'text-olive' : 'text-ink-2'}`}>₹{c.rescuedRupees.toLocaleString('en-IN')}</span> recovered at ₹750 a guest</>} />
        <Entry label="Host time saved" value={<>{c.minutesSaved}<span className="text-ink-3 text-2xl"> min</span></>} sub="estimate: 3 min per task" />
        <div className="px-5 py-4 border-t lg:border-t-0 lg:border-l border-rule col-span-2 lg:col-span-1">
          <dt className="text-sm text-ink-2">Seat-fit</dt>
          <dd className={`font-display text-4xl font-semibold tnum leading-tight ${c.seatFit > c.seatFitStart ? 'text-olive' : ''}`}>{c.seatFit}%</dd>
          <dd className="mt-1.5"><SeatFitBar start={c.seatFitStart} now={c.seatFit} target={85} /></dd>
        </div>
      </dl>
    </div>
  )
}

function Entry({ label, value, sub, urgent, highlight, moment = '' }) {
  const tone = urgent ? 'bg-oxblood-soft' : highlight ? 'bg-brass-soft' : ''
  return (
    <div className={`px-5 py-4 border-rule [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0 [&:nth-child(even)]:border-l lg:[&:not(:first-child)]:border-l transition-colors ${tone} ${moment}`}>
      <dt className={`text-sm ${urgent ? 'text-oxblood font-medium' : 'text-ink-2'}`}>{label}</dt>
      <dd className={`font-display text-4xl font-semibold tnum leading-tight ${urgent ? 'text-oxblood' : highlight ? 'text-olive' : ''}`}>{value}</dd>
      <dd className="text-xs text-ink-2">{sub}</dd>
    </div>
  )
}

function SeatFitBar({ start, now, target }) {
  return (
    <div className="text-[11px] text-ink-2">
      <div className="relative h-2 rounded-full bg-rule" role="img" aria-label={`Seat-fit ${now}%, started at ${start}%, target ${target}%`}>
        <div className="absolute inset-y-0 left-0 rounded-full bg-olive transition-all duration-700" style={{ width: `${now}%` }} />
        <div className="absolute -top-1 h-4 w-px bg-ink-2" style={{ left: `${start}%` }} />
        <div className="absolute -top-1 h-4 w-0.5 bg-brass" style={{ left: `${target}%` }} />
      </div>
      <div className="flex justify-between mt-1"><span>{start}% at 19:30</span><span className="text-brass-ink">target {target}%</span></div>
    </div>
  )
}

/* ---------------- Floor ---------------- */
const ZONES = [
  { name: 'Main hall', note: 'step-free', ids: ['T5', 'T6', 'T7', 'T8', 'T17', 'T18', 'T19', 'T20'], wide: true },
  { name: 'Window', note: 'quiet tables', ids: ['T1', 'T2', 'T3', 'T4'] },
  { name: 'Courtyard', note: 'open air', ids: ['T9', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16'] },
]

const LOOK = {
  seated: { word: 'Seated', glyph: '●', tile: 'bg-olive-soft border-olive/70', band: 'bg-olive text-[#F3F1E2]' },
  late: { word: 'Late', glyph: '!', tile: 'bg-oxblood-soft border-oxblood late-pulse', band: 'bg-oxblood text-white' },
  held: { word: 'Held', glyph: '◐', tile: 'bg-sheet hatch border-brass', band: 'bg-brass-soft text-brass-ink' },
  free: { word: 'Free', glyph: '○', tile: 'bg-sheet border-dashed border-rule-2', band: 'text-ink-3' },
}

function tableLook(t) {
  if (t.status === 'seated') return { tone: 'seated', line1: t.occupant?.name || '', line2: `${t.occupant?.party}/${t.seats} until ${t.occupant?.until || '?'}`, tag: `${t.occupant?.party}/${t.seats}` }
  if (t.next && t.next.status === 'late') return { tone: 'late', line1: t.next.name, line2: `booked ${t.next.time}`, tag: `${t.next.minutesLate}m` }
  if (t.next && t.next.minutesLate > -60) return { tone: 'held', line1: t.next.name, line2: `held for ${t.next.time}`, tag: t.next.time }
  return { tone: 'free', line1: 'Open', line2: t.next ? `next ${t.next.time}` : 'all night', tag: '' }
}

function FloorMap({ tables, selected, onSelect, joins, flash, guestOf }) {
  const byId = Object.fromEntries(tables.map((t) => [t.id, t]))
  const seated = tables.filter((t) => t.status === 'seated').length
  const proposals = [...new Set(Object.values(joins))]
  return (
    <section aria-labelledby="floor-h" className="bg-sheet rounded-xl border border-rule-2 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-4 pb-3 border-b border-rule">
        <div>
          <h2 id="floor-h" className="font-display text-3xl font-semibold leading-none">Tonight's floor</h2>
          <p className="text-sm text-ink-2 mt-1"><span className="tnum">{seated}</span> of {tables.length} tables seated. Tap a table for details.</p>
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-label="Table states">
          {['seated', 'held', 'late', 'free'].map((k) => (
            <li key={k} className="inline-flex items-center gap-1.5">
              <span className={`size-3.5 rounded-sm border ${LOOK[k].tile.replace('late-pulse', '')}`} aria-hidden />{LOOK[k].word}
            </li>
          ))}
          <li className="inline-flex items-center gap-1.5"><span className="size-3.5 rounded-sm border-2 border-dashed border-brass" aria-hidden />proposed join</li>
          <li className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-[3px] bg-aubergine" aria-hidden />guest in a chair</li>
        </ul>
      </div>
      {proposals.map((a) => (
        <div key={a.id} className="drop mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border-2 border-dashed border-brass bg-brass-soft px-3 py-2 text-sm">
          <Link2 size={17} className="text-brass-ink shrink-0" aria-hidden />
          <span><span className="font-semibold">{joinTitle(a, guestOf(a))}.</span> <span className="text-ink-2">The agent proposes it. You decide.</span></span>
          <button onClick={() => goTo(`ap-${a.id}`)} className="ml-auto min-h-9 rounded-md bg-aubergine hover:bg-aubergine-2 text-white font-semibold px-4">Decide</button>
        </div>
      ))}
      <div className="grid gap-4 md:grid-cols-[minmax(0,480px)_1fr]">
        {ZONES.map((z) => (
          <div key={z.name} className={`rounded-lg border border-rule bg-paper/70 p-3 md:p-4 ${z.wide ? 'md:col-span-2' : ''}`}>
            <h3 className="flex items-baseline gap-2 mb-3">
              <span className="font-display text-xl font-semibold">{z.name}</span>
              <span className="text-xs text-ink-3">{z.note}</span>
            </h3>
            <div className="flex flex-wrap gap-x-3 gap-y-4">
              {z.ids.map((id) => byId[id] && <TableTile key={id} t={byId[id]} active={selected === id} onSelect={onSelect} join={joins[id]} moment={flash[id]} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

function Chairs({ n, filled }) {
  return (
    <div className="flex justify-center gap-1.5" aria-hidden>
      {Array.from({ length: n }).map((_, i) => (
        <span key={i} className={`h-2 w-3.5 rounded-[3px] border ${i < filled ? 'bg-aubergine border-aubergine' : 'bg-sheet border-rule-2'}`} />
      ))}
    </div>
  )
}

function TableTile({ t, active, onSelect, join, moment }) {
  const look = tableLook(t)
  const L = LOOK[look.tone]
  const half = Math.ceil(t.seats / 2)
  const filled = t.status === 'seated' ? t.occupant?.party || 0 : 0
  const w = t.seats === 6 ? 'w-40' : t.seats === 4 ? 'w-[7.5rem]' : 'w-[6.5rem]'
  const partners = join ? joinIds(join).filter((x) => x !== t.id) : []
  const joinSay = join ? `. Proposed to join with ${partners.join(' and ')} for ${join.input?.partySize} guests at ${join.input?.time}, waiting for your decision` : ''
  return (
    <button id={`tile-${t.id}`} onClick={() => onSelect(active ? null : t.id)} aria-pressed={active}
      aria-label={`${t.id}, ${t.seats} seats, ${L.word}: ${look.line1}, ${look.line2}${joinSay}`}
      className={`${w} group flex flex-col gap-1 items-stretch text-left rounded-lg`}>
      <Chairs n={half} filled={Math.min(filled, half)} />
      <div className={`rounded-md border-[1.5px] overflow-hidden transition-transform group-hover:-translate-y-0.5 ${L.tile} ${join ? 'joining' : ''} ${moment ? `moment-${moment}` : ''} ${active ? 'ring-2 ring-aubergine ring-offset-2 ring-offset-paper' : ''}`}>
        <div className={`flex items-center justify-between px-2 py-0.5 text-[11px] font-semibold ${L.band}`}>
          <span><span aria-hidden className="mr-1">{L.glyph}</span>{L.word}</span>
          <span className="tnum font-medium">{look.tag}</span>
        </div>
        <div className="px-2 pt-1 pb-1.5">
          <div className="flex items-baseline justify-between">
            <span className="font-display font-semibold text-xl leading-none">{t.id}</span>
            <span className="text-[11px] text-ink-3">{t.seats} seats</span>
          </div>
          <div className="text-xs font-medium truncate mt-1">{look.line1}</div>
          <div className="text-[11px] text-ink-2 truncate tnum">{look.line2}</div>
        </div>
        {join && (
          <div className="flex items-center gap-1 bg-brass text-aubergine px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap" aria-hidden>
            <Link2 size={12} className="shrink-0" /><span className="truncate">Join {partners.join('+')} at {join.input?.time}</span>
          </div>
        )}
      </div>
      <Chairs n={t.seats - half} filled={Math.max(0, filled - half)} />
    </button>
  )
}

const NEXT_STEP = { awaiting_order: { action: 'order_taken', label: 'Order taken' }, awaiting_food: { action: 'food_served', label: 'Food served' } }
const STEP_DONE = { start: 'Service watch started: awaiting order.', order_taken: 'Order taken recorded: now awaiting food.', food_served: 'Food served recorded. Watch complete.' }
function recordStep(run, id, action) {
  return run(`watch-${id}`, () => post(`/tables/${id}/watch`, { action }), `${id}: ${STEP_DONE[action]}`)
}

function ServiceWatch({ t, onWatch, busy }) {
  if (t.status !== 'seated') return null
  const w = t.watch
  const next = w && NEXT_STEP[w.step]
  const pending = busy === `watch-${t.id}`
  return (
    <div className="w-full flex flex-wrap items-center gap-3 border-t border-dashed border-rule-2 pt-3 text-sm">
      <span className="text-ink-2">Service watch:</span>
      {!w && <span className="text-ink-3">not tracking</span>}
      {w && <span><span className="font-medium">{w.stepLabel}</span> <span className="text-ink-2 tnum">{w.step === 'served' ? `at ${w.sinceLabel}` : `for ${w.elapsed} min (since ${w.sinceLabel})`}</span></span>}
      <span className="ml-auto flex gap-2">
        {next && <button disabled={pending} onClick={() => onWatch(t.id, next.action)} className="rounded-md bg-olive hover:bg-[#485731] disabled:opacity-50 text-white px-3 py-1.5 text-sm font-medium">{next.label}</button>}
        {(!w || w.step === 'served') && <button disabled={pending} onClick={() => onWatch(t.id, 'start')} className="inline-flex items-center gap-1.5 rounded-md border border-ink/25 hover:bg-paper disabled:opacity-50 px-3 py-1.5 text-sm"><Timer size={14} aria-hidden /> {w ? 'Start a new watch' : 'Start service watch'}</button>}
      </span>
    </div>
  )
}

function TableDetail({ t, onClose, onClear, onWatch, busy }) {
  if (!t) return null
  return (
    <div className="drop bg-sheet rounded-xl border border-rule-2 p-4 flex flex-wrap items-center gap-4">
      <div className="font-display text-3xl font-semibold">{t.id}</div>
      <div className="text-sm">
        <div>{t.seats} seats, {t.zone}{t.joinsWith?.length ? <span className="text-ink-2">. Joins with {t.joinsWith.join(', ')}</span> : null}</div>
        <div className="text-ink-2">
          {t.status === 'seated' ? `${t.occupant?.name}, ${t.occupant?.party} guests, expected to leave about ${t.occupant?.until}` : 'No one seated'}
          {t.next && `. Next booking: ${t.next.name}, ${t.next.party} guests at ${t.next.time}`}
        </div>
      </div>
      <div className="ml-auto flex gap-2">
        {t.status === 'seated' && <button onClick={() => onClear(t.id)} className="rounded-md bg-aubergine hover:bg-aubergine-2 text-white px-3 py-2 text-sm">Mark table cleared</button>}
        <button onClick={onClose} className="rounded-md border border-rule-2 hover:bg-paper px-3 py-2 text-sm">Close</button>
      </div>
      <ServiceWatch t={t} onWatch={onWatch} busy={busy} />
    </div>
  )
}

/* ---------------- Lists ---------------- */
function Lists({ state, tab, setTab, pace, setPace }) {
  const waiting = state.waitlist.filter((w) => w.status === 'waiting')
  const tabs = [
    { id: 'waitlist', label: 'Waitlist', n: waiting.length },
    { id: 'bookings', label: 'Bookings', n: state.bookings.length },
    { id: 'requests', label: 'Booking messages', n: state.requests.length },
    { id: 'outbox', label: 'Messages sent', n: state.outbox.length },
    { id: 'forecast', label: 'Demand forecast', n: '' },
  ]
  return (
    <section className="bg-sheet rounded-xl border border-rule-2">
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-rule px-3 pt-2">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-2.5 text-sm -mb-px border-b-2 ${tab === t.id ? 'border-brass text-ink font-semibold' : 'border-transparent text-ink-2 hover:text-ink'}`}>
            {t.label} <span className="tnum text-ink-3 font-normal">{t.n}</span>
          </button>
        ))}
      </div>
      <div className="p-4 max-h-[440px] overflow-auto">
        {tab === 'waitlist' && <Waitlist list={state.waitlist} />}
        {tab === 'bookings' && <Bookings list={state.bookings} />}
        {tab === 'requests' && <Requests list={state.requests} />}
        {tab === 'outbox' && <Outbox list={state.outbox} />}
        {tab === 'forecast' && <Forecast f={state.forecast} pace={pace} setPace={setPace} />}
      </div>
    </section>
  )
}

const Empty = ({ children }) => <p className="text-sm text-ink-2 py-8 text-center">{children}</p>
const TH = ({ children }) => <th className="py-1.5 font-medium text-ink-3 text-xs">{children}</th>

function Waitlist({ list }) {
  if (!list.length) return <Empty>No walk-ins yet. Press “Walk-in arrives” to add one.</Empty>
  return (
    <table className="w-full text-sm">
      <thead className="text-left border-b border-rule-2"><tr><TH>Party</TH><TH>Guests</TH><TH>Waited</TH><TH>Quoted wait</TH><TH>Status</TH></tr></thead>
      <tbody>
        {list.map((w) => (
          <tr key={w.id} className="border-b border-rule last:border-0">
            <td className="py-2.5"><span className="font-medium">{w.name}</span> <span className="text-ink-3 text-xs">{w.id}</span>{w.notes && <div className="text-xs text-ink-2">{w.notes}</div>}</td>
            <td className="tnum">{w.party}</td>
            <td className="tnum">{w.waited} min</td>
            <td className="tnum">{w.status === 'waiting' ? `about ${w.quote} min` : '–'}</td>
            <td>{w.status === 'waiting' ? <Pill tone="held">Waiting</Pill> : w.status === 'seated' ? <Pill tone="seated">Seated at {w.tableId}</Pill> : <Pill>Left</Pill>}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const STATUS = { booked: ['held', 'Booked'], late: ['late', 'Late'], seated: ['seated', 'Seated'], no_show: ['late', 'No-show, released'], done: ['', 'Finished'] }
function Bookings({ list }) {
  const sorted = [...list].sort((a, b) => a.time.localeCompare(b.time))
  return (
    <table className="w-full text-sm">
      <thead className="text-left border-b border-rule-2"><tr><TH>Time</TH><TH>Guest</TH><TH>Guests</TH><TH>Table</TH><TH>From</TH><TH>Status</TH></tr></thead>
      <tbody>
        {sorted.map((b) => {
          const [tone, label] = STATUS[b.status] || ['', b.status]
          return (
            <tr key={b.id} className={`border-b border-rule last:border-0 ${b.fromRequest ? 'fresh' : ''}`}>
              <td className="py-2.5 tnum font-display text-base">{b.time}</td>
              <td><span className="font-medium">{b.name}</span> <span className="text-ink-3 text-xs">{b.id}</span>
                {(b.tags?.length > 0 || b.lateRisk) && <div className="flex flex-wrap gap-1 mt-0.5">{b.lateRisk && <Pill tone="late">late risk</Pill>}{b.tags.map((t) => <Pill key={t}>{t}</Pill>)}</div>}</td>
              <td className="tnum">{b.party}</td>
              <td>{[b.tableId, ...b.extraTables].join('+')}</td>
              <td className="text-ink-2">{b.fromRequest ? <span className="text-brass-ink font-medium">Agent, from {b.source}</span> : b.source}</td>
              <td><Pill tone={tone}>{label}{b.status === 'late' ? ` ${b.minutesLate}m` : ''}</Pill></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function Requests({ list }) {
  if (!list.length) return <Empty>No booking messages yet. Press “New booking message” or type one in the demo controls.</Empty>
  const label = { new: ['held', 'Agent reading…'], booked: ['seated', 'Booked'], pending_approval: ['late', 'Waiting for your approval'], offered_alt: ['held', 'Offered another time'], needs_host: ['late', 'Needs the host'] }
  return (
    <ul className="space-y-3">
      {list.map((r) => {
        const [tone, text] = label[r.status] || ['', r.status]
        return (
          <li key={r.id} className="rounded-lg border border-rule bg-paper/60 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span><span className="font-medium">{r.name}</span> <span className="text-ink-3">via {r.channel}, {r.id}</span></span><Pill tone={tone}>{text}{r.bookingId ? ` ${r.bookingId}` : ''}</Pill></div>
            <p className="mt-1.5 text-sm font-display text-base italic">“{r.text}”</p>
          </li>
        )
      })}
    </ul>
  )
}

function Outbox({ list }) {
  if (!list.length) return <Empty>No messages sent yet. Confirmations, reminders and wait quotes from the agent appear here.</Empty>
  return (
    <ul className="space-y-2">
      {list.map((m) => (
        <li key={m.id} className="flex gap-3 text-sm">
          <span className="tnum text-ink-3 w-11 shrink-0 pt-2">{fmt(m.clock)}</span>
          <div className="rounded-lg rounded-tl-none bg-olive-soft border border-olive/20 px-3 py-2 flex-1">
            <div className="text-xs text-ink-2">To {m.to}, {m.template.replace('_', ' ')}{m.mode === 'claude' ? ', written by Claude' : ''}</div>
            <div>{m.text}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Pill({ tone, children }) {
  const cls = { seated: 'bg-olive-soft text-olive', late: 'bg-oxblood-soft text-oxblood', held: 'bg-brass-soft text-brass-ink' }[tone] || 'bg-paper text-ink-2 border border-rule'
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>
}

/* ---------------- Demand forecast: tonight's known bookings ---------------- */
const slotMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m }
const limitOf = (f, pace) => Math.min(pace || f.referencePace, f.referencePace)

// nearest 15-min slot (either side) that still has room under the pace for this party (or a couple) and is under 85% full
function nearestCalmer(f, i, limit, extra = 0) {
  let best = null
  f.slots.forEach((sl, j) => {
    if (j === i || sl.arrivals + (extra || 2) > limit || sl.load >= 85) return
    const d = Math.abs(j - i)
    if (!best || d < best.d || (d === best.d && j < best.j)) best = { d, j, sl }
  })
  return best?.sl || null
}

function Forecast({ f, pace, setPace }) {
  if (!f || !f.slots.length) return <Empty>No upcoming bookings tonight, so there is nothing to forecast yet.</Empty>
  const limit = limitOf(f, pace)
  const maxArr = Math.max(limit, ...f.slots.map((s) => s.arrivals), 1)
  const over = f.slots.filter((s) => s.arrivals > limit).length
  return (
    <div className="space-y-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-semibold">Tonight's known bookings</h3>
          <p className="text-xs text-ink-2 max-w-prose">Built only from tonight's bookings and who is seated now. Walk-in demand and patterns from past nights are not forecast yet, because the app has no multi-night history. Planning estimates, not sales or staffing guarantees.</p>
        </div>
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-px bg-rule rounded-lg overflow-hidden border border-rule">
        <div className="bg-paper px-3 py-2"><dt className="text-xs text-ink-2">Floor capacity</dt><dd className="font-display text-2xl font-semibold tnum">{f.capacity} <span className="text-sm font-sans font-normal text-ink-2">seats</span></dd></div>
        <div className="bg-paper px-3 py-2"><dt className="text-xs text-ink-2">Reference pace (planning estimate)</dt><dd className="font-display text-2xl font-semibold tnum">{f.referencePace} <span className="text-sm font-sans font-normal text-ink-2">guests / {f.slotMinutes} min</span></dd>
          <dd className="text-[11px] text-ink-3 tnum">{f.capacity} seats ÷ {f.turnMinutes}-min turn × {f.slotMinutes} min</dd></div>
        <div className="bg-paper px-3 py-2"><dt className="text-xs text-ink-2">Walk-ins waiting now</dt><dd className="font-display text-2xl font-semibold tnum">{f.waiting.covers} <span className="text-sm font-sans font-normal text-ink-2">guests, {f.waiting.parties} parties</span></dd>
          <dd className="text-[11px] text-ink-3">counted once, not in the slots</dd></div>
        <div className="bg-paper px-3 py-2">
          <dt><label htmlFor="pace" className="text-xs text-ink-2">Comfortable pace</label></dt>
          <dd className="flex items-center gap-2">
            <input id="pace" type="range" min={2} max={f.referencePace} step={1} value={limit} onChange={(e) => setPace(Number(e.target.value))} className="w-full accent-[#3A1F36]" />
            <span className="font-display text-2xl font-semibold tnum w-8 text-right">{limit}</span>
          </dd>
          <dd className="text-[11px] text-ink-3">guests arriving per {f.slotMinutes} min</dd>
        </div>
      </dl>

      <p className={over ? 'text-oxblood font-medium' : 'text-ink-2'}>
        {over ? `${over} slot${over > 1 ? 's' : ''} above your comfortable pace of ${limit} arriving guests. A warning only: bookings are not blocked.` : `Every slot is within your comfortable pace of ${limit} arriving guests.`}
      </p>

      <div role="table" aria-label="Arrivals and crowd load by 15-minute slot" className="space-y-1">
        <div role="row" className="grid grid-cols-[3.25rem_1fr_1fr] md:grid-cols-[3.5rem_1.2fr_1fr_1.4fr] gap-3 text-[11px] text-ink-3 pb-1 border-b border-rule">
          <span role="columnheader">Slot</span><span role="columnheader">Guests arriving (booked)</span><span role="columnheader">Crowd load (seated + booked ÷ {f.capacity} seats)</span><span role="columnheader" className="hidden md:block">Suggestion</span>
        </div>
        {f.slots.map((sl, i) => {
          const isOver = sl.arrivals > limit
          const calmer = isOver ? nearestCalmer(f, i, limit) : null
          const loadTone = sl.load >= 90 ? 'bg-oxblood' : sl.load >= 75 ? 'bg-brass' : 'bg-olive'
          return (
            <div role="row" key={sl.start} className={`grid grid-cols-[3.25rem_1fr_1fr] md:grid-cols-[3.5rem_1.2fr_1fr_1.4fr] gap-3 items-center py-1 rounded ${isOver ? 'bg-oxblood-soft/70 -mx-2 px-2' : ''}`}>
              <span role="cell" className="font-display text-base tnum">{sl.start}</span>
              <span role="cell" className="flex items-center gap-2">
                <span className="relative h-3 flex-1 bg-rule/70 rounded-sm">
                  <span className={`absolute inset-y-0 left-0 rounded-sm ${isOver ? 'bg-oxblood' : 'bg-aubergine'}`} style={{ width: `${(sl.arrivals / maxArr) * 100}%` }} />
                  <span className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-brass" style={{ left: `${(limit / maxArr) * 100}%` }} title={`Comfortable pace ${limit}`} />
                </span>
                <span className={`tnum w-28 whitespace-nowrap text-xs ${isOver ? 'text-oxblood font-semibold' : 'text-ink-2'}`}>{sl.arrivals} guests, {sl.parties} {sl.parties === 1 ? 'party' : 'parties'}{isOver && <span className="sr-only">, over your pace</span>}</span>
              </span>
              <span role="cell" className="flex items-center gap-2">
                <span className="relative h-3 flex-1 bg-rule/70 rounded-sm overflow-hidden"><span className={`absolute inset-y-0 left-0 ${loadTone}`} style={{ width: `${Math.min(100, sl.load)}%` }} /></span>
                <span className="tnum w-24 whitespace-nowrap text-xs text-ink-2">{sl.projected} guests, {sl.load}%</span>
              </span>
              <span role="cell" className="col-span-3 md:col-span-1 text-xs text-ink-2">
                {isOver ? (calmer ? <>Offer <span className="font-semibold text-ink">{calmer.start}</span> instead: {calmer.arrivals} arriving, {calmer.load}% full</> : 'No calmer slot tonight') : ''}
              </span>
            </div>
          )
        })}
      </div>
      <p className="text-[11px] text-ink-3">Brass line: your comfortable pace. Late bookings count as due now. Seated parties count until their expected end; each booking counts for one {f.turnMinutes}-minute turn.</p>
    </div>
  )
}

// Shown on a pending approval that would create a booking (party over 6) in a slot above the comfortable pace
function PaceWarning({ approval, f, pace }) {
  if (!f || approval.tool !== 'combine_tables' || !approval.input?.time) return null
  const limit = limitOf(f, pace)
  const t = slotMin(approval.input.time)
  const i = f.slots.findIndex((sl) => { const st = slotMin(sl.start); return t >= st && t < st + f.slotMinutes })
  if (i < 0) return null
  const sl = f.slots[i]
  const after = sl.arrivals + (approval.input.partySize || 0)
  if (after <= limit) return null
  const calmer = nearestCalmer(f, i, limit, approval.input.partySize || 0)
  return (
    <p role="alert" className="mt-2 text-xs rounded-md bg-oxblood-soft text-oxblood px-2 py-1.5">
      <span className="font-semibold">Pace warning:</span> approving makes {after} guests arrive at {sl.start} (comfortable pace {limit}).
      {calmer ? <> Consider offering {calmer.start} instead.</> : <> No slot tonight has room for {approval.input.partySize} under that pace.</>} You can still approve.
    </p>
  )
}

/* ---------------- Needs attention (host-entered service watch) ---------------- */
function NeedsAttention({ state, run, busy, onSelect }) {
  const alerts = state.serviceAlerts || []
  const targets = state.pressureTargets?.[state.pressure] || { awaiting_order: 8, awaiting_food: 15 }
  const watched = state.tables.filter((t) => t.watch && t.watch.step !== 'served').length
  const modes = Object.entries(state.pressureTargets || {})
  return (
    <section aria-labelledby="na-h" className={`rounded-xl border p-4 ${alerts.length ? 'bg-sheet border-oxblood/50' : 'bg-sheet border-rule-2'}`}>
      <h2 id="na-h" className="flex items-center gap-2">
        <Timer size={18} className={alerts.length ? 'text-oxblood' : 'text-ink-2'} aria-hidden />
        <span className="font-display text-2xl font-semibold">Needs attention</span>
        {alerts.length > 0 && <span className="ml-auto rounded-full bg-oxblood text-white text-sm px-2.5 tnum">{alerts.length}</span>}
      </h2>
      <div className="mt-2" role="radiogroup" aria-label="Service pressure">
        <div className="text-xs text-ink-2 mb-1">Service pressure</div>
        <div className="inline-flex rounded-md border border-rule-2 overflow-hidden text-sm">
          {modes.map(([key, m]) => (
            <button key={key} role="radio" aria-checked={state.pressure === key} disabled={busy === 'pressure'}
              onClick={() => state.pressure !== key && run('pressure', () => post('/pressure', { mode: key }), `Service pressure: ${m.label}. Alert targets updated.`)}
              className={`px-3 py-1.5 border-l first:border-l-0 border-rule-2 ${state.pressure === key ? 'bg-aubergine text-white' : 'hover:bg-paper'}`}>{m.label}</button>
          ))}
        </div>
        <p className="text-xs text-ink-3 mt-1">Demo alert targets: order within {targets.awaiting_order} min, food within {targets.awaiting_food} min. Steps are entered by the host.</p>
      </div>
      {alerts.length === 0 ? (
        <p className="text-sm text-ink-2 mt-3">{watched ? `${watched} table${watched > 1 ? 's' : ''} on watch, all within target.` : 'No tables on watch. Tap a seated table and start a service watch.'}</p>
      ) : (
        <ul className="mt-3 divide-y divide-rule">
          {alerts.map((a) => {
            const next = NEXT_STEP[a.step]
            return (
              <li key={a.tableId} className="drop flex items-center gap-3 py-2">
                <button onClick={() => onSelect(a.tableId)} className="font-display text-2xl font-semibold w-12 text-left" aria-label={`Show ${a.tableId} on the floor`}>{a.tableId}</button>
                <div className="min-w-0 text-sm">
                  <div className="font-medium">{a.stepLabel}{a.guest ? <span className="text-ink-3 font-normal">, {a.guest}</span> : null}</div>
                  <div className="text-oxblood tnum text-xs">{a.elapsed} min (target {a.target})</div>
                </div>
                {next && <button disabled={busy === `watch-${a.tableId}`} onClick={() => recordStep(run, a.tableId, next.action)}
                  className="ml-auto rounded-md bg-olive hover:bg-[#485731] disabled:opacity-50 text-white px-3 py-1.5 text-sm font-medium shrink-0">{next.label}</button>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

/* ---------------- Approvals ---------------- */
// Join chit: the proposed tables as small floor tiles, chairs filled up to the party size, so extra seats show as empty chairs.
// "Can be pushed together" is claimed only when the floor plan's explicit joinsWith data lists every neighbouring pair.
function JoinChit({ a, tables, onShow }) {
  const byId = Object.fromEntries(tables.map((t) => [t.id, t]))
  const ids = joinIds(a)
  const party = a.input?.partySize || 0
  const seatsOf = (id, i) => a.input?.seatsEach?.[i] ?? byId[id]?.seats ?? 0
  const seats = ids.reduce((n, id, i) => n + seatsOf(id, i), 0)
  const extra = a.input?.extraSeats ?? seats - party
  const pairOk = (x, y) => (byId[x]?.joinsWith || []).includes(y) || (byId[y]?.joinsWith || []).includes(x)
  const listed = ids.length > 1 && ids.every((id, i) => i === 0 || pairOk(ids[i - 1], id))
  let left = party
  return (
    <div className="mt-3">
      <button onClick={() => onShow(a)} aria-label={`Show ${ids.join(' and ')} on the floor`}
        className="group w-full rounded-lg border border-rule bg-paper/70 hover:border-brass px-2 pt-2 pb-1.5">
        <div className="flex items-center justify-center">
          {ids.map((id, i) => {
            const t = byId[id] || { id, seats: 0, zone: '' }
            const sit = Math.min(t.seats, left); left -= sit
            const half = Math.ceil(t.seats / 2)
            return (
              <div key={id} className="contents">
                {i > 0 && (
                  <div className="flex-1 min-w-5 max-w-12 flex items-center" aria-hidden>
                    <span className={`flex-1 border-t-2 ${pairOk(ids[i - 1], id) ? 'border-brass' : 'border-dashed border-oxblood/60'}`} />
                    <span className="size-5 shrink-0 rounded-full border-2 border-brass bg-sheet grid place-items-center text-brass-ink"><Link2 size={11} /></span>
                    <span className={`flex-1 border-t-2 ${pairOk(ids[i - 1], id) ? 'border-brass' : 'border-dashed border-oxblood/60'}`} />
                  </div>
                )}
                <div className="w-[5.25rem] shrink-0 flex flex-col gap-1">
                  <Chairs n={half} filled={Math.min(sit, half)} />
                  <div className="rounded-md border-2 border-dashed border-brass bg-sheet text-left overflow-hidden">
                    <div className="px-1.5 pt-1 pb-1">
                      <div className="font-display text-lg font-semibold leading-none">{t.id}</div>
                      <div className="text-[11px] text-ink-2 tnum">{seatsOf(id, i)} seats</div>
                      <div className="text-[10px] text-ink-3 truncate">{t.zone}</div>
                    </div>
                  </div>
                  <Chairs n={t.seats - half} filled={Math.max(0, sit - half)} />
                </div>
              </div>
            )
          })}
        </div>
        <span className="mt-1.5 inline-flex items-center gap-1 text-xs text-brass-ink group-hover:underline"><MapPin size={12} aria-hidden /> Show on floor</span>
      </button>
      <p className="mt-2 text-sm tnum">
        {ids.map((id, i) => <span key={id}>{i > 0 && ' + '}<span className="font-semibold">{id}</span> ({seatsOf(id, i)} seats)</span>)}
        {' = '}<span className="font-semibold">{seats} seats</span> for {party} guests
      </p>
      <p className={`text-xs ${extra < 0 ? 'text-oxblood font-semibold' : 'text-ink-2'}`}>
        {extra < 0 ? `Short by ${-extra} seats` : extra === 0 ? 'No extra seats' : `${extra} extra seat${extra > 1 ? 's' : ''}`}
      </p>
      <p className={`mt-1 text-xs ${listed ? 'text-olive' : 'text-oxblood font-medium'}`}>
        {listed ? `Floor plan: ${ids.join(' and ')} can be pushed together.` : `The floor plan does not list ${ids.join(' and ')} as joinable. Check before you approve.`}
      </p>
    </div>
  )
}

function JoinDetails({ a, guest }) {
  const tags = a.input?.tags || []
  return (
    <dl className="mt-3 grid grid-cols-[4.5rem_1fr] gap-x-2 gap-y-1 text-sm">
      <dt className="text-ink-3">Guest</dt>
      <dd>{guest?.name || a.input?.requestId} <span className="text-ink-3 text-xs">{guest?.channel ? `via ${guest.channel}` : ''}</span></dd>
      <dt className="text-ink-3">Time</dt>
      <dd className="font-display text-base font-semibold tnum leading-snug">{a.input?.time}</dd>
      <dt className="text-ink-3">Needs</dt>
      <dd className="flex flex-wrap gap-1">{tags.length ? tags.map((t) => <Pill key={t} tone="held">{t}</Pill>) : <span className="text-ink-3">none mentioned</span>}</dd>
      {guest?.text && <><dt className="text-ink-3">Message</dt><dd className="font-display italic text-ink-2 line-clamp-2" title={guest.text}>“{guest.text}”</dd></>}
    </dl>
  )
}

function Approvals({ pending, recent, run, forecast, pace, tables, guestOf, onShow }) {
  const urgent = pending.length > 0
  return (
    <section aria-labelledby="ap-h" className={`rounded-xl border p-4 transition-colors ${urgent ? 'bg-brass-soft border-oxblood/50 shadow-[0_0_0_3px_rgba(124,34,48,.08)]' : 'bg-sheet border-rule-2'}`}>
      <h2 id="ap-h" className="flex items-center gap-2">
        <Inbox size={19} className={urgent ? 'text-oxblood' : 'text-ink-2'} aria-hidden />
        <span className="font-display text-2xl font-semibold">{urgent ? 'Needs your decision' : 'Approvals'}</span>
        {urgent && <span className="ml-auto rounded-full bg-oxblood text-white text-sm px-2.5 tnum">{pending.length}</span>}
      </h2>
      {!urgent && <p className="text-sm text-ink-2 mt-1">Nothing needs you. The agent asks here before it releases a booked table or joins tables.</p>}
      <ul className="mt-5 space-y-5">
        {pending.map((a) => (
          <li key={a.id} id={`ap-${a.id}`} tabIndex={-1} className="chit drop rounded-lg px-4 pt-4 pb-3 scroll-mt-16">
            <p className="text-xs text-oxblood font-semibold">{a.tool === 'release_no_show' ? 'Release a booked table' : 'Join tables for a large party'}</p>
            {isJoin(a) ? (
              <>
                <p className="font-display text-xl font-semibold mt-0.5 leading-snug">{joinTitle(a, guestOf(a))}</p>
                <JoinChit a={a} tables={tables} onShow={onShow} />
                <JoinDetails a={a} guest={guestOf(a)} />
              </>
            ) : <p className="font-medium text-[15px] mt-1 leading-snug">{a.summary}</p>}
            <p className="text-sm text-ink-2 mt-2 pt-2 border-t border-dashed border-rule-2"><span className="font-medium text-ink">Why: </span>{a.reason}</p>
            <p className="text-xs text-ink-3 mt-1">Proposed at {fmt(a.clock)} by {a.mode === 'claude' ? 'Claude' : 'the rules engine'}</p>
            <PaceWarning approval={a} f={forecast} pace={pace} />
            <div className="flex gap-2 mt-3">
              <button onClick={() => run(`ap-${a.id}`, () => post(`/approvals/${a.id}/approve`), (r) => `Approved. ${r.summary}`)} className="flex-1 inline-flex items-center justify-center gap-1.5 min-h-11 rounded-md bg-olive hover:bg-[#485731] text-white px-4 text-sm font-semibold"><Check size={16} aria-hidden /> Approve</button>
              <button onClick={() => run(`ap-${a.id}`, () => post(`/approvals/${a.id}/reject`), isJoin(a) ? 'Rejected. The request is marked for you to arrange.' : 'Rejected. The agent keeps holding the table.')} className="inline-flex items-center gap-1.5 min-h-11 rounded-md border border-ink/25 bg-sheet hover:bg-paper text-ink-2 px-4 text-sm"><X size={16} aria-hidden /> Reject</button>
            </div>
          </li>
        ))}
      </ul>
      {recent.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-ink-2 border-t border-rule pt-2">
          {recent.map((a) => <li key={a.id}><span className={a.status === 'approved' ? 'text-olive font-medium' : 'text-oxblood font-medium'}>{a.status === 'approved' ? 'Approved' : a.status === 'rejected' ? 'Rejected' : 'Failed'}</span>: {a.summary}</li>)}
        </ul>
      )}
    </section>
  )
}

/* ---------------- Agent activity feed ---------------- */
const KIND = {
  perceive: { icon: Eye, cls: 'text-ink-3', label: 'Saw' },
  act: { icon: Zap, cls: 'text-brass', label: 'Did' },
  queued: { icon: Hand, cls: 'text-oxblood', label: 'Asked you' },
  approved: { icon: Check, cls: 'text-olive', label: 'Approved' },
  rejected: { icon: X, cls: 'text-oxblood', label: 'Rejected' },
  fallback: { icon: LifeBuoy, cls: 'text-oxblood', label: 'Fallback' },
  done: { icon: Flag, cls: 'text-olive', label: 'Summary' },
  event: { icon: Bell, cls: 'text-ink-2', label: 'Event' },
  error: { icon: AlertTriangle, cls: 'text-oxblood', label: 'Blocked' },
}
const MODE = { claude: 'Claude', fallback: 'Rules', human: 'Host', system: 'System', approval: 'Approval' }

function Feed({ activity, agentBusy }) {
  const seen = useRef(null)
  if (seen.current === null) seen.current = new Set(activity.map((e) => e.id))
  const fresh = new Set(activity.filter((e) => !seen.current.has(e.id)).map((e) => e.id))
  useEffect(() => { const ids = activity.map((e) => e.id); setTimeout(() => ids.forEach((id) => seen.current.add(id)), 2600) }, [activity])
  return (
    <section aria-labelledby="feed-h" className="bg-sheet rounded-xl border border-rule-2 p-4">
      <div className="flex items-center justify-between pb-2 border-b border-rule">
        <h2 id="feed-h" className="font-display text-2xl font-semibold">Agent activity</h2>
        {agentBusy ? <span className="text-xs text-brass-ink inline-flex items-center gap-1"><Loader2 size={13} className="animate-spin" aria-hidden /> working</span>
          : <span className="text-xs text-ink-3">saw, did, why</span>}
      </div>
      <ol className="mt-1 max-h-[600px] overflow-auto pr-1 divide-y divide-rule">
        {!activity.length && <Empty>The feed is quiet. Simulate an event to watch the agent work.</Empty>}
        {activity.map((e) => {
          const k = KIND[e.kind] || KIND.event
          return (
            <li key={e.id} className={`flex gap-2.5 text-sm py-2.5 ${fresh.has(e.id) ? 'fresh' : ''} ${e.kind === 'queued' ? 'bg-oxblood-soft/50 -mx-2 px-2 rounded' : ''}`}>
              <k.icon size={15} className={`mt-0.5 shrink-0 ${k.cls}`} aria-hidden />
              <div className="min-w-0">
                <div className="text-[11px] text-ink-3 flex flex-wrap items-center gap-x-1.5">
                  <span className="tnum">{fmt(e.clock)}</span><span className="text-ink-2 font-medium">{k.label}</span>
                  {e.tool && !['event', 'done', 'perceive'].includes(e.tool) && <span>{e.tool}</span>}
                  <span className={`rounded px-1.5 ${e.mode === 'claude' ? 'bg-brass-soft text-brass-ink' : e.mode === 'fallback' ? 'bg-oxblood-soft text-oxblood' : e.mode === 'human' ? 'bg-olive-soft text-olive' : 'bg-paper'}`}>{MODE[e.mode] || e.mode}</span>
                </div>
                <div className={e.kind === 'done' ? 'line-clamp-3 text-ink-2' : ''} title={e.summary}>{e.summary}</div>
                {e.reason && !['event', 'done'].includes(e.kind) && <div className="text-xs text-ink-2 mt-0.5"><span className="font-medium text-ink">Why: </span>{e.reason}</div>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
