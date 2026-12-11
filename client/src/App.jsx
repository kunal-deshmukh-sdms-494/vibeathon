import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Eye, Zap, Hand, Check, X, LifeBuoy, Flag, Bell, AlertTriangle, MessageCircle, UserPlus, Clock, FastForward,
  RotateCcw, Bot, Loader2, Send, Inbox, Utensils,
} from 'lucide-react'

const api = async (path, opts = {}) => {
  const r = await fetch(`/api${path}`, { headers: { 'content-type': 'application/json' }, ...opts })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(body.error || `Request failed (${r.status})`)
  return body
}
const post = (path, body) => api(path, { method: 'POST', body: JSON.stringify(body || {}) })
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export default function App() {
  const [state, setState] = useState(null)
  const [activity, setActivity] = useState([])
  const [approvals, setApprovals] = useState([])
  const [error, setError] = useState(null)
  const [toasts, setToasts] = useState([])
  const [selected, setSelected] = useState(null)
  const [tab, setTab] = useState('waitlist')
  const [busy, setBusy] = useState(null)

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

  const run = async (key, fn, ok) => {
    setBusy(key)
    try { const r = await fn(); if (ok) toast(typeof ok === 'function' ? ok(r) : ok); await refresh() } catch (e) { toast(e.message, 'err') } finally { setBusy(null) }
  }

  if (!state) {
    return (
      <div className="min-h-screen grid place-items-center p-8 text-center">
        {error ? (
          <div><p className="font-display text-2xl font-bold">Can't reach the TableTurn server</p><p className="mt-2 text-ink-2">Start it with <code className="bg-white px-2 py-1 rounded">npm run dev</code>, then this page reconnects by itself.</p></div>
        ) : <Loader2 className="animate-spin" aria-label="Loading" />}
      </div>
    )
  }

  const pending = approvals.filter((a) => a.status === 'pending')
  const c = state.counters

  return (
    <div className="min-h-screen">
      <Header state={state} busy={busy} run={run} post={post} />
      {error && <div role="alert" className="bg-chili text-white text-sm px-6 py-2">Lost connection to the server: {error}. Retrying…</div>}
      <Counters c={c} />
      <main className="mx-auto max-w-[1500px] px-4 md:px-6 pb-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_400px]">
        <section className="min-w-0 space-y-5">
          <FloorMap tables={state.tables} selected={selected} onSelect={setSelected} />
          {selected && <TableDetail t={state.tables.find((t) => t.id === selected)} onClose={() => setSelected(null)}
            onClear={(id) => run('clear', () => post(`/tables/${id}/clear`), `${id} marked cleared. The agent is checking the waitlist.`)} />}
          <Lists state={state} tab={tab} setTab={setTab} />
        </section>
        <aside className="space-y-5 min-w-0">
          <Approvals pending={pending} recent={approvals.filter((a) => a.status !== 'pending').slice(0, 3)} run={run} />
          <Feed activity={activity} agentBusy={state.agentBusy} />
        </aside>
      </main>
      <div className="fixed bottom-4 right-4 space-y-2 z-50" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`px-4 py-3 rounded-lg shadow-lg text-sm max-w-sm ${t.tone === 'err' ? 'bg-chili text-white' : 'bg-ink text-white'}`}>{t.text}</div>
        ))}
      </div>
    </div>
  )
}

