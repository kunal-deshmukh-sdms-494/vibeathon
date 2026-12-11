// Guest booking page (open /#book). Same service-ledger look as the host stand.
// The booking goes to the host agent as a "Web form" message, the same path as any booking message,
// and the page then shows what the agent did with it. The ₹300 advance is a demo checkout:
// no money moves, and card / UPI / bank details never leave this page.
import { useEffect, useState } from 'react'
import { Utensils, Minus, Plus, Smartphone, CreditCard, Landmark, Loader2, Check, Lock, ArrowLeft, Clock, Users } from 'lucide-react'

const ADVANCE = 300
const api = async (path, opts = {}) => {
  const r = await fetch(`/api${path}`, { headers: { 'content-type': 'application/json' }, ...opts })
  const body = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(body.error || `Request failed (${r.status})`)
  return body
}
const toMin = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m }
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const SLOTS = Array.from({ length: 13 }, (_, i) => hhmm(toMin('19:30') + i * 15)) // 19:30 to 22:30
const NEEDS = ['Birthday', 'Anniversary', 'Wheelchair access', 'Quiet table', 'High chair']
const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Bank of Baroda', 'Punjab National Bank', 'Other bank']
const METHODS = [
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'netbanking', label: 'Netbanking', icon: Landmark },
]

const digits = (s) => s.replace(/\D/g, '')
const luhn = (n) => { let sum = 0; [...n].reverse().forEach((d, i) => { let x = Number(d); if (i % 2) { x *= 2; if (x > 9) x -= 9 } sum += x }); return sum % 10 === 0 }
function expiryOk(v) {
  const m = v.match(/^(0[1-9]|1[0-2])\/(\d{2})$/)
  if (!m) return false
  const now = new Date(); const y = 2000 + Number(m[2])
  return y > now.getFullYear() || (y === now.getFullYear() && Number(m[1]) >= now.getMonth() + 1)
}

const field = 'w-full min-h-11 rounded-md border border-rule-2 bg-sheet px-3 text-[15px] placeholder:text-ink-3 focus:border-aubergine'
const Label = ({ htmlFor, children }) => <label htmlFor={htmlFor} className="block text-sm font-medium mb-1">{children}</label>
const Err = ({ children }) => children ? <p className="text-xs text-oxblood mt-1">{children}</p> : null

export default function BookingPage() {
  const [info, setInfo] = useState(null)
  const [step, setStep] = useState('details') // details -> pay -> done
  const [form, setForm] = useState({ guests: 2, time: '', name: '', phone: '', needs: [], note: '' })
  const [done, setDone] = useState(null)
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => { api('/state').then(setInfo).catch(() => setInfo({ error: true })) }, [])

  return (
    <div className="min-h-screen">
      <header className="bg-aubergine text-[#F6EEDF]">
        <div className="mx-auto max-w-xl px-4 py-5 flex items-center gap-3">
          <div className="size-11 rounded-full border border-brass/70 grid place-items-center text-brass shrink-0"><Utensils size={20} aria-hidden /></div>
          <div className="min-w-0">
            <h1 className="font-display text-[28px] font-semibold leading-none">{info?.restaurant?.name || 'Saffron Table'}</h1>
            <p className="text-sm text-[#F6EEDF]/70 mt-1">{info?.restaurant?.area || 'Koregaon Park, Pune'}. Book a table for tonight.</p>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-xl px-4 py-6 pb-16">
        <Steps step={step} />
        {step === 'details' && <Details form={form} set={set} info={info} onNext={() => setStep('pay')} />}
        {step === 'pay' && <Pay form={form} onBack={() => setStep('details')} onPaid={(d) => { setDone(d); setStep('done') }} />}
        {step === 'done' && done && <Done form={form} done={done} onAgain={() => { setForm({ guests: 2, time: '', name: '', phone: '', needs: [], note: '' }); setDone(null); setStep('details') }} />}
      </main>
    </div>
  )
}

