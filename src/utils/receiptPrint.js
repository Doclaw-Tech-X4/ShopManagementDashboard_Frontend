import { paymentDetailLines } from './paymentUtils';

function esc(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function buildReceiptPlainText(receipt, shopSettings = {}) {
    if (!receipt) return '';

    const currency = shopSettings.currency || 'KES';
    const line = '--------------------------------';
    const items = Array.isArray(receipt.items) ? receipt.items : [];

    const headerLines = [
        (shopSettings.shopName || 'DukaGlass POS').toUpperCase(),
        shopSettings.location || '',
        shopSettings.kraPin ? `PIN: ${shopSettings.kraPin}` : '',
        line,
        `Receipt: ${receipt.receiptNo || ''}`,
        `Date:    ${receipt.date || new Date().toLocaleString()}`,
        `Client:  ${receipt.customerName || 'Walk-in Customer'}`,
        `Payment: ${receipt.paymentMethod || 'Cash'}`,
        line,
    ].filter(Boolean);

    const itemLines = items.map((item) => {
        const qty = Number(item.qty || 0);
        const price = Number(item.price || 0);
        const discountPct = Number(item.itemDiscountPct || 0);
        const netTotal = qty * price * (1 - discountPct / 100);
        const unit = item.unit || 'pcs';
        const desc = `${item.name} (${qty} ${unit} x ${price.toFixed(2)})`;
        return `${desc}\n  -> ${currency} ${netTotal.toFixed(2)}`;
    });

    const paymentLines = paymentDetailLines(receipt).slice(1);

    const footerLines = [
        line,
        `Subtotal: ${currency} ${Number(receipt.subtotal || 0).toFixed(2)}`,
        Number(receipt.discountAmount || 0) > 0
            ? `Discount: -${currency} ${Number(receipt.discountAmount || 0).toFixed(2)}`
            : '',
        `VAT (${Number(shopSettings.vatRate ?? 16)}%): ${currency} ${Number(receipt.tax || 0).toFixed(2)}`,
        `TOTAL:    ${currency} ${Number(receipt.total || 0).toFixed(2)}`,
        ...(paymentLines.length > 0 ? [line, 'PAYMENT DETAILS', ...paymentLines] : []),
        line,
        shopSettings.receiptFooter || 'Thank you for shopping with us!',
    ].filter(Boolean);

    return [...headerLines, ...itemLines, ...footerLines].join('\n');
}

export function printReceipt(receipt, shopSettings = {}, paperWidth = '80mm') {
    if (!receipt) return;

    const widthCss = paperWidth === '58mm' ? '58mm' : '80mm';
    const currency = shopSettings.currency || 'KES';
    const items = Array.isArray(receipt.items) ? receipt.items : [];

    const itemsHtml = items
        .map((item) => {
            const qty = Number(item.qty || 0);
            const price = Number(item.price || 0);
            const discountPct = Number(item.itemDiscountPct || 0);
            const net = qty * price * (1 - discountPct / 100);
            return `
        <div class="row">
          <span>${esc(item.name)}<br/><small>${qty} ${esc(item.unit || 'pcs')} x ${price.toFixed(2)}${discountPct > 0 ? ` (-${discountPct}%)` : ''}</small></span>
          <span>${currency} ${net.toFixed(2)}</span>
        </div>
      `;
        })
        .join('');

    const paymentLines = paymentDetailLines(receipt).slice(1);
    const paymentHtml = paymentLines.length > 0
        ? `<div class="div"></div><div class="section">PAYMENT DETAILS</div>${paymentLines
            .map((line) => {
                const split = line.indexOf(': ');
                const label = split > -1 ? line.slice(0, split) : line;
                const value = split > -1 ? line.slice(split + 2) : '';
                return `<div class="row small-row"><span>${esc(label)}</span><span>${esc(value)}</span></div>`;
            })
            .join('')}`
        : '';

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(receipt.receiptNo || 'Receipt')}</title>
  <style>
    @page { size: ${widthCss} auto; margin: 2mm; }
    body {
      width: ${widthCss};
      margin: 0 auto;
      padding: 6px;
      font-family: 'Courier New', monospace;
      font-size: ${paperWidth === '58mm' ? '11px' : '12px'};
      color: #000;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .div { border-top: 1px dashed #000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; gap: 6px; margin: 3px 0; }
    .small-row { font-size: 10px; }
    .section { font-weight: 700; text-align: center; margin-bottom: 4px; }
    small { font-size: 10px; }
  </style>
</head>
<body>
  <div class="center">
    <div class="bold">${esc(shopSettings.shopName || 'DukaGlass POS')}</div>
    ${shopSettings.location ? `<div>${esc(shopSettings.location)}</div>` : ''}
    ${shopSettings.kraPin ? `<div>PIN: ${esc(shopSettings.kraPin)}</div>` : ''}
  </div>
  <div class="div"></div>
  <div>Receipt: ${esc(receipt.receiptNo || '')}</div>
  <div>Date: ${esc(receipt.date || '')}</div>
  <div>Customer: ${esc(receipt.customerName || 'Walk-in Customer')}</div>
  <div>Method: ${esc(receipt.paymentMethod || 'Cash')}</div>
  <div class="div"></div>
  ${itemsHtml}
  <div class="div"></div>
  <div class="row"><span>Subtotal</span><span>${currency} ${Number(receipt.subtotal || 0).toFixed(2)}</span></div>
  ${Number(receipt.discountAmount || 0) > 0
            ? `<div class="row"><span>Discount</span><span>-${currency} ${Number(receipt.discountAmount || 0).toFixed(2)}</span></div>`
            : ''
        }
  <div class="row"><span>VAT (${Number(shopSettings.vatRate ?? 16)}%)</span><span>${currency} ${Number(receipt.tax || 0).toFixed(2)}</span></div>
  <div class="row bold"><span>TOTAL</span><span>${currency} ${Number(receipt.total || 0).toFixed(2)}</span></div>
  ${paymentHtml}
  <div class="div"></div>
  <div class="center">${esc(shopSettings.receiptFooter || 'Thank you for shopping with us!')}</div>
</body>
</html>`;

    const printWindow = window.open('', '_blank', 'width=420,height=640');
    if (!printWindow) {
        window.print();
        return;
    }

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
        printWindow.print();
        printWindow.close();
    }, 180);
}

export function downloadReceiptFile(receipt, shopSettings = {}) {
    if (!receipt) return;
    const text = buildReceiptPlainText(receipt, shopSettings);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receipt.receiptNo || 'receipt'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}
