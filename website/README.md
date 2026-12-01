# ZeroBills - Renewable Energy Marketplace

A React-based website for ZeroBills, the world's first transparent AI live-bidding marketplace for renewable energy and B2B solutions.

## Project Features

- **Header Navigation**: Clean navigation with logo, menu links, and CTAs
- **Multi-Language Support**: 10+ Indian languages with real-time Google Translate integration
- **Hero Section**: Compelling headline with call-to-action buttons and plug icon visualization
- **Stats Section**: Live project scrolling ticker showing active bids
- **Footer**: Multi-column footer with company info and links
- **Responsive Design**: Fully responsive layout using CSS Grid and Flexbox
- **Modern Typography**: Uses Inter font family for clean, professional appearance

## 🌐 Translation Feature

This website now supports **10+ languages** with automatic translation powered by Google Translate API!

### Supported Languages:
- English
- Hindi (हिंदी)
- Marathi (मराठी)
- Gujarati (ગુજરાતી)
- Tamil (தமிழ்)
- Telugu (తెలుగు)
- Kannada (ಕನ್ನಡ)
- Malayalam (മലയാളം)
- Bengali (বাংলা)
- Punjabi (ਪੰਜਾਬੀ)

### How to Use:
1. Click the language button in the header
2. Select your preferred language from the dropdown
3. The entire website will translate automatically!

### Translation Features:
- ✅ Real-time translation of entire website
- ✅ Smart caching (24-hour cache duration)
- ✅ Language preference saved in browser
- ✅ Mobile and desktop responsive
- ✅ Loading indicator during translation
- ✅ Keyboard accessible (ESC to close dropdown)

📖 **See detailed documentation**: 
- [Translation Guide](./TRANSLATION_GUIDE.md) - Complete technical guide
- [Quick Start](./QUICK_START_TRANSLATION.md) - Quick reference

## Color Scheme

- **Primary Green**: `#22c55e` - Main brand color
- **Light Green**: `#84cc16` - Secondary accent
- **Dark**: `#1a1a1a` - Text and dark elements
- **Light Background**: `#f5f5f0` - Page background

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The development server will start at `http://localhost:3000`

### Build for Production

```bash
npm run build
```

This creates an optimized production build in the `dist` folder.

### Preview Production Build

```bash
npm run preview
```

## Project Structure

```
website/
├── src/
│   ├── components/
│   │   ├── Header.jsx                 [Language Selector]
│   │   ├── Hero.jsx
│   │   ├── Stats.jsx
│   │   ├── About.jsx
│   │   ├── CoreSolutions.jsx
│   │   ├── HowItWorks.jsx
│   │   ├── Platform.jsx
│   │   ├── WhyZeroBills.jsx
│   │   ├── GovernmentScheme.jsx
│   │   ├── Testimonials.jsx
│   │   ├── FAQ.jsx
│   │   ├── Footer.jsx
│   │   └── TranslationLoader.jsx      [NEW]
│   ├── contexts/
│   │   └── LanguageContext.jsx        [NEW - Language State]
│   ├── utils/
│   │   └── translator.js              [NEW - Translation Logic]
│   ├── hooks/
│   │   └── useTranslation.js          [NEW - Translation Hooks]
│   ├── assets/
│   │   └── css/
│   │       ├── *.css
│   │       └── TranslationLoader.css  [NEW]
│   ├── App.jsx                        [Updated - Translation]
│   ├── main.jsx
│   └── index.css
├── index.html
├── vite.config.js
├── package.json
├── TRANSLATION_GUIDE.md               [NEW - Documentation]
└── QUICK_START_TRANSLATION.md         [NEW - Quick Guide]
```

## Technologies Used

- **React 18**: UI framework
- **Vite**: Fast build tool and dev server
- **Google Translate API**: Multi-language translation
- **CSS3**: Styling with Flexbox and Grid
- **Inter Font**: Professional typography
- **localStorage**: Translation caching and language preference

## Components

### Header
Navigation header with logo, menu, and action buttons

### Hero
Main landing section with headline, description, and call-to-action buttons

### Stats
Scrollable ticker showing live project bids

### Footer
Multi-section footer with links and company information

## Responsive Breakpoints

- Desktop: Full layout
- Tablet (≤1024px): Adjusted spacing
- Mobile (≤768px): Stacked layout with single column

## License

All rights reserved © 2024 ZeroBills