function Steps({ step }) {
  const list = [['details', 'Your table'], ['pay', 'Advance'], ['done', 'Confirmed']]
  const at = list.findIndex(([k]) => k === step)
  return (
    <ol className="flex items-center gap-2 mb-6 text-sm" aria-label="Booking steps">
      {list.map(([k, label], i) => (
        <li key={k} className="flex items-center gap-2 flex-1 last:flex-none" aria-current={i === at ? 'step' : undefined}>
          <span className={`size-7 shrink-0 rounded-full grid place-items-center text-xs font-semibold border ${i < at ? 'bg-olive border-olive text-white' : i === at ? 'bg-aubergine border-aubergine text-white' : 'border-rule-2 text-ink-3'}`}>
            {i < at ? <Check size={14} aria-hidden /> : i + 1}
          </span>
          <span className={`whitespace-nowrap ${i === at ? 'font-semibold' : 'text-ink-2'}`}>{label}</span>
          {i < list.length - 1 && <span className="flex-1 border-t border-dashed border-rule-2 min-w-3" aria-hidden />}
        </li>
      ))}
    </ol>
  )
}

/* ---------- Step 1: guests, time, contact ---------- */
function TablePreview({ n }) {
  const top = Math.ceil(n / 2)
  const chairs = (k) => <div className="flex justify-center gap-1.5">{Array.from({ length: k }).map((_, i) => <span key={i} className="h-2 w-3.5 rounded-[3px] bg-aubergine" />)}</div>
  return (
    <div className="flex flex-col gap-1 w-fit mx-auto" aria-hidden>
      {chairs(top)}
      <div className="h-9 rounded-md border-[1.5px] border-olive/70 bg-olive-soft" style={{ width: `${Math.max(3, top) * 1.375 + 1}rem` }} />
      {chairs(n - top)}
    </div>
  )
}

