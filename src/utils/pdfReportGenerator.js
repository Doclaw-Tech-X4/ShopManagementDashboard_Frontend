import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoPng from '../components/layout/logo.png';
import { getPaymentOptions } from './paymentUtils';

export const PERIOD_OPTIONS = [
    { value: 'today', label: 'Today' },
    { value: '7d', label: 'Last 7 Days' },
    { value: '30d', label: 'Last 30 Days' },
    { value: 'this_month', label: 'This Month' },
    { value: 'all', label: 'All Time' },
    { value: 'custom', label: 'Custom Range' },
];

const NAVY = [15, 23, 42];
const BLUE = [37, 99, 235];
const INDIGO = [79, 70, 229];
const TEAL = [13, 148, 136];
const AMBER = [217, 119, 6];
const RED = [220, 38, 38];
const GREEN = [5, 150, 105];
const SLATE = [100, 116, 139];
const LIGHT_LINE = [226, 232, 240];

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
        const start = customStart ? new Date(`${customStart}T00:00:00`) : new Date(0);
        const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : endOfToday;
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
    return `${currency} ${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function loadLogoDataUrl(src = '/logo.png') {
    return new Promise((resolve) => {
        if (!src || typeof Image === 'undefined') return resolve(null);
        try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const naturalW = img.naturalWidth || img.width || 64;
                    const naturalH = img.naturalHeight || img.height || 64;
                    const scale = Math.min(1, 256 / Math.max(naturalW, naturalH));
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.max(1, Math.round(naturalW * scale));
                    canvas.height = Math.max(1, Math.round(naturalH * scale));
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                    resolve({
                        dataUrl: canvas.toDataURL('image/png'),
                        width: canvas.width,
                        height: canvas.height,
                    });
                } catch {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = src;
        } catch {
            resolve(null);
        }
    });
}

export async function generateBusinessAnalysisPDF({
    period = 'all',
    customStart = '',
    customEnd = '',
    salesHistory = [],
    expenses = [],
    products = [],
    shopSettings = {},
    generatedBy = 'Staff',
    logoSrc = logoPng,
}) {
    const currency = shopSettings.currency || 'KES';
    const shopName = shopSettings.shopName || 'Doclawtech POS';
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

    const paymentOptions = getPaymentOptions(shopSettings);
    const methods = Array.from(new Set([
        ...paymentOptions.map((o) => o.label),
        ...activeSales.map((s) => s.paymentMethod || 'Cash'),
    ])).filter(Boolean);

    const paymentRows = methods.map((method, idx) => {
        const matching = activeSales.filter((s) => String(s.paymentMethod) === String(method));
        const amount = matching.reduce((sum, s) => sum + (Number(s.total) || 0), 0);
        const share = grossRevenue > 0 ? (amount / grossRevenue) * 100 : 0;
        const opt = paymentOptions.find((o) => String(o.label) === String(method)) || {};
        const linked = [opt.bankName, opt.accountNumber ? `A/C ${opt.accountNumber}` : '', opt.tillNumber ? `Till ${opt.tillNumber}` : '']
            .filter(Boolean).join(' • ');
        return {
            method, count: matching.length, amount, share,
            linked: linked || '—',
            color: [BLUE, TEAL, INDIGO, AMBER, GREEN, RED][idx % 6],
        };
    });

    const productMap = new Map();
    activeSales.forEach((sale) => {
        (sale.items || []).forEach((item) => {
            const key = item.name || 'Unnamed product';
            const qty = Number(item.qty) || 0;
            const lineRev = typeof item.lineTotal === 'number' ? item.lineTotal : (Number(item.price) || 0) * qty;
            const lineCost = (Number(item.cost) || 0) * qty;
            const curr = productMap.get(key) || { name: key, unit: item.unit || 'pcs', qty: 0, revenue: 0, profit: 0 };
            curr.qty += qty;
            curr.revenue += lineRev;
            curr.profit += lineRev - lineCost;
            productMap.set(key, curr);
        });
    });
    const topProducts = Array.from(productMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10);
    const maxProductRevenue = topProducts.length > 0 ? Math.max(...topProducts.map((p) => p.revenue), 1) : 1;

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
        .slice(0, 12)
        .map((c) => [c.name, String(c.orders), fmtMoney(currency, c.spent)]);

    const expenseRows = periodExpenses.length > 0
        ? periodExpenses.map((e) => [e.date || '-', e.title, e.category || 'General', fmtMoney(currency, e.amount)])
        : [['-', 'No expenses recorded in this period', '-', fmtMoney(currency, 0)]];

    const lowStockRows = products
        .filter((p) => Number(p.stock) <= Number(p.minStock ?? 5))
        .map((p) => [
            p.barcode || p.sku || '-', p.name,
            `${p.stock} ${p.unit || 'pcs'}`, `${p.minStock ?? 5} ${p.unit || 'pcs'}`,
            Number(p.stock) === 0 ? 'Out of Stock' : 'Low Stock',
        ]);

    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 38;
    const contentWidth = pageWidth - margin * 2;
    const headerHeight = 104;
    const logoAsset = await loadLogoDataUrl(logoSrc);

    // ---- Modern header banner ----
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, pageWidth, headerHeight, 'F');
    doc.setFillColor(23, 37, 84);
    doc.rect(0, 0, pageWidth, 22, 'F');
    doc.setFillColor(...BLUE);
    doc.rect(0, headerHeight - 4, pageWidth, 4, 'F');
    // Decorative glow circle
    doc.setFillColor(30, 58, 138);
    doc.circle(pageWidth - 70, 24, 92, 'F');

    const logoBoxSize = 54;
    const logoX = margin;
    const logoY = (headerHeight - logoBoxSize) / 2;
    let textStartX = margin;

    if (logoAsset?.dataUrl) {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(147, 197, 253);
        doc.setLineWidth(1);
        doc.roundedRect(logoX, logoY, logoBoxSize, logoBoxSize, 10, 10, 'FD');
        const pad = 6;
        const maxInner = logoBoxSize - pad * 2;
        const ratio = logoAsset.width / (logoAsset.height || 1);
        const drawW = ratio > 1 ? maxInner : maxInner * ratio;
        const drawH = ratio > 1 ? maxInner / ratio : maxInner;
        try {
            doc.addImage(logoAsset.dataUrl, 'PNG', logoX + pad + (maxInner - drawW) / 2, logoY + pad + (maxInner - drawH) / 2, drawW, drawH, undefined, 'FAST');
        } catch {
            // keep layout if image cannot be embedded
        }
        textStartX = logoX + logoBoxSize + 14;
    }

    const rightLimit = pageWidth - margin;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text(String(shopName), textStartX, 34, { maxWidth: rightLimit - textStartX - 110 });

    doc.setTextColor(191, 219, 254);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text('Business Performance & Financial Analysis', textStartX, 51, { maxWidth: rightLimit - textStartX });

    const periodText = `Period: ${periodLabel}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const pillW = Math.min(doc.getTextWidth(periodText) + 16, 175);
    const pillX = rightLimit - pillW;
    doc.setFillColor(30, 58, 138);
    doc.setDrawColor(96, 165, 250);
    doc.setLineWidth(0.7);
    doc.roundedRect(pillX, 38, pillW, 18, 5, 5, 'FD');
    doc.setTextColor(224, 242, 254);
    doc.text(periodText, pillX + pillW / 2, 50, { align: 'center', maxWidth: pillW - 8 });

    const metaParts = [
        `Generated: ${new Date().toLocaleString()}`,
        generatedBy ? `By: ${generatedBy}` : null,
        shopSettings?.kraPin ? `PIN: ${shopSettings.kraPin}` : null,
    ].filter(Boolean);
    doc.setTextColor(148, 163, 184);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(metaParts.join('  •  '), textStartX, 76, { maxWidth: rightLimit - textStartX });

    // ---- KPI Cards ----
    const kpiY = headerHeight + 22;
    const gap = 10;
    const cardW = (contentWidth - gap * 3) / 4;
    const cardH = 68;
    const kpis = [
        { label: 'GROSS REVENUE', value: fmtMoney(currency, grossRevenue), accent: BLUE, sub: `${activeSales.length} active orders` },
        { label: 'GROSS PROFIT', value: fmtMoney(currency, grossProfit), accent: TEAL, sub: 'Sales minus cost' },
        { label: 'EXPENSES', value: fmtMoney(currency, totalExpenses), accent: AMBER, sub: `${periodExpenses.length} entries` },
        { label: 'NET PROFIT', value: fmtMoney(currency, netProfit), accent: netProfit >= 0 ? GREEN : RED, sub: `Margin: ${netMarginPct}%` },
    ];
    kpis.forEach((k, idx) => {
        const x = margin + idx * (cardW + gap);
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(...LIGHT_LINE);
        doc.setLineWidth(0.7);
        doc.roundedRect(x, kpiY, cardW, cardH, 8, 8, 'FD');
        doc.setFillColor(...k.accent);
        doc.roundedRect(x, kpiY, 4, cardH, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.5);
        doc.setTextColor(...SLATE);
        doc.text(k.label, x + 12, kpiY + 17);
        doc.setFontSize(13.5);
        doc.setTextColor(...NAVY);
        doc.text(k.value, x + 12, kpiY + 39, { maxWidth: cardW - 20 });
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(...SLATE);
        doc.text(k.sub, x + 12, kpiY + 56);
    });

    let y = kpiY + cardH + 24;

    const ensureSpace = (needed) => {
        if (y + needed > pageHeight - 50) {
            doc.addPage();
            y = 44;
        }
    };

    const addSectionTitle = (number, title, subtitle = '') => {
        ensureSpace(54);
        doc.setFillColor(...BLUE);
        doc.roundedRect(margin, y - 10, 20, 20, 5, 5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(String(number), margin + 10, y + 3.5, { align: 'center' });

        doc.setTextColor(...NAVY);
        doc.setFontSize(12);
        doc.text(title, margin + 28, y + 3);
        if (subtitle) {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(8);
            doc.setTextColor(...SLATE);
            doc.text(subtitle, margin + 28, y + 15);
        }
        doc.setDrawColor(...LIGHT_LINE);
        doc.setLineWidth(0.8);
        doc.line(margin, y + 22, margin + contentWidth, y + 22);
        y += subtitle ? 34 : 28;
    };

    const baseTableStyle = {
        margin: { left: margin, right: margin },
        styles: {
            font: 'helvetica', fontSize: 8.8, cellPadding: 6,
            lineColor: LIGHT_LINE, lineWidth: 0.45, textColor: [30, 41, 59],
        },
        alternateRowStyles: { fillColor: [248, 250, 252] },
    };

    // 1. Executive Summary Table
    addSectionTitle(1, 'Executive Financial Summary', 'Key figures for the selected reporting period');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['Metric', 'Value', 'Notes']],
        body: [
            ['Gross Revenue (Active Sales)', fmtMoney(currency, grossRevenue), `${activeSales.length} completed orders`],
            ['Gross Product Profit', fmtMoney(currency, grossProfit), 'Selling price minus cost price'],
            ['Operating Expenses', fmtMoney(currency, totalExpenses), `${periodExpenses.length} expense entries`],
            ['Net Profit', fmtMoney(currency, netProfit), `Net margin: ${netMarginPct}%`],
            ['Refunded Orders', fmtMoney(currency, refundedTotal), `${refundedSales.length} refunded transactions`],
        ],
        theme: 'grid',
        headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontSize: 9.2 },
        columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 24;

    // 2. Payment Channels + Linked Bank Details + Visual Share Bars
    addSectionTitle(2, 'Revenue by Payment Method', 'Includes linked bank account / till details configured in Settings');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['Payment Method', 'Orders', 'Amount', 'Share', 'Linked Bank / Account Details']],
        body: paymentRows.map((p) => [p.method, String(p.count), fmtMoney(currency, p.amount), `${p.share.toFixed(1)}%`, p.linked]),
        theme: 'striped',
        headStyles: { fillColor: BLUE, textColor: [255, 255, 255], fontSize: 9.2 },
        columnStyles: {
            1: { halign: 'right' }, 2: { halign: 'right', fontStyle: 'bold' },
            3: { halign: 'right' }, 4: { fontSize: 8 },
        },
    });
    y = doc.lastAutoTable.finalY + 12;

    // Share bars
    ensureSpace(paymentRows.length * 19 + 12);
    paymentRows.forEach((p) => {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...NAVY);
        doc.text(p.method, margin, y + 8);
        const barX = margin + 110;
        const barW = contentWidth - 165;
        doc.setFillColor(241, 245, 249);
        doc.roundedRect(barX, y, barW, 10, 5, 5, 'F');
        const fillW = Math.max(2, (barW * p.share) / 100);
        doc.setFillColor(...p.color);
        doc.roundedRect(barX, y, fillW, 10, 5, 5, 'F');
        doc.setTextColor(...SLATE);
        doc.setFont('helvetica', 'normal');
        doc.text(`${p.share.toFixed(1)}%`, margin + contentWidth, y + 8, { align: 'right' });
        y += 19;
    });
    y += 12;

    // 3. Top Selling Products
    addSectionTitle(3, 'Top-Selling Products', 'Ranked by revenue in selected period');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['#', 'Product', 'Qty Sold', 'Revenue', 'Gross Profit']],
        body: topProducts.length > 0
            ? topProducts.map((p, idx) => [String(idx + 1), p.name, `${p.qty} ${p.unit}`, fmtMoney(currency, p.revenue), fmtMoney(currency, p.profit)])
            : [['-', 'No product sales in selected period', '-', fmtMoney(currency, 0), fmtMoney(currency, 0)]],
        theme: 'striped',
        headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontSize: 9.2 },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right', fontStyle: 'bold' }, 4: { halign: 'right' } },
    });
    y = doc.lastAutoTable.finalY + 12;
    if (topProducts.length > 0) {
        ensureSpace(topProducts.length * 15 + 10);
        topProducts.forEach((p) => {
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(7.5);
            doc.setTextColor(...SLATE);
            doc.text(p.name, margin, y + 7, { maxWidth: 160 });
            const barX = margin + 170;
            const barW = contentWidth - 170;
            doc.setFillColor(241, 245, 249);
            doc.roundedRect(barX, y, barW, 8, 4, 4, 'F');
            doc.setFillColor(...INDIGO);
            doc.roundedRect(barX, y, Math.max(2, (barW * p.revenue) / maxProductRevenue), 8, 4, 4, 'F');
            y += 15;
        });
        y += 12;
    }

    // 4. Customer Breakdown
    addSectionTitle(4, 'Customer & Order Activity', 'Top customers by total spend');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['Customer', 'Orders', 'Total Spent']],
        body: customerRows.length > 0 ? customerRows : [['Walk-in Customer', '0', fmtMoney(currency, 0)]],
        theme: 'striped',
        headStyles: { fillColor: BLUE, textColor: [255, 255, 255], fontSize: 9.2 },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 24;

    // 5. Expenses
    addSectionTitle(5, 'Operating Expenses Log');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['Date', 'Expense', 'Category', 'Amount']],
        body: expenseRows,
        theme: 'striped',
        headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontSize: 9.2 },
        columnStyles: { 3: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 24;

    // 6. Low-stock watchlist
    addSectionTitle(6, 'Current Low-Stock & Out-of-Stock Alert');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['SKU / Barcode', 'Product', 'Current Stock', 'Min Threshold', 'Status']],
        body: lowStockRows.length > 0
            ? lowStockRows
            : [['-', 'All catalog products are above minimum stock threshold', '-', '-', 'Healthy']],
        theme: 'grid',
        headStyles: { fillColor: RED, textColor: [255, 255, 255], fontSize: 9.2 },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
    });

    // Footer on every page
    const pageCount = doc.getNumberOfPages();
    const footerY = pageHeight - 22;
    for (let i = 1; i <= pageCount; i += 1) {
        doc.setPage(i);
        doc.setDrawColor(...LIGHT_LINE);
        doc.setLineWidth(0.6);
        doc.line(margin, footerY - 10, pageWidth - margin, footerY - 10);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...SLATE);
        doc.text(`${shopName} • Confidential Business Report`, margin, footerY);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, footerY, { align: 'right' });
    }

    const safePeriod = period.replace(/[^a-z0-9_-]/gi, '_');
    const dateStamp = new Date().toISOString().slice(0, 10);
    doc.save(`business-analysis-${safePeriod}-${dateStamp}.pdf`);
}
