import { useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { downloadReceiptFile, printReceipt } from '../../utils/receiptPrint';
import { paymentDetailLines } from '../../utils/paymentUtils';

export default function ReceiptModal({ receipt, shopSettings = {}, onClose }) {
    const [paperSize, setPaperSize] = useState('80mm'); // '80mm' | '58mm'

    if (!receipt) return null;

    const currency = shopSettings.currency || 'KES';
    const items = Array.isArray(receipt.items) ? receipt.items : [];
    const extraPaymentLines = paymentDetailLines(receipt).slice(1);

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="scanner-header">
                    <div>
                        <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Receipt Preview</h3>
                        <p className="stock-badge">Thermal small-paper format ready to print</p>
                    </div>
                    <button type="button" className="qty-btn" onClick={onClose} aria-label="Close receipt">
                        <X size={16} />
                    </button>
                </div>

                <div className="receipt-toolbar">
                    <span className="stock-badge" style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        Paper Width
                    </span>
                    <div className="receipt-size-switch">
                        <button
                            type="button"
                            className={`receipt-size-btn ${paperSize === '80mm' ? 'active' : ''}`}
                            onClick={() => setPaperSize('80mm')}
                        >
                            80mm Roll
                        </button>
                        <button
                            type="button"
                            className={`receipt-size-btn ${paperSize === '58mm' ? 'active' : ''}`}
                            onClick={() => setPaperSize('58mm')}
                        >
                            58mm Roll
                        </button>
                    </div>
                </div>

                <div className="receipt-preview-stage">
                    <div
                        id="printable-receipt"
                        className={`receipt-paper ${paperSize === '58mm' ? 'paper-58mm' : ''}`}
                    >
                        <div className="receipt-center">
                            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                                {shopSettings.shopName || 'DukaGlass POS'}
                            </div>
                            {shopSettings.location && <div>{shopSettings.location}</div>}
                            {shopSettings.kraPin && <div>PIN: {shopSettings.kraPin}</div>}
                        </div>

                        <div className="receipt-divider" />

                        <div className="receipt-row">
                            <span>Receipt:</span>
                            <strong>{receipt.receiptNo}</strong>
                        </div>
                        <div className="receipt-row">
                            <span>Date:</span>
                            <span>{receipt.date}</span>
                        </div>
                        <div className="receipt-row">
                            <span>Customer:</span>
                            <span>{receipt.customerName || 'Walk-in Customer'}</span>
                        </div>
                        <div className="receipt-row">
                            <span>Payment:</span>
                            <span>{receipt.paymentMethod}</span>
                        </div>

                        <div className="receipt-divider" />

                        {items.map((item, idx) => {
                            const qty = Number(item.qty || 0);
                            const price = Number(item.price || 0);
                            const discountPct = Number(item.itemDiscountPct || 0);
                            const lineTotal = qty * price * (1 - discountPct / 100);
                            return (
                                <div key={`${item.id || idx}-${idx}`} className="receipt-row">
                                    <div>
                                        <div style={{ fontWeight: 600 }}>{item.name}</div>
                                        <div style={{ fontSize: '0.7rem', color: '#475569' }}>
                                            {qty} {item.unit || 'pcs'} × {price.toFixed(2)}
                                            {discountPct > 0 ? ` (-${discountPct}%)` : ''}
                                        </div>
                                    </div>
                                    <div style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                                        {currency} {lineTotal.toFixed(2)}
                                    </div>
                                </div>
                            );
                        })}

                        <div className="receipt-divider" />

                        <div className="receipt-row">
                            <span>Subtotal</span>
                            <span>
                                {currency} {Number(receipt.subtotal || 0).toFixed(2)}
                            </span>
                        </div>

                        {Number(receipt.discountAmount || 0) > 0 && (
                            <div className="receipt-row">
                                <span>Discount</span>
                                <span>
                                    -{currency} {Number(receipt.discountAmount || 0).toFixed(2)}
                                </span>
                            </div>
                        )}

                        <div className="receipt-row">
                            <span>VAT ({Number(shopSettings.vatRate ?? 16)}%)</span>
                            <span>
                                {currency} {Number(receipt.tax || 0).toFixed(2)}
                            </span>
                        </div>

                        <div
                            className="receipt-row"
                            style={{ fontWeight: 700, fontSize: '0.9rem', marginTop: '6px' }}
                        >
                            <span>TOTAL</span>
                            <span>
                                {currency} {Number(receipt.total || 0).toFixed(2)}
                            </span>
                        </div>

                        {extraPaymentLines.length > 0 && (
                            <>
                                <div className="receipt-divider" />
                                <div className="receipt-center" style={{ fontWeight: 700, fontSize: '0.76rem', marginBottom: '6px' }}>
                                    PAYMENT DETAILS
                                </div>
                                {extraPaymentLines.map((line, idx) => {
                                    const split = line.indexOf(': ');
                                    return (
                                        <div key={idx} className="receipt-row" style={{ fontSize: '0.74rem' }}>
                                            <span>{split > -1 ? line.slice(0, split) : line}</span>
                                            <strong>{split > -1 ? line.slice(split + 2) : ''}</strong>
                                        </div>
                                    );
                                })}
                            </>
                        )}

                        <div className="receipt-divider" />

                        <div className="receipt-center" style={{ marginBottom: 0 }}>
                            {shopSettings.receiptFooter || 'Thank you for shopping with us!'}
                        </div>
                    </div>
                </div>

                <div className="modal-footer-btns">
                    <button
                        type="button"
                        className="checkout-btn"
                        style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                        onClick={() => printReceipt(receipt, shopSettings, paperSize)}
                    >
                        <Printer size={16} />
                        <span>Print Receipt</span>
                    </button>

                    <button
                        type="button"
                        className="secondary-btn"
                        style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                        onClick={() => downloadReceiptFile(receipt, shopSettings)}
                    >
                        <Download size={16} />
                        <span>Download</span>
                    </button>
                </div>
            </div>
        </div>
    );
}