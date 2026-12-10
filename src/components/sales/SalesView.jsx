import { useState } from 'react';
import { Search, Eye } from 'lucide-react';

export default function SalesView({ salesHistory, currency, onViewReceipt }) {
    const [search, setSearch] = useState('');

    const filtered = salesHistory.filter(
        (s) =>
            s.receiptNo.toLowerCase().includes(search.toLowerCase()) ||
            s.customerName.toLowerCase().includes(search.toLowerCase()) ||
            s.paymentMethod.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <main className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2>Sales & Orders History</h2>
                <div className="search-box" style={{ maxWidth: '320px' }}>
                    <Search size={16} color="var(--text-muted)" />
                    <input
                        type="text"
                        placeholder="Search receipt #, customer, payment..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.8)', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '12px' }}>Receipt #</th>
                        <th style={{ padding: '12px' }}>Date & Time</th>
                        <th style={{ padding: '12px' }}>Customer</th>
                        <th style={{ padding: '12px' }}>Payment</th>
                        <th style={{ padding: '12px' }}>Total</th>
                        <th style={{ padding: '12px' }}>Receipt</th>
                    </tr>
                </thead>
                <tbody>
                    {filtered.map((sale) => (
                        <tr key={sale.receiptNo} style={{ borderBottom: '1px solid rgba(255,255,255,0.5)' }}>
                            <td style={{ padding: '12px', fontWeight: 700 }}>{sale.receiptNo}</td>
                            <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{sale.date}</td>
                            <td style={{ padding: '12px' }}>{sale.customerName}</td>
                            <td style={{ padding: '12px' }}>
                                <span className="product-tag">{sale.paymentMethod}</span>
                            </td>
                            <td style={{ padding: '12px', fontWeight: 700 }}>
                                {currency} {sale.total.toLocaleString()}
                            </td>
                            <td style={{ padding: '12px' }}>
                                <button className="icon-pill-btn" onClick={() => onViewReceipt(sale)}>
                                    <Eye size={14} /> View
                                </button>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </main>
    );
}