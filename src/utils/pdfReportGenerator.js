import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoPng from '../components/layout/logo.png';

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

async function loadLogoDataUrl(src = '/logo.png') {
    return new Promise((resolve) => {
        if (!src || typeof Image === 'undefined') return resolve(null);
        try {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                try {
                    const canvas = document.createElement('canvas');
                    canvas.width = img.naturalWidth || img.width || 64;
                    canvas.height = img.naturalHeight || img.height || 64;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0);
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
    logoSrc = '/logo.png',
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
    const contentWidth = pageWidth - margin * 2;
    const headerHeight = 96;
    const logoAsset = await loadLogoDataUrl(logoSrc);

    // 1. Clean Professional Header Banner
    doc.setFillColor(15, 23, 42); // Deep navy
    doc.rect(0, 0, pageWidth, headerHeight, 'F');

    // Subtle upper highlight band + crisp royal blue accent line
    doc.setFillColor(23, 37, 84);
    doc.rect(0, 0, pageWidth, 24, 'F');

    doc.setFillColor(37, 99, 235);
    doc.rect(0, headerHeight - 4, pageWidth, 4, 'F');

    // 2. Embedded Logo Badge on the Left
    const logoBoxSize = 52;
    const logoX = margin;
    const logoY = (headerHeight - logoBoxSize) / 2;
    let textStartX = margin;

    if (logoAsset?.dataUrl) {
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(147, 197, 253);
        doc.setLineWidth(1);
        doc.roundedRect(logoX, logoY, logoBoxSize, logoBoxSize, 9, 9, 'FD');

        const pad = 6;
        const maxInner = logoBoxSize - pad * 2;
        const ratio = logoAsset.width / (logoAsset.height || 1);
        let drawW = maxInner;
        let drawH = maxInner;

        if (ratio > 1) {
            drawH = maxInner / ratio;
        } else if (ratio < 1) {
            drawW = maxInner * ratio;
        }

        const drawX = logoX + pad + (maxInner - drawW) / 2;
        const drawY = logoY + pad + (maxInner - drawH) / 2;

        try {
            doc.addImage(logoAsset.dataUrl, 'PNG', drawX, drawY, drawW, drawH, undefined, 'FAST');
        } catch {
            // Keep clean header layout even if image cannot be embedded
        }
        textStartX = logoX + logoBoxSize + 14;
    }

    // 3. Header Typography & Period Pill
    const rightLimit = pageWidth - margin;
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.text(String(shopName || 'Shop Report'), textStartX, 32, {
        maxWidth: rightLimit - textStartX,
    });

    doc.setTextColor(191, 219, 254);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text('Business Performance & Financial Analysis', textStartX, 49, {
        maxWidth: rightLimit - textStartX,
    });

    // Period badge on the right side of the subtitle row
    doc.setFillColor(30, 58, 138);
    doc.setDrawColor(96, 165, 250);
    doc.setLineWidth(0.6);
    const periodText = `Period: ${periodLabel}`;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    const pillW = Math.min(doc.getTextWidth(periodText) + 14, 170);
    const pillX = rightLimit - pillW;
    doc.roundedRect(pillX, 39, pillW, 16, 4, 4, 'FD');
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
    doc.text(metaParts.join('  •  '), textStartX, 71, {
        maxWidth: rightLimit - textStartX,
    });

    // 4. Section Title Helper with Accent Bar & Divider
    doc.setTextColor(30, 41, 59);
    let y = headerHeight + 22;

    const addSectionTitle = (title) => {
        if (y > doc.internal.pageSize.getHeight() - 95) {
            doc.addPage();
            y = 44;
        }
        doc.setFillColor(37, 99, 235);
        doc.rect(margin, y - 9, 3.5, 13, 'F');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11.5);
        doc.setTextColor(15, 23, 42);
        doc.text(title, margin + 9, y);

        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.75);
        doc.line(margin, y + 6, margin + contentWidth, y + 6);

        y += 16;
    };

    const baseTableStyle = {
        startY: y,
        margin: { left: margin, right: margin },
        styles: {
            font: 'helvetica',
            fontSize: 9,
            cellPadding: 6,
            lineColor: [226, 232, 240],
            lineWidth: 0.5,
            textColor: [30, 41, 59],
        },
        alternateRowStyles: {
            fillColor: [248, 250, 252],
        },
    };

    // 1. Executive Summary Table
    addSectionTitle('1. Executive Financial Summary');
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
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9.5 },
        columnStyles: { 1: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 2. Payment Channels
    addSectionTitle('2. Revenue by Payment Method');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['Payment Method', 'Orders', 'Amount', 'Share']],
        body: paymentRows,
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontSize: 9.5 },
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
        ...baseTableStyle,
        startY: y,
        head: [['#', 'Product', 'Qty Sold', 'Revenue', 'Gross Profit']],
        body:
            topProductsRows.length > 0
                ? topProductsRows
                : [['-', 'No product sales in selected period', '-', fmtMoney(currency, 0), fmtMoney(currency, 0)]],
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9.5 },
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
        ...baseTableStyle,
        startY: y,
        head: [['Customer', 'Orders', 'Total Spent']],
        body:
            customerRows.length > 0
                ? customerRows
                : [['Walk-in Customer', '0', fmtMoney(currency, 0)]],
        theme: 'striped',
        headStyles: { fillColor: [37, 99, 235], textColor: [255, 255, 255], fontSize: 9.5 },
        columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 5. Operating Expenses
    addSectionTitle('5. Operating Expenses Log');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['Date', 'Expense', 'Category', 'Amount']],
        body: expenseRows,
        theme: 'striped',
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontSize: 9.5 },
        columnStyles: { 3: { halign: 'right', fontStyle: 'bold' } },
    });
    y = doc.lastAutoTable.finalY + 20;

    // 6. Low-Stock Watchlist
    addSectionTitle('6. Current Low-Stock & Out-of-Stock Alert');
    autoTable(doc, {
        ...baseTableStyle,
        startY: y,
        head: [['SKU', 'Product', 'Current Stock', 'Min Threshold', 'Status']],
        body:
            lowStockRows.length > 0
                ? lowStockRows
                : [['-', 'All catalog products are above minimum stock threshold', '-', '-', 'Healthy']],
        theme: 'grid',
        headStyles: { fillColor: [185, 28, 28], textColor: [255, 255, 255], fontSize: 9.5 },
        columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' } },
    });

    // Footer page numbers and divider on every page
    const pageCount = doc.getNumberOfPages();
    const footerY = doc.internal.pageSize.getHeight() - 24;
    for (let i = 1; i <= pageCount; i += 1) {
        doc.setPage(i);
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.6);
        doc.line(margin, footerY - 10, pageWidth - margin, footerY - 10);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`${shopName} • Confidential Business Report`, margin, footerY);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, footerY, {
            align: 'right',
        });
    }

    const safePeriod = period.replace(/[^a-z0-9_-]/gi, '_');
    const dateStamp = new Date().toISOString().slice(0, 10);
    doc.save(`business-analysis-${safePeriod}-${dateStamp}.pdf`);
}