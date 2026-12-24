export const DEFAULT_PAYMENT_OPTIONS = [
    {
        id: 'cash',
        label: 'Cash',
        kind: 'cash',
        enabled: true,
        bankName: '',
        accountName: '',
        accountNumber: '',
        branch: '',
        tillNumber: '',
        instructions: 'Receive cash and automatically calculate change due.',
    },
    {
        id: 'mpesa',
        label: 'M-Pesa',
        kind: 'mobile',
        enabled: true,
        bankName: 'Safaricom M-Pesa',
        accountName: '',
        accountNumber: '',
        branch: '',
        tillNumber: '',
        instructions: 'Confirm M-Pesa SMS and paste it below to auto-capture the transaction code.',
    },
    {
        id: 'card',
        label: 'Card',
        kind: 'card',
        enabled: true,
        bankName: '',
        accountName: '',
        accountNumber: '',
        branch: '',
        tillNumber: '',
        instructions: 'Capture the card approval / transaction reference.',
    },
    {
        id: 'bank-transfer',
        label: 'Bank Transfer',
        kind: 'bank',
        enabled: true,
        bankName: 'Equity Bank',
        accountName: '',
        accountNumber: '',
        branch: '',
        tillNumber: '',
        instructions: 'Paste the bank confirmation SMS to auto-fill the transaction reference and payer.',
    },
    {
        id: 'kcb-bank',
        label: 'KCB Bank',
        kind: 'bank',
        enabled: true,
        bankName: 'KCB Bank',
        accountName: '',
        accountNumber: '',
        branch: '',
        tillNumber: '',
        instructions: 'Paste the KCB confirmation SMS to auto-fill the transaction reference.',
    },
    {
        id: 'coop-bank',
        label: 'Co-operative Bank',
        kind: 'bank',
        enabled: true,
        bankName: 'Co-operative Bank',
        accountName: '',
        accountNumber: '',
        branch: '',
        tillNumber: '',
        instructions: 'Paste the bank confirmation SMS to auto-fill the transaction reference.',
    },
];

export const STAFF_ACCOUNTS = [
    {
        id: 1,
        name: 'Lawrence Ouma',
        email: 'admin@dukaglass.co.ke',
        role: 'Admin',
    },
];

export const INITIAL_SHOP_SETTINGS = {
    shopName: 'Doclawtech-POS',
    location: 'Nairobi, Kenya',
    kraPin: '',
    currency: 'KES',
    vatRate: 16,
    receiptFooter: 'Thank you for shopping with doclawtech enterprises',
    paymentOptions: DEFAULT_PAYMENT_OPTIONS,
};

export const INITIAL_PRODUCTS = [];

export const INITIAL_CUSTOMERS = [];

export const INITIAL_EXPENSES = [];

export const INITIAL_SALES_HISTORY = [];
