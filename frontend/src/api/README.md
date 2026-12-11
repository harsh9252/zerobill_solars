# Frontend API Layer - ZBE Public APIs

## Overview
Centralized client for all backend public endpoints. No authentication required.

## API Endpoints

### Settings
```js
import { getPublicSettings, getSetting } from '../api/public.js';

// Get all settings at once
const settings = await getPublicSettings();
// Returns: { bid_unlock_fee: 200, otp_length: 4, dlp_months: 12, ... }

// Get specific setting
const bidFee = await getSetting('bid_unlock_fee');
// Returns: 200
```

**Available Settings:**
- `bid_unlock_fee` - Fee to unlock all bids (Rs.)
- `capacity_estimation_fee` - Capacity estimation fee
- `landbank_access_fee` - Land bank access fee
- `platform_fee_per_kw` - Platform fee per kW
- `gst_percent` - GST percentage
- `listing_expiry_days` - B2B listing expiry
- `dlp_months` - Defect liability period (months)
- `otp_length` - OTP digits
- `otp_expiry_minutes` - OTP validity
- `otp_max_attempts` - Wrong attempts allowed
- `otp_resend_cooldown_seconds` - Resend wait time

### Categories (Dropdowns)
```js
import { getCategories } from '../api/public.js';

// Get all categories
const allCategories = await getCategories();

// Get specific category group
const solutionTypes = await getCategories('solution_type');
const panelBrands = await getCategories('panel_brand');
const inverterBrands = await getCategories('inverter_brand');
const warranties = await getCategories('warranty');

// Returns: Array of { id, category, code, label, sort_order }
```

**Category Types:**
- `solution_type` - Rooftop solar, solar pump, wind turbine, battery storage, etc.
- `panel_brand` - Adani, Waaree, Tata, etc.
- `inverter_brand` - Growatt, Havells, Luminous, etc.
- `cable_brand` - Polycab, Havells, KEI, etc.
- `warranty` - 1, 2, 5, 10, 25 years
- `install_time` - 1-6 weeks
- `dlp_reason` - Defective panel, inverter issue, etc.
- `amc_duration` - 6 months to 3 years
- `b2b_product` - Solar panels, inverter, battery, etc.

### Banners
```js
import { 
  getBanners, 
  filterVisibleBanners, 
  dismissBanner, 
  getDismissedBanners,
  resetDismissedBanners 
} from '../api/public.js';

// Fetch banners by placement
const subsidyBanners = await getBanners('subsidy');
const homeBanners = await getBanners('home');
// Returns: Array of { id, placement, title, body, audience, is_dismissible, ... }

// Filter out dismissed banners
const visible = filterVisibleBanners(subsidyBanners);

// Mark banner as dismissed
dismissBanner(bannerId);

// Get list of dismissed banners
const dismissed = getDismissedBanners(); // Set of IDs

// Clear all dismissed banners
resetDismissedBanners();
```

**Banner Properties:**
- `id` - Unique ID
- `placement` - subsidy, home, dashboard, requirement, etc.
- `title` - Banner title
- `body` - Banner text
- `image_path` - Optional image URL
- `link_url` - Optional link
- `audience` - 'all', 'customer', 'vendor'
- `is_dismissible` - Can user dismiss
- `is_active` - Currently active
- `starts_at`, `ends_at` - Schedule (optional)

### Learn More Content
```js
import { getLearnMore } from '../api/public.js';

// Fetch learn-more content by system type
const onGrid = await getLearnMore('on_grid');
const offGrid = await getLearnMore('off_grid');
const hybrid = await getLearnMore('hybrid');

// Returns: { system_type, title, body, updated_at }
```

### CMS Pages
```js
import { getPage } from '../api/public.js';

// Fetch page by slug
const terms = await getPage('terms');
const privacy = await getPage('privacy');
const help = await getPage('help');

// Returns: { slug, title, body, updated_at }
```

### Milestone Templates
```js
import { getMilestoneTemplates } from '../api/public.js';

// Fetch all milestone templates with items
const templates = await getMilestoneTemplates();

// Returns: Array of {
//   id, code, name, property_type, min_kw, max_kw,
//   items: [
//     { seq, title, description, percent, is_final },
//     ...
//   ]
// }

// Find template for residential
const residential = templates.find(t => t.code === 'residential');
// {
//   code: 'residential',
//   name: 'Residential',
//   items: [
//     { seq: 1, title: 'Advance', percent: 50, is_final: false },
//     { seq: 2, title: 'Material Delivery', percent: 40, is_final: false },
//     { seq: 3, title: 'Installation Complete', percent: 5, is_final: false },
//     { seq: 4, title: 'Final approval', percent: 5, is_final: true }
//   ]
// }
```

