/* My Marketplace ka mock data (API se aayega) */

const bidders = [{ name: 'Amit', avatar: '' }, { name: 'Neha', avatar: '' }];
const items = ['Inverter (10)', 'Rooftop Solar (2kWh)', 'Battery (4)', 'Cabling (1)'];
const notes =
  'Ut vel tincidunt lorem. Duis urna lacus, pharetra sed interdum nec, volutpat condimentum felis. Ut justo ipsum, sodales a dictum id, faucibus non quam.';

const base = {
  title: 'Solar Array - 10 kW',
  specs: '5 Unit • Chandigarh',
  category: 'Rooftop Solar',
  city: 'Chandigarh',
  items,
  bidders,
  bids: 4,
};

/* ---------- Helpers ---------- */
export const formatINR = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export const formatLakh = (n) => `${parseFloat((n / 100000).toFixed(2))} Lakh`;

/* ---------- NEW OPPORTUNITIES tab ---------- */
let seq = 0;
const make = (status, count, extra = {}) =>
  Array.from({ length: count }, (_, i) => ({
    id: ++seq,
    status,
    time: i === 0 && status === 'new' ? 'Today' : '2 Days Ago',
    ...base,
    ...extra,
  }));

export const opportunitiesData = [
  ...make('new', 4),
  ...make('pending', 4, { yourBid: '4.5 Lakh' }),
  ...make('won', 4, { amount: '4.5 Lakh', time: '4 Days Ago' }),
  ...make('lost', 5, { yourBid: '4.5 Lakh', time: '7 Days Ago' }),
];

/* ---------- Review Opportunity (bid karne wale ka view) ---------- */
export const reviewDetail = {
  postedBy: { name: 'A*****h', since: 2018, avatar: '' },
  location: { title: 'Cape Town, Western Cape', region: 'Atlantic Seaboard Region' },
  requirement: [
    { title: 'Solar Panels', sub: 'Generate clean electricity from sunlight' },
    { title: 'Residential Property', sub: 'Single family household setup' },
  ],
  docs: ['', '', ''], // image URLs; khali = placeholder
  moreDocs: 4,
  notes,
  // Submit Bid popup ke products
  products: [
    { name: 'Solar Panels', qty: 55, unit: 'Kwh' },
    { name: 'Inverter', qty: 10, unit: 'Unit' },
  ],
};

export const brandOptions = ['Warree Energies', 'Luminous', 'Adani Solar', 'Tata Power Solar', 'Other'].map(
  (b) => ({ value: b, label: b })
);

/* Pending / Lost / Won bid ka detail */
export const bidDetail = {
  amount: '₹2.72 L',
  amountNum: 272000,
  level: 1,
  chips: ['Inverter (10)', 'Rooftop Solar (2kWh)'],
  lines: [
    { name: 'Solar Panels', qty: 'x 10', brand: 'Warree Energies', unit: '₹12,000', total: '₹66,000' },
    { name: 'Inverter', qty: 'x 06', brand: 'Warree Energies', unit: '₹12,000', total: '₹66,000' },
  ],
  requiredDocs: [''],
  notes,
  editInitial: [
    { brand: 'Warree Energies', price: '12000' },
    { brand: 'Warree Energies', price: '12000' },
  ],
};

/* ---------- MY REQUESTS tab ---------- */
export const requestsData = [
  { id: 1, status: 'awaiting', time: '2 Days Ago', price: '₹12,48,000', refId: 'ZBE-99201', ...base },
  { id: 2, status: 'awaiting', time: '3 Days Ago', price: '₹9,80,000', refId: 'ZBE-99202', ...base },
  {
    id: 3, status: 'completed', time: '2 Days Ago', price: '₹11,20,000', refId: 'ZBE-99203',
    completedOn: '12 Aug 2026',
    method: 'platform', // 'platform' | 'outside' (outside karke dusra variant dekh sakte ho)
    txnId: '#T5646546489',
    ...base,
  },
  {
    id: 4, status: 'cancelled', time: '2 Days Ago', price: '₹10,50,000', refId: 'ZBE-99204',
    postedOn: '12 Sep,2026',
    cancelledOn: '14 Sep, 2026',
    ...base,
  },
];
/* ---------- Bids Received ---------- */
const vendor = { vendor: 'SunGrid Power', initials: 'SG', rating: 4.8, reviews: 126, exp: 8, city: 'Chandigarh', contact: '+917987XXXXXX', level: 1 };

export const receivedBids = [
  {
    id: 1, ...vendor, amount: '₹2.72 L', amountNum: 272000, order: 3, rank: 2, weeks: 4,
    chips: ['Solar Panelsx10 ~₹12,000', 'Inverterx06 ~₹8,000', 'Windmillx04 ~₹13,000'], moreChips: 2,
    secondary: 'view',
  },
  {
    id: 2, ...vendor, amount: '₹2.72 L', amountNum: 272000, order: 2, rank: 1, weeks: 3,
    subsidy: '~₹78k subsidy est.',
    specs: [['Panel', 'Adani 545W'], ['Inverter', 'Growatt'], ['Cable', 'Polycab']],
    perks: [
      { icon: 'shield', text: '25yr warranty' },
      { icon: 'clock', text: '3 week install' },
      { icon: 'card', text: 'EMI available' },
    ],
    secondary: 'ask',
  },
  {
    id: 3, ...vendor, rating: 4.6, amount: '₹2.55 L', amountNum: 255000, order: 1, rank: 3, weeks: 5,
    chips: ['Solar Panelsx10 ~₹11,500', 'Inverterx06 ~₹7,800', 'Windmillx04 ~₹12,500'], moreChips: 2,
    secondary: 'view',
  },
];

export const sortOptions = [
  { key: 'newest', label: 'Newest Bids' },
  { key: 'recommended', label: 'Recommended' },
  { key: 'lowest', label: 'Lowest Bid' },
  { key: 'rated', label: 'Highest Rated' },
  { key: 'fastest', label: 'Fastest Installation' },
];
/* ---------- MY PROJECTS ---------- */
const projectBase = { title: 'Solar Array - 10 kW', specs: '5 Unit • Chandigarh', category: 'Rooftop Solar', city: 'Chandigarh', items, time: '2 Days Ago', status: 'completed', completedOn: '12 Aug 2026' };

export const projectsData = {
  opps: [
    { id: 101, ...projectBase, method: 'platform', txnId: '#T5646546489' },
    { id: 102, ...projectBase, method: 'outside' },
  ],
  requested: [
    { id: 201, ...projectBase, method: 'platform', txnId: '#T5646546489' },
    { id: 202, ...projectBase, method: 'outside' },
  ],
};

export const disputeReasons = [
  'Work not completed',
  'Poor quality of work',
  'Payment issue',
  'Delay in delivery',
  'Other',
].map((r) => ({ value: r, label: r }));