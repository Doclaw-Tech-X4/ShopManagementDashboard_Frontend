import { useState } from 'react';
import { PauseCircle, Clock, Trash2 } from 'lucide-react';

export function calculateCartTotals(cart, discountPercent, vatRate) {
    const lineItems = cart.map((item) => {
        const qty = Number(item.qty) || 0;
        const rawLineTotal = item.price * qty;
        const itemDiscPct = Number(item.itemDiscountPct) || 0;
        const itemDiscAmt = Math.round(rawLineTotal * (itemDiscPct / 100));
        const lineTotal = Math.max(0, rawLineTotal - itemDiscAmt);
        return { ...item, qty, rawLineTotal, itemDiscAmt, lineTotal };
    });

    const rawSubtotal = lineItems.reduce((sum, i) => sum + i.lineTotal, 0);
    const cartDiscountAmount = Math.round(rawSubtotal * (Number(discountPercent) / 100));
    const subtotal = Math.max(0, rawSubtotal - cartDiscountAmount);
    const tax = Math.round(subtotal * (Number(vatRate) / 100));
    const total = subtotal + tax;

    return { lineItems, rawSubtotal, cartDiscountAmount, subtotal, tax, total };
}

export default function CartPanel({
    cart,
    customers,
    selectedCustomerId,
    onSelectCustomer,
    discountPercent,
    onDiscountChange,
    heldOrders,
    onHoldOrder,
    onResumeOrder,
    onUpdateQty,
    onSetExactQty,
    onUpdateItemDiscount,
    onClearCart,
    paymentMethod,
    onSelectPaymentMethod,
    onCheckout,
    currency,
    vatRate,
}) {
    const [showHeld, setShowHeld] = useState(false);

    const { lineItems, rawSubtotal, cartDiscountAmount, subtotal, tax, total } = calculateCartTotals(
        cart,
        discountPercent,
        vatRate
    );

    return (
        <aside className="cart-panel glass-panel">
            <div className="cart-header">
                <h3>Current Order</h3>
                <div className="cart-actions">
                    <button
                        className="icon-pill-btn"
                        onClick={() => {
                            onHoldOrder(total);
                            setShowHeld(true);
                        }}
                        title="Park current order"
                    >
                        <PauseCircle size={15} />
                        <span>Hold</span>
                    </button>

                    <button
                        className="icon-pill-btn"
                        onClick={() => setShowHeld(!showHeld)}
                        title="View held orders"
                    >
                        <Clock size={15} />
                        {heldOrders.length > 0 && <span className="badge-count">{heldOrders.length}</span>}
                    </button>

                    <button
                        onClick={onClearCart}
                        style={{
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            color: 'var(--danger)',
                            marginLeft: '4px',
                        }}
                        title="Clear Cart"
                    >
                        <Trash2 size={17} />
                    </button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 95px', gap: '8px', marginTop: '10px' }}>
                <select
                    value={selectedCustomerId}
                    onChange={(e) => onSelectCustomer(e.target.value)}
                    style={{
                        padding: '8px 10px',
                        borderRadius: '10px',
                        border: '1px solid var(--glass-border)',
                        background: 'rgba(255,255,255,0.75)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        outline: 'none',
                    }}
                >
                    <option value="">Walk-in Customer</option>
                    {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.name}
                        </option>
                    ))}
                </select>

                <select
                    value={discountPercent}
                    onChange={(e) => onDiscountChange(Number(e.target.value))}
                    style={{
                        padding: '8px 10px',
                        borderRadius: '10px',
                        border: '1px solid var(--glass-border)',
                        background: 'rgba(255,255,255,0.75)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        outline: 'none',
                    }}
                >
                    <option value={0}>0% Disc</option>
                    <option value={5}>5% Disc</option>
                    <option value={10}>10% Disc</option>
                    <option value={15}>15% Disc</option>
                </select>
            </div>

            {showHeld && (
                <div className="held-drawer">
                    {heldOrders.length === 0 ? (
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                            No held orders
                        </p>
                    ) : (
                        heldOrders.map((order) => (
                            <div key={order.id} className="held-item">
                                <div>
                                    <strong>{order.id}</strong> • {order.time}
                                    <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                                        {order.items.length} items • {currency} {order.total.toLocaleString()}
                                    </div>
                                </div>
                                <button
                                    className="resume-btn"
                                    onClick={() => {
                                        onResumeOrder(order);
                                        if (heldOrders.length <= 1) setShowHeld(false);
                                    }}
                                >
                                    Resume
                                </button>
                            </div>
                        ))
                    )}
                </div>
            )}

            <div className="cart-items">
                {lineItems.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>
                        Tap a product to start an order
                    </p>
                ) : (
                    lineItems.map((item) => {
                        const unit = item.unit || 'pcs';
                        const step = item.allowDecimal || ['kg', 'g', 'l'].includes(unit.toLowerCase()) ? 0.25 : 1;
                        return (
                            <div key={item.id} className="cart-item" style={{ flexDirection: 'column', alignItems: 'stretch', gap: '8px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                                            {item.name} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({unit})</span>
                                        </p>
                                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                            {currency} {item.lineTotal.toLocaleString()}
                                        </p>
                                    </div>
                                    <div className="qty-controls">
                                        <button className="qty-btn" onClick={() => onUpdateQty(item.id, -step)}>
                                            -
                                        </button>
                                        <input
                                            type="number"
                                            step={step}
                                            min={0}
                                            value={item.qty}
                                            onChange={(e) => onSetExactQty(item.id, parseFloat(e.target.value) || 0)}
                                            style={{
                                                width: '54px',
                                                textAlign: 'center',
                                                fontWeight: 700,
                                                fontSize: '0.85rem',
                                                padding: '3px',
                                                borderRadius: '6px',
                                                border: '1px solid #cbd5e1',
                                                background: '#fff',
                                            }}
                                        />
                                        <button className="qty-btn" onClick={() => onUpdateQty(item.id, step)}>
                                            +
                                        </button>
                                    </div>
                                </div>

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                                    <span style={{ color: 'var(--text-muted)' }}>Item Discount:</span>
                                    <select
                                        value={item.itemDiscountPct || 0}
                                        onChange={(e) => onUpdateItemDiscount(item.id, Number(e.target.value))}
                                        style={{
                                            padding: '2px 6px',
                                            borderRadius: '6px',
                                            border: '1px solid #cbd5e1',
                                            background: 'rgba(255,255,255,0.9)',
                                            fontSize: '0.75rem',
                                        }}
                                    >
                                        <option value={0}>0%</option>
                                        <option value={5}>5%</option>
                                        <option value={10}>10%</option>
                                        <option value={20}>20%</option>
                                    </select>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <div className="cart-summary">
                <div className="summary-row">
                    <span>Subtotal</span>
                    <span>
                        {currency} {rawSubtotal.toLocaleString()}
                    </span>
                </div>
                {cartDiscountAmount > 0 && (
                    <div className="summary-row" style={{ color: 'var(--success)', fontWeight: 600 }}>
                        <span>Cart Discount ({discountPercent}%)</span>
                        <span>
                            -{currency} {cartDiscountAmount.toLocaleString()}
                        </span>
                    </div>
                )}
                <div className="summary-row">
                    <span>VAT ({vatRate}%)</span>
                    <span>
                        {currency} {tax.toLocaleString()}
                    </span>
                </div>
                <div className="summary-total">
                    <span>Total</span>
                    <span>
                        {currency} {total.toLocaleString()}
                    </span>
                </div>

                <div className="payment-methods">
                    {['M-Pesa', 'Cash', 'Card'].map((method) => (
                        <button
                            key={method}
                            className={`pay-btn ${paymentMethod === method ? 'selected' : ''}`}
                            onClick={() => onSelectPaymentMethod(method)}
                        >
                            {method}
                        </button>
                    ))}
                </div>

                <button
                    className="checkout-btn"
                    onClick={() =>
                        onCheckout({
                            lineItems,
                            discountAmount: cartDiscountAmount,
                            subtotal,
                            tax,
                            total,
                        })
                    }
                >
                    Charge {currency} {total.toLocaleString()}
                </button>
            </div>
        </aside>
    );
}