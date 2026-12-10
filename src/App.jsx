import { useState } from 'react';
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
import LockScreen from './components/auth/LockScreen';
import PosWorkspace from './components/pos/PosWorkspace';
import OverviewView from './components/overview/OverviewView';
import InventoryView from './components/inventory/InventoryView';
import SalesView from './components/sales/SalesView';
import CustomersView from './components/customers/CustomersView';
import ReportsView from './components/reports/ReportsView';
import SettingsView from './components/settings/SettingsView';
import ReceiptModal from './components/modals/ReceiptModal';

export default function App() {
  const [isLocked, setIsLocked] = useState(false);
  const [currentStaff, setCurrentStaff] = useState(STAFF_ACCOUNTS[0]);
  const [activePage, setActivePage] = useState('pos');
  const [shopSettings, setShopSettings] = useState(INITIAL_SHOP_SETTINGS);

  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [salesHistory, setSalesHistory] = useState(INITIAL_SALES);
  const [customers, setCustomers] = useState(INITIAL_CUSTOMERS);
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [cart, setCart] = useState([
    { id: 1, name: 'Wireless Mouse', price: 1850, cost: 1200, qty: 1 },
    { id: 8, name: '65W GaN Charger', price: 2900, cost: 1950, qty: 1 },
  ]);
  const [heldOrders, setHeldOrders] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [receiptData, setReceiptData] = useState(null);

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

  const handleCheckout = ({ discountAmount, subtotal, tax, total }) => {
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

    setProducts((prev) =>
      prev.map((prod) => {
        const soldItem = cart.find((c) => c.id === prod.id);
        return soldItem ? { ...prod, stock: Math.max(0, prod.stock - soldItem.qty) } : prod;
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
      prev.map((item) => (item.id === productId ? { ...item, stock: item.stock + qty } : item))
    );
  };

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

  if (isLocked) {
    return (
      <LockScreen
        shopName={shopSettings.shopName}
        staffAccounts={STAFF_ACCOUNTS}
        onUnlock={(staff) => {
          setCurrentStaff(staff);
          setIsLocked(false);
        }}
      />
    );
  }

  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
  const grossProfit = salesHistory.reduce((sum, s) => sum + s.profit, 0);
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
          onLock={() => setIsLocked(true)}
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
            onClearCart={() => setCart([])}
            onHoldOrder={handleHoldOrder}
            onResumeOrder={handleResumeOrder}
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
            currency={shopSettings.currency}
            onAddExpense={(exp) => setExpenses((prev) => [exp, ...prev])}
            onExportCSV={handleExportCSV}
          />
        )}

        {activePage === 'settings' && (
          <SettingsView settings={shopSettings} onSaveSettings={setShopSettings} />
        )}
      </div>

      <ReceiptModal
        receipt={receiptData}
        shopSettings={shopSettings}
        onClose={() => setReceiptData(null)}
      />
    </>
  );
}