function Details({ form, set, info, onNext }) {
  const [tried, setTried] = useState(false)
  const clock = info?.clock ?? toMin('19:30')
  const busy = new Set((info?.forecast?.slots || []).filter((s) => s.arrivals > info.forecast.referencePace || s.load >= 90).map((s) => s.start))
  const errs = {
    time: !form.time && 'Pick a time.',
    name: form.name.trim().length < 2 && 'Enter your name.',
    phone: !/^[6-9]\d{9}$/.test(digits(form.phone).replace(/^91(?=\d{10}$)/, '')) && 'Enter a 10-digit mobile number.',
  }
  const ok = !Object.values(errs).some(Boolean)
  const next = (e) => { e.preventDefault(); setTried(true); if (ok) onNext() }
  const toggle = (n) => set('needs', form.needs.includes(n) ? form.needs.filter((x) => x !== n) : [...form.needs, n])
  return (
    <form onSubmit={next} noValidate className="chit rounded-lg px-4 sm:px-6 pt-6 pb-5 space-y-6">
      <fieldset>
        <legend className="font-display text-2xl font-semibold">How many guests?</legend>
        <div className="mt-3 flex items-center justify-between gap-4">
          <button type="button" onClick={() => set('guests', Math.max(1, form.guests - 1))} disabled={form.guests <= 1} aria-label="One guest fewer"
            className="size-12 rounded-full border border-rule-2 bg-sheet grid place-items-center hover:border-aubergine disabled:opacity-40"><Minus size={20} aria-hidden /></button>
          <div className="text-center flex-1">
            <TablePreview n={form.guests} />
            <p className="mt-2 font-display text-3xl font-semibold tnum" aria-live="polite">{form.guests} {form.guests === 1 ? 'guest' : 'guests'}</p>
          </div>
          <button type="button" onClick={() => set('guests', Math.min(12, form.guests + 1))} disabled={form.guests >= 12} aria-label="One guest more"
            className="size-12 rounded-full border border-rule-2 bg-sheet grid place-items-center hover:border-aubergine disabled:opacity-40"><Plus size={20} aria-hidden /></button>
        </div>
        {form.guests > 6 && <p className="mt-2 text-sm text-brass-ink bg-brass-soft rounded-md px-3 py-2">More than 6 guests: we join two tables for you. The host confirms it within a few minutes.</p>}
        <p className="mt-1 text-xs text-ink-3 text-center">Up to 12 online. For bigger groups, call the restaurant.</p>
      </fieldset>

      <fieldset>
        <legend className="font-display text-2xl font-semibold">What time?</legend>
        <p className="text-sm text-ink-2">Tonight, {info?.restaurant?.service || 'dinner'}.</p>
        <div className="mt-3 grid grid-cols-4 sm:grid-cols-5 gap-2" role="radiogroup" aria-label="Arrival time">
          {SLOTS.map((t) => {
            const past = toMin(t) < clock + 15
            const sel = form.time === t
            return (
              <button type="button" role="radio" aria-checked={sel} key={t} disabled={past} onClick={() => set('time', t)}
                className={`min-h-11 rounded-md border text-[15px] tnum leading-tight ${sel ? 'bg-aubergine border-aubergine text-white font-semibold' : 'bg-sheet border-rule-2 hover:border-aubergine'} disabled:opacity-35 disabled:line-through disabled:hover:border-rule-2`}>
                {t}{busy.has(t) && !past && <span className={`block text-[10px] ${sel ? 'text-white/80' : 'text-oxblood'}`}>busy</span>}
              </button>
            )
          })}
        </div>
        {tried && <Err>{errs.time}</Err>}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="font-display text-2xl font-semibold mb-2">Your details</legend>
        <div><Label htmlFor="bk-name">Name</Label>
          <input id="bk-name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} className={field} placeholder="Ananya Kulkarni" />
          {tried && <Err>{errs.name}</Err>}</div>
        <div><Label htmlFor="bk-phone">Mobile number</Label>
          <input id="bk-phone" type="tel" inputMode="numeric" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={field} placeholder="98765 43210" />
          <p className="text-xs text-ink-3 mt-1">Your confirmation comes here on WhatsApp.</p>
          {tried && <Err>{errs.phone}</Err>}</div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-medium">Anything we should know? <span className="text-ink-3 font-normal">(optional)</span></legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {NEEDS.map((n) => (
            <button type="button" key={n} aria-pressed={form.needs.includes(n)} onClick={() => toggle(n)}
              className={`min-h-10 rounded-full border px-3.5 text-sm ${form.needs.includes(n) ? 'bg-brass-soft border-brass text-brass-ink font-medium' : 'bg-sheet border-rule-2 hover:border-brass'}`}>
              {form.needs.includes(n) && <Check size={13} className="inline mr-1 -mt-0.5" aria-hidden />}{n}
            </button>
          ))}
        </div>
        <label htmlFor="bk-note" className="sr-only">Other notes</label>
        <textarea id="bk-note" rows={2} maxLength={160} value={form.note} onChange={(e) => set('note', e.target.value)} placeholder="Other notes, e.g. one vegan guest"
          className="mt-3 w-full rounded-md border border-rule-2 bg-sheet px-3 py-2 text-[15px] placeholder:text-ink-3 focus:border-aubergine" />
      </fieldset>

      <div className="pt-4 border-t border-dashed border-rule-2">
        <div className="flex items-baseline justify-between text-sm mb-3">
          <span className="text-ink-2">Advance to hold your table</span>
          <span className="font-display text-2xl font-semibold tnum">₹{ADVANCE}</span>
        </div>
        <button className="w-full min-h-12 rounded-md bg-aubergine hover:bg-aubergine-2 text-white font-semibold text-[15px]">Continue to advance payment</button>
        <p className="text-xs text-ink-3 mt-2 text-center">The ₹{ADVANCE} comes off your bill at the restaurant.</p>
      </div>
    </form>
  )
}

