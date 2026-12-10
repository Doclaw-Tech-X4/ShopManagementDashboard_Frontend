import { X, Printer } from 'lucide-react';

export default function ReceiptModal({ receipt, shopSettings, onClose }) {
    if (!receipt) return null;

    return (
        <div className="modal-backdrop">
            <div className="modal-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: '1.05rem' }}>Receipt Preview</h3>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                        <X size={18} />
                    </button>
                </div>

                <div id="printable-receipt" className="receipt-paper">
                    <div className="receipt-center">
                        <strong>{shopSettings.shopName.toUpperCase()}</strong>
                        <div style={{ fontSize: '0.75rem' }}>
                            {shopSettings.location} • PIN: {shopSettings.kraPin}
                        </div>
                        <div style={{ fontSize: '0.72rem', marginTop: '4px' }}>
                            {receipt.receiptNo} | {receipt.date}
                        </div>
                        {receipt.customerName && (
                            <div style={{ fontSize: '0.72rem' }}>Customer: {receipt.customerName}</div>
                        )}
                    </div>

                    <div className="receipt-divider" />

                    {receipt.items.map((item) => (
                        <div key={item.id} className="receipt-row">
                            <span>
                                {item.qty}x {item.name}
                            </span>
                            <span>{(item.price * item.qty).toLocaleString()}</span>
                        </div>
                    ))}

                    <div className="receipt-divider" />

                    <div className="receipt-row">
                        <span>Subtotal</span>
                        <span>
                            {shopSettings.currency} {receipt.subtotal.toLocaleString()}
                        </span>
                    </div>
                    {receipt.discountAmount > 0 && (
                        <div className="receipt-row">
                            <span>Discount</span>
                            <span>
                                -{shopSettings.currency} {receipt.discountAmount.toLocaleString()}
                            </span>
                        </div>
                    )}
                    <div className="receipt-row">
                        <span>VAT ({shopSettings.vatRate}%)</span>
                        <span>
                            {shopSettings.currency} {receipt.tax.toLocaleString()}
                        </span>
                    </div>
                    <div
                        className="receipt-row"
                        style={{ fontWeight: 'bold', fontSize: '0.95rem', marginTop: '6px' }}
                    >
                        <span>TOTAL PAID</span>
                        <span>
                            {shopSettings.currency} {receipt.total.toLocaleString()}
                        </span>
                    </div>
                    <div className="receipt-row" style={{ fontSize: '0.78rem', marginTop: '4px' }}>
                        <span>Payment Mode</span>
                        <span>{receipt.paymentMethod}</span>
                    </div>

                    <div className="receipt-divider" />
                    <div className="receipt-center" style={{ fontSize: '0.75rem', marginBottom: 0 }}>
                        {shopSettings.receiptFooter}
                    </div>
                </div>

                <div className="modal-footer-btns">
                    <button
                        className="icon-pill-btn"
                        style={{ justifyContent: 'center', padding: '12px' }}
                        onClick={() => window.print()}
                    >
                        <Printer size={16} />
                        <span>Print Receipt</span>
                    </button>
                    <button
                        className="checkout-btn"
                        style={{ padding: '12px', fontSize: '0.9rem' }}
                        onClick={onClose}
                    >
                        Done
                    </button>
                </div>
            </div>
        </div>
    );
}