import { DollarSign, TrendingUp, ShoppingBag, AlertTriangle } from 'lucide-react';

export default function OverviewView({
    salesHistory,
    products,
    netProfit,
    currency,
    onOpenPos,
}) {
    const totalRevenue = salesHistory.reduce((sum, s) => sum + s.total, 0);
    const lowStockItems = products.filter((p) => p.stock <= p.minStock);

    const kpis = [
        { label: 'Total Revenue', val: `${currency} ${totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'var(--primary)' },
        { label: 'Net Profit', val: `${currency} ${netProfit.toLocaleString()}`, icon: TrendingUp, color: 'var(--success)' },
        { label: 'Completed Sales', val: salesHistory.length, icon: ShoppingBag, color: '#8b5cf6' },
        { label: 'Low Stock Alerts', val: lowStockItems.length, icon: AlertTriangle, color: 'var(--danger)' },
    ];

    return (
        <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
                className="glass-panel"
                style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
            >
                <div>
                    <h2>Shop Overview</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                        Live performance & stock snapshot
                    </p>
                </div>
                <button
                    className="checkout-btn"
                    style={{ width: 'auto', padding: '10px 18px', fontSize: '0.9rem' }}
                    onClick={onOpenPos}
                >
                    Open POS Terminal
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                {kpis.map(({ label, val, icon: Icon, color }) => (
                    <div
                        key={label}
                        className="glass-panel"
                        style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                    >
                        <div>
                            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>{label}</p>
                            <h3 style={{ fontSize: '1.35rem', marginTop: '6px' }}>{val}</h3>
                        </div>
                        <div
                            style={{
                                width: '42px',
                                height: '42px',
                                borderRadius: '12px',
                                background: 'rgba(255,255,255,0.8)',
                                display: 'grid',
                                placeItems: 'center',
                                color,
                            }}
                        >
                            <Icon size={20} />
                        </div>
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
                <div className="glass-panel" style={{ padding: '22px' }}>
                    <h3 style={{ marginBottom: '14px' }}>Recent Sales</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {salesHistory.slice(0, 5).map((sale) => (
                            <div key={sale.receiptNo} className="cart-item">
                                <div>
                                    <strong>{sale.receiptNo}</strong> •{' '}
                                    <span style={{ fontSize: '0.82rem' }}>{sale.customerName}</span>
                                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                        {sale.date} • {sale.paymentMethod}
                                    </p>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                    <strong>
                                        {currency} {sale.total.toLocaleString()}
                                    </strong>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--success)' }}>
                                        +{currency} {sale.profit.toLocaleString()} profit
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="glass-panel" style={{ padding: '22px' }}>
                    <h3 style={{ marginBottom: '14px' }}>Low Stock Watchlist</h3>
                    {lowStockItems.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                            All products are well stocked.
                        </p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {lowStockItems.map((item) => (
                                <div key={item.id} className="cart-item">
                                    <div>
                                        <strong>{item.name}</strong>
                                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>SKU: {item.sku}</p>
                                    </div>
                                    <span
                                        style={{
                                            background: 'rgba(239, 68, 68, 0.15)',
                                            color: 'var(--danger)',
                                            padding: '4px 10px',
                                            borderRadius: '999px',
                                            fontSize: '0.78rem',
                                            fontWeight: 700,
                                        }}
                                    >
                                        {item.stock} left
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}