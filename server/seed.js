// Realistic, made-up demo data for "Saffron Table", Koregaon Park, Pune (Saturday dinner).
// Counts match PROBLEM.md / DECISIONS.md: 20 tables (72 seats), 30 bookings, 4 walk-ins,
// 4 late-risk bookings, 3 scripted free-text requests, Seat-fit ~69% at start.

export const T = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
export const TURN_MIN = 90;          // average table turn time
export const GRACE_MIN = 15;         // no-show grace period
export const NUDGE_MIN = 10;         // "running late?" message after this many minutes
export const RUPEES_PER_COVER = 750; // average spend per guest (estimate)
export const MINUTES_PER_TASK = 3;   // host minutes saved per auto-handled task (estimate)

const tables = [
  ...[1, 2, 3, 4].map((n) => ({ id: `T${n}`, seats: 2, zone: 'Window' })),
  ...[5, 6, 7, 8].map((n) => ({ id: `T${n}`, seats: 4, zone: 'Main hall' })),
  ...[9, 10, 11, 12].map((n) => ({ id: `T${n}`, seats: 4, zone: 'Courtyard' })),
  ...[13, 14, 15, 16].map((n) => ({ id: `T${n}`, seats: 2, zone: 'Courtyard' })),
  ...[17, 18, 19, 20].map((n) => ({ id: `T${n}`, seats: 6, zone: 'Main hall' })),
];

// Which tables staff can push together, from the demo floor plan. Explicit pairs only:
// never assume two tables join because their IDs are consecutive or they share a zone
// (a pillar sits between T2 and T3, and a service station between T18 and T19).
export const JOINABLE = [
  ['T1', 'T2'], ['T3', 'T4'],                 // window 2-tops, in pairs
  ['T5', 'T6'], ['T6', 'T7'], ['T7', 'T8'],   // main hall 4-top row
  ['T8', 'T17'],                              // end of that row meets the first 6-top
  ['T17', 'T18'], ['T19', 'T20'],             // main hall 6-tops, in pairs
  ['T9', 'T10'], ['T11', 'T12'],              // courtyard 4-tops, in pairs
  ['T13', 'T14'], ['T15', 'T16'],             // courtyard 2-tops, in pairs
];

let bid = 100;
const b = (name, party, time, tableId, source, extra = {}) => ({
  id: `B${++bid}`, name, phone: `98${String(20000000 + bid * 7919).slice(0, 8)}`, party, time: T(time), tableId, source,
  status: 'booked', tags: [], notes: '', lateRisk: false, arriveAt: T(time) + 2, seatedAt: null, endAt: null,
  msgs: {}, handledAt: null, ...extra,
});

function buildBookings() {
  bid = 100;
  const seated = (name, party, time, tableId, source, seatedAt, endAt, extra) =>
    b(name, party, time, tableId, source, { status: 'seated', seatedAt: T(seatedAt), endAt: T(endAt), arriveAt: T(seatedAt), ...extra });
  return [
    // Already seated at 19:30 (10 bookings)
    seated('Desai', 2, '19:00', 'T1', 'Phone', '19:02', '20:15'),
    seated('Kamath', 2, '19:15', 'T3', 'WhatsApp', '19:16', '20:40'),
    seated('Patil', 4, '19:00', 'T5', 'Zomato', '19:03', '20:20'),
    seated('Hegde', 3, '19:00', 'T6', 'Phone', '19:05', '20:30'),
    seated('Sinha', 2, '19:15', 'T8', 'Web', '19:15', '20:35'),
    seated('Bhatt', 4, '19:00', 'T9', 'Zomato', '19:01', '20:25'),
    seated('Shetty', 2, '19:15', 'T11', 'WhatsApp', '19:18', '20:45'),
    seated('Pandey', 2, '19:00', 'T13', 'Phone', '19:00', '20:10'),
    seated('Joshi', 2, '19:00', 'T17', 'Phone', '19:04', '20:20'),
    seated('Mishra', 4, '19:15', 'T18', 'Web', '19:15', '20:50'),
    // Late-risk 19:30-20:00 (4). Kulkarni never arrives: the wow no-show.
    b('Kulkarni', 4, '19:30', 'T7', 'Zomato', { lateRisk: true, arriveAt: null, notes: '2 past no-shows' }),
    b('Iyer', 2, '19:30', 'T2', 'WhatsApp', { lateRisk: true, arriveAt: T('19:41') }),
    b('Fernandes', 5, '19:45', 'T20', 'Phone', { lateRisk: true, arriveAt: T('19:52') }),
    b('Bose', 2, '20:00', 'T4', 'Web', { lateRisk: true, arriveAt: T('20:06') }),
    // Later tonight (16)
    b('Mehta', 4, '20:30', 'T5', 'Zomato'),
    b('Rao', 2, '20:30', 'T1', 'WhatsApp'),
    b('Pillai', 6, '20:45', 'T19', 'Phone', { tags: ['family'] }),
    b('Gupta', 4, '21:00', 'T9', 'Web'),
    b('Khan', 2, '21:00', 'T14', 'WhatsApp'),
    b('Nair', 4, '21:15', 'T10', 'Zomato'),
    b('Sharma', 3, '21:15', 'T11', 'Phone'),
    b('Chopra', 2, '21:30', 'T3', 'Web', { tags: ['window'] }),
    b("D'Souza", 4, '21:30', 'T6', 'WhatsApp'),
    b('Banerjee', 6, '21:45', 'T20', 'Phone', { tags: ['birthday'] }),
    b('Malhotra', 2, '22:00', 'T15', 'Zomato'),
    b('Reddy', 4, '22:00', 'T12', 'Web'),
    b('Saxena', 2, '22:15', 'T16', 'WhatsApp'),
    b('Agarwal', 4, '22:15', 'T8', 'Phone'),
    b('Kapoor', 2, '22:30', 'T13', 'Zomato'),
    b('Menon', 5, '22:30', 'T17', 'Web'),
  ];
}

