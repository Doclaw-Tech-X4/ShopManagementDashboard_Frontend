import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const PERIOD_OPTIONS = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: 'this_month', label: 'This Month' },
    { value: 'all', label: 'All Time' },
    { value: 'custom', label: 'Custom Range' },
];

function parseSafeDate(record) {
    if (record?.createdAt) {
        const parsed = new Date(record.createdAt);
        if (!Number.isNaN(parsed.getTime())) return parsed;
    }
    if (record?.date) {
        const fallback = new Date(record.date);
        if (!Number.isNaN(fallback.getTime())) return fallback;
    }
    return new Date();
}

export function getPeriodBounds(period, customStart = '', customEnd = '') {
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    if (period === 'today') {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        return { start, end: endOfToday, label: 'Today' };
    }

    if (period === '7d') {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
        return { start, end: endOfToday, label: 'Last 7 Days' };
    }

    if (period === '30d') {
        const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
        return { start, end: endOfToday, label: 'Last 30 Days' };
    }

    if (period === 'this_month') {
        const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
        return { start, end: endOfToday, label: 'This Month' };
    }

    if (period === 'custom') {
        const start = customStart
            ? new Date(`${customStart}T00:00:00`)
            : new Date(0);
        const end = customEnd
            ? new Date(`${customEnd}T23:59:59.999`)
            : endOfToday;
        return {
            start,
            end,
            label: `Custom (${customStart || 'Start'} to ${customEnd || 'Today'})`,
        };
    }

    return { start: null, end: null, label: 'All Time' };
}

export function filterByPeriod(records, period, customStart = '', customEnd = '') {
    const { start, end } = getPeriodBounds(period, customStart, customEnd);
    if (!start || !end) return records;

    return records.filter((item) => {
        const d = parseSafeDate(item);
        return d >= start && d <= end;
    });
}

function fmtMoney(currency, value) {
    const num = Number(value) || 0;
    return `${currency} ${num.toLocaleString()}`;
}

