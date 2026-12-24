import { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import {
    PERIOD_OPTIONS,
    filterByPeriod,
    generateBusinessAnalysisPDF,
} from '../../utils/pdfReportGenerator';
import { getPaymentOptions } from '../../utils/paymentUtils';

export default function ReportsView({
    salesHistory = [],
    expenses = [],
    products = [],
    shopSettings = {},
    currentStaff,
    onAddExpense,
    onExportCSV,
}) {
    const [period, setPeriod] = useState('all');
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');
    const [newExpense, setNewExpense] = useState({
        title: '',
        category: 'Utilities',
        amount: '',
    });

    const currency = shopSettings.currency || 'KES';

    const filteredSales = filterByPeriod(salesHistory, period, customStart, customEnd).filter(
        (s) => s.status !== 'Refunded'
    );
    const filteredExpenses = filterByPeriod(expenses, period, customStart, customEnd);

    const totalRevenue = filteredSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const grossProfit = filteredSales.reduce((sum, s) => sum + (Number(s.profit) || 0), 0);
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netProfit = grossProfit - totalExpenses;

    const paymentMethods = Array.from(new Set([
        ...getPaymentOptions(shopSettings).map((o) => o.label),
        ...filteredSales.map((s) => s.paymentMethod || 'Cash'),
    ])).filter(Boolean);

    const paymentTotals = paymentMethods.map((method) => ({
        method,
        amount: filteredSales
            .filter((s) => String(s.paymentMethod) === String(method))
            .reduce((sum, s) => sum + (Number(s.total) || 0), 0),
    }));

    const productSalesMap = {};
    filteredSales.forEach((sale) => {
        (sale.items || []).forEach((item) => {
            const qty = Number(item.qty) || 0;
            const lineRev =
                typeof item.lineTotal === 'number' ? item.lineTotal : (Number(item.price) || 0) * qty;
            if (!productSalesMap[item.name]) {
                productSalesMap[item.name] = {
                    name: item.name,
                    unit: item.unit || 'pcs',
                    qty: 0,
                    revenue: 0,
                };
            }
            productSalesMap[item.name].qty += qty;
            productSalesMap[item.name].revenue += lineRev;
        });
    });
    const topProducts = Object.values(productSalesMap).sort((a, b) => b.revenue - a.revenue);

    const handleExpenseSubmit = (e) => {
        e.preventDefault();
        if (!newExpense.title || !newExpense.amount) return;
        onAddExpense({
            id: Date.now(),
            title: newExpense.title,
            category: newExpense.category,
            amount: Number(newExpense.amount),
            date: new Date().toLocaleDateString(),
            createdAt: new Date().toISOString(),
        });
        setNewExpense({ title: '', category: 'Utilities', amount: '' });
    };

    const handleDownloadPDF = () => {
        generateBusinessAnalysisPDF({
            period,
            customStart,
            customEnd,
            salesHistory,
            expenses,
            products,
            shopSettings,
            generatedBy: currentStaff?.name || 'Staff',
        });
    };

    return (
        <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div
                className="glass-panel"
                style={{
                    padding: '20px 24px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '12px',
                }}
            >
                <div>
                    <h2>Financial Reports & Analytics</h2>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                        Profit margins, payment mix, daily expenses, and PDF report export
                    </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
                    <select
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                        style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            border: '1px solid var(--glass-border)',
                            background: 'rgba(255,255,255,0.85)',
                            fontWeight: 600,
                            fontSize: '0.88rem',
                        }}
                    >
                        {PERIOD_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    {period === 'custom' && (
                        <>
                            <input
                                type="date"
                                value={customStart}
                                onChange={(e) => setCustomStart(e.target.value)}
                                style={{
                                    padding: '9px 10px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--glass-border)',
                                    background: 'rgba(255,255,255,0.85)',
                                }}
                            />
                            <input
                                type="date"
                                value={customEnd}
                                onChange={(e) => setCustomEnd(e.target.value)}
                                style={{
                                    padding: '9px 10px',
                                    borderRadius: '10px',
                                    border: '1px solid var(--glass-border)',
                                    background: 'rgba(255,255,255,0.85)',
                                }}
                            />
                        </>
                    )}

                    <button
                        type="button"
                        className="checkout-btn"
                        style={{
                            width: 'auto',
                            padding: '10px 16px',
                            fontSize: '0.88rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                        }}
                        onClick={handleDownloadPDF}
                    >
                        <FileText size={16} />
                        <span>Export PDF</span>
                    </button>

                    <button
                        type="button"
                        className="icon-pill-btn"
                        style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '6px' }}
                        onClick={() => onExportCSV?.({
                            period,
                            customStart,
                            customEnd,
                            salesHistory,
                            expenses,
                            products,
                            shopSettings,
                            generatedBy: currentStaff?.name || 'Staff',
                        })}
                    >
                        <Download size={16} />
                        <span>CSV</span>
                    </button>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
                {[
                    { label: 'Gross Revenue', val: totalRevenue, color: 'var(--primary)' },
                    { label: 'Gross Product Profit', val: grossProfit, color: '#0ea5e9' },
                    { label: 'Operating Expenses', val: totalExpenses, color: 'var(--danger)' },
                    { label: 'Net Profit', val: netProfit, color: 'var(--success)' },
                ].map((item) => (
                    <div key={item.label} className="glass-panel" style={{ padding: '20px' }}>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            {item.label}
                        </p>
                        <h3 style={{ fontSize: '1.35rem', marginTop: '6px', color: item.color }}>
                            {currency} {item.val.toLocaleString()}
                        </h3>
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div
                    className="glass-panel"
                    style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px' }}
                >
                    <div>
                        <h3 style={{ marginBottom: '12px' }}>Revenue by Payment Method</h3>
                        {paymentTotals.map((p) => {
                            const pct = totalRevenue > 0 ? Math.round((p.amount / totalRevenue) * 100) : 0;
                            return (
                                <div key={p.method} style={{ marginBottom: '10px' }}>
                                    <div
                                        style={{
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            fontSize: '0.85rem',
                                            marginBottom: '4px',
                                        }}
                                    >
                                        <strong>{p.method}</strong>
                                        <span>
                                            {currency} {p.amount.toLocaleString()} ({pct}%)
                                        </span>
                                    </div>
                                    <div
                                        style={{
                                            height: '8px',
                                            borderRadius: '999px',
                                            background: 'rgba(255,255,255,0.7)',
                                            overflow: 'hidden',
                                        }}
                                    >
                                        <div
                                            style={{
                                                width: `${pct}%`,
                                                height: '100%',
                                                background: 'var(--primary)',
                                                borderRadius: '999px',
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div>
                        <h3 style={{ marginBottom: '10px' }}>Top Selling Products</h3>
                        {topProducts.length === 0 ? (
                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                No sales recorded in this period.
                            </p>
                        ) : (
                            topProducts.slice(0, 4).map((tp) => (
                                <div key={tp.name} className="cart-item" style={{ marginBottom: '8px' }}>
                                    <span>
                                        <strong>{tp.name}</strong> ({tp.qty} {tp.unit} sold)
                                    </span>
                                    <strong>
                                        {currency} {tp.revenue.toLocaleString()}
                                    </strong>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                <div
                    className="glass-panel"
                    style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}
                >
                    <h3>Shop Expense Log</h3>
                    <form
                        onSubmit={handleExpenseSubmit}
                        style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 100px auto', gap: '8px' }}
                    >
                        <input
                            type="text"
                            placeholder="Expense title..."
                            required
                            value={newExpense.title}
                            onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                            style={{
                                padding: '9px 12px',
                                borderRadius: '10px',
                                border: '1px solid var(--glass-border)',
                                background: 'rgba(255,255,255,0.8)',
                                outline: 'none',
                                fontSize: '0.85rem',
                            }}
                        />
                        <select
                            value={newExpense.category}
                            onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                            style={{
                                padding: '9px',
                                borderRadius: '10px',
                                border: '1px solid var(--glass-border)',
                                background: 'rgba(255,255,255,0.8)',
                                outline: 'none',
                                fontSize: '0.85rem',
                            }}
                        >
                            <option>Utilities</option>
                            <option>Supplies</option>
                            <option>Rent</option>
                            <option>Restock</option>
                        </select>
                        <input
                            type="number"
                            placeholder="Amount"
                            required
                            value={newExpense.amount}
                            onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value })}
                            style={{
                                padding: '9px 10px',
                                borderRadius: '10px',
                                border: '1px solid var(--glass-border)',
                                background: 'rgba(255,255,255,0.8)',
                                outline: 'none',
                                fontSize: '0.85rem',
                            }}
                        />
                        <button type="submit" className="checkout-btn" style={{ padding: '9px 14px', fontSize: '0.85rem' }}>
                            Add
                        </button>
                    </form>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                        {filteredExpenses.map((exp) => (
                            <div key={exp.id} className="cart-item">
                                <div>
                                    <strong>{exp.title}</strong>
                                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {exp.category} • {exp.date}
                                    </p>
                                </div>
                                <strong style={{ color: 'var(--danger)' }}>
                                    -{currency} {exp.amount.toLocaleString()}
                                </strong>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </main>
    );
}