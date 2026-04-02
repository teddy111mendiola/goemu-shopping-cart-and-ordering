# QA Checklist — Product Pages & Plan Selection

**Task:** 4.4 Product Pages & Plan Selection
**Branch:** `feature/86d1x87b9_Product-Pages-&-Plan-Selection`
**Date:** February 25, 2026
**Depends on:** Backend running on port 3002, Splynx reachable

---

## Pre-flight

```bash
npm run dev:all        # starts backend (3002) + frontend (3000) + Prisma Studio
```

Confirm no console errors on startup before testing.

---

## 1. Backend — Splynx Tariff Fixes

### 1.1 Speed normalisation (kbps → Mbps)
- [ ] `GET http://localhost:3002/api/products?productType=NBN`
- [ ] Response `downloadSpeed` and `uploadSpeed` values should be in Mbps (e.g. `100`, `40`) — not kbps (e.g. `100000`)
- [ ] Verify plan cards in the frontend show readable speeds like **100/40 Mbps** (not **100000/40000**)

### 1.2 `available_for_services` field
- [ ] Products endpoint returns plans (non-empty array) for all four types:
  - `?productType=NBN`
  - `?productType=MOBILE`
  - `?productType=CLOUDTALK`
  - `?productType=IT_SERVICES`
- [ ] If any endpoint returns an empty array when plans exist in Splynx, check the availability field fallback logic

---

## 2. NBN Page — `/nbn`

### 2.1 Page load
- [ ] Page loads without JS errors
- [ ] Industry-personalised headline updates when a different industry is selected in the top bar
- [ ] Loading spinner shown while fetching plans
- [ ] Error state shown if backend is unreachable (with Retry button that re-fetches)

### 2.2 Address availability check

#### Typing
- [ ] Typing fewer than 4 characters → no suggestions, no search request fired
- [ ] Typing 4+ characters → Nominatim search fires after ~400ms debounce
- [ ] Suggestions dropdown appears with up to 6 AU addresses
- [ ] Each suggestion shows: street + suburb + state + postcode (first line), full display name (second line, truncated)
- [ ] Hovering a suggestion highlights it

#### Selecting an address
- [ ] Clicking a suggestion: search field updates, dropdown closes, address confirmed chip appears, map shows
- [ ] Chip shows green `📍` + **"✓ Address confirmed"** for a complete address (has suburb + state + postcode)
- [ ] Chip shows amber `⚠️` + warning text for an incomplete result (missing suburb or state or postcode)
- [ ] OpenStreetMap iframe renders with a red pin at the correct location
- [ ] "© OpenStreetMap" attribution link in bottom-right of map (opens OSM in new tab)

#### Enter key
- [ ] With suggestions visible and no address selected: Enter selects the top suggestion and shows the map — does **not** trigger Check Availability automatically
- [ ] With no suggestions and no address: Enter shows error message "We couldn't find that address…"

#### Use My Location
- [ ] Clicking "📍 Use my location" triggers browser permission prompt
- [ ] On allow: field populates with reverse-geocoded address, map appears
- [ ] On deny: error banner "Location access was denied…"
- [ ] Non-AU location: error "Your location doesn't appear to be in Australia…"
- [ ] Button shows "⏳ Locating…" during geolocation; reverts after

#### Check Availability button
- [ ] Button is **disabled** (greyed, `not-allowed` cursor) when no address is selected
- [ ] Button is **disabled** when selected address is missing suburb, state, or postcode
- [ ] Clicking disabled button does nothing
- [ ] With a valid complete address: button is enabled (full opacity, pointer cursor)
- [ ] Clicking: button shows "⏳ Checking availability…" for ~1.5s
- [ ] After check: ✅ success banner ("Great news — NBN is available!") + address summary + OSM map
- [ ] "Check a different address" button resets the form (clears address, query, suggestions)

#### Error banner
- [ ] Error banner (red background) displays above input for validation messages
- [ ] Error clears when user starts typing a new address

### 2.3 Equipment selector (Section 2)
- [ ] Smooth scroll to equipment section after successful address check
- [ ] Three cards: **Link** (DrayTek Vigor 2135, Included $0), **Link+** (TP-Link DR3650V-4G, Recommended badge), **BYO** (−$10/mo)
- [ ] Link+ shows dynamic premium label computed from live plan data (e.g. "+$20/mo" or a range)
- [ ] Selecting an equipment card highlights it with ochre border
- [ ] Feature list shows up to 4 features per card
- [ ] "See plans with [equipment] ↓" button scrolls to plans section

