import { colors } from '../../constants/colors';
import { CartItem as CartItemType } from '../../types/cart';
import { useCartStore } from '../../stores/cartStore';

const TYPE_LABELS: Record<CartItemType['type'], string> = {
  NBN: 'Internet',
  MOBILE: 'Mobile',
  CLOUDTALK: 'CloudTalk',
  IT_SERVICES: 'IT Services',
};

const TYPE_COLORS: Record<CartItemType['type'], string> = {
  NBN: colors.eucalyptus,
  MOBILE: '#2563EB',
  CLOUDTALK: '#7C3AED',
  IT_SERVICES: colors.ochre,
};

interface Props {
  item: CartItemType;
}

export default function CartItem({ item }: Props) {
  const { updateQuantity, removeItem } = useCartStore();

  const lineTotal = (item.price * item.quantity).toFixed(2);

  return (
    <div style={{
      padding: '16px 0',
      borderBottom: `1px solid ${colors.sandDark}`,
      display: 'flex',
      flexDirection: 'column',
      gap: '10px',
    }}>
      {/* Top row: type badge + name + remove */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        <span style={{
          background: `${TYPE_COLORS[item.type]}18`,
          color: TYPE_COLORS[item.type],
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '11px',
          fontWeight: 600,
          padding: '2px 8px',
          borderRadius: '20px',
          whiteSpace: 'nowrap',
          flexShrink: 0,
          marginTop: '2px',
        }}>
          {TYPE_LABELS[item.type]}
        </span>

        <span style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '14px',
          fontWeight: 600,
          color: colors.charcoal,
          flex: 1,
          lineHeight: '1.4',
        }}>
          {item.name}
        </span>

        <button
          onClick={() => removeItem(item.id)}
          title="Remove item"
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '2px',
            color: colors.slate,
            display: 'flex',
            alignItems: 'center',
            flexShrink: 0,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M4 4L12 12M12 4L4 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Metadata */}
      {item.metadata && Object.keys(item.metadata).length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {Object.values(item.metadata).map((val, i) => (
            <span key={i} style={{
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '12px',
              color: colors.slate,
              background: colors.sand,
              padding: '2px 8px',
              borderRadius: '4px',
            }}>
              {val}
            </span>
          ))}
        </div>
      )}

      {/* Bottom row: price + qty controls + line total */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '13px',
          color: colors.slate,
        }}>
          ${item.price.toFixed(2)}/mo
        </span>

        {/* Quantity controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0' }}>
          <button
            onClick={() => updateQuantity(item.id, item.quantity - 1)}
            style={{
              width: '28px', height: '28px',
              border: `1px solid ${colors.sandDark}`,
              borderRadius: '6px 0 0 6px',
              background: colors.white,
              cursor: 'pointer',
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '16px',
              color: colors.charcoal,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            −
          </button>
          <span style={{
            width: '36px', height: '28px',
            border: `1px solid ${colors.sandDark}`,
            borderLeft: 'none', borderRight: 'none',
            background: colors.white,
            fontFamily: "'DM Sans', sans-serif",
            fontSize: '13px',
            fontWeight: 600,
            color: colors.charcoal,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {item.quantity}
          </span>
          <button
            onClick={() => updateQuantity(item.id, item.quantity + 1)}
            style={{
              width: '28px', height: '28px',
              border: `1px solid ${colors.sandDark}`,
              borderRadius: '0 6px 6px 0',
              background: colors.white,
              cursor: 'pointer',
              fontFamily: "'DM Sans', sans-serif",
              fontSize: '16px',
              color: colors.charcoal,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            +
          </button>
        </div>

        <span style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: '14px',
          fontWeight: 700,
          color: colors.charcoal,
          minWidth: '60px',
          textAlign: 'right',
        }}>
          ${lineTotal}/mo
        </span>
      </div>
    </div>
  );
}
