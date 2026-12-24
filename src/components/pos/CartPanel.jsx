import { useEffect, useMemo, useState } from 'react';
import { PauseCircle, Clock, Trash2, Banknote, Landmark, WandSparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import {
    buildPaymentDetails,
    computeChangeDue,
    getPaymentOption,
    getPaymentOptions,
    isCashOption,
    parsePaymentMessage,
} from '../../utils/paymentUtils';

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

const EMPTY_PAYMENT_FORM = {
    reference: '',
    transactionCode: '',
    payerName: '',
    payerPhone: '',
    amount: '',
    paymentDate: '',
    rawMessage: '',
    detectedBank: '',
};

function roundUp(value, step) {
    const num = Number(value) || 0;
    return Math.ceil(num / step) * step;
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
    shopSettings = {},
}) {
    const [showHeld, setShowHeld] = useState(false);
    const [cashTendered, setCashTendered] = useState('');
    const [paymentForm, setPaymentForm] = useState(EMPTY_PAYMENT_FORM);
    const [smsText, setSmsText] = useState('');
    const [parseNotice, setParseNotice] = useState('');

    const currency = shopSettings.currency || 'KES';
    const vatRate = shopSettings.vatRate;
    const paymentOptions = useMemo(() => getPaymentOptions(shopSettings), [shopSettings]);
    const selectedOption = useMemo(
        () => getPaymentOption(shopSettings, paymentMethod) || { label: paymentMethod, kind: 'bank' },
        [shopSettings, paymentMethod]
    );
    const isCash = isCashOption(selectedOption);

    const { lineItems, rawSubtotal, cartDiscountAmount, subtotal, tax, total } = calculateCartTotals(
        cart,
        discountPercent,
        vatRate
    );

    useEffect(() => {
        setCashTendered('');
        setPaymentForm(EMPTY_PAYMENT_FORM);
        setSmsText('');
        setParseNotice('');
    }, [paymentMethod]);

    const tenderedValue = cashTendered === '' ? null : Number(cashTendered);
    const changeDue = isCash ? computeChangeDue(total, tenderedValue) : null;
    const isShort = isCash && tenderedValue != null && tenderedValue + 0.001 < total;
    const canCharge = lineItems.length > 0 && !isShort && (!isCash || (tenderedValue != null && tenderedValue >= total));

    const quickCashAmounts = useMemo(() => {
        if (!isCash || total <= 0) return [];
        const candidates = [total, roundUp(total, 100), roundUp(total, 500), roundUp(total, 1000)];
        return Array.from(new Set(candidates.map((v) => Math.round(v * 100) / 100))).sort((a, b) => a - b);
    }, [isCash, total]);

    const applyParsedMessage = (rawText) => {
        const parsed = parsePaymentMessage(rawText);
        if (Object.keys(parsed).length === 0) {
            setParseNotice('No payment details found. Include the transaction code and amount.');
            return;
        }

        setPaymentForm((prev) => ({
            ...prev,
            rawMessage: rawText,
            transactionCode: parsed.transactionCode || prev.transactionCode,
            reference: parsed.transactionCode || prev.reference,
            payerName: parsed.payerName || prev.payerName,
            payerPhone: parsed.payerPhone || prev.payerPhone,
            amount: parsed.amount != null ? parsed.amount : prev.amount,
            paymentDate: parsed.paymentDate || prev.paymentDate,
            detectedBank: parsed.detectedBank || prev.detectedBank,
        }));

        // Automatically pick the matching bank / mobile payment option when the SMS identifies it.
        if (parsed.detectedBank) {
            const bankKey = parsed.detectedBank.toLowerCase();
            const matchedOption = paymentOptions.find((opt) => {
                const haystack = `${opt.label || ''} ${opt.bankName || ''}`.toLowerCase();
                return haystack.includes(bankKey) || (bankKey.includes('mpesa') && haystack.includes('mpesa'));
            });
            if (matchedOption && matchedOption.label !== paymentMethod) {
                onSelectPaymentMethod(matchedOption.label);
            }
        }

        const found = [parsed.transactionCode && `code ${parsed.transactionCode}`, parsed.payerName && `payer ${parsed.payerName}`, parsed.amount != null && `amount ${currency} ${parsed.amount}`].filter(Boolean);
        setParseNotice(found.length ? `Auto-filled: ${found.join(' • ')}` : 'Payment message captured.');
    };

    const handleCheckoutClick = () => {
        if (!canCharge) return;
        const details = buildPaymentDetails({
            option: selectedOption,
            methodLabel: paymentMethod,
            reference: paymentForm.reference || paymentForm.transactionCode,
            transactionCode: paymentForm.transactionCode,
            payerName: paymentForm.payerName,
            payerPhone: paymentForm.payerPhone,
            amount: paymentForm.amount || null,
            paymentDate: paymentForm.paymentDate,
            rawMessage: paymentForm.rawMessage,
            cashTendered: isCash ? tenderedValue : null,
            changeDue: isCash && changeDue != null ? Math.max(0, changeDue) : null,
        });

        onCheckout({
            lineItems,
            discountAmount: cartDiscountAmount,
            subtotal,
            tax,
            total,
            paymentMethod: selectedOption.label || paymentMethod,
            cashTendered: isCash ? tenderedValue : null,
            changeDue: isCash && changeDue != null ? Math.max(0, changeDue) : null,
            paymentDetails: details,
        });
        setCashTendered('');
        setPaymentForm(EMPTY_PAYMENT_FORM);
        setSmsText('');
        setParseNotice('');
    };

    const linkedFields = [
        ['Bank / Provider', selectedOption.bankName],
        ['Account Name', selectedOption.accountName],
        ['Account No.', selectedOption.accountNumber],
        ['Branch', selectedOption.branch],
        ['Till / Paybill', selectedOption.tillNumber],
    ].filter(([, val]) => val && String(val).trim() !== '');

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

                <div className="payment-section-label">Payment Method</div>
                <div className="payment-methods">
                    {paymentOptions.map((option) => (
                        <button
                            key={option.id || option.label}
                            type="button"
                            className={`pay-btn ${paymentMethod === option.label ? 'selected' : ''}`}
                            onClick={() => onSelectPaymentMethod(option.label)}
                            title={option.bankName ? `${option.label} • ${option.bankName}` : option.label}
                        >
                            {isCashOption(option) ? <Banknote size={14} /> : <Landmark size={14} />}
                            <span>{option.label}</span>
                        </button>
                    ))}
                </div>

                {isCash ? (
                    <div className="cash-payment-box">
                        <label className="payment-section-label" htmlFor="cash-tendered-input">
                            Cash Received from Customer
                        </label>
                        <div className="cash-input-row">
                            <span>{currency}</span>
                            <input
                                id="cash-tendered-input"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={cashTendered}
                                onChange={(e) => setCashTendered(e.target.value)}
                            />
                        </div>
                        {quickCashAmounts.length > 0 && (
                            <div className="cash-quick-chips">
                                {quickCashAmounts.map((amt) => (
                                    <button key={amt} type="button" onClick={() => setCashTendered(String(amt))}>
                                        {currency} {amt.toLocaleString()}
                                    </button>
                                ))}
                            </div>
                        )}
                        {isShort ? (
                            <div className="cash-change-alert short">
                                <AlertCircle size={15} />
                                <span>
                                    Short by {currency} {(total - tenderedValue).toFixed(2)}
                                </span>
                            </div>
                        ) : changeDue != null ? (
                            <div className="cash-change-alert due">
                                <CheckCircle2 size={15} />
                                <span>
                                    Change to give back: <strong>{currency} {changeDue.toFixed(2)}</strong>
                                </span>
                            </div>
                        ) : (
                            <p className="cash-hint">Enter cash received to calculate the automatic change.</p>
                        )}
                    </div>
                ) : (
                    <div className="bank-payment-box">
                        {linkedFields.length > 0 && (
                            <div className="linked-bank-card">
                                <div className="linked-bank-title">
                                    <Landmark size={14} />
                                    <span>Linked {selectedOption.label} Details (auto-printed on receipt)</span>
                                </div>
                                <div className="linked-bank-grid">
                                    {linkedFields.map(([label, val]) => (
                                        <div key={label}>
                                            <span>{label}</span>
                                            <strong>{val}</strong>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        {selectedOption.instructions && (
                            <p className="cash-hint">{selectedOption.instructions}</p>
                        )}

                        <div className="sms-autofill-box">
                            <label className="payment-section-label" htmlFor="payment-sms-input">
                                Paste Bank / Mobile Money Confirmation SMS
                            </label>
                            <textarea
                                id="payment-sms-input"
                                rows={2}
                                placeholder="e.g. Confirmed. You have received KES1,500.00 from JOHN DOE. Transaction ID: SK1234ABCD"
                                value={smsText}
                                onChange={(e) => setSmsText(e.target.value)}
                                onPaste={(e) => {
                                    const text = e.clipboardData.getData('text');
                                    if (text) {
                                        e.preventDefault();
                                        setSmsText(text);
                                        applyParsedMessage(text);
                                    }
                                }}
                            />
                            <button
                                type="button"
                                className="sms-autofill-btn"
                                onClick={() => applyParsedMessage(smsText)}
                                disabled={!smsText.trim()}
                            >
                                <WandSparkles size={14} />
                                <span>Auto-Pick Payment Details</span>
                            </button>
                            {parseNotice && <div className="sms-parse-notice">{parseNotice}</div>}
                        </div>

                        <div className="payment-fields-grid">
                            <div>
                                <label>Transaction / Ref Code</label>
                                <input
                                    type="text"
                                    placeholder="e.g. SK1234ABCD"
                                    value={paymentForm.transactionCode}
                                    onChange={(e) => setPaymentForm((p) => ({ ...p, transactionCode: e.target.value, reference: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label>Amount Paid</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    placeholder={String(total.toFixed(2))}
                                    value={paymentForm.amount}
                                    onChange={(e) => setPaymentForm((p) => ({ ...p, amount: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label>Paid By</label>
                                <input
                                    type="text"
                                    placeholder="Payer name (optional)"
                                    value={paymentForm.payerName}
                                    onChange={(e) => setPaymentForm((p) => ({ ...p, payerName: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label>Payer Phone</label>
                                <input
                                    type="text"
                                    placeholder="Phone (optional)"
                                    value={paymentForm.payerPhone}
                                    onChange={(e) => setPaymentForm((p) => ({ ...p, payerPhone: e.target.value }))}
                                />
                            </div>
                        </div>
                    </div>
                )}

                <button
                    className="checkout-btn"
                    disabled={!canCharge}
                    onClick={handleCheckoutClick}
                >
                    {isCash && isShort
                        ? `Cash Short — ${currency} ${total.toLocaleString()}`
                        : `Charge ${currency} ${total.toLocaleString()}`}
                </button>
            </div>
        </aside>
    );
}