export function generateBusinessAnalysisPDF({
    period = 'all',
    customStart = '',
    customEnd = '',
    salesHistory = [],
    expenses = [],
    products = [],
    shopSettings = {},
    generatedBy = 'Staff',
}) {
    const currency = shopSettings.currency || 'KES';
    const shopName = shopSettings.shopName || 'Shop Management System';
    const { label: periodLabel } = getPeriodBounds(period, customStart, customEnd);

    const periodSales = filterByPeriod(salesHistory, period, customStart, customEnd);
    const periodExpenses = filterByPeriod(expenses, period, customStart, customEnd);

    const activeSales = periodSales.filter((s) => s.status !== 'Refunded');
    const refundedSales = periodSales.filter((s) => s.status === 'Refunded');

    const grossRevenue = activeSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const grossProfit = activeSales.reduce((sum, s) => sum + (Number(s.profit) || 0), 0);
    const totalExpenses = periodExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const netProfit = grossProfit - totalExpenses;
    const refundedTotal = refundedSales.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
    const netMarginPct = grossRevenue > 0 ? ((netProfit / grossRevenue) * 100).toFixed(1) : '0.0';

    // Payment breakdown (active sales only)
    const methods = ['M-Pesa', 'Cash', 'Card'];
    const paymentRows = methods.map((method) => {
        const matching = activeSales.filter((s) => s.paymentMethod === method);
        const amount = matching.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
        const share = grossRevenue > 0 ? ((amount / grossRevenue) * 100).toFixed(1) : '0.0';
        return [method, String(matching.length), fmtMoney(currency, amount), `${share}%`];
    });

    // Top-selling products in period (active sales only)
    const productMap = new Map();
    activeSales.forEach((sale) => {
        (sale.items || []).forEach((item) => {
            const key = item.name;
            const qty = Number(item.qty) || 0;
            const lineRev =
                typeof item.lineTotal === 'number' ? item.lineTotal : (Number(item.price) || 0) * qty;
            const lineCost = (Number(item.cost) || 0) * qty;
            const lineProfit = lineRev - lineCost;

            const current = productMap.get(key) || {
                name: key,
                unit: item.unit || 'pcs',
                qty: 0,
                revenue: 0,
                profit: 0,
            };
            current.qty += qty;
            current.revenue += lineRev;
            current.profit += lineProfit;
            productMap.set(key, current);
        });
    });

    const topProductsRows = Array.from(productMap.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10)
        .map((p, idx) => [
            String(idx + 1),
            p.name,
            `${p.qty} ${p.unit}`,
            fmtMoney(currency, p.revenue),
            fmtMoney(currency, p.profit),
        ]);

    // Customer spend summary in period
    const customerMap = new Map();
    activeSales.forEach((sale) => {
        const cname = sale.customerName || 'Walk-in Customer';
        const curr = customerMap.get(cname) || { name: cname, orders: 0, spent: 0 };
        curr.orders += 1;
        curr.spent += Number(sale.total) || 0;
        customerMap.set(cname, curr);
    });

    const customerRows = Array.from(customerMap.values())
        .sort((a, b) => b.spent - a.spent)
        .map((c) => [c.name, String(c.orders), fmtMoney(currency, c.spent)]);

    // Expenses rows
    const expenseRows =
        periodExpenses.length > 0
            ? periodExpenses.map((e) => [
                e.date || '-',
                e.title,
                e.category || 'General',
                fmtMoney(currency, e.amount),
            ])
            : [['-', 'No expenses recorded in this period', '-', fmtMoney(currency, 0)]];

    // Low-stock & inventory valuation snapshot
    const lowStockRows = products
        .filter((p) => Number(p.stock) <= Number(p.minStock ?? 5))
        .map((p) => [
            p.sku,
            p.name,
            `${p.stock} ${p.unit || 'pcs'}`,
            `${p.minStock ?? 5} ${p.unit || 'pcs'}`,
            Number(p.stock) === 0 ? 'Out of Stock' : 'Low Stock',
        ]);

    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 40;

    // Header Banner
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, pageWidth, 86, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(shopName, margin, 34);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Business Performance & Financial Analysis • Period: ${periodLabel}`, margin, 53);
    doc.text(
        `Generated: ${new Date().toLocaleString()} • By: ${generatedBy}${shopSettings.kraPin ? ` • PIN: ${shopSettings.kraPin}` : ''
        }`,
        margin,
        70
    );

    doc.setTextColor(30, 41, 59);
    let y = 108;

    const addSectionTitle = (title) => {
        if (y > doc.internal.pageSize.getHeight() - 90) {
            doc.addPage();
            y = 44;
        }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(15, 23, 42);
        doc.text(title, margin, y);
        y += 8;
    };

    // 1. Executive Summary Table
    addSectionTitle('1. Executive Financial Summary');
    autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['Metric', 'Value', 'Notes']],
        body: [
            ['Gross Revenue (Active Sales)', fmtMoney(currency, grossRevenue), `${activeSales.length} completed orders`],
            ['Gross Product Profit', fmtMoney(currency, grossProfit), 'Selling price minus cost price'],
            ['Operating Expenses', fmtMoney(currency, totalExpenses), `${periodExpenses.length} expense entries`],
            ['Net Profit', fmtMoney(currency, netProfit), `Net margin: ${netMarginPct}%`],
            ['Refunded Orders', fmtMoney(currency, refundedTotal), `${refundedSales.length} refunded transactions`],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], fontSize: 9.5 },
        bodyStyles: { fontSize: 9, textColor: [30, 41, 59] },
        columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 2. Payment Channels
    addSectionTitle('2. Revenue by Payment Method');
    autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['Payment Method', 'Orders', 'Amount', 'Share']],
        body: paymentRows,
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], fontSize: 9.5 },
        bodyStyles: { fontSize: 9 },
        columnStyles: {
            1: { halign: 'right' },
            2: { halign: 'right', fontStyle: 'bold' },
            3: { halign: 'right' },
        },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 3. Top Selling Products
    addSectionTitle('3. Top-Selling Products');
    autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['#', 'Product', 'Qty Sold', 'Revenue', 'Gross Profit']],
        body:
            topProductsRows.length > 0
                ? topProductsRows
                : [['-', 'No product sales in selected period', '-', fmtMoney(currency, 0), fmtMoney(currency, 0)]],
        theme: 'striped',
        headStyles: { fillColor: [30, 41, 59], fontSize: 9.5 },
        bodyStyles: { fontSize: 9 },
        columnStyles: {
            2: { halign: 'right' },
            3: { halign: 'right', fontStyle: 'bold' },
            4: { halign: 'right' },
        },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 4. Customer Breakdown
    addSectionTitle('4. Customer & Order Activity');
    autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['Customer', 'Orders', 'Total Spent']],
        body:
            customerRows.length > 0
                ? customerRows
                : [['Walk-in Customer', '0', fmtMoney(currency, 0)]],
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], fontSize: 9.5 },
        bodyStyles: { fontSize: 9 },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 5. Operating Expenses
    addSectionTitle('5. Operating Expenses Log');
    autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['Date', 'Expense', 'Category', 'Amount']],
        body: expenseRows,
        theme: 'striped',
        headStyles: { fillColor: [30, 41, 59], fontSize: 9.5 },
        bodyStyles: { fontSize: 9 },
        columnStyles: { 3: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 6. Low-Stock Watchlist
    addSectionTitle('6. Current Low-Stock & Out-of-Stock Alert');
    autoTable(doc, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [['SKU', 'Product', 'Current Stock', 'Min Threshold', 'Status']],
        body:
            lowStockRows.length > 0
                ? lowStockRows
                : [['-', 'All catalog products are above minimum stock threshold', '-', '-', 'Healthy']],
        theme: 'grid',
        headStyles: { fillColor: [185, 28, 28], fontSize: 9.5 },
        bodyStyles: { fontSize: 9 },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
    });

    // Footer page numbers on every page
    const pageCount = doc.getNumberOfPages();
    for (let i = 1; i <= pageCount; i += 1) {
        doc.setPage(i);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(
            `${shopName} • Confidential Business Report`,
            margin,
            doc.internal.pageSize.getHeight() - 20
        );
        doc.text(
            `Page ${i} of ${pageCount}`,
            pageWidth - margin,
            doc.internal.pageSize.getHeight() - 20,
            { align: 'right' }
        );
    }

    const safePeriod = period.replace(/[^a-z0-9_-]/gi, '_');
    const dateStamp = new Date().toISOString().slice(0, 10);
    doc.save(`business-analysis-${safePeriod}-${dateStamp}.pdf`);
}