### Locations
```js
import { getLocations } from '../api/public.js';

// Fetch all states and cities
const locations = await getLocations();

// Returns: { 
//   states: ['Andhra Pradesh', 'Bihar', ...],
//   cities_by_state: {
//     'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', ...],
//     'Karnataka': ['Bengaluru', 'Mysuru', ...],
//     ...
//   }
// }

// Get cities for a state
const maharashtraCities = locations.cities_by_state['Maharashtra'];
```

## Custom Hooks

### useSettings
```js
import { useSettings } from '../hooks/useSettings.js';

export function MyComponent() {
  const { settings, loading, error } = useSettings();
  
  if (loading) return <div>Loading settings...</div>;
  if (error) return <div>Error: {error}</div>;
  
  return (
    <div>
      OTP Length: {settings.otp_length}
      Bid Unlock: ₹{settings.bid_unlock_fee}
    </div>
  );
}
```

### useSetting
```js
import { useSetting } from '../hooks/useSettings.js';

export function BidUnlockButton() {
  const { value: fee, loading } = useSetting('bid_unlock_fee');
  
  return (
    <button disabled={loading}>
      Unlock for ₹{fee || 200}
    </button>
  );
}
```

## Usage in Components

### Example: Display Dismissible Banner
```jsx
import { useState, useEffect } from 'react';
import { getBanners, filterVisibleBanners } from '../api/public.js';
import BannerCard from './BannerCard.jsx';

export default function Dashboard() {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadBanners = async () => {
      try {
        const fetched = await getBanners('dashboard');
        const visible = filterVisibleBanners(fetched);
        setBanners(visible);
      } finally {
        setLoading(false);
      }
    };
    loadBanners();
  }, []);

  return (
    <div>
      {banners.map(banner => (
        <BannerCard 
          key={banner.id}
          banner={banner}
          onDismiss={(id) => {
            setBanners(b => b.filter(x => x.id !== id));
          }}
        />
      ))}
    </div>
  );
}
```

### Example: Show Bid Unlock Fee
```jsx
import { useSetting } from '../hooks/useSettings.js';
import BidUnlockModal from './BidUnlockModal.jsx';

export default function BidCard() {
  const { value: bidFee } = useSetting('bid_unlock_fee');
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button onClick={() => setShowModal(true)}>
        Unlock all bids for ₹{bidFee || 200}
      </button>
      
      <BidUnlockModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={(fee) => {
          console.log(`Proceeding to pay ₹${fee}`);
          // Trigger payment flow
        }}
      />
    </>
  );
}
```

### Example: Fetch Learn More
```jsx
import { useState } from 'react';
import { getLearnMore } from '../api/public.js';
import LearnMoreModal from './LearnMoreModal.jsx';

export default function SolutionSelector() {
  const [systemType, setSystemType] = useState('on_grid');
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <select value={systemType} onChange={(e) => setSystemType(e.target.value)}>
        <option value="on_grid">On-Grid</option>
        <option value="off_grid">Off-Grid</option>
        <option value="hybrid">Hybrid</option>
      </select>
      
      <button onClick={() => setShowModal(true)}>Learn More</button>
      
      <LearnMoreModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        systemType={systemType}
      />
    </>
  );
}
```

## Caching

Settings are cached with a 5-minute TTL to reduce API calls:

```js
// First call: hits API
const settings1 = await getPublicSettings(); // API call

// Second call within 5 mins: uses cache
const settings2 = await getPublicSettings(); // No API call

// After 5 mins: hits API again
const settings3 = await getPublicSettings(); // API call

// Force refresh cache
import { invalidateSettingsCache } from '../hooks/useSettings.js';
invalidateSettingsCache();
const settings4 = await getPublicSettings(); // Fresh API call
```

## Error Handling

All functions handle errors gracefully:

```js
try {
  const banners = await getBanners('home');
  if (!banners) {
    console.log('No banners available');
  }
} catch (err) {
  console.error('Failed to fetch banners:', err);
  // Gracefully degrade - show nothing or default content
}

// Using hooks
const { settings, error } = useSettings();
if (error) {
  // Show error message or use defaults
  console.error('Settings error:', error);
}
```

## Environment Configuration

Set API base URL in `.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api/v1
```

Defaults to `http://localhost:5000/api/v1` if not set.

## Best Practices

1. **Use hooks in components** - Automatic caching and lifecycle management
2. **Filter banners** - Always call `filterVisibleBanners()` to respect dismissals
3. **Handle loading states** - Show loading indicators, not API responses
4. **Fallback values** - Provide defaults in case API fails
5. **Cache invalidation** - Call `invalidateSettingsCache()` after admin changes
6. **Error boundaries** - Wrap in try-catch or use error states
