/* Marketplace posts (API se aayega)
   type: 'wanted' | 'available'
   mine: true -> "My Post" tab mein bhi dikhega
   avatar / image khali ho to placeholder dikhega */
const base = {
  title: 'Mono PERC Solar',
  time: '2 Hours Ago',
  city: 'Ahmedabad',
  avatar: '',
  chips: ['Solar Panels (500 Units)', '500W Mono PERC'],
  desc: 'Looking for Tier 1 solar panels with competitive pricing, standard warranty, and delivery within 2–3 weeks.',
  image: '',
};

export const marketPosts = [
  { id: 1, type: 'wanted', mine: false, ...base },
  { id: 2, type: 'available', mine: true, ...base },
  { id: 3, type: 'wanted', mine: true, ...base },
  { id: 4, type: 'available', mine: false, ...base },
];

/* Total counts (API se aayega) */
export const TOTAL_ALL = 23;
export const TOTAL_MINE = 10;

export const reportReasons = [
  'Spam or misleading',
  'Inappropriate content',
  'Fake listing',
  'Wrong price or details',
  'Other',
];
