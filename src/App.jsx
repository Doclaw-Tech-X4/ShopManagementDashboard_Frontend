import { useState } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Receipt,
  Users,
  BarChart3,
  Settings,
  Search,
  Trash2,
  Store,
  PauseCircle,
  Clock,
  Printer,
  X,
  Plus,
  AlertTriangle,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Eye,
  Lock,
  Unlock,
  Download,
  UserPlus,
  Award,
  CheckCircle2,
} from 'lucide-react';

const INITIAL_PRODUCTS = [
  { id: 1, sku: 'ACC-001', name: 'Wireless Mouse', category: 'Accessories', price: 1850, cost: 1200, stock: 24, minStock: 10 },
  { id: 2, sku: 'ACC-002', name: 'USB-C Hub 7-in-1', category: 'Accessories', price: 3200, cost: 2100, stock: 12, minStock: 8 },
  { id: 3, sku: 'PER-001', name: 'Mechanical Keyboard', category: 'Peripherals', price: 6500, cost: 4500, stock: 4, minStock: 6 },
  { id: 4, sku: 'DIS-001', name: '27" IPS Monitor', category: 'Displays', price: 24500, cost: 19000, stock: 5, minStock: 5 },
  { id: 5, sku: 'ACC-003', name: 'Laptop Stand Aluminum', category: 'Accessories', price: 2400, cost: 1500, stock: 19, minStock: 8 },
  { id: 6, sku: 'STR-001', name: '1TB NVMe SSD', category: 'Storage', price: 9800, cost: 7400, stock: 14, minStock: 5 },
  { id: 7, sku: 'NET-001', name: 'Cat6 Ethernet 10m', category: 'Networking', price: 950, cost: 500, stock: 40, minStock: 15 },
  { id: 8, sku: 'PWR-001', name: '65W GaN Charger', category: 'Power', price: 2900, cost: 1950, stock: 16, minStock: 10 },
];

const INITIAL_SALES = [
  {
    receiptNo: 'RCP-849201',
    date: '10/12/2026, 10:15 AM',
    customerName: 'Mwai Leon Wangendo',
    items: [
      { id: 3, name: 'Mechanical Keyboard', price: 6500, cost: 4500, qty: 1 },
      { id: 1, name: 'Wireless Mouse', price: 1850, cost: 1200, qty: 1 },
    ],
    subtotal: 8350,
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
    tax: 3136,
    total: 22736,
    profit: 4800,
    paymentMethod: 'Card',
  },
];

const INITIAL_CUSTOMERS = [
  { id: 1, name: 'Mwai Leon Wangendo', phone: '+254 712 345 678', totalSpent: 28450, visits: 4, points: 284 },
  { id: 2, name: 'Naomi Wambui', phone: '+254 723 987 654', totalSpent: 14200, visits: 2, points: 142 },
  { id: 3, name: 'Baraka Musembi', phone: '+254 701 112 233', totalSpent: 46900, visits: 7, points: 469 },
];

const INITIAL_EXPENSES = [
  { id: 1, title: 'Shop Electricity Token', category: 'Utilities', amount: 1500, date: '10/12/2026' },
  { id: 2, title: 'Thermal Paper Rolls (Box)', category: 'Supplies', amount: 850, date: '09/12/2026' },
];

