import { useState } from 'react';
import useLocalStorageState from './hooks/useLocalStorageState';
import {
  INITIAL_PRODUCTS,
  INITIAL_SALES,
  INITIAL_CUSTOMERS,
  INITIAL_EXPENSES,
  STAFF_ACCOUNTS,
  INITIAL_SHOP_SETTINGS,
} from './data/initialData';
import AmbientBackground from './components/layout/AmbientBackground';
import Sidebar from './components/layout/Sidebar';
import AuthView from './components/auth/AuthView';
import PosWorkspace from './components/pos/PosWorkspace';
import OverviewView from './components/overview/OverviewView';
import InventoryView from './components/inventory/InventoryView';
import SalesView from './components/sales/SalesView';
import CustomersView from './components/customers/CustomersView';
import ReportsView from './components/reports/ReportsView';
import SettingsView from './components/settings/SettingsView';
import ReceiptModal from './components/modals/ReceiptModal';
import ScannerModal from './components/modals/ScannerModal';

const INITIAL_AUTH_USERS = [
  {
    id: 1,
    name: 'Lawrence Ouma',
    email: 'admin@dukaglass.co.ke',
    password: 'password123',
    role: 'Admin',
    emailConfirmed: true,
    confirmationCode: '482910',
    resetToken: '',
  },
];

