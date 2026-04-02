# Public Assets

This directory contains static assets that are served directly by Vite.

## What Goes Here?

Files in this directory are:
- Served at the root path (`/`)
- **NOT processed** by Vite
- Copied to the build output as-is

## Common Files

- **`favicon.ico`** - Browser tab icon
- **`manifest.json`** - PWA manifest (already included)
- **`robots.txt`** - Search engine crawling rules (already included)
- **`logo.png`** - Brand logo
- **`images/`** - Static images (product photos, backgrounds, etc.)
- **`fonts/`** - Custom font files
- **`data/`** - JSON data files

## How to Reference These Files

### In HTML:
```html
<!-- From index.html -->
<link rel="icon" type="image/x-icon" href="/favicon.ico" />
<link rel="manifest" href="/manifest.json" />
```

### In TypeScript/React:
```typescript
// Reference with absolute path from root
const logoUrl = '/logo.png';
const dataUrl = '/data/products.json';

function Component() {
  return <img src="/logo.png" alt="Logo" />;
}
```

## When NOT to Use This Directory

For assets that should be processed by Vite (optimization, bundling), import them directly in your components instead:

```typescript
// ❌ DON'T use public/ for imported assets
const logo = '/images/logo.png';

// ✅ DO import them (goes in src/assets/)
import logo from '../assets/logo.png';
```

## Example Structure

```
public/
├── favicon.ico
├── logo.png
├── robots.txt
├── manifest.json
├── images/
│   ├── hero-banner.jpg
│   └── product-placeholder.png
├── fonts/
│   ├── custom-font.woff2
│   └── custom-font.woff
└── data/
    └── categories.json
```

## Adding a Favicon

1. Generate favicons at [favicon.io](https://favicon.io/)
2. Place `favicon.ico` in this directory
3. Update `index.html` to reference it:
   ```html
   <link rel="icon" type="image/x-icon" href="/favicon.ico" />
   ```

## Progressive Web App (PWA)

The `manifest.json` file enables PWA features. To fully enable PWA:

1. Update `manifest.json` with your app details
2. Add icons in multiple sizes (192x192, 512x512)
3. Install a service worker (e.g., using Vite PWA plugin)