const STAFF_ACCOUNTS = [
  { id: 1, name: 'Lawrence Ouma', role: 'Admin', pin: '1234' },
  { id: 2, name: 'Register Cashier #2', role: 'Cashier', pin: '0000' },
];

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'pos', label: 'POS Terminal', icon: ShoppingCart },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'sales', label: 'Sales & Orders', icon: Receipt },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function App() {
  // Lock Screen & Staff State
  const [isLocked, setIsLocked] = useState(false);
  const [currentStaff, setCurrentStaff] = useState(STAFF_ACCOUNTS[0]);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Navigation & Shop Settings State
  const [activePage, setActivePage] = useState('pos');
  const [shopSettings, setShopSettings] = useState({
    shopName: 'DukaGlass Electronics',
    location: 'Gatundu / Nairobi, Kenya',
    kraPin: 'P051234567X',
    currency: 'KES',
    vatRate: 16,
    receiptFooter: 'Thank you for shopping with us!',
  });
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Core Store State
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [salesHistory, setSalesHistory] = useState(INITIAL_SALES);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);

  // POS State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [cart, setCart] = useState([
    { id: 1, name: 'Wireless Mouse', price: 1850, cost: 1200, qty: 1 },
    { id: 8, name: '65W GaN Charger', price: 2900, cost: 1950, qty: 1 },
  ]);
  const [heldOrders, setHeldOrders] = useState([]);
  const [showHeld, setShowHeld] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [receiptData, setReceiptData] = useState(null);

  // Inventory, Sales, Customer & Expense Form State
  const [invSearch, setInvSearch] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProduct, setNewProduct] = useState({
    sku: '',
    name: '',
    category: 'Accessories',
    price: '',
    cost: '',
    stock: '',
    minStock: '5',
  });
  const [salesSearch, setSalesSearch] = useState('');
  const [custSearch, setCustSearch] = useState('');
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' });
  const [newExpense, setNewExpense] = useState({ title: '', category: 'Utilities', amount: '' });

  // PIN Unlock Handler
  const handlePinSubmit = (e) => {
    e.preventDefault();
    const matched = STAFF_ACCOUNTS.find((s) => s.pin === pinInput);
    if (matched) {
      setCurrentStaff(matched);
      setIsLocked(false);
      setPinInput('');
      setPinError('');
    } else {
      setPinError('Invalid PIN. Try 1234 (Admin) or 0000 (Cashier).');
    }
  };

  // Derived POS Data
  const categories = ['All', ...new Set(products.map((p) => p.category))];
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  // Cart Actions
  const addToCart = (product) => {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    const prod = products.find((p) => p.id === id);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = item.qty + delta;
          if (prod && nextQty > prod.stock) return item;
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const rawSubtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const discountAmount = Math.round(rawSubtotal * (discountPercent / 100));
  const subtotal = rawSubtotal - discountAmount;
  const tax = Math.round(subtotal * (Number(shopSettings.vatRate) / 100));
  const total = subtotal + tax;

  // Hold & Resume Orders
  const handleHoldOrder = () => {
    if (cart.length === 0) return;
    const newHeld = {
      id: `HOLD-${Date.now().toString().slice(-4)}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      items: cart,
      total,
    };
    setHeldOrders((prev) => [newHeld, ...prev]);
    setCart([]);
    setShowHeld(true);
  };

  const handleResumeOrder = (order) => {
    setCart(order.items);
    setHeldOrders((prev) => prev.filter((o) => o.id !== order.id));
    if (heldOrders.length <= 1) setShowHeld(false);
  };

  // Checkout: Deduct Stock, Credit Customer Loyalty, Log Sale, Open Receipt
  const handleCheckout = () => {
    if (cart.length === 0) return;

    const totalCost = cart.reduce((sum, item) => sum + (item.cost || 0) * item.qty, 0);
    const linkedCustomer = customers.find((c) => String(c.id) === String(selectedCustomerId));

    const saleRecord = {
      receiptNo: `RCP-${Math.floor(100000 + Math.random() * 900000)}`,
      date: new Date().toLocaleString(),
      customerName: linkedCustomer ? linkedCustomer.name : 'Walk-in Customer',
      items: [...cart],
      subtotal,
      discountAmount,
      tax,
      total,
      profit: subtotal - totalCost,
      paymentMethod,
    };

    // Deduct sold quantities from inventory
    setProducts((prev) =>
      prev.map((prod) => {
        const soldItem = cart.find((c) => c.id === prod.id);
        return soldItem
          ? { ...prod, stock: Math.max(0, prod.stock - soldItem.qty) }
          : prod;
      })
    );

    // Update customer loyalty points & spend
    if (linkedCustomer) {
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === linkedCustomer.id
            ? {
              ...c,
              totalSpent: c.totalSpent + total,
              visits: c.visits + 1,
              points: c.points + Math.floor(total / 100),
            }
            : c
        )
      );
    }

    setSalesHistory((prev) => [saleRecord, ...prev]);
    setReceiptData(saleRecord);
    setCart([]);
    setDiscountPercent(0);
    setSelectedCustomerId('');
  };

  // Add Product Handler
  const handleCreateProduct = (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price) return;
    const created = {
      id: Date.now(),
      sku: newProduct.sku || `SKU-${Date.now().toString().slice(-4)}`,
      name: newProduct.name,
      category: newProduct.category,
      price: Number(newProduct.price),
      cost: Number(newProduct.cost) || 0,
      stock: Number(newProduct.stock) || 0,
      minStock: Number(newProduct.minStock) || 5,
    };
    setProducts((prev) => [created, ...prev]);
    setNewProduct({ sku: '', name: '', category: 'Accessories', price: '', cost: '', stock: '', minStock: '5' });
    setShowAddProduct(false);
  };

  // Add Customer Handler
  const handleCreateCustomer = (e) => {
    e.preventDefault();
    if (!newCustomer.name) return;
    setCustomers((prev) => [
      { id: Date.now(), name: newCustomer.name, phone: newCustomer.phone || 'N/A', totalSpent: 0, visits: 0, points: 0 },
      ...prev,
    ]);
    setNewCustomer({ name: '', phone: '' });
    setShowAddCustomer(false);
  };

  // Add Expense Handler
  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!newExpense.title || !newExpense.amount) return;
    setExpenses((prev) => [
      {
        id: Date.now(),
        title: newExpense.title,
        category: newExpense.category,
        amount: Number(newExpense.amount),
        date: new Date().toLocaleDateString(),
      },
      ...prev,
    ]);
    setNewExpense({ title: '', category: 'Utilities', amount: '' });
  };

  // Export CSV Report
  const handleExportCSV = () => {
    const headers = ['Receipt No,Date,Customer,Payment Method,Subtotal,Tax,Total,Gross Profit'];
    const rows = salesHistory.map(
      (s) =>
        `"${s.receiptNo}","${s.date}","${s.customerName}","${s.paymentMethod}",${s.subtotal},${s.tax},${s.total},${s.profit}`
    );
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Computed Analytics Metrics
  const totalRevenue = salesHistory.reduce((sum, s) => sum + s.total, 0);
  const grossProfit = salesHistory.reduce((sum, s) => sum + s.profit, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossProfit - totalExpenses;
  const lowStockItems = products.filter((p) => p.stock <= p.minStock);

  // Payment Breakdown
  const paymentTotals = ['M-Pesa', 'Cash', 'Card'].map((method) => ({
    method,
    amount: salesHistory.filter((s) => s.paymentMethod === method).reduce((sum, s) => sum + s.total, 0),
  }));

  // Top Selling Products
  const productSalesMap = {};
  salesHistory.forEach((sale) => {
    sale.items.forEach((item) => {
      if (!productSalesMap[item.name]) productSalesMap[item.name] = { name: item.name, qty: 0, revenue: 0 };
      productSalesMap[item.name].qty += item.qty;
      productSalesMap[item.name].revenue += item.price * item.qty;
    });
  });
  const topProducts = Object.values(productSalesMap).sort((a, b) => b.revenue - a.revenue);

  // ==================== LOCK SCREEN VIEW ====================
  if (isLocked) {
    return (
      <>
        <div className="ambient-bg">
          <div className="orb orb-1" />
          <div className="orb orb-2" />
          <div className="orb orb-3" />
        </div>

        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '20px' }}>
          <form onSubmit={handlePinSubmit} className="glass-panel" style={{ width: '100%', maxWidth: '360px', padding: '32px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="brand-badge" style={{ margin: '0 auto', width: '48px', height: '48px' }}>
              <Lock size={22} />
            </div>
            <div>
              <h2>{shopSettings.shopName}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '4px' }}>
                Enter Staff PIN to unlock Register #01
              </p>
            </div>

            <input
              type="password"
              maxLength={4}
              placeholder="••••"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              autoFocus
              style={{
                textAlign: 'center',
                fontSize: '1.6rem',
                letterSpacing: '10px',
                padding: '12px',
                borderRadius: '14px',
                border: '1px solid var(--glass-border)',
                background: 'rgba(255,255,255,0.8)',
                outline: 'none',
              }}
            />

            {pinError && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 600 }}>{pinError}</p>}

            <button type="submit" className="checkout-btn" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
              <Unlock size={18} /> Unlock Terminal
            </button>

            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Demo PINs: <strong>1234</strong> (Admin) • <strong>0000</strong> (Cashier)
            </p>
          </form>
        </div>
      </>
    );
  }

  return (
    <>
      <div className="ambient-bg">
        <div className="orb orb-1" />
        <div className="orb orb-2" />
        <div className="orb orb-3" />
      </div>

      <div className="app-shell">
        {/* Glass Sidebar */}
        <aside className="sidebar glass-panel">
          <div>
            <div className="brand">
              <div className="brand-badge">
                <Store size={20} />
              </div>
              <span style={{ fontSize: '1.05rem' }}>{shopSettings.shopName.split(' ')[0]}</span>
            </div>

            <nav className="nav-links">
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  className={`nav-item ${activePage === id ? 'active' : ''}`}
                  onClick={() => setActivePage(id)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {id === 'inventory' && lowStockItems.length > 0 && (
                    <span className="badge-count" style={{ marginLeft: 'auto', background: 'var(--danger)' }}>
                      {lowStockItems.length}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </div>

          <div className="glass-panel" style={{ padding: '12px', borderRadius: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '0.8rem', fontWeight: 700 }}>{currentStaff.name}</p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{currentStaff.role} • #01</p>
            </div>
            <button
              onClick={() => setIsLocked(true)}
              className="icon-pill-btn"
              title="Lock Screen"
              style={{ padding: '8px' }}
            >
              <Lock size={15} />
            </button>
          </div>
        </aside>

        {/* ==================== 1. POS TERMINAL ==================== */}
        {activePage === 'pos' && (
          <main className="pos-workspace">
            <section className="catalog-section">
              <div className="top-bar glass-panel">
                <div className="search-box">
                  <Search size={18} color="var(--text-muted)" />
                  <input
                    type="text"
                    placeholder="Search product name or SKU..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              <div className="category-pills">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    className={`pill ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="product-grid">
                {filteredProducts.map((product) => {
                  const outOfStock = product.stock === 0;
                  return (
                    <div
                      key={product.id}
                      className="product-card glass-panel"
                      onClick={() => addToCart(product)}
                      style={{ opacity: outOfStock ? 0.5 : 1, cursor: outOfStock ? 'not-allowed' : 'pointer' }}
                    >
                      <div>
                        <span className="product-tag">{product.category}</span>
                        <h4 className="product-title">{product.name}</h4>
                      </div>
                      <div className="product-meta">
                        <span className="product-price">
                          {shopSettings.currency} {product.price.toLocaleString()}
                        </span>
                        <span
                          className="stock-badge"
                          style={{
                            color: product.stock <= product.minStock ? 'var(--danger)' : 'var(--text-muted)',
                            fontWeight: product.stock <= product.minStock ? 700 : 400,
                          }}
                        >
                          {outOfStock ? 'Out of stock' : `${product.stock} left`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right Cart Panel */}
            <aside className="cart-panel glass-panel">
              <div className="cart-header">
                <h3>Current Order</h3>
                <div className="cart-actions">
                  <button className="icon-pill-btn" onClick={handleHoldOrder} title="Park current order">
                    <PauseCircle size={15} />
                    <span>Hold</span>
                  </button>

                  <button className="icon-pill-btn" onClick={() => setShowHeld(!showHeld)} title="View held orders">
                    <Clock size={15} />
                    {heldOrders.length > 0 && <span className="badge-count">{heldOrders.length}</span>}
                  </button>

                  <button
                    onClick={() => setCart([])}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', marginLeft: '4px' }}
                    title="Clear Cart"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>

              {/* Customer & Discount Selector */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 95px', gap: '8px', marginTop: '10px' }}>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: '1px solid var(--glass-border)',
                    background: 'rgba(255,255,255,0.75)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    outline: 'none',
                  }}
                >
                  <option value="">Walk-in Customer</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '10px',
                    border: '1px solid var(--glass-border)',
                    background: 'rgba(255,255,255,0.75)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    outline: 'none',
                  }}
                >
                  <option value={0}>0% Disc</option>
                  <option value={5}>5% Disc</option>
                  <option value={10}>10% Disc</option>
                  <option value={15}>15% Disc</option>
                </select>
              </div>

              {showHeld && (
                <div className="held-drawer">
                  {heldOrders.length === 0 ? (
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                      No held orders
                    </p>
                  ) : (
                    heldOrders.map((order) => (
                      <div key={order.id} className="held-item">
                        <div>
                          <strong>{order.id}</strong> • {order.time}
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                            {order.items.length} items • {shopSettings.currency} {order.total.toLocaleString()}
                          </div>
                        </div>
                        <button className="resume-btn" onClick={() => handleResumeOrder(order)}>
                          Resume
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}

              <div className="cart-items">
                {cart.length === 0 ? (
                  <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '40px' }}>
                    Tap a product to start an order
                  </p>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="cart-item">
                      <div>
                        <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</p>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {shopSettings.currency} {(item.price * item.qty).toLocaleString()}
                        </p>
                      </div>
                      <div className="qty-controls">
                        <button className="qty-btn" onClick={() => updateQty(item.id, -1)}>
                          -
                        </button>
                        <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.qty}</span>
                        <button className="qty-btn" onClick={() => updateQty(item.id, 1)}>
                          +
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="cart-summary">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>
                    {shopSettings.currency} {rawSubtotal.toLocaleString()}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="summary-row" style={{ color: 'var(--success)', fontWeight: 600 }}>
                    <span>Discount ({discountPercent}%)</span>
                    <span>
                      -{shopSettings.currency} {discountAmount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="summary-row">
                  <span>VAT ({shopSettings.vatRate}%)</span>
                  <span>
                    {shopSettings.currency} {tax.toLocaleString()}
                  </span>
                </div>
                <div className="summary-total">
                  <span>Total</span>
                  <span>
                    {shopSettings.currency} {total.toLocaleString()}
                  </span>
                </div>

                <div className="payment-methods">
                  {['M-Pesa', 'Cash', 'Card'].map((method) => (
                    <button
                      key={method}
                      className={`pay-btn ${paymentMethod === method ? 'selected' : ''}`}
                      onClick={() => setPaymentMethod(method)}
                    >
                      {method}
                    </button>
                  ))}
                </div>

                <button className="checkout-btn" onClick={handleCheckout}>
                  Charge {shopSettings.currency} {total.toLocaleString()}
                </button>
              </div>
            </aside>
          </main>
        )}

        {/* ==================== 2. OVERVIEW DASHBOARD ==================== */}
        {activePage === 'overview' && (
          <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="glass-panel" style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2>Shop Overview</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Live performance & stock snapshot</p>
              </div>
              <button className="checkout-btn" style={{ width: 'auto', padding: '10px 18px', fontSize: '0.9rem' }} onClick={() => setActivePage('pos')}>
                Open POS Terminal
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
              {[
                { label: 'Total Revenue', val: `${shopSettings.currency} ${totalRevenue.toLocaleString()}`, icon: DollarSign, color: 'var(--primary)' },
                { label: 'Net Profit', val: `${shopSettings.currency} ${netProfit.toLocaleString()}`, icon: TrendingUp, color: 'var(--success)' },
                { label: 'Completed Sales', val: salesHistory.length, icon: ShoppingBag, color: '#8b5cf6' },
                { label: 'Low Stock Alerts', val: lowStockItems.length, icon: AlertTriangle, color: 'var(--danger)' },
              ].map(({ label, val, icon: Icon, color }) => (
                <div key={label} className="glass-panel" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>{label}</p>
                    <h3 style={{ fontSize: '1.35rem', marginTop: '6px' }}>{val}</h3>
                  </div>
                  <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'rgba(255,255,255,0.8)', display: 'grid', placeItems: 'center', color }}>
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
                        <strong>{sale.receiptNo}</strong> • <span style={{ fontSize: '0.82rem' }}>{sale.customerName}</span>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {sale.date} • {sale.paymentMethod}
                        </p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <strong>
                          {shopSettings.currency} {sale.total.toLocaleString()}
                        </strong>
                        <p style={{ fontSize: '0.75rem', color: 'var(--success)' }}>
                          +{shopSettings.currency} {sale.profit.toLocaleString()} profit
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-panel" style={{ padding: '22px' }}>
                <h3 style={{ marginBottom: '14px' }}>Low Stock Watchlist</h3>
                {lowStockItems.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>All products are well stocked.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {lowStockItems.map((item) => (
                      <div key={item.id} className="cart-item">
                        <div>
                          <strong>{item.name}</strong>
                          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>SKU: {item.sku}</p>
                        </div>
                        <span style={{ background: 'rgba(239, 68, 68, 0.15)', color: 'var(--danger)', padding: '4px 10px', borderRadius: '999px', fontSize: '0.78rem', fontWeight: 700 }}>
                          {item.stock} left
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </main>
        )}

        {/* ==================== 3. INVENTORY MANAGER ==================== */}
        {activePage === 'inventory' && (
          <main className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
              <h2>Inventory & Products</h2>
              <div style={{ display: 'flex', gap: '12px', flex: 1, maxWidth: '520px' }}>
                <div className="search-box">
                  <Search size={16} color="var(--text-muted)" />
                  <input
                    type="text"
                    placeholder="Filter by name or SKU..."
                    value={invSearch}
                    onChange={(e) => setInvSearch(e.target.value)}
                  />
                </div>
                <button
                  className="checkout-btn"
                  style={{ width: 'auto', padding: '10px 16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
                  onClick={() => setShowAddProduct(true)}
                >
                  <Plus size={16} /> Add Product
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.8)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '12px' }}>SKU</th>
                    <th style={{ padding: '12px' }}>Product</th>
                    <th style={{ padding: '12px' }}>Category</th>
                    <th style={{ padding: '12px' }}>Cost</th>
                    <th style={{ padding: '12px' }}>Selling Price</th>
                    <th style={{ padding: '12px' }}>Stock</th>
                    <th style={{ padding: '12px' }}>Quick Restock</th>
                  </tr>
                </thead>
                <tbody>
                  {products
                    .filter((p) => p.name.toLowerCase().includes(invSearch.toLowerCase()) || p.sku.toLowerCase().includes(invSearch.toLowerCase()))
                    .map((prod) => (
                      <tr key={prod.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.5)' }}>
                        <td style={{ padding: '12px', fontWeight: 600 }}>{prod.sku}</td>
                        <td style={{ padding: '12px', fontWeight: 700 }}>{prod.name}</td>
                        <td style={{ padding: '12px' }}><span className="product-tag">{prod.category}</span></td>
                        <td style={{ padding: '12px' }}>{shopSettings.currency} {prod.cost.toLocaleString()}</td>
                        <td style={{ padding: '12px', fontWeight: 600 }}>{shopSettings.currency} {prod.price.toLocaleString()}</td>
                        <td style={{ padding: '12px' }}>
                          <span
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              background: prod.stock <= prod.minStock ? 'rgba(239,68,68,0.15)' : 'rgba(16,185,129,0.15)',
                              color: prod.stock <= prod.minStock ? 'var(--danger)' : 'var(--success)',
                            }}
                          >
                            {prod.stock} units
                          </span>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <button
                            className="icon-pill-btn"
                            onClick={() =>
                              setProducts((prev) =>
                                prev.map((item) => (item.id === prod.id ? { ...item, stock: item.stock + 5 } : item))
                              )
                            }
                          >
                            +5 Stock
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </main>
        )}

        {/* ==================== 4. SALES & ORDERS HISTORY ==================== */}
        {activePage === 'sales' && (
          <main className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2>Sales & Orders History</h2>
              <div className="search-box" style={{ maxWidth: '320px' }}>
                <Search size={16} color="var(--text-muted)" />
                <input
                  type="text"
                  placeholder="Search receipt #, customer, payment..."
                  value={salesSearch}
                  onChange={(e) => setSalesSearch(e.target.value)}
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
                {salesHistory
                  .filter(
                    (s) =>
                      s.receiptNo.toLowerCase().includes(salesSearch.toLowerCase()) ||
                      s.customerName.toLowerCase().includes(salesSearch.toLowerCase()) ||
                      s.paymentMethod.toLowerCase().includes(salesSearch.toLowerCase())
                  )
                  .map((sale) => (
                    <tr key={sale.receiptNo} style={{ borderBottom: '1px solid rgba(255,255,255,0.5)' }}>
                      <td style={{ padding: '12px', fontWeight: 700 }}>{sale.receiptNo}</td>
                      <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{sale.date}</td>
                      <td style={{ padding: '12px' }}>{sale.customerName}</td>
                      <td style={{ padding: '12px' }}><span className="product-tag">{sale.paymentMethod}</span></td>
                      <td style={{ padding: '12px', fontWeight: 700 }}>{shopSettings.currency} {sale.total.toLocaleString()}</td>
                      <td style={{ padding: '12px' }}>
                        <button className="icon-pill-btn" onClick={() => setReceiptData(sale)}>
                          <Eye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </main>
        )}

        {/* ==================== 5. CUSTOMERS (CRM) ==================== */}
        {activePage === 'customers' && (
          <main className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
              <h2>Customers & Loyalty</h2>
              <div style={{ display: 'flex', gap: '12px', flex: 1, maxWidth: '500px' }}>
                <div className="search-box">
                  <Search size={16} color="var(--text-muted)" />
                  <input
                    type="text"
                    placeholder="Search customer name or phone..."
                    value={custSearch}
                    onChange={(e) => setCustSearch(e.target.value)}
                  />
                </div>
                <button
                  className="checkout-btn"
                  style={{ width: 'auto', padding: '10px 16px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}
                  onClick={() => setShowAddCustomer(true)}
                >
                  <UserPlus size={16} /> Add Customer
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
              {customers
                .filter((c) => c.name.toLowerCase().includes(custSearch.toLowerCase()) || c.phone.includes(custSearch))
                .map((cust) => (
                  <div key={cust.id} className="glass-panel" style={{ padding: '18px', background: 'rgba(255,255,255,0.72)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h4 style={{ fontSize: '1rem' }}>{cust.name}</h4>
                        <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '2px' }}>{cust.phone}</p>
                      </div>
                      <span className="product-tag" style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Award size={13} /> {cust.points} pts
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '16px', paddingTop: '12px', borderTop: '1px solid rgba(255,255,255,0.8)', fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{cust.visits} purchases</span>
                      <strong>
                        {shopSettings.currency} {cust.totalSpent.toLocaleString()}
                      </strong>
                    </div>
                  </div>
                ))}
            </div>
          </main>
        )}

        {/* ==================== 6. REPORTS & ANALYTICS ==================== */}
        {activePage === 'reports' && (
          <main style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="glass-panel" style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2>Financial Reports & Analytics</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Profit margins, payment mix, and daily expenses</p>
              </div>
              <button
                className="checkout-btn"
                style={{ width: 'auto', padding: '10px 18px', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '8px' }}
                onClick={handleExportCSV}
              >
                <Download size={16} /> Export CSV
              </button>
            </div>

            {/* P&L Summary */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
              {[
                { label: 'Gross Revenue', val: totalRevenue, color: 'var(--primary)' },
                { label: 'Gross Product Profit', val: grossProfit, color: '#0ea5e9' },
                { label: 'Operating Expenses', val: totalExpenses, color: 'var(--danger)' },
                { label: 'Net Profit', val: netProfit, color: 'var(--success)' },
              ].map((item) => (
                <div key={item.label} className="glass-panel" style={{ padding: '20px' }}>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>{item.label}</p>
                  <h3 style={{ fontSize: '1.35rem', marginTop: '6px', color: item.color }}>
                    {shopSettings.currency} {item.val.toLocaleString()}
                  </h3>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              {/* Payment Breakdown & Top Sellers */}
              <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <h3 style={{ marginBottom: '12px' }}>Revenue by Payment Method</h3>
                  {paymentTotals.map((p) => {
                    const pct = totalRevenue > 0 ? Math.round((p.amount / totalRevenue) * 100) : 0;
                    return (
                      <div key={p.method} style={{ marginBottom: '10px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '4px' }}>
                          <strong>{p.method}</strong>
                          <span>
                            {shopSettings.currency} {p.amount.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div style={{ height: '8px', borderRadius: '999px', background: 'rgba(255,255,255,0.7)', overflow: 'hidden' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: 'var(--primary)', borderRadius: '999px' }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div>
                  <h3 style={{ marginBottom: '10px' }}>Top Selling Products</h3>
                  {topProducts.slice(0, 4).map((tp) => (
                    <div key={tp.name} className="cart-item" style={{ marginBottom: '8px' }}>
                      <span>
                        <strong>{tp.name}</strong> ({tp.qty} sold)
                      </span>
                      <strong>
                        {shopSettings.currency} {tp.revenue.toLocaleString()}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>

              {/* Expense Logger */}
              <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h3>Shop Expense Log</h3>
                <form onSubmit={handleAddExpense} style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 100px auto', gap: '8px' }}>
                  <input
                    type="text"
                    placeholder="Expense title..."
                    required
                    value={newExpense.title}
                    onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                    style={{ padding: '9px 12px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.8)', outline: 'none', fontSize: '0.85rem' }}
                  />
                  <select
                    value={newExpense.category}
                    onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                    style={{ padding: '9px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.8)', outline: 'none', fontSize: '0.85rem' }}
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
                    style={{ padding: '9px 10px', borderRadius: '10px', border: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.8)', outline: 'none', fontSize: '0.85rem' }}
                  />
                  <button type="submit" className="checkout-btn" style={{ padding: '9px 14px', fontSize: '0.85rem' }}>
                    Add
                  </button>
                </form>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
                  {expenses.map((exp) => (
                    <div key={exp.id} className="cart-item">
                      <div>
                        <strong>{exp.title}</strong>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {exp.category} • {exp.date}
                        </p>
                      </div>
                      <strong style={{ color: 'var(--danger)' }}>
                        -{shopSettings.currency} {exp.amount.toLocaleString()}
                      </strong>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </main>
        )}

        {/* ==================== 7. SETTINGS ==================== */}
        {activePage === 'settings' && (
          <main className="glass-panel" style={{ padding: '28px', maxWidth: '680px' }}>
            <h2>Shop & Receipt Settings</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '20px' }}>
              Changes apply immediately to POS tax calculations and printed receipts.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSettingsSaved(true);
                setTimeout(() => setSettingsSaved(false), 2500);
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
            >
              {[
                { label: 'Shop / Business Name', key: 'shopName', type: 'text' },
                { label: 'Store Address / Location', key: 'location', type: 'text' },
                { label: 'Tax / KRA PIN', key: 'kraPin', type: 'text' },
                { label: 'Currency Symbol', key: 'currency', type: 'text' },
                { label: 'VAT / Tax Rate (%)', key: 'vatRate', type: 'number' },
                { label: 'Receipt Footer Note', key: 'receiptFooter', type: 'text' },
              ].map((field) => (
                <div key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label style={{ fontSize: '0.84rem', fontWeight: 700 }}>{field.label}</label>
                  <input
                    type={field.type}
                    value={shopSettings[field.key]}
                    onChange={(e) => setShopSettings({ ...shopSettings, [field.key]: e.target.value })}
                    style={{
                      padding: '11px 14px',
                      borderRadius: '12px',
                      border: '1px solid var(--glass-border)',
                      background: 'rgba(255,255,255,0.82)',
                      fontSize: '0.92rem',
                      outline: 'none',
                    }}
                  />
                </div>
              ))}

              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginTop: '8px' }}>
                <button type="submit" className="checkout-btn" style={{ width: 'auto', padding: '12px 24px' }}>
                  Save Preferences
                </button>
                {settingsSaved && (
                  <span style={{ color: 'var(--success)', fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={18} /> Settings updated!
                  </span>
                )}
              </div>
            </form>
          </main>
        )}
      </div>

      {/* ==================== ADD PRODUCT GLASS MODAL ==================== */}
      {showAddProduct && (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleCreateProduct}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Add New Product</h3>
              <button type="button" onClick={() => setShowAddProduct(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            {[
              { label: 'Product Name', key: 'name', type: 'text', placeholder: 'e.g. Logitech Webcam C920', required: true },
              { label: 'SKU Code', key: 'sku', type: 'text', placeholder: 'e.g. PER-004' },
              { label: 'Category', key: 'category', type: 'text', placeholder: 'Accessories' },
              { label: `Cost Price (${shopSettings.currency})`, key: 'cost', type: 'number', placeholder: '4500' },
              { label: `Selling Price (${shopSettings.currency})`, key: 'price', type: 'number', placeholder: '6200', required: true },
              { label: 'Initial Stock', key: 'stock', type: 'number', placeholder: '15' },
            ].map((field) => (
              <div key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>{field.label}</label>
                <input
                  type={field.type}
                  required={field.required}
                  placeholder={field.placeholder}
                  value={newProduct[field.key]}
                  onChange={(e) => setNewProduct({ ...newProduct, [field.key]: e.target.value })}
                  style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }}
                />
              </div>
            ))}

            <button type="submit" className="checkout-btn">
              Save Product
            </button>
          </form>
        </div>
      )}

      {/* ==================== ADD CUSTOMER GLASS MODAL ==================== */}
      {showAddCustomer && (
        <div className="modal-backdrop">
          <form className="modal-card" onSubmit={handleCreateCustomer}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3>Register Customer</h3>
              <button type="button" onClick={() => setShowAddCustomer(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Full Name</label>
              <input
                type="text"
                required
                placeholder="e.g. Jane Wanjiku"
                value={newCustomer.name}
                onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Phone Number</label>
              <input
                type="text"
                placeholder="+254 7XX XXX XXX"
                value={newCustomer.phone}
                onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }}
              />
            </div>

            <button type="submit" className="checkout-btn">
              Save Customer
            </button>
          </form>
        </div>
      )}

      {/* ==================== THERMAL RECEIPT MODAL ==================== */}
      {receiptData && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '1.05rem' }}>Receipt Preview</h3>
              <button onClick={() => setReceiptData(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={18} />
              </button>
            </div>

            <div id="printable-receipt" className="receipt-paper">
              <div className="receipt-center">
                <strong>{shopSettings.shopName.toUpperCase()}</strong>
                <div style={{ fontSize: '0.75rem' }}>
                  {shopSettings.location} • PIN: {shopSettings.kraPin}
                </div>
                <div style={{ fontSize: '0.72rem', marginTop: '4px' }}>
                  {receiptData.receiptNo} | {receiptData.date}
                </div>
                {receiptData.customerName && (
                  <div style={{ fontSize: '0.72rem' }}>Customer: {receiptData.customerName}</div>
                )}
              </div>

              <div className="receipt-divider" />

              {receiptData.items.map((item) => (
                <div key={item.id} className="receipt-row">
                  <span>
                    {item.qty}x {item.name}
                  </span>
                  <span>{(item.price * item.qty).toLocaleString()}</span>
                </div>
              ))}

              <div className="receipt-divider" />

              <div className="receipt-row">
                <span>Subtotal</span>
                <span>
                  {shopSettings.currency} {receiptData.subtotal.toLocaleString()}
                </span>
              </div>
              {receiptData.discountAmount > 0 && (
                <div className="receipt-row">
                  <span>Discount</span>
                  <span>
                    -{shopSettings.currency} {receiptData.discountAmount.toLocaleString()}
                  </span>
                </div>
              )}
              <div className="receipt-row">
                <span>VAT ({shopSettings.vatRate}%)</span>
                <span>
                  {shopSettings.currency} {receiptData.tax.toLocaleString()}
                </span>
              </div>
              <div className="receipt-row" style={{ fontWeight: 'bold', fontSize: '0.95rem', marginTop: '6px' }}>
                <span>TOTAL PAID</span>
                <span>
                  {shopSettings.currency} {receiptData.total.toLocaleString()}
                </span>
              </div>
              <div className="receipt-row" style={{ fontSize: '0.78rem', marginTop: '4px' }}>
                <span>Payment Mode</span>
                <span>{receiptData.paymentMethod}</span>
              </div>

              <div className="receipt-divider" />
              <div className="receipt-center" style={{ fontSize: '0.75rem', marginBottom: 0 }}>
                {shopSettings.receiptFooter}
              </div>
            </div>

            <div className="modal-footer-btns">
              <button
                className="icon-pill-btn"
                style={{ justifyContent: 'center', padding: '12px' }}
                onClick={() => window.print()}
              >
                <Printer size={16} />
                <span>Print Receipt</span>
              </button>
              <button
                className="checkout-btn"
                style={{ padding: '12px', fontSize: '0.9rem' }}
                onClick={() => setReceiptData(null)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}