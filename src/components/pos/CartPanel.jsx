import { useState } from 'react';
import { PauseCircle, Clock, Trash2 } from 'lucide-react';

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
    onClearCart,
    paymentMethod,
    onSelectPaymentMethod,
    onCheckout,
    currency,
    vatRate,
}) {
    const [showHeld, setShowHeld] = useState(false);

    const rawSubtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discountAmount = Math.round(rawSubtotal * (discountPercent / 100));
    const subtotal = rawSubtotal - discountAmount;
    const tax = Math.round(subtotal * (Number(vatRate) / 100));
    const total = subtotal + tax;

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
                {cart.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>
                        Tap a product to start an order
                    </p>
                ) : (
                    cart.map((item) => (
                        <div key={item.id} className="cart-item">
                            <div>
                                <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</p>
                                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                    {currency} {(item.price * item.qty).toLocaleString()}
                                </p>
                            </div>
                            <div className="qty-controls">
                                <button className="qty-btn" onClick={() => onUpdateQty(item.id, -1)}>
                                    -
                                </button>
                                <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.qty}</span>
                                <button className="qty-btn" onClick={() => onUpdateQty(item.id, 1)}>
                                    +
                                </button>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <div className="cart-summary">
                <div className="summary-row">
                    <span>Subtotal</span>
                    <span>
                        {currency} {rawSubtotal.toLocaleString()}
                    </span>
                </div>
                {discountAmount > 0 && (
                    <div className="summary-row" style={{ color: 'var(--success)', fontWeight: 600 }}>
                        <span>Discount ({discountPercent}%)</span>
                        <span>
                            -{currency} {discountAmount.toLocaleString()}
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
                    onClick={() => onCheckout({ rawSubtotal, discountAmount, subtotal, tax, total })}
                >
                    Charge {currency} {total.toLocaleString()}
                </button>
            </div>
        </aside>
    );
}