import { DEFAULT_PAYMENT_OPTIONS } from '../data/initialData';

export function getPaymentOptions(settings = {}) {
    const opts = Array.isArray(settings.paymentOptions) && settings.paymentOptions.length > 0
        ? settings.paymentOptions
        : DEFAULT_PAYMENT_OPTIONS;
    return opts.filter((o) => o && o.enabled !== false);
}

export function getPaymentOption(settings = {}, labelOrId) {
    const list = Array.isArray(settings.paymentOptions) ? settings.paymentOptions : DEFAULT_PAYMENT_OPTIONS;
    const needle = String(labelOrId || '').trim().toLowerCase();
    return (
        list.find((o) => String(o.id) === needle || String(o.label).toLowerCase() === needle) ||
        DEFAULT_PAYMENT_OPTIONS.find((o) => o.label === labelOrId) ||
        null
    );
}

export function isCashOption(option) {
    return String(option?.kind || '').toLowerCase() === 'cash' || String(option?.label || '').toLowerCase() === 'cash';
}

export function computeChangeDue(total, tendered) {
    const due = Math.round((Number(total) || 0) * 100) / 100;
    const paid = Number(tendered);
    if (!Number.isFinite(paid) || paid <= 0) return null;
    return Math.round((paid - due) * 100) / 100;
}

