import { useState, useEffect, useCallback, useRef, useMemo, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { colors } from '../constants/colors';
import { useIndustryStore } from '../stores/industryStore';
import { useCartStore } from '../stores/cartStore';
import { industries } from '../data/industries';
import { getNBNPlansApi } from '../api/products';
import { searchAddressesApi, qualifyServiceApi } from '../api/nbn';
import type { Product } from '../types/products';
import type { CartItem } from '../types/cart';
import type { NBNServiceAvailability, NBNAddress } from '@shared/shared-types';

// ─── Equipment Options ────────────────────────────────────────────────────────

type EquipmentId = 'link' | 'linkplus' | 'byo';

function formatEquipmentPrice(price: number): string {
  if (price === 0) return 'Included ($0)';
  if (price > 0) return `+$${price}/mo`;
  return `−$${Math.abs(price)}/mo`;
}

const EQUIPMENT: Record<
  EquipmentId,
  {
    id: EquipmentId;
    name: string;
    device: string;
    icon: string;
    subtitle: string;
    price: number;
    recommended?: boolean;
    features: string[];
  }
> = {
  link: {
    id: 'link',
    name: 'Link',
    device: 'DrayTek Vigor 2135',
    icon: '📡',
    subtitle: 'Managed Business Router',
    price: 0,
    features: [
      'WiFi 6 dual-band router',
      'Remote monitoring & management',
      'Basic traffic prioritisation',
      'Business-hours email support',
    ],
  },
  linkplus: {
    id: 'linkplus',
    name: 'Link+',
    device: 'TP-Link DR3650V-4G',
    icon: '🛡️',
    subtitle: 'Managed Business Firewall',
    price: 20,
    recommended: true,
    features: [
      'Enterprise-grade firewall & threat protection',
      'Intrusion Detection & Prevention (IDPS)',
      'Site-to-site & remote access VPN',
      '4G/LTE failover for business continuity',
      'Application control & bandwidth management',
      'Web content filtering',
    ],
  },
  byo: {
    id: 'byo',
    name: 'BYO Device',
    device: 'Your own router',
    icon: '🔧',
    subtitle: 'Bring Your Own',
    price: -10,
    features: [
      'Use your existing compatible router',
      'Full control of your own network',
      'We provide connection credentials',
      'Self-managed configuration',
    ],
  },
};

// ─── Plan Categories ──────────────────────────────────────────────────────────

type CategoryId = 'business' | 'power' | 'light' | 'wireless' | 'fibre';

const CATEGORIES: { id: CategoryId; label: string; icon: string; subtitle: string }[] = [
  {
    id: 'business',
    label: 'Business',
    icon: '⚡',
    subtitle: 'Most popular speeds for offices of 4–20 people',
  },
  {
    id: 'power',
    label: 'Power',
    icon: '🚀',
    subtitle: 'High upload for cloud-first and media-heavy operations',
  },
  { id: 'light', label: 'Light', icon: '🏠', subtitle: 'Single office, home office, or light use' },
  {
    id: 'wireless',
    label: 'Wireless',
    icon: '📶',
    subtitle: 'Fixed wireless for regional and rural areas',
  },
  {
    id: 'fibre',
    label: 'Fibre',
    icon: '💎',
    subtitle: 'Dedicated fibre for enterprise-grade connectivity',
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Strip "Link: " or "Link+: " prefix for clean display name */
function displayName(name: string): string {
  return name.replace(/^Link\+?:\s*/i, '');
}

function planMatchesEquipment(plan: Product, equipment: EquipmentId): boolean {
  const n = plan.name.toLowerCase();
  if (n.includes('wireless') || n.includes('fibre')) return true; // not equipment-gated
  if (equipment === 'linkplus') return n.startsWith('link+:');
  return n.startsWith('link:') && !n.startsWith('link+:');
}

function planMatchesCategory(plan: Product, category: CategoryId): boolean {
  const n = plan.name.toLowerCase();
  const dl = plan.downloadSpeed ?? 0;

  if (category === 'wireless') return n.includes('wireless');
  if (category === 'fibre') return n.includes('fibre');

  if (n.includes('wireless') || n.includes('fibre')) return false;

  if (category === 'light') return dl < 100;
  if (category === 'business') return dl >= 100 && dl <= 500;
  if (category === 'power') return dl > 500;
  return false;
}

// ─── Address Autocomplete ─────────────────────────────────────────────────────

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  address: {
    house_number?: string;
    road?: string;
    suburb?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    postcode?: string;
    country_code?: string;
  };
}

interface SelectedAddress {
  line1: string;
  streetNumber: string;
  streetName: string;
  suburb: string;
  state: string;
  postcode: string;
  displayFull: string;
  lat: string;
  lon: string;
  /** Leaptel location ID — set when address is selected from Leaptel search results */
  locationId?: string;
}

const AU_STATE_ABBR: Record<string, string> = {
  'australian capital territory': 'ACT',
  'new south wales': 'NSW',
  'northern territory': 'NT',
  queensland: 'QLD',
  'south australia': 'SA',
  tasmania: 'TAS',
  victoria: 'VIC',
  'western australia': 'WA',
};

function parseNominatim(result: NominatimResult): SelectedAddress {
  const addr = result.address;
  // Prefer structured house_number; fall back to extracting from display_name
  // which Nominatim formats as "42, Main Street, ..." for address-level hits
  let houseNumber = addr.house_number || '';
  if (!houseNumber) {
    const firstToken = result.display_name.split(',')[0].trim();
    if (/^\d/.test(firstToken)) houseNumber = firstToken;
  }
  const streetName = addr.road || '';
  const line1 = [houseNumber, streetName].filter(Boolean).join(' ');
  const suburb = addr.suburb || addr.city || addr.town || addr.village || '';
  const rawState = (addr.state || '').toLowerCase();
  const state = AU_STATE_ABBR[rawState] || addr.state || '';
  const postcode = addr.postcode || '';
  return {
    line1,
    streetNumber: houseNumber,
    streetName,
    suburb,
    state,
    postcode,
    displayFull: result.display_name,
    lat: result.lat,
    lon: result.lon,
  };
}

/**
 * Parses the typed address query into unit, street number, and a Nominatim-ready query
 * (unit prefix removed so Nominatim can match the building).
 *
 * Handles:
 *   "7/14 Smith Street, Richmond VIC"   → unit=7, streetNumber=14, nominatimQuery="14 Smith Street, Richmond VIC"
 *   "Unit 7, 14 Smith St, Richmond"     → unit=7, streetNumber=14, nominatimQuery="14 Smith St, Richmond"
 *   "12A, President Road, Kellyville NSW 2155" → unit='', streetNumber=12A, nominatimQuery="12A, President Road..."
 *   "14 Smith Street, Richmond VIC"     → unit='', streetNumber=14, nominatimQuery="14 Smith Street, Richmond VIC"
 *   "Smith Street, Richmond VIC"        → unit='', streetNumber='', nominatimQuery="Smith Street, Richmond VIC"
 */
function parseTypedAddress(query: string): { unit: string; streetNumber: string; nominatimQuery: string } {
  const trimmed = query.trim();

  // "X/Y rest" — e.g. "7/14 Smith Street" → unit=7, rest="14 Smith Street"
  const slashMatch = trimmed.match(/^([^\s/,]+)\/(.+)/);
  if (slashMatch) {
    const rest = slashMatch[2].trim();
    const numMatch = rest.match(/^(\d+\w?)[,\s]+/);
    return { unit: slashMatch[1], streetNumber: numMatch ? numMatch[1] : '', nominatimQuery: rest };
  }

  // "Unit X, Y rest" — e.g. "Unit 7, 14 Smith Street"
  const wordUnitMatch = trimmed.match(/^(?:unit|flat|apt|apartment|suite)\s+([^\s,]+)[,\s]+(.*)/i);
  if (wordUnitMatch) {
    const rest = wordUnitMatch[2].trim();
    const numMatch = rest.match(/^(\d+\w?)[,\s]+/);
    return { unit: wordUnitMatch[1], streetNumber: numMatch ? numMatch[1] : '', nominatimQuery: rest };
  }

  // "12A, rest" or "14 rest" — leading house number (keep it in nominatimQuery for Nominatim matching)
  const numMatch = trimmed.match(/^(\d+\w?)[,\s]+(.+)/);
  if (numMatch) {
    return { unit: '', streetNumber: numMatch[1], nominatimQuery: trimmed };
  }

  return { unit: '', streetNumber: '', nominatimQuery: trimmed };
}


// Renders an OpenStreetMap iframe tile with attribution — used for both pre/post-check map.
function AddressMap({
  lat,
  lon,
  height,
  style,
}: {
  lat: number;
  lon: number;
  height: number;
  style?: CSSProperties;
}) {
  const d = 0.006;
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${lon - d},${lat - d},${lon + d},${lat + d}&layer=mapnik&marker=${lat},${lon}`;
  return (
    <div
      style={{
        borderRadius: '12px',
        overflow: 'hidden',
        border: `1px solid ${colors.sandDark}`,
        position: 'relative',
        ...style,
      }}
    >
      <iframe
        src={src}
        title="Address map"
        style={{ width: '100%', height: `${height}px`, border: 'none', display: 'block' }}
        loading="lazy"
      />
      <a
        href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`}
        target="_blank"
        rel="noopener noreferrer"
        style={{
          position: 'absolute',
          bottom: '6px',
          right: '8px',
          fontSize: '10px',
          color: colors.slate,
          background: 'rgba(255,255,255,0.85)',
          padding: '2px 6px',
          borderRadius: '4px',
          textDecoration: 'none',
        }}
      >
        © OpenStreetMap
      </a>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function NBNPage() {
  const { selectedIndustry } = useIndustryStore();
  const industry = industries[selectedIndustry];
  const { addItem, openCart } = useCartStore();

  // Refs for smooth scrolling
  const equipmentRef = useRef<HTMLElement>(null);
  const plansRef = useRef<HTMLElement>(null);

  // Plan data
  const [plans, setPlans] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Address autocomplete
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedAddress, setSelectedAddress] = useState<SelectedAddress | null>(null);
  // Phase 1: Nominatim suggestions (full addresses with state/postcode)
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  // Phase 2: Leaptel unit variants after a Nominatim address is selected
  const [leaptelSuggestions, setLeaptelSuggestions] = useState<NBNAddress[]>([]);
  const [leaptelLoading, setLeaptelLoading] = useState(false);
  const [showUnitDropdown, setShowUnitDropdown] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressChecking, setAddressChecking] = useState(false);
  const [checkingStep, setCheckingStep] = useState<string>('');
  const [addressChecked, setAddressChecked] = useState(false);
  const [qualifyResult, setQualifyResult] = useState<NBNServiceAvailability | null>(null);

  // Unit prefix parsed from the smart address field when a suggestion is selected
  const [addressUnit, setAddressUnit] = useState('');

  // Equipment & plan selection
  const [equipmentType, setEquipmentType] = useState<EquipmentId>('linkplus');
  const [activeCategory, setActiveCategory] = useState<CategoryId>('business');
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    getNBNPlansApi()
      .then((data) => {
        if (!cancelled) setPlans(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // After plans load, if the default category has no matching plans, jump to the first
  // category that does — prevents a blank grid when staging/prod data differs.
  useEffect(() => {
    if (plans.length === 0) return;
    const currentHasPlans = plans.some(
      (p) => planMatchesEquipment(p, equipmentType) && planMatchesCategory(p, activeCategory)
    );
    if (!currentHasPlans) {
      const firstMatch = CATEGORIES.find((cat) =>
        plans.some((p) => planMatchesEquipment(p, equipmentType) && planMatchesCategory(p, cat.id))
      );
      if (firstMatch) setActiveCategory(firstMatch.id);
    }
  }, [plans]); // intentionally only re-runs when plans load

  // Phase 1: Debounced Nominatim search — provides full AU address suggestions with
  // structured state/postcode so Leaptel qualification can proceed without manual parsing.
  useEffect(() => {
    // Skip search if user already selected an address (prevents re-showing dropdown
    // when searchQuery is updated to the formatted address string on selection)
    if (selectedAddress) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    // Strip unit prefix (e.g. "7/") so Nominatim can find the building
    const { nominatimQuery } = parseTypedAddress(searchQuery);
    if (nominatimQuery.trim().length < 5) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=au&q=${encodeURIComponent(nominatimQuery)}&limit=6`,
          { headers: { 'Accept-Language': 'en' } }
        );
        const data: NominatimResult[] = await res.json();
        // Prefer street-level results (have a road) over suburb/region hits
        const streetResults = data.filter((r) => r.address?.road);
        const results = streetResults.length > 0 ? streetResults : data.slice(0, 5);
        setSuggestions(results);
        setShowDropdown(results.length > 0);
      } catch {
        setSuggestions([]);
        setShowDropdown(false);
      } finally {
        setSearchLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, selectedAddress]);

  // Phase 2: After a Nominatim address is confirmed, search Leaptel for all unit variants
  // at that building so the user can pick their exact unit.
  const expandLeaptelUnits = async (parsed: SelectedAddress) => {
    if (!parsed.streetName) return;
    setLeaptelLoading(true);
    setLeaptelSuggestions([]);
    setShowUnitDropdown(false);
    try {
      const result = await searchAddressesApi({
        streetNumber: parsed.streetNumber,
        streetName: parsed.streetName,
        suburb: parsed.suburb,
        state: parsed.state,
        postcode: parsed.postcode,
      });
      if (result.results.length === 1) {
        // Exact single match — lock the locationId directly, no picker needed
        const addr = result.results[0];
        setSelectedAddress((prev) =>
          prev ? { ...prev, locationId: addr.id, displayFull: addr.address } : prev
        );
      } else if (result.results.length > 1) {
        setLeaptelSuggestions(result.results);
        setShowUnitDropdown(true);
      }
      // 0 results: keep selectedAddress without locationId — handleAddressCheck fallback handles it
    } catch {
      // network error — keep selectedAddress, fallback path will search Leaptel again on Check
    } finally {
      setLeaptelLoading(false);
    }
  };

  const handleSelectNominatim = (result: NominatimResult) => {
    const { unit: typedUnit, streetNumber: typedNum } = parseTypedAddress(searchQuery);
    const parsed = parseNominatim(result);
    // Nominatim often omits house_number for AU addresses — fill it in from what the user typed
    const streetNumber = parsed.streetNumber || typedNum;
    const merged: SelectedAddress = {
      ...parsed,
      streetNumber,
      line1: [streetNumber, parsed.streetName].filter(Boolean).join(' '),
    };
    setAddressUnit(typedUnit);
    setSelectedAddress(merged);
    const display = [
      typedUnit && `Unit ${typedUnit}`,
      streetNumber,
      parsed.streetName,
      parsed.suburb,
      parsed.state,
      parsed.postcode,
    ].filter(Boolean).join(', ');
    setSearchQuery(display);
    setShowDropdown(false);
    setAddressError(null);
    void expandLeaptelUnits(merged);
  };

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setAddressError(
        'Location is not supported by your browser. Please type your address instead.'
      );
      return;
    }
    setLocationLoading(true);
    setAddressError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${latitude}&lon=${longitude}`,
            { headers: { 'Accept-Language': 'en' } }
          );
          const data: NominatimResult = await res.json();
          if (data.address?.country_code !== 'au') {
            setAddressError(
              "Your location doesn't appear to be in Australia. Please type your address instead."
            );
            return;
          }
          const parsed = parseNominatim(data);
          setSelectedAddress(parsed);
          setAddressUnit('');
          const display = [parsed.line1, parsed.suburb, parsed.state, parsed.postcode]
            .filter(Boolean)
            .join(', ');
          setSearchQuery(display);
          setShowDropdown(false);
          setAddressError(null);
          void expandLeaptelUnits(parsed);
        } catch {
          setAddressError("Couldn't look up your location. Please type your address instead.");
        } finally {
          setLocationLoading(false);
        }
      },
      (err) => {
        setLocationLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setAddressError('Location access was denied. Please type your address instead.');
        } else {
          setAddressError("Couldn't get your location. Please type your address instead.");
        }
      },
      { timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleAddressCheck = async () => {
    if (!selectedAddress) {
      setAddressError('Please select your address from the list, or type more to see suggestions.');
      return;
    }
    // If no locationId and no suburb/state, we can't qualify
    if (!selectedAddress.locationId && (!selectedAddress.suburb || !selectedAddress.state || !selectedAddress.postcode)) {
      setAddressError(
        'Please make sure your address includes a suburb, state, and postcode. Try selecting a more specific result.'
      );
      return;
    }
    setAddressError(null);
    setAddressChecking(true);
    try {
      let locationId = selectedAddress.locationId;

      if (!locationId) {
        // Fallback path (geolocation): search Leaptel for the location ID first
        setCheckingStep('Searching the NBN address database…');
        const searchResult = await searchAddressesApi({
          unit: addressUnit || undefined,
          streetNumber: selectedAddress.streetNumber,
          streetName: selectedAddress.streetName,
          suburb: selectedAddress.suburb,
          state: selectedAddress.state,
          postcode: selectedAddress.postcode,
        });
        if (!searchResult.results.length) {
          setQualifyResult({
            available: false,
            locationId: '',
            address: '',
            serviceClass: '',
            techType: '',
            speedTiers: [],
            reasonDescription:
              'This address was not found in the NBN network database. This is common for remote or rural areas. Please contact us to explore Fixed Wireless or Satellite broadband options.',
          });
          setAddressChecked(true);
          return;
        }
        locationId = searchResult.results[0].id;
      }

      setCheckingStep('Checking service availability at your address…');
      const qualifyResponse = await qualifyServiceApi(locationId);
      setQualifyResult(qualifyResponse.serviceAvailability);
      setAddressChecked(true);
    } catch (err: unknown) {
      const raw = err instanceof Error ? err.message : '';
      const isApiError = /403|401|forbidden|access denied|blocked|500|502|503/i.test(raw);
      setAddressError(
        isApiError
          ? "We couldn't check NBN availability right now. Please try again shortly or contact us for assistance."
          : "We couldn't find that address. Please check the details and try again."
      );
    } finally {
      setAddressChecking(false);
      setCheckingStep('');
    }
  };

  const handleInputEnter = () => {
    if (suggestions.length > 0 && !selectedAddress) {
      handleSelectNominatim(suggestions[0]);
    } else if (!selectedAddress) {
      setAddressError(
        "We couldn't find that address — try adding suburb and state (e.g. 14 Smith Street, Richmond VIC)."
      );
    }
  };

  const handleAddToCart = useCallback(
    (plan: Product) => {
      const equip = EQUIPMENT[equipmentType];
      const cartId = `nbn-${plan.id}-${equipmentType}`;
      if (addedIds.has(cartId)) {
        openCart();
        return;
      }

      const effectivePrice = plan.price + (equipmentType === 'byo' ? -10 : 0);
      const item: Omit<CartItem, 'quantity'> = {
        id: cartId,
        type: 'NBN',
        name: displayName(plan.name),
        price: effectivePrice,
        metadata: {
          splynxTariffId: String(plan.id),
          speed: `${plan.downloadSpeed ?? '?'}/${plan.uploadSpeed ?? '?'} Mbps`,
          equipment: equip.name,
          ...(plan.description ? { description: plan.description } : {}),
        },
      };
      addItem(item);
      setAddedIds((prev) => new Set(prev).add(cartId));
      setTimeout(() => {
        setAddedIds((prev) => {
          const n = new Set(prev);
          n.delete(cartId);
          return n;
        });
      }, 1500);
    },
    [addItem, openCart, addedIds, equipmentType]
  );

  const filteredPlans = plans.filter(
    (p) => planMatchesEquipment(p, equipmentType) && planMatchesCategory(p, activeCategory)
  );

  // Compute Link+ premium range by matching Link / Link+ plan pairs on speed.
  // Uses flatMap so lp stays in scope after finding a match — avoids index misalignment
  // that would occur if filter() were applied to an intermediate array.
  const linkPlusPremiumLabel = useMemo(() => {
    const linkPlans = plans.filter((p) => {
      const n = p.name.toLowerCase();
      return n.startsWith('link:') && !n.startsWith('link+:');
    });
    const linkPlusPlans = plans.filter((p) => p.name.toLowerCase().startsWith('link+:'));
    const deltas = linkPlans.flatMap((lp) => {
      const match = linkPlusPlans.find(
        (lpp) => lpp.downloadSpeed === lp.downloadSpeed && lpp.uploadSpeed === lp.uploadSpeed
      );
      return match ? [Math.round(match.price - lp.price)] : [];
    });
    if (deltas.length === 0) return formatEquipmentPrice(EQUIPMENT.linkplus.price);
    const min = Math.min(...deltas);
    const max = Math.max(...deltas);
    return min === max ? `+$${min}/mo` : `+$${min}–$${max}/mo`;
  }, [plans]);

  const equip = EQUIPMENT[equipmentType];
  const activeCat = CATEGORIES.find((c) => c.id === activeCategory)!;
  // Typed street number / unit — used to enrich Nominatim suggestions that lack house_number
  const { unit: typedUnit, streetNumber: typedNum } = parseTypedAddress(searchQuery);
  const addressIncomplete =
    !!selectedAddress &&
    !selectedAddress.locationId &&
    (!selectedAddress.suburb || !selectedAddress.state || !selectedAddress.postcode);
  const checkButtonDisabled =
    addressChecking ||
    !selectedAddress ||
    addressIncomplete ||
    leaptelLoading ||        // phase 2 still searching for units
    showUnitDropdown;        // multiple units found — user must select one first

  return (
    <div style={{ fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes industryFadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        .nbn-hero-grid {
          display: grid;
          grid-template-columns: minmax(0,1fr) minmax(0,1fr);
          gap: 48px;
          align-items: flex-start;
        }
        .nbn-equipment-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        .nbn-plans-grid {
          display: grid;
          gap: 20px;
        }
        @media (max-width: 768px) {
          .nbn-hero-grid { grid-template-columns: 1fr; gap: 32px; }
          .nbn-equipment-grid { grid-template-columns: 1fr; gap: 16px; }
          .nbn-plans-grid { grid-template-columns: repeat(2, 1fr) !important; }
        }
        @media (max-width: 480px) {
          .nbn-plans-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>

      {/* ── 1. HERO + ADDRESS CHECK ─────────────────────────────────────── */}
      <section style={{ background: colors.sand, padding: '60px 24px 40px' }}>
        <div className="nbn-hero-grid" style={{ maxWidth: '1100px', margin: '0 auto' }}>
          {/* Left: headline + pitch */}
          <div>
            <span
              style={{
                display: 'inline-block',
                background: `${colors.ochre}15`,
                color: colors.ochre,
                fontSize: '12px',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                padding: '5px 14px',
                borderRadius: '100px',
                marginBottom: '20px',
              }}
            >
              📡 NBN Internet Plans
            </span>
            <h1
              style={{
                fontFamily: "'Fraunces', serif",
                fontSize: 'clamp(28px, 3.5vw, 48px)',
                fontWeight: 700,
                color: colors.charcoal,
                lineHeight: 1.15,
                marginBottom: '16px',
              }}
            >
              Fast, Reliable NBN for Australian Business
            </h1>
            <p
              key={selectedIndustry}
              style={{
                fontSize: '16px',
                color: colors.slate,
                lineHeight: 1.65,
                marginBottom: '28px',
                maxWidth: '420px',
                animation: 'industryFadeIn 0.3s ease',
              }}
            >
              {industry.nbnPitch}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
              {['🔒 No lock-in contracts', '🇦🇺 Local support', '⚡ Fast setup'].map((b) => (
                <span
                  key={b}
                  style={{
                    background: colors.white,
                    border: `1px solid ${colors.sandDark}`,
                    borderRadius: '8px',
                    padding: '7px 14px',
                    fontSize: '13px',
                    color: colors.charcoal,
                  }}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>

          {/* Right: address form */}
          <div
            style={{
              background: colors.white,
              borderRadius: '20px',
              padding: '32px',
              boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
              border: `1px solid ${colors.sandDark}`,
            }}
          >
            {addressChecking ? (
              /* ── Loading state ── */
              <div style={{ textAlign: 'center', padding: '32px 16px' }}>
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    margin: '0 auto 20px',
                    border: `4px solid ${colors.sandDark}`,
                    borderTopColor: colors.ochre,
                    borderRadius: '50%',
                    animation: 'spin 0.9s linear infinite',
                  }}
                />
                <p
                  style={{
                    fontWeight: 600,
                    color: colors.charcoal,
                    fontSize: '16px',
                    margin: '0 0 8px',
                  }}
                >
                  Checking availability…
                </p>
                <p style={{ fontSize: '14px', color: colors.slate, margin: 0 }}>{checkingStep}</p>
              </div>
            ) : addressChecked ? (
              /* ── Qualification result ── */
              <div>
                {selectedAddress && (
                  <AddressMap
                    lat={parseFloat(selectedAddress.lat)}
                    lon={parseFloat(selectedAddress.lon)}
                    height={160}
                    style={{ marginBottom: '16px' }}
                  />
                )}
                {qualifyResult?.available ? (
                  <div>
                    <div
                      style={{
                        background: `${colors.eucalyptus}10`,
                        border: `1px solid ${colors.eucalyptus}40`,
                        borderRadius: '12px',
                        padding: '18px 20px',
                        marginBottom: '14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                      }}
                    >
                      <span style={{ fontSize: '32px' }}>✅</span>
                      <div>
                        <p
                          style={{
                            fontWeight: 700,
                            color: colors.eucalyptus,
                            fontSize: '17px',
                            margin: 0,
                          }}
                        >
                          Great news — NBN is available!
                        </p>
                        <p
                          style={{
                            fontSize: '14px',
                            color: colors.slate,
                            margin: '4px 0 0',
                            lineHeight: 1.4,
                          }}
                        >
                          {selectedAddress?.locationId
                            ? selectedAddress.displayFull
                            : [addressUnit && `Unit ${addressUnit}`, selectedAddress?.line1]
                                .filter(Boolean)
                                .join(', ') +
                              (selectedAddress?.suburb ? `, ${selectedAddress.suburb}` : '') +
                              (selectedAddress?.state ? ` ${selectedAddress.state}` : '') +
                              (selectedAddress?.postcode ? ` ${selectedAddress.postcode}` : '')}
                        </p>
                        {qualifyResult.techType && (
                          <p
                            style={{
                              fontSize: '13px',
                              color: colors.eucalyptus,
                              margin: '4px 0 0',
                              fontWeight: 600,
                            }}
                          >
                            Technology: {qualifyResult.techType}
                          </p>
                        )}
                      </div>
                    </div>
                    {qualifyResult.speedTiers.filter((t) => t.available).length > 0 && (
                      <div style={{ marginBottom: '14px' }}>
                        <p
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: colors.slate,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            marginBottom: '8px',
                          }}
                        >
                          Available speed tiers
                        </p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {qualifyResult.speedTiers
                            .filter((t) => t.available)
                            .map((t) => (
                              <span
                                key={t.tier}
                                style={{
                                  background: `${colors.ochre}10`,
                                  border: `1px solid ${colors.ochre}40`,
                                  borderRadius: '6px',
                                  padding: '4px 10px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                  color: colors.charcoal,
                                }}
                              >
                                {t.downloadSpeed}/{t.uploadSpeed} Mbps
                              </span>
                            ))}
                        </div>
                      </div>
                    )}

                    {/* Plans available at this address — matched by Leaptel speed tiers */}
                    {(() => {
                      const availableSpeeds = new Set(
                        qualifyResult.speedTiers.filter((t) => t.available).map((t) => t.downloadSpeed)
                      );
                      const matchingPlans = plans.filter(
                        (p) =>
                          planMatchesEquipment(p, equipmentType) &&
                          (availableSpeeds.size === 0 || availableSpeeds.has(p.downloadSpeed ?? 0))
                      );
                      if (matchingPlans.length === 0) return null;
                      return (
                        <div>
                          <p
                            style={{
                              fontSize: '12px',
                              fontWeight: 600,
                              color: colors.slate,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                              marginBottom: '10px',
                            }}
                          >
                            Plans available at your address
                          </p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {matchingPlans.map((plan) => {
                              const cartId = `nbn-${plan.id}-${equipmentType}`;
                              const added = addedIds.has(cartId);
                              const effectivePrice =
                                plan.price + (equipmentType === 'byo' ? -10 : 0);
                              return (
                                <div
                                  key={plan.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    background: colors.sand,
                                    border: `1px solid ${colors.sandDark}`,
                                    borderRadius: '10px',
                                    padding: '10px 14px',
                                    gap: '12px',
                                  }}
                                >
                                  <div style={{ minWidth: 0 }}>
                                    <p
                                      style={{
                                        fontSize: '14px',
                                        fontWeight: 600,
                                        color: colors.charcoal,
                                        margin: 0,
                                        whiteSpace: 'nowrap',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                      }}
                                    >
                                      {displayName(plan.name)}
                                    </p>
                                    <p
                                      style={{
                                        fontSize: '12px',
                                        color: colors.slate,
                                        margin: '2px 0 0',
                                      }}
                                    >
                                      {plan.downloadSpeed}/{plan.uploadSpeed} Mbps
                                    </p>
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '10px',
                                      flexShrink: 0,
                                    }}
                                  >
                                    <span
                                      style={{
                                        fontSize: '15px',
                                        fontWeight: 700,
                                        color: colors.charcoal,
                                      }}
                                    >
                                      ${effectivePrice}/mo
                                    </span>
                                    <button
                                      onClick={() => handleAddToCart(plan)}
                                      style={{
                                        background: added ? colors.eucalyptus : colors.ochre,
                                        color: colors.white,
                                        border: 'none',
                                        borderRadius: '8px',
                                        padding: '8px 14px',
                                        fontSize: '13px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                        transition: 'background 0.2s',
                                      }}
                                    >
                                      {added ? '✓ Added' : 'Add to Cart'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div
                    style={{
                      background: '#FFF5F5',
                      border: '1px solid #FEB2B2',
                      borderRadius: '12px',
                      padding: '18px 20px',
                      marginBottom: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '14px',
                    }}
                  >
                    <span style={{ fontSize: '32px' }}>❌</span>
                    <div>
                      <p style={{ fontWeight: 700, color: '#C53030', fontSize: '17px', margin: 0 }}>
                        NBN not available at this address
                      </p>
                      <p
                        style={{
                          fontSize: '14px',
                          color: colors.slate,
                          margin: '4px 0 0',
                          lineHeight: 1.4,
                        }}
                      >
                        {qualifyResult?.reasonDescription ||
                          'This address is not currently serviceable via NBN. Please contact us to discuss alternatives.'}
                      </p>
                    </div>
                  </div>
                )}
                <button
                  onClick={() => {
                    setAddressChecked(false);
                    setSelectedAddress(null);
                    setSearchQuery('');
                    setSuggestions([]);
                    setLeaptelSuggestions([]);
                    setShowUnitDropdown(false);
                    setQualifyResult(null);
                    setAddressUnit('');
                  }}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${colors.sandDark}`,
                    borderRadius: '8px',
                    padding: '10px 18px',
                    fontSize: '14px',
                    color: colors.slate,
                    cursor: 'pointer',
                  }}
                >
                  Check a different address
                </button>
              </div>
            ) : (
              /* ── Single-field autocomplete ── */
              <div>
                <h3
                  style={{
                    fontFamily: "'Fraunces', serif",
                    fontSize: '20px',
                    fontWeight: 700,
                    color: colors.charcoal,
                    marginBottom: '6px',
                  }}
                >
                  Is NBN available at your address?
                </h3>
                <p
                  style={{
                    fontSize: '15px',
                    color: colors.slate,
                    marginBottom: '8px',
                    lineHeight: 1.55,
                  }}
                >
                  Type your street address and suburb to see all available NBN connections at that location.
                </p>
                <p
                  style={{
                    fontSize: '13px',
                    color: colors.slate,
                    opacity: 0.75,
                    marginBottom: '20px',
                  }}
                >
                  Example: 3 Smith Street, Richmond VIC 3121 &nbsp;·&nbsp; 7/14 First Ave, Macquarie Fields NSW
                </p>

                {addressError && (
                  <div
                    style={{
                      background: '#FFF5F5',
                      border: '1px solid #FEB2B2',
                      borderRadius: '8px',
                      padding: '12px 16px',
                      fontSize: '14px',
                      color: '#C53030',
                      marginBottom: '16px',
                    }}
                  >
                    {addressError}
                  </div>
                )}

                {/* Autocomplete search input */}
                <div style={{ position: 'relative', marginBottom: '16px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '8px',
                    }}
                  >
                    <label style={{ fontSize: '12px', fontWeight: 600, color: colors.charcoal }}>
                      Your Address
                    </label>
                    <button
                      onClick={handleUseLocation}
                      disabled={locationLoading}
                      style={{
                        background: 'transparent',
                        border: `1.5px solid ${colors.sandDark}`,
                        borderRadius: '8px',
                        padding: '5px 12px',
                        fontSize: '13px',
                        fontWeight: 600,
                        color: locationLoading ? colors.slate : colors.charcoal,
                        cursor: locationLoading ? 'not-allowed' : 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {locationLoading ? '⏳ Locating…' : '📍 Use my location'}
                    </button>
                  </div>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setSelectedAddress(null);
                        setLeaptelSuggestions([]);
                        setShowUnitDropdown(false);
                        setAddressError(null);
                      }}
                      placeholder="e.g. 7/14 Smith Street, Richmond VIC 3121"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleInputEnter();
                        }
                      }}
                      style={{
                        width: '100%',
                        background: colors.sand,
                        border: `2px solid ${selectedAddress ? colors.eucalyptus : colors.sandDark}`,
                        borderRadius: '10px',
                        padding: '14px 48px 14px 16px',
                        fontSize: '16px',
                        color: colors.charcoal,
                        boxSizing: 'border-box',
                        outline: 'none',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        right: '14px',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        fontSize: '18px',
                        color: colors.slate,
                        pointerEvents: 'none',
                      }}
                    >
                      {searchLoading ? '⏳' : selectedAddress ? '✓' : '🔍'}
                    </span>
                  </div>

                  {/* Unified dropdown — Phase 1: Nominatim list → Phase 2: loading → unit picker */}
                  {(showDropdown && suggestions.length > 0) || leaptelLoading || (showUnitDropdown && leaptelSuggestions.length > 0) ? (
                    <div
                      style={{
                        position: 'absolute',
                        top: 'calc(100% + 4px)',
                        left: 0,
                        right: 0,
                        background: colors.white,
                        border: `1px solid ${colors.sandDark}`,
                        borderRadius: '10px',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                        zIndex: 100,
                        overflow: 'hidden',
                        maxHeight: '320px',
                        overflowY: 'auto',
                      }}
                    >
                      {leaptelLoading ? (
                        /* ── Finding units spinner ── */
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            padding: '14px 16px',
                            fontSize: '13px',
                            color: colors.slate,
                          }}
                        >
                          <div
                            style={{
                              width: '16px',
                              height: '16px',
                              flexShrink: 0,
                              border: `2px solid ${colors.sandDark}`,
                              borderTopColor: colors.ochre,
                              borderRadius: '50%',
                              animation: 'spin 0.9s linear infinite',
                            }}
                          />
                          Finding all available units at this address…
                        </div>
                      ) : showUnitDropdown && leaptelSuggestions.length > 0 ? (
                        /* ── Unit picker ── */
                        <>
                          <div
                            style={{
                              padding: '10px 16px 8px',
                              borderBottom: `1px solid ${colors.sandDark}`,
                              fontSize: '12px',
                              fontWeight: 700,
                              color: colors.slate,
                              textTransform: 'uppercase',
                              letterSpacing: '0.05em',
                            }}
                          >
                            Multiple units found — select yours:
                          </div>
                          {leaptelSuggestions.map((unit, i) => (
                            <button
                              key={unit.id}
                              onClick={() => {
                                setSelectedAddress((prev) =>
                                  prev ? { ...prev, locationId: unit.id, displayFull: unit.address } : prev
                                );
                                setSearchQuery(unit.address);
                                setShowUnitDropdown(false);
                                setLeaptelSuggestions([]);
                                setAddressError(null);
                              }}
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                background: 'transparent',
                                border: 'none',
                                borderTop: i > 0 ? `1px solid ${colors.sandDark}` : 'none',
                                padding: '11px 16px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                fontSize: '13px',
                                color: colors.charcoal,
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = colors.sand)}
                              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                            >
                              <span style={{ fontSize: '14px', flexShrink: 0 }}>🏢</span>
                              <span style={{ fontWeight: 500 }}>{unit.address}</span>
                            </button>
                          ))}
                          <button
                            onClick={() => {
                              setShowUnitDropdown(false);
                              setLeaptelSuggestions([]);
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              background: `${colors.sand}80`,
                              border: 'none',
                              borderTop: `1px solid ${colors.sandDark}`,
                              padding: '10px 16px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              color: colors.slate,
                              fontSize: '13px',
                              fontStyle: 'italic',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = colors.sandDark)}
                            onMouseLeave={(e) => (e.currentTarget.style.background = `${colors.sand}80`)}
                          >
                            <span>🏠</span>
                            <span>No unit — use the whole building address</span>
                          </button>
                        </>
                      ) : (
                        /* ── Nominatim address suggestions ── */
                        <>
                          {suggestions.map((result, i) => {
                            const parsed = parseNominatim(result);
                            const streetNum = parsed.streetNumber || typedNum;
                            const label = [
                              typedUnit && `Unit ${typedUnit}`,
                              streetNum,
                              parsed.streetName,
                              parsed.suburb,
                              parsed.state,
                              parsed.postcode,
                            ].filter(Boolean).join(', ') || result.display_name;
                            return (
                              <button
                                key={result.place_id}
                                onClick={() => handleSelectNominatim(result)}
                                style={{
                                  width: '100%',
                                  textAlign: 'left',
                                  background: 'transparent',
                                  border: 'none',
                                  borderTop: i > 0 ? `1px solid ${colors.sandDark}` : 'none',
                                  padding: '11px 16px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '10px',
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = colors.sand)}
                                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                              >
                                <span style={{ fontSize: '14px', flexShrink: 0 }}>📍</span>
                                <span
                                  style={{
                                    fontSize: '13px',
                                    fontWeight: 500,
                                    color: colors.charcoal,
                                    whiteSpace: 'nowrap',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                  }}
                                >
                                  {label}
                                </span>
                              </button>
                            );
                          })}
                          <button
                            onClick={() => {
                              setShowDropdown(false);
                              setAddressError(
                                "Can't find your address? Try adding suburb and state (e.g. 14 Smith Street, Richmond VIC) — or contact our team for help."
                              );
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              background: `${colors.sand}80`,
                              border: 'none',
                              borderTop: `1px solid ${colors.sandDark}`,
                              padding: '10px 16px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              color: colors.slate,
                              fontSize: '13px',
                              fontStyle: 'italic',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = colors.sandDark)}
                            onMouseLeave={(e) => (e.currentTarget.style.background = `${colors.sand}80`)}
                          >
                            <span>🔍</span>
                            <span>I can't find my address</span>
                          </button>
                        </>
                      )}
                    </div>
                  ) : null}
                </div>

                {/* Selected address confirmation chip + map */}
                {selectedAddress && (
                  <div style={{ marginBottom: '20px' }}>
                    <AddressMap
                      lat={parseFloat(selectedAddress.lat)}
                      lon={parseFloat(selectedAddress.lon)}
                      height={180}
                      style={{ marginBottom: '10px' }}
                    />
                    <div
                      style={{
                        background: addressIncomplete
                          ? `${colors.ochre}08`
                          : `${colors.eucalyptus}08`,
                        border: `1px solid ${addressIncomplete ? colors.ochre : colors.eucalyptus}30`,
                        borderRadius: '10px',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                      }}
                    >
                      <span style={{ fontSize: '18px' }}>{addressIncomplete ? '⚠️' : '📍'}</span>
                      <div>
                        <p
                          style={{
                            fontSize: '14px',
                            fontWeight: 600,
                            color: colors.charcoal,
                            margin: 0,
                          }}
                        >
                          {selectedAddress.locationId
                            ? selectedAddress.displayFull
                            : [
                                addressUnit && `Unit ${addressUnit}`,
                                selectedAddress.line1,
                                selectedAddress.suburb,
                              ]
                                .filter(Boolean)
                                .join(', ') +
                              (selectedAddress.state ? ` ${selectedAddress.state}` : '') +
                              (selectedAddress.postcode ? ` ${selectedAddress.postcode}` : '')}
                        </p>
                        <p
                          style={{
                            fontSize: '12px',
                            color: addressIncomplete ? colors.ochre : colors.eucalyptus,
                            margin: '2px 0 0',
                            fontWeight: 600,
                          }}
                        >
                          {addressIncomplete
                            ? 'Missing suburb, state, or postcode — try a more specific address'
                            : '✓ Address confirmed'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleAddressCheck}
                  disabled={checkButtonDisabled}
                  style={{
                    width: '100%',
                    background: colors.ochre,
                    color: colors.white,
                    border: 'none',
                    borderRadius: '10px',
                    padding: '16px 24px',
                    fontSize: '16px',
                    fontWeight: 600,
                    cursor: checkButtonDisabled ? 'not-allowed' : 'pointer',
                    opacity: checkButtonDisabled ? 0.55 : 1,
                    transition: 'opacity 0.2s',
                  }}
                >
                  {addressChecking
                    ? '⏳ Checking availability…'
                    : leaptelLoading
                      ? '⏳ Finding units…'
                      : showUnitDropdown
                        ? 'Select your unit above →'
                        : 'Check Availability →'}
                </button>

                {!selectedAddress && (
                  <p
                    style={{
                      fontSize: '13px',
                      color: colors.slate,
                      textAlign: 'center',
                      marginTop: '12px',
                    }}
                  >
                    {searchQuery.length < 4
                      ? 'Start typing your address — then select or press Enter'
                      : searchLoading
                        ? 'Searching…'
                        : suggestions.length > 0
                          ? 'Select an address above, or press Enter to confirm the top result'
                          : 'No results — try adding a suburb or postcode'}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── 2. CHOOSE EQUIPMENT ─────────────────────────────────────────── */}
      <section
        ref={equipmentRef as React.RefObject<HTMLElement>}
        style={{ background: colors.white, padding: '56px 24px' }}
      >
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: '28px',
              fontWeight: 700,
              color: colors.charcoal,
              marginBottom: '6px',
            }}
          >
            Choose your equipment
          </h2>
          <p style={{ fontSize: '15px', color: colors.slate, marginBottom: '28px' }}>
            Select how you'd like to connect — this determines your router and security level.
          </p>

          <div className="nbn-equipment-grid">
            {Object.values(EQUIPMENT).map((eq) => {
              const isSelected = equipmentType === eq.id;
              return (
                <button
                  key={eq.id}
                  onClick={() => setEquipmentType(eq.id)}
                  style={{
                    position: 'relative',
                    textAlign: 'left',
                    cursor: 'pointer',
                    background: isSelected ? `${colors.ochre}10` : colors.sand,
                    border: `2px solid ${isSelected ? colors.ochre : 'transparent'}`,
                    borderRadius: '16px',
                    padding: '24px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {eq.recommended && (
                    <span
                      style={{
                        position: 'absolute',
                        top: '-11px',
                        right: '16px',
                        background: colors.ochre,
                        color: colors.white,
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '4px 12px',
                        borderRadius: '100px',
                        letterSpacing: '0.03em',
                      }}
                    >
                      Recommended
                    </span>
                  )}
                  <div style={{ fontSize: '32px', marginBottom: '12px' }}>{eq.icon}</div>
                  <div
                    style={{
                      fontSize: '17px',
                      fontWeight: 700,
                      color: colors.charcoal,
                      marginBottom: '2px',
                    }}
                  >
                    {eq.name}
                  </div>
                  <div style={{ fontSize: '13px', color: colors.slate, marginBottom: '2px' }}>
                    {eq.subtitle}
                  </div>
                  <div style={{ fontSize: '11px', color: colors.slate, marginBottom: '14px' }}>
                    {eq.device}
                  </div>

                  {/* Feature list */}
                  <div
                    style={{
                      background: colors.white,
                      border: `1px solid ${colors.sandDark}`,
                      borderRadius: '8px',
                      padding: '10px 12px',
                      marginBottom: '14px',
                    }}
                  >
                    <p
                      style={{
                        fontSize: '10px',
                        fontWeight: 600,
                        color: colors.slate,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        marginBottom: '8px',
                      }}
                    >
                      Features
                    </p>
                    <ul
                      style={{
                        listStyle: 'none',
                        padding: 0,
                        margin: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '5px',
                      }}
                    >
                      {eq.features.slice(0, 4).map((f) => (
                        <li
                          key={f}
                          style={{
                            fontSize: '12px',
                            color: colors.charcoal,
                            display: 'flex',
                            gap: '6px',
                            alignItems: 'flex-start',
                          }}
                        >
                          <span style={{ color: colors.eucalyptus, flexShrink: 0 }}>✓</span>
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div style={{ fontSize: '14px', fontWeight: 700, color: colors.ochre }}>
                    {eq.id === 'linkplus' ? linkPlusPremiumLabel : formatEquipmentPrice(eq.price)}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Scroll to plans CTA */}
          <div style={{ textAlign: 'center', marginTop: '28px' }}>
            <button
              onClick={() =>
                plansRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600,
                color: colors.ochre,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              See plans with {equip.name} ↓
            </button>
          </div>
        </div>
      </section>

      {/* ── 3. PLAN CATEGORIES + CARDS ─────────────────────────────────── */}
      <section
        ref={plansRef as React.RefObject<HTMLElement>}
        style={{ background: colors.sand, padding: '56px 24px 80px' }}
      >
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          {/* Category tab bar */}
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '32px' }}>
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  style={{
                    background: isActive ? colors.charcoal : colors.white,
                    color: isActive ? colors.white : colors.charcoal,
                    border: 'none',
                    borderRadius: '100px',
                    padding: '10px 22px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '7px',
                    transition: 'all 0.2s ease',
                    boxShadow: isActive ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                  }}
                >
                  {cat.icon} {cat.label}
                </button>
              );
            })}
          </div>

          {/* Category description */}
          <div style={{ marginBottom: '28px' }}>
            <h2
              style={{
                fontFamily: "'Fraunces', serif",
                fontSize: '24px',
                fontWeight: 700,
                color: colors.charcoal,
                marginBottom: '6px',
              }}
            >
              {activeCat.icon} {activeCat.label} Plans
              {activeCategory !== 'wireless' && activeCategory !== 'fibre' && (
                <span
                  style={{
                    fontSize: '14px',
                    fontWeight: 400,
                    color: colors.slate,
                    marginLeft: '12px',
                    fontFamily: "'DM Sans', sans-serif",
                  }}
                >
                  with {equip.name}
                </span>
              )}
            </h2>
            <p style={{ fontSize: '14px', color: colors.slate }}>{activeCat.subtitle}</p>
          </div>

          {/* Plans grid */}
          {loading && (
            <div
              style={{
                textAlign: 'center',
                padding: '60px 0',
                color: colors.slate,
                fontSize: '15px',
              }}
            >
              Loading plans…
            </div>
          )}

          {error && !loading && (
            <div
              style={{
                textAlign: 'center',
                padding: '40px',
                background: '#FFF5F5',
                border: '1px solid #FEB2B2',
                borderRadius: '12px',
              }}
            >
              <p style={{ color: '#C53030', marginBottom: '14px' }}>{error}</p>
              <button
                onClick={() => window.location.reload()}
                style={{
                  background: colors.ochre,
                  color: colors.white,
                  border: 'none',
                  borderRadius: '8px',
                  padding: '9px 22px',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && filteredPlans.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 0', color: colors.slate }}>
              <p style={{ marginBottom: '8px' }}>No plans in this category right now.</p>
              <p style={{ fontSize: '13px' }}>
                Try a different category or{' '}
                <Link to="/contact" style={{ color: colors.ochre, fontWeight: 600 }}>
                  contact us
                </Link>
                .
              </p>
            </div>
          )}

          {!loading && !error && filteredPlans.length > 0 && (
            <div
              className="nbn-plans-grid"
              style={{
                gridTemplateColumns: `repeat(${Math.min(filteredPlans.length, 4)}, 1fr)`,
              }}
            >
              {filteredPlans.map((plan) => {
                const cartId = `nbn-${plan.id}-${equipmentType}`;
                const isAdded = addedIds.has(cartId);
                const dName = displayName(plan.name);
                const dl = plan.downloadSpeed;
                const ul = plan.uploadSpeed;
                const effectivePrice = plan.price + (equipmentType === 'byo' ? -10 : 0);
                const isLinkPlusPlan = plan.name.toLowerCase().startsWith('link+:');

                return (
                  <div
                    key={`${plan.id}-${equipmentType}`}
                    style={{
                      position: 'relative',
                      background: colors.white,
                      borderRadius: '20px',
                      padding: '28px 24px',
                      boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0',
                    }}
                  >
                    {/* Plan name */}
                    <h3
                      style={{
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: '18px',
                        fontWeight: 700,
                        color: colors.charcoal,
                        marginBottom: '12px',
                      }}
                    >
                      {dName}
                    </h3>

                    {/* Speed — large Fraunces display */}
                    {dl != null && ul != null && (
                      <div style={{ marginBottom: '16px' }}>
                        <div
                          style={{
                            fontFamily: "'Fraunces', serif",
                            fontSize: '44px',
                            fontWeight: 700,
                            color: colors.ochre,
                            lineHeight: 1,
                          }}
                        >
                          {dl}/{ul}
                        </div>
                        <div style={{ fontSize: '12px', color: colors.slate, marginTop: '4px' }}>
                          Mbps down/up
                        </div>
                      </div>
                    )}

                    {/* Price */}
                    <div style={{ marginBottom: '6px' }}>
                      <span
                        style={{
                          fontFamily: "'Fraunces', serif",
                          fontSize: '30px',
                          fontWeight: 700,
                          color: colors.charcoal,
                        }}
                      >
                        ${effectivePrice}
                      </span>
                      <span style={{ fontSize: '14px', color: colors.slate }}>/mo</span>
                    </div>
                    <div style={{ fontSize: '12px', color: colors.slate, marginBottom: '16px' }}>
                      with {equip.name}
                    </div>

                    {/* Link+ firewall features callout */}
                    {isLinkPlusPlan && (
                      <div
                        style={{
                          background: colors.sand,
                          border: `1px solid ${colors.sandDark}`,
                          borderRadius: '8px',
                          padding: '10px 12px',
                          marginBottom: '14px',
                        }}
                      >
                        <p
                          style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            color: colors.charcoal,
                            textTransform: 'uppercase',
                            letterSpacing: '0.05em',
                            marginBottom: '6px',
                          }}
                        >
                          🔒 Link+ Features Included
                        </p>
                        <div
                          style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' }}
                        >
                          {[
                            'Firewall & IDPS',
                            '4G/LTE failover',
                            'Site-to-site VPN',
                            'Web filtering',
                          ].map((f) => (
                            <div
                              key={f}
                              style={{
                                fontSize: '11px',
                                color: colors.charcoal,
                                display: 'flex',
                                gap: '5px',
                                alignItems: 'center',
                              }}
                            >
                              <span style={{ color: colors.eucalyptus }}>✓</span>
                              {f}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Description */}
                    {plan.description && (
                      <p
                        style={{
                          fontSize: '12px',
                          color: colors.slate,
                          lineHeight: 1.5,
                          marginBottom: '16px',
                          flex: 1,
                        }}
                      >
                        {plan.description}
                      </p>
                    )}

                    {/* CTA */}
                    <button
                      onClick={() => handleAddToCart(plan)}
                      style={{
                        marginTop: 'auto',
                        width: '100%',
                        background: isAdded ? colors.eucalyptus : colors.ochre,
                        color: colors.white,
                        border: 'none',
                        borderRadius: '10px',
                        padding: '13px',
                        fontSize: '14px',
                        fontWeight: 600,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                    >
                      {isAdded ? '✓ Added to Cart' : 'Select Plan'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── 4. BOTTOM CTA ──────────────────────────────────────────────── */}
      <section
        style={{
          background: colors.white,
          padding: '56px 24px',
          textAlign: 'center',
          borderTop: `1px solid ${colors.sandDark}`,
        }}
      >
        <div style={{ maxWidth: '560px', margin: '0 auto' }}>
          <h2
            style={{
              fontFamily: "'Fraunces', serif",
              fontSize: '26px',
              fontWeight: 700,
              color: colors.charcoal,
              marginBottom: '10px',
            }}
          >
            Need help choosing?
          </h2>
          <p
            style={{ fontSize: '15px', color: colors.slate, marginBottom: '24px', lineHeight: 1.6 }}
          >
            Our team will help you find the right speed tier and equipment for your office.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/contact"
              style={{
                background: colors.ochre,
                color: colors.white,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '15px',
                fontWeight: 600,
                padding: '12px 28px',
                borderRadius: '8px',
                textDecoration: 'none',
              }}
            >
              Talk to Us
            </Link>
            <Link
              to="/bundles"
              style={{
                background: 'transparent',
                color: colors.charcoal,
                fontFamily: "'DM Sans', sans-serif",
                fontSize: '15px',
                fontWeight: 500,
                padding: '12px 28px',
                borderRadius: '8px',
                border: `1.5px solid ${colors.sandDark}`,
                textDecoration: 'none',
              }}
            >
              View Bundles
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