function Header({ state, busy, run, post }) {
  const sim = [
    { type: 'request', label: 'New booking message', icon: MessageCircle, ok: 'Message delivered. Watch the agent handle it.' },
    { type: 'walkin', label: 'Walk-in arrives', icon: UserPlus, ok: 'Walk-in added to the waitlist.' },
    { type: 'no_show', label: "Kulkarni hasn't arrived", icon: Clock, ok: (r) => `${r.label}. The agent is checking T7.` },
    { type: 'tick', label: '+5 min', icon: FastForward, ok: 'Service clock moved 5 minutes.' },
  ]
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto max-w-[1500px] px-4 md:px-6 py-4 flex flex-wrap items-center gap-x-8 gap-y-3">
        <div className="flex items-center gap-3">
          <div className="size-10 rounded-full bg-saffron grid place-items-center text-ink"><Utensils size={20} /></div>
          <div>
            <h1 className="font-display text-2xl font-extrabold leading-none tracking-tight">TableTurn</h1>
            <p className="text-white/70 text-sm">{state.restaurant.name}, {state.restaurant.area}</p>
          </div>
        </div>
        <div className="flex items-baseline gap-2" aria-label="Service clock">
          <span className="font-display text-5xl font-bold tabular-nums leading-none">{state.clockLabel}</span>
          <span className="text-white/70 text-sm">{state.restaurant.service}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 ${state.aiMode === 'claude' ? 'bg-white/10' : 'bg-chili'}`}>
            <Bot size={15} /> {state.aiMode === 'claude' ? 'Agent: Claude Opus 5.5' : 'Agent: rules fallback (Claude off)'}
          </span>
          <button onClick={() => run('aioff', () => post('/ai-off', { off: !state.aiOff }), state.aiOff ? 'Claude is back on.' : 'Claude switched off. Simulate an event: the rules engine keeps the floor running.')}
            className="text-xs underline underline-offset-2 text-white/70 hover:text-white">{state.aiOff ? 'Turn Claude back on' : 'Outage drill: switch Claude off'}</button>
          {state.agentBusy && <span className="inline-flex items-center gap-1.5 text-saffron"><Loader2 size={15} className="animate-spin" /> working…</span>}
        </div>
        <div className="ml-auto flex items-center gap-4">
          <label className="flex items-center gap-2 cursor-pointer select-none text-sm">
            <span>Auto mode</span>
            <button role="switch" aria-checked={state.autoMode}
              onClick={() => run('auto', () => post('/auto-mode', { on: !state.autoMode }), state.autoMode ? 'Auto mode off.' : 'Auto mode on: the agent checks the floor every 20 s (5 service minutes).')}
              className={`relative h-7 w-12 rounded-full transition-colors ${state.autoMode ? 'bg-saffron' : 'bg-white/25'}`}>
              <span className={`absolute top-1 size-5 rounded-full bg-white transition-all ${state.autoMode ? 'left-6' : 'left-1'}`} />
            </button>
          </label>
          <button onClick={() => run('reset', () => post('/reset'), 'Demo reset to 19:30.')} className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-white">
            <RotateCcw size={15} /> Reset demo
          </button>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-[1500px] px-4 md:px-6 py-2.5 flex flex-wrap items-center gap-2">
          <span className="text-sm text-white/70 mr-1">Simulate:</span>
          <CustomRequest run={run} />
          {sim.map((s) => (
            <button key={s.type} disabled={busy === s.type} onClick={() => run(s.type, () => post('/simulate', { type: s.type }), s.ok)}
              className="inline-flex items-center gap-1.5 rounded-md bg-white/10 hover:bg-white/20 disabled:opacity-50 px-3 py-1.5 text-sm">
              <s.icon size={15} /> {s.label}
            </button>
          ))}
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
    <form onSubmit={send} className="flex items-center gap-1.5 order-last w-full md:w-auto md:order-none">
      <label htmlFor="custom-req" className="sr-only">Type a booking message as a guest</label>
      <input id="custom-req" value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a booking message, e.g. table for 3 at 10pm, veg only"
        className="w-full md:w-80 rounded-md bg-white/95 text-ink placeholder:text-ink-2/70 px-3 py-1.5 text-sm" />
      <button className="rounded-md bg-saffron text-ink px-3 py-1.5 text-sm font-semibold">Send</button>
    </form>
  )
}

function Counters({ c }) {
  const items = [
    { label: 'Auto-handled by the agent', value: c.autoHandled, sub: c.requestsPct !== null ? `${c.requestsPct}% of booking requests handled` : 'bookings, seatings, messages' },
    { label: 'Sent to you for approval', value: c.escalated, sub: `${c.approved} approved, ${c.rejected} rejected` },
    { label: 'No-shows rescued', value: `${c.rescued}/${c.noShows}`, sub: `₹${c.rescuedRupees.toLocaleString('en-IN')} recovered (₹750 per guest)`, accent: c.rescued > 0 },
    { label: 'Host time saved', value: `${c.minutesSaved} min`, sub: 'estimate: 3 min per task' },
    { label: 'Seat-fit', value: `${c.seatFit}%`, sub: `was ${c.seatFitStart}% at 19:30; target 85%`, accent: c.seatFit > c.seatFitStart },
  ]
  return (
    <div className="mx-auto max-w-[1500px] px-4 md:px-6 py-5">
      <dl className="grid grid-cols-2 md:grid-cols-5 bg-white rounded-xl border border-stone-2 divide-x divide-stone-2 overflow-hidden">
        {items.map((it) => (
          <div key={it.label} className="px-4 py-3">
            <dt className="text-sm text-ink-2">{it.label}</dt>
            <dd className={`font-display text-3xl font-bold tabular-nums ${it.accent ? 'text-leaf' : ''}`}>{it.value}</dd>
            <dd className="text-xs text-ink-2/80">{it.sub}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

const ZONES = [
  { name: 'Main hall (step-free)', ids: ['T5', 'T6', 'T7', 'T8', 'T17', 'T18', 'T19', 'T20'], wide: true },
  { name: 'Window (quiet)', ids: ['T1', 'T2', 'T3', 'T4'] },
  { name: 'Courtyard', ids: ['T9', 'T10', 'T11', 'T12', 'T13', 'T14', 'T15', 'T16'] },
]

function tableLook(t) {
  if (t.status === 'seated') return { tone: 'seated', line1: `${t.occupant?.name || ''}`, line2: `${t.occupant?.party}/${t.seats} until ${t.occupant?.until || '?'}` }
  if (t.next && t.next.status === 'late') return { tone: 'late', line1: t.next.name, line2: `${t.next.minutesLate} min late` }
  if (t.next && t.next.minutesLate > -60) return { tone: 'held', line1: t.next.name, line2: `held for ${t.next.time}` }
  return { tone: 'free', line1: 'Free', line2: t.next ? `next ${t.next.time}` : 'all night' }
}

function Chairs({ n, filled }) {
  return (
    <div className="flex justify-center gap-1.5">
      {Array.from({ length: n }).map((_, i) => (
        <span key={i} className={`size-3 rounded-full border-2 ${i < filled ? 'bg-ink border-ink' : 'border-ink/30 bg-white'}`} />
      ))}
    </div>
  )
}

function FloorMap({ tables, selected, onSelect }) {
  const byId = Object.fromEntries(tables.map((t) => [t.id, t]))
  return (
    <section aria-labelledby="floor-h" className="bg-white rounded-xl border border-stone-2 p-4 md:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <h2 id="floor-h" className="font-display text-xl font-bold">Floor</h2>
        <div className="flex flex-wrap gap-3 text-xs text-ink-2">
          <Legend cls="bg-leaf-soft border-leaf" label="Seated" />
          <Legend cls="bg-saffron-soft border-saffron" label="Held for a booking" />
          <Legend cls="bg-chili-soft border-chili" label="Guest late" />
          <Legend cls="bg-white border-dashed border-ink/40" label="Free" />
          <span className="inline-flex items-center gap-1"><span className="size-2.5 rounded-full bg-ink" /> guest seated</span>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(0,470px)_1fr]">
        {ZONES.map((z) => (
          <div key={z.name} className={`rounded-lg bg-stone/60 p-3 ${z.wide ? 'md:col-span-2' : ''}`}>
            <h3 className="text-sm font-semibold text-ink-2 mb-2">{z.name}</h3>
            <div className="flex flex-wrap gap-3">
              {z.ids.map((id) => byId[id] && <TableTile key={id} t={byId[id]} active={selected === id} onSelect={onSelect} />)}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

const Legend = ({ cls, label }) => <span className="inline-flex items-center gap-1"><span className={`size-3 rounded-sm border ${cls}`} />{label}</span>

function TableTile({ t, active, onSelect }) {
  const look = tableLook(t)
  const half = Math.ceil(t.seats / 2)
  const filled = t.status === 'seated' ? t.occupant?.party || 0 : 0
  const tone = {
    seated: 'bg-leaf-soft border-leaf',
    late: 'bg-chili-soft border-chili late-pulse',
    held: 'bg-saffron-soft border-saffron',
    free: 'bg-white border-dashed border-ink/40',
  }[look.tone]
  const w = t.seats === 6 ? 'w-36' : t.seats === 4 ? 'w-28' : 'w-24'
  return (
    <button onClick={() => onSelect(active ? null : t.id)} aria-pressed={active}
      aria-label={`${t.id}, ${t.seats} seats, ${look.line1} ${look.line2}`}
      className={`${w} flex flex-col gap-1 items-stretch text-left ${active ? 'ring-2 ring-ink rounded-xl' : ''}`}>
      <Chairs n={half} filled={Math.min(filled, half)} />
      <div className={`rounded-lg border-2 px-2 py-1.5 ${tone}`}>
        <div className="flex items-baseline justify-between">
          <span className="font-display font-bold text-lg leading-none">{t.id}</span>
          <span className="text-[11px] text-ink-2">{t.seats} seats</span>
        </div>
        <div className="text-xs font-medium truncate mt-0.5">{look.line1}</div>
        <div className="text-[11px] text-ink-2 truncate">{look.line2}</div>
      </div>
      <Chairs n={t.seats - half} filled={Math.max(0, filled - half)} />
    </button>
  )
}

function TableDetail({ t, onClose, onClear }) {
  if (!t) return null
  return (
    <div className="bg-white rounded-xl border border-stone-2 p-4 flex flex-wrap items-center gap-4">
      <div className="font-display text-2xl font-bold">{t.id}</div>
      <div className="text-sm">
        <div>{t.seats} seats, {t.zone}</div>
        <div className="text-ink-2">
          {t.status === 'seated' ? `${t.occupant?.name}, ${t.occupant?.party} guests, expected to leave ~${t.occupant?.until}` : 'No one seated'}
          {t.next && `. Next booking: ${t.next.name}, ${t.next.party} guests at ${t.next.time}`}
        </div>
      </div>
      <div className="ml-auto flex gap-2">
        {t.status === 'seated' && <button onClick={() => onClear(t.id)} className="rounded-md bg-ink text-white px-3 py-2 text-sm">Guests left: mark table cleared</button>}
        <button onClick={onClose} className="rounded-md border border-stone-2 px-3 py-2 text-sm">Close</button>
      </div>
    </div>
  )
}

function Lists({ state, tab, setTab }) {
  const waiting = state.waitlist.filter((w) => w.status === 'waiting')
  const tabs = [
    { id: 'waitlist', label: `Waitlist (${waiting.length})` },
    { id: 'bookings', label: `Bookings (${state.bookings.length})` },
    { id: 'requests', label: `Booking messages (${state.requests.length})` },
    { id: 'outbox', label: `Messages sent (${state.outbox.length})` },
  ]
  return (
    <section className="bg-white rounded-xl border border-stone-2">
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-stone-2 px-3 pt-2">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm -mb-px border-b-2 ${tab === t.id ? 'border-saffron font-semibold' : 'border-transparent text-ink-2 hover:text-ink'}`}>{t.label}</button>
        ))}
      </div>
      <div className="p-4 max-h-[420px] overflow-auto">
        {tab === 'waitlist' && <Waitlist list={state.waitlist} />}
        {tab === 'bookings' && <Bookings list={state.bookings} />}
        {tab === 'requests' && <Requests list={state.requests} />}
        {tab === 'outbox' && <Outbox list={state.outbox} />}
      </div>
    </section>
  )
}