export function generatePaymentRef(prefix = 'PAY') {
    const now = new Date();
    const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${prefix}-${stamp}-${rand}`;
}

/**
 * Extracts payment details from a bank / mobile-money confirmation SMS or pasted receipt text.
 * Supports M-Pesa, Equity, KCB, Co-op and generic bank confirmation formats.
 */
export function parsePaymentMessage(rawText = '') {
    const text = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!text) return {};

    const result = {};

    // Transaction / confirmation code: "Confirmed. You have received KES1,500.00 from JOHN DOE ... Transaction ID: SK1234ABCD"
    const codeMatch =
        text.match(/(?:transaction\s*(?:id|code|no\.?|number)|confirmation\s*code|reference\s*(?:no\.?|number|code)?|txn\s*id|receipt\s*no\.?)\s*[:\-]?\s*([A-Z0-9]{6,20})/i) ||
        text.match(/\b([A-Z]{2}\d{2}[A-Z0-9]{6,14})\b/) ||
        text.match(/\b(S[A-Z0-9]{8,12})\b/);
    if (codeMatch) result.transactionCode = codeMatch[1].toUpperCase();

    // Amount: "KES 1,250.00" / "Ksh1250" / "KES1,250"
    const amountMatch = text.match(/(?:KES|KSH|KSh|UGX|TZS|USD)\s?([\d,]+(?:\.\d{1,2})?)/i);
    if (amountMatch) {
        const value = Number(amountMatch[1].replace(/,/g, ''));
        if (Number.isFinite(value) && value > 0) result.amount = value;
    }

    // Sender / payer: "from JOHN DOE 254712345678" / "paid by JANE DOE"
    const fromMatch =
        text.match(/\b(?:from|received from|paid by|sender)\s+([A-Z][A-Z0-9 .'-]{2,40}?)(?=\s+(?:\d{6,}|\bto\b|\bon\b|\bat\b|\bfor\b|\.|$))/i) ||
        text.match(/\b(?:from|paid by)\s+([A-Z][A-Za-z0-9 .'-]{2,40})/i);
    if (fromMatch) result.payerName = fromMatch[1].trim().replace(/\s+/g, ' ');

    // Phone number
    const phoneMatch = text.match(/\b(\+?254\s?7\d{2}\s?\d{3}\s?\d{3}|07\d{2}\s?\d{3}\s?\d{3})\b/);
    if (phoneMatch) result.payerPhone = phoneMatch[1].replace(/\s+/g, '');

    // Bank name detection
    const bankPatterns = [
        ['Equity Bank', /\bequity\b/i],
        ['KCB Bank', /\bkcb\b|kenya commercial bank/i],
        ['Co-operative Bank', /\bco-?op(?:erative)?\b/i],
        ['Safaricom M-Pesa', /\bmpesa\b|m-pesa/i],
        ['Stanbic Bank', /\bstanbic\b/i],
        ['NCBA Bank', /\bncba\b/i],
        ['Absa Bank', /\babsa\b|barclays/i],
        ['Standard Chartered', /\bstandard chartered\b/i],
    ];
    for (const [name, pattern] of bankPatterns) {
        if (pattern.test(text)) {
            result.detectedBank = name;
            break;
        }
    }

    // Date/time if present
    const dateMatch = text.match(/\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})\b/);
    if (dateMatch) result.paymentDate = dateMatch[1];

    return result;
}

export function buildPaymentDetails({
    option = null,
    methodLabel = '',
    reference = '',
    transactionCode = '',
    payerName = '',
    payerPhone = '',
    amount = null,
    paymentDate = '',
    rawMessage = '',
    cashTendered = null,
    changeDue = null,
} = {}) {
    if (!option && !methodLabel) return null;
    const isCash = isCashOption(option) || String(methodLabel).toLowerCase() === 'cash';
    if (isCash) {
        return {
            method: option?.label || methodLabel || 'Cash',
            kind: 'cash',
            cashTendered: cashTendered == null ? null : Number(cashTendered),
            changeDue: changeDue == null ? null : Number(changeDue),
        };
    }

    return {
        method: option?.label || methodLabel || '',
        kind: option?.kind || 'bank',
        bankName: option?.bankName || '',
        accountName: option?.accountName || '',
        accountNumber: option?.accountNumber || '',
        branch: option?.branch || '',
        tillNumber: option?.tillNumber || '',
        instructions: option?.instructions || '',
        reference: reference || '',
        transactionCode: transactionCode || '',
        payerName: payerName || '',
        payerPhone: payerPhone || '',
        amount: amount == null ? null : Number(amount),
        paymentDate: paymentDate || '',
        rawMessage: rawMessage || '',
    };
}

/** Human-readable payment detail lines for receipts, PDFs and CSV exports. */
export function paymentDetailLines(sale = {}) {
    const details = sale.paymentDetails || {};
    const lines = [];
    const method = details.method || sale.paymentMethod || 'Cash';
    lines.push(`Payment Method: ${method}`);

    if (details.kind === 'cash' || String(method).toLowerCase() === 'cash') {
        if (details.cashTendered != null || sale.cashTendered != null) {
            lines.push(`Cash Tendered: ${Number(details.cashTendered ?? sale.cashTendered).toFixed(2)}`);
        }
        if (details.changeDue != null || sale.changeDue != null) {
            lines.push(`Change Due: ${Number(details.changeDue ?? sale.changeDue).toFixed(2)}`);
        }
        return lines;
    }

    const pairs = [
        ['Bank', details.bankName],
        ['Account Name', details.accountName],
        ['Account No.', details.accountNumber],
        ['Branch', details.branch],
        ['Till / Paybill', details.tillNumber],
        ['Reference', details.reference],
        ['Transaction Code', details.transactionCode],
        ['Paid By', details.payerName],
        ['Payer Phone', details.payerPhone],
        ['Paid Amount', details.amount != null ? Number(details.amount).toFixed(2) : null],
        ['Payment Date', details.paymentDate],
    ];
    pairs.forEach(([label, val]) => {
        if (val !== null && val !== undefined && String(val).trim() !== '') {
            lines.push(`${label}: ${val}`);
        }
    });
    return lines;
}

export function paymentDetailSingleLine(sale = {}) {
    const details = sale.paymentDetails || {};
    if (details.kind === 'cash' || String(details.method || sale.paymentMethod).toLowerCase() === 'cash') {
        const tendered = details.cashTendered ?? sale.cashTendered;
        const change = details.changeDue ?? sale.changeDue;
        return tendered != null
            ? `Cash (Tendered: ${Number(tendered).toFixed(2)}, Change: ${Number(change || 0).toFixed(2)})`
            : 'Cash';
    }
    const parts = [
        details.method || sale.paymentMethod,
        details.bankName,
        details.accountNumber ? `A/C ${details.accountNumber}` : '',
        details.tillNumber ? `Till ${details.tillNumber}` : '',
        details.transactionCode ? `Txn ${details.transactionCode}` : '',
        details.reference ? `Ref ${details.reference}` : '',
        details.payerName,
    ].filter(Boolean);
    return parts.join(' | ');
}
