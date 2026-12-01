/* Post flow ka mock data (API se aayega) */
export const productOptions = [
  'Solar Panels',
  'Inverter',
  'Battery',
  'Cabling',
  'Windmill',
  'Mounting Structure',
].map((p) => ({ value: p, label: p }));

export const propertyOptions = [
  { value: 'Residential Property', sub: 'Single family household setup' },
  { value: 'Commercial Property', sub: 'Shops, offices and showrooms' },
  { value: 'Industrial Property', sub: 'Factories and warehouses' },
  { value: 'Agricultural Land', sub: 'Farms and irrigation setups' },
];