const Empty = ({ children }) => <p className="text-sm text-ink-2 py-6 text-center">{children}</p>

function Waitlist({ list }) {
  if (!list.length) return <Empty>No walk-ins yet. Use “Walk-in arrives” to add one.</Empty>
  return (
    <table className="w-full text-sm">
      <thead className="text-left text-ink-2"><tr><th className="py-1 font-medium">Party</th><th className="font-medium">Guests</th><th className="font-medium">Waited</th><th className="font-medium">Quoted wait</th><th className="font-medium">Status</th></tr></thead>
      <tbody>
        {list.map((w) => (
          <tr key={w.id} className="border-t border-stone">
            <td className="py-2"><span className="font-medium">{w.name}</span> <span className="text-ink-2">{w.id}</span>{w.notes && <div className="text-xs text-ink-2">{w.notes}</div>}</td>
            <td>{w.party}</td>
            <td className="tabular-nums">{w.waited} min</td>
            <td className="tabular-nums">{w.status === 'waiting' ? `~${w.quote} min` : '–'}</td>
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
      <thead className="text-left text-ink-2"><tr><th className="py-1 font-medium">Time</th><th className="font-medium">Guest</th><th className="font-medium">Guests</th><th className="font-medium">Table</th><th className="font-medium">From</th><th className="font-medium">Status</th></tr></thead>
      <tbody>
        {sorted.map((b) => {
          const [tone, label] = STATUS[b.status] || ['', b.status]
          return (
            <tr key={b.id} className={`border-t border-stone ${b.fromRequest ? 'arrive' : ''}`}>
              <td className="py-2 tabular-nums">{b.time}</td>
              <td><span className="font-medium">{b.name}</span> <span className="text-ink-2">{b.id}</span>
                {(b.tags?.length > 0 || b.lateRisk) && <div className="flex flex-wrap gap-1 mt-0.5">{b.lateRisk && <Pill tone="late">late risk</Pill>}{b.tags.map((t) => <Pill key={t}>{t}</Pill>)}</div>}</td>
              <td>{b.party}</td>
              <td>{[b.tableId, ...b.extraTables].join('+')}</td>
              <td className="text-ink-2">{b.fromRequest ? <span className="text-ink font-medium">Agent, from {b.source}</span> : b.source}</td>
              <td><Pill tone={tone}>{label}{b.status === 'late' ? ` ${b.minutesLate}m` : ''}</Pill></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function Requests({ list }) {
  if (!list.length) return <Empty>No booking messages yet. Use “New booking message” to send one in.</Empty>
  const label = { new: ['held', 'Agent reading…'], booked: ['seated', 'Booked'], pending_approval: ['late', 'Waiting for your approval'], offered_alt: ['held', 'Offered another time'], needs_host: ['late', 'Needs the host'] }
  return (
    <ul className="space-y-3">
      {list.map((r) => {
        const [tone, text] = label[r.status] || ['', r.status]
        return (
          <li key={r.id} className="rounded-lg border border-stone-2 p-3">
            <div className="flex items-center justify-between gap-2 text-sm"><span><span className="font-medium">{r.name}</span> <span className="text-ink-2">via {r.channel}, {r.id}</span></span><Pill tone={tone}>{text}{r.bookingId ? ` ${r.bookingId}` : ''}</Pill></div>
            <p className="mt-1.5 text-sm">“{r.text}”</p>
          </li>
        )
      })}
    </ul>
  )
}

function Outbox({ list }) {
  if (!list.length) return <Empty>No messages sent yet. Confirmations, reminders and wait quotes the agent sends appear here.</Empty>
  return (
    <ul className="space-y-2">
      {list.map((m) => (
        <li key={m.id} className="flex gap-3 text-sm">
          <span className="tabular-nums text-ink-2 w-11 shrink-0">{fmt(m.clock)}</span>
          <div className="rounded-lg rounded-tl-none bg-leaf-soft px-3 py-2 flex-1">
            <div className="text-xs text-ink-2">To {m.to}, {m.template.replace('_', ' ')}{m.mode === 'claude' ? ', written by Claude' : ''}</div>
            <div>{m.text}</div>
          </div>
        </li>
      ))}
    </ul>
  )
}

function Pill({ tone, children }) {
  const cls = { seated: 'bg-leaf-soft text-leaf', late: 'bg-chili-soft text-chili', held: 'bg-saffron-soft text-[#7a5300]' }[tone] || 'bg-stone text-ink-2'
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>
}

function Approvals({ pending, recent, run }) {
  return (
    <section aria-labelledby="ap-h" className={`rounded-xl border-2 p-4 ${pending.length ? 'bg-saffron-soft border-saffron' : 'bg-white border-stone-2'}`}>
      <h2 id="ap-h" className="font-display text-xl font-bold flex items-center gap-2"><Inbox size={20} /> Approvals {pending.length > 0 && <span className="rounded-full bg-ink text-white text-sm px-2">{pending.length}</span>}</h2>
      {!pending.length && <p className="text-sm text-ink-2 mt-2">Nothing needs you. The agent asks here before releasing a booked table or joining tables.</p>}
      <ul className="mt-3 space-y-3">
        {pending.map((a) => (
          <li key={a.id} className="bg-white rounded-lg p-3 border border-saffron/60">
            <p className="font-medium text-sm">{a.summary}</p>
            <p className="text-sm text-ink-2 mt-1"><span className="font-medium text-ink">Why: </span>{a.reason}</p>
            <p className="text-xs text-ink-2 mt-1">Proposed at {fmt(a.clock)} by {a.mode === 'claude' ? 'Claude' : 'the rules engine'}</p>
            <div className="flex gap-2 mt-3">
              <button onClick={() => run(`ap-${a.id}`, () => post(`/approvals/${a.id}/approve`), (r) => `Approved. ${r.summary}`)} className="inline-flex items-center gap-1.5 rounded-md bg-leaf text-white px-4 py-2 text-sm font-medium"><Check size={16} /> Approve</button>
              <button onClick={() => run(`ap-${a.id}`, () => post(`/approvals/${a.id}/reject`), 'Rejected. The booking stays held.')} className="inline-flex items-center gap-1.5 rounded-md border border-ink/30 px-4 py-2 text-sm"><X size={16} /> Reject</button>
            </div>
          </li>
        ))}
      </ul>
      {recent.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-ink-2">
          {recent.map((a) => <li key={a.id}>{a.status === 'approved' ? '✓ Approved' : a.status === 'rejected' ? '✕ Rejected' : '! Failed'}: {a.summary}</li>)}
        </ul>
      )}
    </section>
  )
}

const KIND = {
  perceive: { icon: Eye, cls: 'text-ink-2', label: 'Saw' },
  act: { icon: Zap, cls: 'text-saffron', label: 'Did' },
  queued: { icon: Hand, cls: 'text-chili', label: 'Asked you' },
  approved: { icon: Check, cls: 'text-leaf', label: 'Approved' },
  rejected: { icon: X, cls: 'text-chili', label: 'Rejected' },
  fallback: { icon: LifeBuoy, cls: 'text-chili', label: 'Fallback' },
  done: { icon: Flag, cls: 'text-leaf', label: 'Summary' },
  event: { icon: Bell, cls: 'text-ink', label: 'Event' },
  error: { icon: AlertTriangle, cls: 'text-chili', label: 'Blocked' },
}
const MODE = { claude: 'Claude', fallback: 'Rules', human: 'Host', system: 'System', approval: 'Approval' }

function Feed({ activity, agentBusy }) {
  const top = useRef(null)
  return (
    <section aria-labelledby="feed-h" className="bg-white rounded-xl border border-stone-2 p-4">
      <div className="flex items-center justify-between">
        <h2 id="feed-h" className="font-display text-xl font-bold flex items-center gap-2"><Send size={18} /> Agent activity</h2>
        {agentBusy && <span className="text-xs text-ink-2 inline-flex items-center gap-1"><Loader2 size={13} className="animate-spin" /> working</span>}
      </div>
      <ol ref={top} className="mt-3 space-y-3 max-h-[640px] overflow-auto pr-1">
        {!activity.length && <Empty>The feed is quiet. Simulate an event to watch the agent work.</Empty>}
        {activity.map((e) => {
          const k = KIND[e.kind] || KIND.event
          return (
            <li key={e.id} className="flex gap-2.5 text-sm">
              <k.icon size={16} className={`mt-0.5 shrink-0 ${k.cls}`} aria-hidden />
              <div className="min-w-0">
                <div className="text-xs text-ink-2">{fmt(e.clock)}, {k.label}{e.tool && !['event', 'done', 'perceive'].includes(e.tool) ? `: ${e.tool}` : ''} <span className={`ml-1 rounded px-1.5 ${e.mode === 'claude' ? 'bg-saffron-soft text-[#7a5300]' : e.mode === 'fallback' ? 'bg-chili-soft text-chili' : 'bg-stone'}`}>{MODE[e.mode] || e.mode}</span></div>
                <div className={`${e.kind === 'done' ? 'whitespace-pre-line line-clamp-4' : ''}`} title={e.summary}>{e.summary}</div>
                {e.reason && e.kind !== 'event' && <div className="text-xs text-ink-2 mt-0.5"><span className="font-medium">Why: </span>{e.reason}</div>}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