/* ---------- Step 2: ₹300 advance (demo checkout) ---------- */
function Pay({ form, onBack, onPaid }) {
  const [method, setMethod] = useState('upi')
  const [p, setP] = useState({ upi: '', card: '', exp: '', cvv: '', cardName: '', bank: '' })
  const [tried, setTried] = useState(false)
  const [paying, setPaying] = useState(false)
  const [error, setError] = useState(null)
  const setv = (k, v) => setP((x) => ({ ...x, [k]: v }))
  const cardDigits = digits(p.card)
  const errs = {
    upi: { upi: !/^[a-z0-9._-]{2,}@[a-z]{2,}$/i.test(p.upi.trim()) && 'Enter a UPI ID like name@bank.' },
    card: {
      card: !(cardDigits.length >= 15 && cardDigits.length <= 16 && luhn(cardDigits)) && 'Check the card number.',
      exp: !expiryOk(p.exp) && 'Enter a valid expiry, MM/YY.',
      cvv: !/^\d{3,4}$/.test(p.cvv) && 'Enter the 3 or 4 digit CVV.',
      cardName: p.cardName.trim().length < 2 && 'Enter the name on the card.',
    },
    netbanking: { bank: !p.bank && 'Choose your bank.' },
  }[method]
  const ok = !Object.values(errs).some(Boolean)
  const paidWith = method === 'upi' ? `UPI (${p.upi.trim()})` : method === 'card' ? `card ending ${cardDigits.slice(-4)}` : `netbanking (${p.bank})`

  const pay = async (e) => {
    e.preventDefault(); setTried(true); setError(null)
    if (!ok || paying) return
    setPaying(true)
    await new Promise((r) => setTimeout(r, 1200)) // demo gateway
    const ref = `TT${Math.floor(100000 + Math.random() * 900000)}`
    // Only the method and a reference go to the restaurant. Card number, expiry and CVV stay in this page.
    const needs = [...form.needs.map((n) => n.toLowerCase()), form.note.trim()].filter(Boolean)
    const text = `Table for ${form.guests} people at ${form.time} tonight.${needs.length ? ` ${needs.join(', ')}.` : ''} Advance ₹${ADVANCE} paid by ${method === 'card' ? 'card' : method === 'upi' ? 'UPI' : 'netbanking'}, ref ${ref}. ${form.name.trim()} ${digits(form.phone).slice(-10)}`
    try {
      const r = await api('/simulate', { method: 'POST', body: JSON.stringify({ type: 'request', text, name: form.name.trim() }) })
      const reqId = (r.label || '').match(/R\d+-web/)?.[0]
      onPaid({ ref, paidWith, reqId })
    } catch {
      setError('We could not reach the restaurant, so nothing was charged. Please try again.')
    } finally { setPaying(false) }
  }

  return (
    <form onSubmit={pay} noValidate className="chit rounded-lg px-4 sm:px-6 pt-6 pb-5">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1 min-h-9 text-sm text-ink-2 hover:text-ink -ml-1 px-1"><ArrowLeft size={15} aria-hidden /> Change booking</button>
      <div className="mt-2 rounded-lg bg-paper/70 border border-rule px-4 py-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5"><Users size={15} className="text-ink-3" aria-hidden />{form.guests} guests</span>
        <span className="inline-flex items-center gap-1.5 tnum"><Clock size={15} className="text-ink-3" aria-hidden />Tonight {form.time}</span>
        <span className="text-ink-2 truncate">{form.name}</span>
      </div>

      <div className="mt-5 flex items-baseline justify-between">
        <h2 className="font-display text-2xl font-semibold">Pay the advance</h2>
        <span className="font-display text-3xl font-semibold tnum">₹{ADVANCE}</span>
      </div>

      <div role="radiogroup" aria-label="Payment method" className="mt-4 grid grid-cols-3 gap-2">
        {METHODS.map((m) => (
          <button type="button" role="radio" aria-checked={method === m.id} key={m.id} onClick={() => { setMethod(m.id); setTried(false) }}
            className={`min-h-14 rounded-lg border flex flex-col items-center justify-center gap-0.5 text-sm ${method === m.id ? 'border-aubergine bg-aubergine text-white font-semibold' : 'border-rule-2 bg-sheet hover:border-aubergine'}`}>
            <m.icon size={19} aria-hidden />{m.label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-3">
        {method === 'upi' && (
          <div><Label htmlFor="pay-upi">UPI ID</Label>
            <input id="pay-upi" autoComplete="off" autoCapitalize="none" value={p.upi} onChange={(e) => setv('upi', e.target.value)} className={field} placeholder="yourname@bank" />
            <p className="text-xs text-ink-3 mt-1">You approve the ₹{ADVANCE} request in your UPI app.</p>
            {tried && <Err>{errs.upi}</Err>}</div>
        )}
        {method === 'card' && (
          <>
            <div><Label htmlFor="pay-card">Card number</Label>
              <input id="pay-card" inputMode="numeric" autoComplete="cc-number" value={p.card} maxLength={19}
                onChange={(e) => setv('card', digits(e.target.value).slice(0, 16).replace(/(\d{4})(?=\d)/g, '$1 '))} className={`${field} tnum`} placeholder="4111 1111 1111 1111" />
              {tried && <Err>{errs.card}</Err>}</div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label htmlFor="pay-exp">Expiry</Label>
                <input id="pay-exp" inputMode="numeric" autoComplete="cc-exp" value={p.exp} maxLength={5}
                  onChange={(e) => { const d = digits(e.target.value).slice(0, 4); setv('exp', d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d) }} className={`${field} tnum`} placeholder="MM/YY" />
                {tried && <Err>{errs.exp}</Err>}</div>
              <div><Label htmlFor="pay-cvv">CVV</Label>
                <input id="pay-cvv" type="password" inputMode="numeric" autoComplete="cc-csc" value={p.cvv} maxLength={4} onChange={(e) => setv('cvv', digits(e.target.value))} className={`${field} tnum`} placeholder="123" />
                {tried && <Err>{errs.cvv}</Err>}</div>
            </div>
            <div><Label htmlFor="pay-name">Name on card</Label>
              <input id="pay-name" autoComplete="cc-name" value={p.cardName} onChange={(e) => setv('cardName', e.target.value)} className={field} placeholder="As printed on the card" />
              {tried && <Err>{errs.cardName}</Err>}</div>
          </>
        )}
        {method === 'netbanking' && (
          <div><Label htmlFor="pay-bank">Your bank</Label>
            <select id="pay-bank" value={p.bank} onChange={(e) => setv('bank', e.target.value)} className={field}>
              <option value="">Choose a bank</option>
              {BANKS.map((b) => <option key={b}>{b}</option>)}
            </select>
            <p className="text-xs text-ink-3 mt-1">You log in on your bank's page to approve the payment.</p>
            {tried && <Err>{errs.bank}</Err>}</div>
        )}
      </div>

      {error && <p role="alert" className="mt-4 text-sm rounded-md bg-oxblood-soft text-oxblood px-3 py-2">{error}</p>}
      <button disabled={paying} className="mt-6 w-full min-h-12 rounded-md bg-olive hover:bg-[#485731] disabled:opacity-70 text-white font-semibold text-[15px] inline-flex items-center justify-center gap-2">
        {paying ? <><Loader2 size={18} className="animate-spin" aria-hidden /> Confirming payment…</> : <><Lock size={16} aria-hidden /> Pay ₹{ADVANCE} and book</>}
      </button>
      <p className="mt-3 text-xs text-ink-3 text-center">Demo checkout: no money is charged, and card, UPI and bank details never leave this page.</p>
    </form>
  )
}

/* ---------- Step 3: confirmed, with what the host agent did ---------- */
function Done({ form, done, onAgain }) {
  const [live, setLive] = useState(null)
  useEffect(() => {
    if (!done.reqId) return
    let stop = false
    const tick = async () => {
      try {
        const s = await api('/state')
        const req = s.requests.find((r) => r.id === done.reqId)
        const bk = req?.bookingId ? s.bookings.find((b) => b.id === req.bookingId) : null
        const msg = s.outbox.find((m) => m.targetId === (bk?.id || done.reqId))
        if (!stop) setLive({ req, bk, msg })
      } catch { /* keep the last view */ }
    }
    tick(); const t = setInterval(tick, 1500)
    return () => { stop = true; clearInterval(t) }
  }, [done.reqId])

  const status = live?.req?.status || 'new'
  const bk = live?.bk
  const view = {
    new: { tone: 'held', title: 'Finding your table…', body: 'The host agent is reading your booking now. This takes a few seconds.' },
    booked: { tone: 'ok', title: "You're booked", body: bk ? `Table ${[bk.tableId, ...(bk.extraTables || [])].join(' + ')} for ${bk.party} guests at ${bk.time} tonight. Booking ${bk.id}.` : 'Your table is booked.' },
    pending_approval: { tone: 'held', title: 'Joining tables for you', body: `${form.guests} guests need two tables pushed together. The host is confirming it now.` },
    offered_alt: { tone: 'held', title: `${form.time} is full`, body: 'We have suggested another time. Check the message below.' },
    needs_host: { tone: 'held', title: 'The host will call you', body: 'Your booking needs a quick word with the host. They will call you shortly.' },
  }[status] || { tone: 'held', title: 'Received', body: 'The host has your booking.' }

  return (
    <section className="chit rounded-lg px-4 sm:px-6 pt-6 pb-5" aria-live="polite">
      <p className="inline-flex items-center gap-1.5 text-sm text-olive font-medium"><Check size={16} aria-hidden /> ₹{ADVANCE} advance paid by {done.paidWith}</p>
      <p className="text-xs text-ink-3">Reference {done.ref}</p>

      <div className={`mt-4 rounded-lg border px-4 py-4 ${view.tone === 'ok' ? 'bg-olive-soft border-olive/40' : 'bg-brass-soft border-brass/50'}`}>
        <h2 className="font-display text-3xl font-semibold leading-tight flex items-center gap-2">
          {status === 'new' && <Loader2 size={22} className="animate-spin text-brass-ink" aria-hidden />}{view.title}
        </h2>
        <p className="mt-1 text-[15px]">{view.body}</p>
      </div>

      {live?.msg && (
        <div className="mt-4">
          <p className="text-xs text-ink-3 mb-1">Message from the restaurant</p>
          <div className="rounded-lg rounded-tl-none bg-sheet border border-rule-2 px-3 py-2 text-[15px]">{live.msg.text}</div>
        </div>
      )}

      <dl className="mt-5 grid grid-cols-[6rem_1fr] gap-y-1.5 text-sm border-t border-dashed border-rule-2 pt-4">
        <dt className="text-ink-3">Name</dt><dd>{form.name}</dd>
        <dt className="text-ink-3">Guests</dt><dd className="tnum">{form.guests}</dd>
        <dt className="text-ink-3">Time</dt><dd className="tnum">Tonight {form.time}</dd>
        {form.needs.length > 0 && <><dt className="text-ink-3">Requests</dt><dd>{form.needs.join(', ')}</dd></>}
      </dl>
      {!done.reqId && <p className="mt-3 text-xs text-oxblood">Booking sent. Ask the host for your table number.</p>}
      <button onClick={onAgain} className="mt-6 w-full min-h-11 rounded-md border border-ink/25 bg-sheet hover:bg-paper text-sm">Book another table</button>
    </section>
  )
}
