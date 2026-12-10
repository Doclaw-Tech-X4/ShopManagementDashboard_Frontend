export const INITIAL_PRODUCTS = [
    { id: 1, sku: 'ACC-001', name: 'Wireless Mouse', category: 'Accessories', price: 1850, cost: 1200, stock: 24, minStock: 10 },
    { id: 2, sku: 'ACC-002', name: 'USB-C Hub 7-in-1', category: 'Accessories', price: 3200, cost: 2100, stock: 12, minStock: 8 },
    { id: 3, sku: 'PER-001', name: 'Mechanical Keyboard', category: 'Peripherals', price: 6500, cost: 4500, stock: 4, minStock: 6 },
    { id: 4, sku: 'DIS-001', name: '27" IPS Monitor', category: 'Displays', price: 24500, cost: 19000, stock: 5, minStock: 5 },
    { id: 5, sku: 'ACC-003', name: 'Laptop Stand Aluminum', category: 'Accessories', price: 2400, cost: 1500, stock: 19, minStock: 8 },
    { id: 6, sku: 'STR-001', name: '1TB NVMe SSD', category: 'Storage', price: 9800, cost: 7400, stock: 14, minStock: 5 },
    { id: 7, sku: 'NET-001', name: 'Cat6 Ethernet 10m', category: 'Networking', price: 950, cost: 500, stock: 40, minStock: 15 },
    { id: 8, sku: 'PWR-001', name: '65W GaN Charger', category: 'Power', price: 2900, cost: 1950, stock: 16, minStock: 10 },
];

export const INITIAL_SALES = [
    {
        receiptNo: 'RCP-849201',
        date: '10/12/2026, 10:15 AM',
        customerName: 'Mwai Leon Wangendo',
        items: [
            { id: 3, name: 'Mechanical Keyboard', price: 6500, cost: 4500, qty: 1 },
            { id: 1, name: 'Wireless Mouse', price: 1850, cost: 1200, qty: 1 },
        ],
        subtotal: 8350,
        discountAmount: 0,
        tax: 1336,
        total: 9686,
        profit: 2650,
        paymentMethod: 'M-Pesa',
    },
    {
        receiptNo: 'RCP-849202',
        date: '10/12/2026, 11:42 AM',
        customerName: 'Walk-in Customer',
        items: [{ id: 6, name: '1TB NVMe SSD', price: 9800, cost: 7400, qty: 2 }],
        subtotal: 19600,
        discountAmount: 0,
        tax: 3136,
        total: 22736,
        profit: 4800,
        paymentMethod: 'Card',
    },
];

export const INITIAL_CUSTOMERS = [
    { id: 1, name: 'Mwai Leon Wangendo', phone: '+254 712 345 678', totalSpent: 28450, visits: 4, points: 284 },
    { id: 2, name: 'Naomi Wambui', phone: '+254 723 987 654', totalSpent: 14200, visits: 2, points: 142 },
    { id: 3, name: 'Baraka Musembi', phone: '+254 701 112 233', totalSpent: 46900, visits: 7, points: 469 },
];

export const INITIAL_EXPENSES = [
    { id: 1, title: 'Shop Electricity Token', category: 'Utilities', amount: 1500, date: '10/12/2026' },
    { id: 2, title: 'Thermal Paper Rolls (Box)', category: 'Supplies', amount: 850, date: '09/12/2026' },
];

export const STAFF_ACCOUNTS = [
    { id: 1, name: 'Lawrence Ouma', role: 'Admin', pin: '1234' },
    { id: 2, name: 'Register Cashier #2', role: 'Cashier', pin: '0000' },
];

export const INITIAL_SHOP_SETTINGS = {
    shopName: 'DukaGlass Electronics',
    location: 'Gatundu / Nairobi, Kenya',
    kraPin: 'P051234567X',
    currency: 'KES',
    vatRate: 16,
    receiptFooter: 'Thank you for shopping with us!',
};