// Walk-ins already seated (not bookings)
const walkinsSeated = [
  { tableId: 'T10', name: 'Jain', party: 4, seatedAt: T('19:08'), endAt: T('20:30') },
  { tableId: 'T12', name: 'Ghosh', party: 2, seatedAt: T('19:10'), endAt: T('20:20') },
  { tableId: 'T19', name: 'Chatterjee', party: 3, seatedAt: T('19:12'), endAt: T('20:40') },
];

const waitlist = [
  { id: 'W1', name: 'Shah', phone: '9822014471', party: 4, addedAt: T('19:20'), notes: '' },
  { id: 'W2', name: 'Verma', phone: '9850012290', party: 2, addedAt: T('19:25'), notes: '' },
  { id: 'W3', name: 'Thomas', phone: '9890033118', party: 6, addedAt: T('19:28'), notes: 'office team' },
  { id: 'W4', name: 'Ali', phone: '9765501234', party: 3, addedAt: T('19:29'), notes: 'one high chair' },
].map((w) => ({ ...w, status: 'waiting', tableId: null, seatedAt: null, msgs: {} }));

// Scripted free-text requests the "Simulate" button delivers, in order
export const scriptedRequests = [
  { id: 'R1', channel: 'WhatsApp', from: { name: 'Ananya', phone: '9876543212' },
    text: "Hi! Table for 2 tonight around 9:30? It's our anniversary, a quiet corner would be lovely 🙂 - Ananya, 98765 43212",
    pinned: { party: 2, time: '21:30', tags: ['anniversary', 'quiet'] } },
  { id: 'R2', channel: 'Phone (typed by host)', from: { name: 'Deshpande', phone: '9822012345' },
    text: 'Namaste, 4 log ke liye 8:45 pe table milega? Ek senior citizen hai, wheelchair access chahiye. - Mr. Deshpande 9822012345',
    pinned: { party: 4, time: '20:45', tags: ['wheelchair', 'senior'] } },
  { id: 'R3', channel: 'WhatsApp', from: { name: 'Rohan', phone: '9890011223' },
    text: 'Birthday dinner for 8 people at 9pm tonight please! Can you arrange a cake too? Rohan 9890011223',
    pinned: { party: 8, time: '21:00', tags: ['birthday', 'cake'] } },
];

export const scriptedWalkins = [
  { name: 'Kulkarni-Rane', party: 2, notes: '' },
  { name: 'Bhosale', party: 4, notes: 'with toddler' },
  { name: 'Lobo', party: 2, notes: '' },
];

export function buildSeed() {
  const bookings = buildBookings();
  const tableState = Object.fromEntries(tables.map((t) => [t.id, { status: 'free', occupant: null }]));
  for (const bk of bookings.filter((x) => x.status === 'seated')) tableState[bk.tableId] = { status: 'seated', occupant: { kind: 'booking', id: bk.id } };
  const walkins = walkinsSeated.map((w, i) => ({ id: `S${i + 1}`, ...w }));
  for (const w of walkins) tableState[w.tableId] = { status: 'seated', occupant: { kind: 'walkin', id: w.id } };
  return {
    restaurant: { name: 'Saffron Table', area: 'Koregaon Park, Pune', service: 'Saturday dinner' },
    clock: T('19:30'),
    autoMode: false,
    pressure: 'normal', // Service Pressure: normal | busy | short
    tables: tables.map((t) => ({ ...t, ...tableState[t.id] })),
    bookings,
    seatedWalkins: walkins,
    waitlist: waitlist.map((w) => ({ ...w, msgs: {} })), // fresh copies so Reset really resets
    requests: [],
    nextRequest: 0,
    nextWalkin: 0,
    approvals: [],
    outbox: [],
    activity: [],
    processedEvents: [],
    counters: { autoHandled: 0, escalated: 0, approved: 0, rejected: 0, rescued: 0, rescuedRupees: 0, noShows: 0, requestsReceived: 0, requestsHandled: 0 },
    seatFitStart: null,
  };
}