### 2.4 Plan categories (Section 3)
- [ ] Five category tabs: Business ⚡, Power 🚀, Light 🏠, Wireless 📶, Fibre 💎
- [ ] Active tab shows charcoal background + white text
- [ ] Category description and subtitle update when tab changes
- [ ] Wireless/Fibre tabs do NOT show "with Link" subtitle (they're not equipment-gated)
- [ ] Switching equipment type changes which plans are shown (Link vs Link+ name prefix)
- [ ] BYO shows same plans as Link but with −$10 effective price

### 2.5 Plan cards
- [ ] Speed shown in large Fraunces font (e.g. **100/40** Mbps)
- [ ] Price shows effective price (BYO = plan price − $10)
- [ ] Link+ plans show the "🔒 Link+ Features Included" callout chip
- [ ] "No plans in this category right now" empty state shown when no plans match
- [ ] **Select Plan** button turns green **✓ Added to Cart** for 1.5s after click
- [ ] Clicking **✓ Added to Cart** opens the cart drawer
- [ ] Cart item has correct name, price, speed metadata, equipment name

---

## 3. Mobile Page — `/mobile`

- [ ] Page loads and fetches live MOBILE tariffs from Splynx
- [ ] Plan cards display: name, price, relevant metadata
- [ ] "Add to Cart" adds item with `type: 'MOBILE'`
- [ ] Industry-personalised hero
- [ ] Loading / empty / error states

---

## 4. CloudTalk Page — `/cloudtalk`

- [ ] Page loads and fetches live CLOUDTALK tariffs from Splynx
- [ ] Plan cards display: name, price, relevant metadata
- [ ] "Add to Cart" adds item with `type: 'CLOUDTALK'`
- [ ] Industry-personalised hero
- [ ] Loading / empty / error states

---

## 5. IT Services Page — `/it`

- [ ] Page loads and fetches live IT_SERVICES tariffs from Splynx
- [ ] Service cards display: name, price, description
- [ ] "Add to Cart" adds item with `type: 'IT_SERVICES'`
- [ ] Industry-personalised hero
- [ ] Loading / empty / error states

---

## 6. Bundles Page — `/bundles`

- [ ] Page loads and fetches all product types
- [ ] Pre-configured bundles show: included plans, individual prices, bundle total, savings amount
- [ ] Bundle pricing is **dynamic** (derived from live Splynx data, not hardcoded)
- [ ] "Add Bundle to Cart" adds all bundle items simultaneously
- [ ] Industry-personalised hero

---

## 7. Homepage — `/`

- [ ] Service cards no longer have "Add to Cart" / price buttons
- [ ] Each service card now shows a plain text link: "View Internet Plans →", "View Mobile Plans →", etc.
- [ ] Links navigate to the correct product pages (`/nbn`, `/mobile`, `/cloudtalk`, `/it`)

---

## 8. Cart Integration (all pages)

- [ ] Adding a plan from any product page increments the cart badge in the navigation
- [ ] Cart banner slides up at the bottom when items are in the cart
- [ ] Opening the cart drawer shows the correct item name, product type badge, price, and metadata
- [ ] GST (10%) breakdown displayed correctly in drawer footer
- [ ] Removing an item from the drawer clears it from the store
- [ ] Cart persists across page navigation and browser refresh (localStorage)

---

## 9. Cross-cutting

- [ ] Industry selector at the top — changing industry updates hero headlines on all product pages
- [ ] All product page routes are publicly accessible (no login required)
- [ ] Navigation "NBN", "Mobile", "CloudTalk" links navigate correctly
- [ ] IT Services dropdown in nav links to `/it`
- [ ] Browser back/forward navigation works between product pages
- [ ] No TypeScript errors in browser console

---

## Known Limitations (out of scope for this task)

- Full NBN address qualification via Leaptel API → **deferred to Task 5.3**. The "Check Availability" result is simulated (always shows "available"). Real technology type and speed tier confirmation happens at checkout.
- Mobile responsiveness (medium/small screens) — basic layout only; full mobile polish is a separate pass.

---

**Last Updated:** February 25, 2026