export default function App() {
  const [authUsers, setAuthUsers] = useLocalStorageState('dukaglass_auth_users_v1', INITIAL_AUTH_USERS);
  const [activeUser, setActiveUser] = useLocalStorageState('dukaglass_active_user_v1', null);
  const [pendingConfirmEmail, setPendingConfirmEmail] = useLocalStorageState('dukaglass_pending_confirm_v1', '');

  const [activePage, setActivePage] = useLocalStorageState('dukaglass_active_page_v1', 'pos');
  const [shopSettings, setShopSettings] = useLocalStorageState('dukaglass_settings_v1', INITIAL_SHOP_SETTINGS);

  const [products, setProducts] = useLocalStorageState('dukaglass_products_v1', INITIAL_PRODUCTS);
  const [salesHistory, setSalesHistory] = useLocalStorageState('dukaglass_sales_v1', INITIAL_SALES);
  const [customers, setCustomers] = useLocalStorageState('dukaglass_customers_v1', INITIAL_CUSTOMERS);
  const [expenses, setExpenses] = useLocalStorageState('dukaglass_expenses_v1', INITIAL_EXPENSES);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [cart, setCart] = useLocalStorageState('dukaglass_cart_v1', [
    { id: 1, name: 'Wireless Mouse', price: 1850, cost: 1200, qty: 1, unit: 'pcs' },
    { id: 8, name: '65W GaN Charger', price: 2900, cost: 1950, qty: 1, unit: 'pcs' },
  ]);
  const [heldOrders, setHeldOrders] = useLocalStorageState('dukaglass_held_orders_v1', []);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [receiptData, setReceiptData] = useState(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState('sell');
  const [scannedNewSku, setScannedNewSku] = useState('');

  const handleRegisterAccount = (newUser) => {
    const record = { ...newUser, resetToken: '' };
    setAuthUsers((prev) => [...prev, record]);
    setPendingConfirmEmail(record.email);
    return record;
  };

  const handleConfirmEmail = (targetEmail, code) => {
    const matched = authUsers.find(
      (u) => u.email.toLowerCase() === targetEmail.toLowerCase() && u.confirmationCode === code
    );
    if (!matched) return false;

    setAuthUsers((prev) =>
      prev.map((u) => (u.id === matched.id ? { ...u, emailConfirmed: true } : u))
    );
    if (pendingConfirmEmail.toLowerCase() === targetEmail.toLowerCase()) {
      setPendingConfirmEmail('');
    }
    return true;
  };

  const handleRequestPasswordReset = (targetEmail) => {
    const token = String(Math.floor(100000 + Math.random() * 900000));
    setAuthUsers((prev) =>
      prev.map((u) =>
        u.email.toLowerCase() === targetEmail.toLowerCase() ? { ...u, resetToken: token } : u
      )
    );
    return token;
  };

  const handleResetPassword = (targetEmail, token, newPassword) => {
    const matched = authUsers.find(
      (u) => u.email.toLowerCase() === targetEmail.toLowerCase() && u.resetToken === token
    );
    if (!matched) return false;

    setAuthUsers((prev) =>
      prev.map((u) =>
        u.id === matched.id ? { ...u, password: newPassword, resetToken: '' } : u
      )
    );
    return true;
  };

  if (!activeUser) {
    return (
      <AuthView
        shopName={shopSettings.shopName}
        users={authUsers}
        pendingConfirmationEmail={pendingConfirmEmail}
        onLoginSuccess={(user) => setActiveUser(user)}
        onRegisterAccount={handleRegisterAccount}
        onConfirmEmail={handleConfirmEmail}
        onRequestPasswordReset={handleRequestPasswordReset}
        onResetPassword={handleResetPassword}
      />
    );
  }

  const currentStaff = activeUser || STAFF_ACCOUNTS[0];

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
      return [...prev, { ...product, qty: 1, itemDiscountPct: 0 }];
    });
  };

  const updateQty = (id, delta) => {
    const prod = products.find((p) => p.id === id);
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== id) return item;
          const nextQty = Number((item.qty + delta).toFixed(3));
          if (nextQty <= 0) return { ...item, qty: 0 };
          if (prod && nextQty > prod.stock) return item;
          return { ...item, qty: nextQty };
        })
        .filter((item) => item.qty > 0)
    );
  };

  const setExactQty = (id, nextQty) => {
    const prod = products.find((p) => p.id === id);
    if (Number.isNaN(nextQty) || nextQty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    const capped = prod ? Math.min(nextQty, prod.stock) : nextQty;
    setCart((prev) => prev.map((item) => (item.id === id ? { ...item, qty: capped } : item)));
  };

  const updateItemDiscount = (id, itemDiscountPct) => {
    setCart((prev) => prev.map((item) => (item.id === id ? { ...item, itemDiscountPct } : item)));
  };

  const handleHoldOrder = (total) => {
    if (cart.length === 0) return;
    setHeldOrders((prev) => [
      {
        id: `HOLD-${Date.now().toString().slice(-4)}`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        items: cart,
        total,
      },
      ...prev,
    ]);
    setCart([]);
  };

  const handleResumeOrder = (order) => {
    setCart(order.items);
    setHeldOrders((prev) => prev.filter((o) => o.id !== order.id));
  };

  const handleCheckout = ({ lineItems, discountAmount, subtotal, tax, total }) => {
    if (cart.length === 0) return;

    const totalCost = (lineItems || cart).reduce(
      (sum, item) => sum + (item.cost || 0) * (item.qty || 0),
      0
    );
    const linkedCustomer = customers.find((c) => String(c.id) === String(selectedCustomerId));
    const now = new Date();

    const saleRecord = {
      receiptNo: `RCP-${Math.floor(100000 + Math.random() * 900000)}`,
      date: now.toLocaleString(),
      createdAt: now.toISOString(),
      customerName: linkedCustomer ? linkedCustomer.name : 'Walk-in Customer',
      items: lineItems ? [...lineItems] : [...cart],
      subtotal,
      discountAmount,
      tax,
      total,
      profit: subtotal - totalCost,
      paymentMethod,
      status: 'Completed',
    };

    setProducts((prev) =>
      prev.map((prod) => {
        const soldItem = cart.find((c) => c.id === prod.id);
        return soldItem
          ? { ...prod, stock: Math.max(0, Number((prod.stock - soldItem.qty).toFixed(3))) }
          : prod;
      })
    );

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

  const handleRestock = (productId, qty) => {
    setProducts((prev) =>
      prev.map((item) =>
        item.id === productId ? { ...item, stock: Number((item.stock + qty).toFixed(3)) } : item
      )
    );
  };

  const handleScanNewProduct = (code) => {
    setScannerOpen(false);
    setActivePage('inventory');
    setScannedNewSku(code);
  };

  const handleExportCSV = () => {
    const headers = ['Receipt No,Date,Customer,Payment Method,Subtotal,Tax,Total,Gross Profit,Status'];
    const rows = salesHistory.map(
      (s) =>
        `"${s.receiptNo}","${s.date}","${s.customerName}","${s.paymentMethod}",${s.subtotal},${s.tax},${s.total},${s.profit},"${s.status || 'Completed'}"`
    );
    const blob = new Blob([headers.concat(rows).join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
  const grossProfit = salesHistory
    .filter((s) => s.status !== 'Refunded')
    .reduce((sum, s) => sum + s.profit, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossProfit - totalExpenses;

  return (
    <>
      <AmbientBackground />

      <div className="app-shell">
        <Sidebar
          shopName={shopSettings.shopName}
          activePage={activePage}
          onSelectPage={setActivePage}
          lowStockCount={lowStockCount}
          currentStaff={currentStaff}
          onLock={() => setActiveUser(null)}
        />

        {activePage === 'pos' && (
          <PosWorkspace
            products={products}
            cart={cart}
            customers={customers}
            selectedCustomerId={selectedCustomerId}
            onSelectCustomer={setSelectedCustomerId}
            discountPercent={discountPercent}
            onDiscountChange={setDiscountPercent}
            heldOrders={heldOrders}
            onAddToCart={addToCart}
            onUpdateQty={updateQty}
            onSetExactQty={setExactQty}
            onUpdateItemDiscount={updateItemDiscount}
            onClearCart={() => setCart([])}
            onHoldOrder={handleHoldOrder}
            onResumeOrder={handleResumeOrder}
            onOpenScanner={() => {
              setScannerMode('sell');
              setScannerOpen(true);
            }}
            paymentMethod={paymentMethod}
            onSelectPaymentMethod={setPaymentMethod}
            onCheckout={handleCheckout}
            shopSettings={shopSettings}
          />
        )}

        {activePage === 'overview' && (
          <OverviewView
            salesHistory={salesHistory}
            products={products}
            netProfit={netProfit}
            currency={shopSettings.currency}
            onOpenPos={() => setActivePage('pos')}
          />
        )}

        {activePage === 'inventory' && (
          <InventoryView
            products={products}
            currency={shopSettings.currency}
            onRestock={handleRestock}
            onAddProduct={(prod) => setProducts((prev) => [prod, ...prev])}
            onOpenScanner={() => {
              setScannerMode('inventory');
              setScannerOpen(true);
            }}
            scannedNewSku={scannedNewSku}
            onClearScannedNewSku={() => setScannedNewSku('')}
          />
        )}

        {activePage === 'sales' && (
          <SalesView
            salesHistory={salesHistory}
            currency={shopSettings.currency}
            onViewReceipt={(sale) => setReceiptData(sale)}
          />
        )}

        {activePage === 'customers' && (
          <CustomersView
            customers={customers}
            currency={shopSettings.currency}
            onAddCustomer={(cust) => setCustomers((prev) => [cust, ...prev])}
          />
        )}

        {activePage === 'reports' && (
          <ReportsView
            salesHistory={salesHistory}
            expenses={expenses}
            products={products}
            shopSettings={shopSettings}
            currentStaff={currentStaff}
            onAddExpense={(exp) => setExpenses((prev) => [exp, ...prev])}
            onExportCSV={handleExportCSV}
          />
        )}

        {activePage === 'settings' && (
          <SettingsView settings={shopSettings} onSaveSettings={setShopSettings} />
        )}
      </div>

      <ScannerModal
        isOpen={scannerOpen}
        initialMode={scannerMode}
        products={products}
        onClose={() => setScannerOpen(false)}
        onScanSell={addToCart}
        onScanInventoryRestock={handleRestock}
        onScanNewProduct={handleScanNewProduct}
      />

      <ReceiptModal
        receipt={receiptData}
        shopSettings={shopSettings}
        onClose={() => setReceiptData(null)}
      />
    </>
  );
}