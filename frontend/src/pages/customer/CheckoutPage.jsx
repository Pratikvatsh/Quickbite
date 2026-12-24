import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import API from '../../utils/api';
import toast from 'react-hot-toast';

const METHODS = [
  { id: 'upi',    label: 'UPI demo',       icon: '📱', sub: 'Simulated transfer' },
  { id: 'card',   label: 'Card demo',  icon: '💳', sub: 'No card details needed' },
  { id: 'wallet', label: 'Wallet demo',               icon: '👛', sub: 'Simulated wallet' },
  { id: 'cash',   label: 'Cash on Pickup',       icon: '💵', sub: 'Pay at the counter' },
];

/* ── Main Checkout Page ── */
export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, fetchCart } = useCart();
  const navigate = useNavigate();
  const [instructions, setInstructions] = useState('');
  const [selectedMethod, setSelectedMethod] = useState('upi');
  const [placing, setPlacing] = useState(false);
  const items = cart.items || [];

  const handleCheckout = async () => {
    if (items.length === 0) { toast.error('Your cart is empty'); return; }
    setPlacing(true);
    try {
      const { data } = await API.post('/orders', { specialInstructions: instructions, paymentMethod: selectedMethod });
      await fetchCart();
      toast.success(selectedMethod === 'cash' ? 'Order placed!' : 'Demo order placed. No charge was made.');
      navigate(`/order-confirm/${data.order._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="page page-with-nav container" style={{ padding: '80px 16px 100px' }}>
      <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 20 }}>Checkout</h2>

      {/* ── Your Details ── */}
      <div className="glass-panel" style={{ padding: 16, marginBottom: 14 }}>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Your Details</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 46, height: 46, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent), #ff3d00)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 18, flexShrink: 0 }}>
            {user?.name?.charAt(0)}
          </div>
          <div>
            <p style={{ fontWeight: 700, fontSize: 15 }}>{user?.name}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{user?.email}</p>
            {user?.collegeId && <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>ID: {user.collegeId}</p>}
          </div>
        </div>
      </div>

      {/* ── Order Summary ── */}
      <div className="glass-panel" style={{ padding: 16, marginBottom: 14 }}>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>Order Summary</p>
        {items.map(item => item.foodItem && (
          <div key={item.foodItem._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, fontSize: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div className={`veg-dot ${item.foodItem.isVeg ? 'veg' : 'nonveg'}`} style={{ width: 12, height: 12 }} />
              <span>{item.foodItem.name}</span>
              <span style={{ color: 'var(--text-muted)' }}>×{item.quantity}</span>
            </div>
            <span style={{ fontWeight: 600 }}>₹{item.foodItem.price * item.quantity}</span>
          </div>
        ))}
        <div className="divider" style={{ margin: '10px 0' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 18 }}>
          <span>Total</span>
          <span style={{ color: 'var(--accent)' }}>₹{cart.totalAmount}</span>
        </div>
      </div>

      {/* ── Payment Methods ── */}
      <div style={{ marginBottom: 14 }}>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>Payment Method</p>
        <p style={{ marginBottom: 12, fontSize: 14, color: 'var(--text-secondary)' }}>
          Digital payments are simulated. No money is transferred. Choose cash to pay at pickup.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {METHODS.map(m => (
            <div key={m.id} onClick={() => setSelectedMethod(m.id)}
              className="glass-panel"
              style={{
                background: selectedMethod === m.id ? 'var(--accent-dim)' : undefined,
                borderColor: selectedMethod === m.id ? 'var(--accent)' : undefined,
                borderRadius: 14, padding: '13px 16px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 14, transition: 'all 0.2s'
              }}>
              <span style={{ fontSize: 26, width: 36, textAlign: 'center' }}>{m.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{m.label}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.sub}</div>
              </div>
              <div style={{ width: 20, height: 20, borderRadius: '50%', border: `2px solid ${selectedMethod === m.id ? 'var(--accent)' : 'var(--border)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {selectedMethod === m.id && <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent)' }} />}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Special Instructions ── */}
      <div className="glass-panel" style={{ padding: 16, marginBottom: 20 }}>
        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Special Instructions</p>
        <textarea value={instructions} onChange={e => setInstructions(e.target.value)}
          placeholder="No onions, extra spicy, less oil..." rows={2}
          style={{ resize: 'none', background: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 12px', color: 'var(--text-primary)', fontSize: 14, width: '100%', boxSizing: 'border-box', fontFamily: 'inherit', outline: 'none' }} />
      </div>

      {/* ── Sticky Bottom CTA ── */}
      <div className="sticky-cta" style={{ padding: '12px 16px 24px', background: 'rgba(10,10,15,0.97)', backdropFilter: 'blur(20px)', borderTop: '1px solid var(--border)' }}>
        <div className="bar-inner" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flexShrink: 0 }}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--accent)' }}>₹{cart.totalAmount}</div>
          </div>
          <button onClick={handleCheckout} disabled={placing || items.length === 0}
            style={{ flex: 1, padding: '15px 0', borderRadius: 14, background: 'linear-gradient(135deg, var(--accent), #ff3d00)', color: '#fff', border: 'none', fontSize: 15, fontWeight: 800, cursor: 'pointer', boxShadow: '0 4px 20px rgba(255,107,53,0.4)', letterSpacing: '0.02em' }}>
            {placing ? '⏳ Placing...' : selectedMethod === 'cash' ? '📦 Place Order' : 'Place demo order'}
          </button>
        </div>
      </div>

    </div>
  );
}
