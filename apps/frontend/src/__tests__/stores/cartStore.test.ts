/**
 * Unit tests — cartStore (Zustand + persist)
 *
 * Covers:
 *  - initial state
 *  - addItem: new item, duplicate increments quantity
 *  - removeItem: removes by id, ignores missing id
 *  - updateQuantity: sets quantity, removes when <= 0
 *  - clearCart: empties items
 *  - getTotal: sum of price × quantity
 *  - getItemCount: sum of all quantities
 *  - openCart / closeCart
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { act } from 'react';
import { useCartStore } from '../../stores/cartStore';

// ── Fixtures ─────────────────────────────────────────────────────────────────

const item1 = { id: 'plan-nbn-1', name: 'NBN 100/20', price: 89.95, type: 'NBN' as const, description: 'Fast broadband' };
const item2 = { id: 'plan-mobile-1', name: 'Mobile SIM', price: 30.00, type: 'MOBILE' as const, description: 'SIM plan' };

// ── Helpers ───────────────────────────────────────────────────────────────────

function resetCart() {
  useCartStore.setState({ items: [], isOpen: false });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('cartStore — initial state', () => {
  it('starts with empty items and closed drawer', () => {
    resetCart();
    const { items, isOpen } = useCartStore.getState();
    expect(items).toEqual([]);
    expect(isOpen).toBe(false);
  });
});

describe('cartStore — addItem', () => {
  beforeEach(resetCart);

  it('adds a new item with quantity 1', () => {
    act(() => { useCartStore.getState().addItem(item1); });
    const { items } = useCartStore.getState();
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('plan-nbn-1');
    expect(items[0].quantity).toBe(1);
  });

  it('increments quantity when same item added again', () => {
    act(() => {
      useCartStore.getState().addItem(item1);
      useCartStore.getState().addItem(item1);
    });
    const { items } = useCartStore.getState();
    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(2);
  });

  it('adds different items as separate entries', () => {
    act(() => {
      useCartStore.getState().addItem(item1);
      useCartStore.getState().addItem(item2);
    });
    expect(useCartStore.getState().items).toHaveLength(2);
  });

  it('preserves all item fields', () => {
    act(() => { useCartStore.getState().addItem(item1); });
    const added = useCartStore.getState().items[0];
    expect(added.name).toBe('NBN 100/20');
    expect(added.price).toBe(89.95);
  });
});

describe('cartStore — removeItem', () => {
  beforeEach(() => {
    resetCart();
    act(() => {
      useCartStore.getState().addItem(item1);
      useCartStore.getState().addItem(item2);
    });
  });

  it('removes the item with matching id', () => {
    act(() => { useCartStore.getState().removeItem('plan-nbn-1'); });
    const { items } = useCartStore.getState();
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe('plan-mobile-1');
  });

  it('does nothing for a non-existent id', () => {
    act(() => { useCartStore.getState().removeItem('nonexistent'); });
    expect(useCartStore.getState().items).toHaveLength(2);
  });
});

describe('cartStore — updateQuantity', () => {
  beforeEach(() => {
    resetCart();
    act(() => { useCartStore.getState().addItem(item1); });
  });

  it('updates quantity to specified value', () => {
    act(() => { useCartStore.getState().updateQuantity('plan-nbn-1', 3); });
    expect(useCartStore.getState().items[0].quantity).toBe(3);
  });

  it('removes item when quantity set to 0', () => {
    act(() => { useCartStore.getState().updateQuantity('plan-nbn-1', 0); });
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('removes item when quantity set to negative', () => {
    act(() => { useCartStore.getState().updateQuantity('plan-nbn-1', -1); });
    expect(useCartStore.getState().items).toHaveLength(0);
  });

  it('does nothing for non-existent id', () => {
    act(() => { useCartStore.getState().updateQuantity('no-such-id', 5); });
    expect(useCartStore.getState().items).toHaveLength(1);
    expect(useCartStore.getState().items[0].quantity).toBe(1);
  });
});

describe('cartStore — clearCart', () => {
  it('empties all items', () => {
    act(() => {
      useCartStore.getState().addItem(item1);
      useCartStore.getState().addItem(item2);
      useCartStore.getState().clearCart();
    });
    expect(useCartStore.getState().items).toHaveLength(0);
  });
});

describe('cartStore — getTotal', () => {
  beforeEach(resetCart);

  it('returns 0 for empty cart', () => {
    expect(useCartStore.getState().getTotal()).toBe(0);
  });

  it('returns price for single item qty 1', () => {
    act(() => { useCartStore.getState().addItem(item1); });
    expect(useCartStore.getState().getTotal()).toBe(89.95);
  });

  it('multiplies price by quantity', () => {
    act(() => {
      useCartStore.getState().addItem(item1);
      useCartStore.getState().addItem(item1); // qty 2
    });
    expect(useCartStore.getState().getTotal()).toBeCloseTo(179.90, 2);
  });

  it('sums across multiple different items', () => {
    act(() => {
      useCartStore.getState().addItem(item1); // 89.95
      useCartStore.getState().addItem(item2); // 30.00
    });
    expect(useCartStore.getState().getTotal()).toBeCloseTo(119.95, 2);
  });
});

describe('cartStore — getItemCount', () => {
  beforeEach(resetCart);

  it('returns 0 for empty cart', () => {
    expect(useCartStore.getState().getItemCount()).toBe(0);
  });

  it('returns total quantity across all items', () => {
    act(() => {
      useCartStore.getState().addItem(item1);        // qty 1
      useCartStore.getState().addItem(item1);        // qty 2
      useCartStore.getState().addItem(item2);        // qty 1
    });
    expect(useCartStore.getState().getItemCount()).toBe(3);
  });
});

describe('cartStore — openCart / closeCart', () => {
  beforeEach(resetCart);

  it('openCart sets isOpen to true', () => {
    act(() => { useCartStore.getState().openCart(); });
    expect(useCartStore.getState().isOpen).toBe(true);
  });

  it('closeCart sets isOpen to false', () => {
    act(() => {
      useCartStore.getState().openCart();
      useCartStore.getState().closeCart();
    });
    expect(useCartStore.getState().isOpen).toBe(false);
  });
});
