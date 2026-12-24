import { useEffect, useMemo, useState } from 'react';
import useLocalStorageState from './hooks/useLocalStorageState';
import {
  DEFAULT_PAYMENT_OPTIONS,
  STAFF_ACCOUNTS,
  INITIAL_SHOP_SETTINGS,
} from './data/initialData';
import AmbientBackground from './components/layout/AmbientBackground';
import LaunchSplash from './components/layout/LaunchSplash';
import Sidebar from './components/layout/Sidebar';
import AuthView from './components/auth/AuthView';
import StaffPinModal from './components/modals/StaffPinModal';
import PosWorkspace from './components/pos/PosWorkspace';
import OverviewView from './components/overview/OverviewView';
import InventoryView from './components/inventory/InventoryView';
import SalesView from './components/sales/SalesView';
import CustomersView from './components/customers/CustomersView';
import ReportsView from './components/reports/ReportsView';
import SettingsView from './components/settings/SettingsView';
import ReceiptModal from './components/modals/ReceiptModal';
import ScannerModal from './components/modals/ScannerModal';
import StaffView from './components/staff/StaffView';
import SuppliersView from './components/suppliers/SuppliersView';
import {
  authApi,
  isDesktopApp,
  customersApi,
  inventoryApi,
  mobileScannerApi,
  posApi,
  reportsApi,
  salesApi,
  setAuthToken,
  settingsApi,
  staffApi,
  suppliersApi,
  syncOfflineMutations,
} from './services/api';
import { generateReportCsv } from './utils/csvReportGenerator';
import { getPaymentOptions } from './utils/paymentUtils';
import { hashPin } from './utils/pinUtils';
import { playScanSuccessSound } from './utils/soundUtils';
import MobileScannerView from './components/mobile/MobileScannerView';

function normalizeCode(raw) {
  return String(raw || '').trim();
}

const INITIAL_PERMISSIONS = {
  canApplyDiscounts: true,
  canRefundSales: false,
  canViewReports: false,
};

export default function App() {
  const [activeUser, setActiveUser] = useLocalStorageState('dukaglass_active_user_v1', null);
  const [pendingConfirmEmail, setPendingConfirmEmail] = useLocalStorageState('dukaglass_pending_confirm_v1', '');
  const ownerKey = String(
    activeUser?.ownerId || activeUser?.auth_user_id || activeUser?.email || activeUser?.id || 'guest'
  );

  const [authUsers, setAuthUsers] = useLocalStorageState(`dukaglass_auth_users_v1:${ownerKey}`, []);
  const [activePage, setActivePage] = useLocalStorageState(`dukaglass_active_page_v1:${ownerKey}`, 'pos');
  const [shopSettings, setShopSettings] = useLocalStorageState(`dukaglass_settings_v1:${ownerKey}`, INITIAL_SHOP_SETTINGS);

  const [products, setProducts] = useLocalStorageState(`dukaglass_products_v1:${ownerKey}`, []);
  const [salesHistory, setSalesHistory] = useLocalStorageState(`dukaglass_sales_v1:${ownerKey}`, []);
  const [customers, setCustomers] = useLocalStorageState(`dukaglass_customers_v1:${ownerKey}`, []);
  const [expenses, setExpenses] = useLocalStorageState(`dukaglass_expenses_v1:${ownerKey}`, []);
  const [suppliers, setSuppliers] = useLocalStorageState(`dukaglass_suppliers_v1:${ownerKey}`, []);
  const [purchaseOrders, setPurchaseOrders] = useLocalStorageState(`dukaglass_purchase_orders_v1:${ownerKey}`, []);
  const [permissions, setPermissions] = useLocalStorageState(
    `dukaglass_permissions_v1:${ownerKey}`,
    INITIAL_PERMISSIONS
  );
  const [shiftLogs, setShiftLogs] = useLocalStorageState(`dukaglass_shift_logs_v1:${ownerKey}`, []);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);
  const [cart, setCart] = useLocalStorageState(`dukaglass_cart_v1:${ownerKey}`, []);
  const [heldOrders, setHeldOrders] = useLocalStorageState(`dukaglass_held_orders_v1:${ownerKey}`, []);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [receiptData, setReceiptData] = useState(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState('sell');
  const [scannedNewSku, setScannedNewSku] = useState('');
  const [scanNotice, setScanNotice] = useState('');
  const [backendOnline, setBackendOnline] = useState(false);
  const [syncRevision, setSyncRevision] = useState(0);
  const [staffPinOpen, setStaffPinOpen] = useState(false);
  const [sessionNotice, setSessionNotice] = useState('');
  const [mobilePairing, setMobilePairing] = useState(null);
  const [mobileScanMode, setMobileScanMode] = useState('sell');
  const [mobileScansCursor, setMobileScansCursor] = useState(0);

  useEffect(() => {
    if (!activeUser) return;
    const loggedInAt = Number(activeUser.loggedInAt || 0);
    const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
    if (loggedInAt && Date.now() - loggedInAt > TWENTY_FOUR_HOURS) {
      setAuthToken('', null);
      setActiveUser(null);
      setSessionNotice('Your 24-hour session has expired. Please sign in again.');
    }
  }, [activeUser, setActiveUser]);

  useEffect(() => {
    const handleExpired = () => {
      setAuthToken('', null);
      setActiveUser(null);
      setSessionNotice('Your session has expired or was revoked. Please sign in again.');
    };
    window.addEventListener('shopmanagement-session-expired', handleExpired);
    return () => window.removeEventListener('shopmanagement-session-expired', handleExpired);
  }, [setActiveUser]);

  useEffect(() => {
    if (activePage !== 'mobile' || !isDesktopApp() || !activeUser) return;
    let active = true;

    async function fetchPairing() {
      try {
        const res = await mobileScannerApi.getPairing();
        if (active && res) setMobilePairing(res);
      } catch {
        // ignore
      }
    }
    fetchPairing();

    const interval = setInterval(async () => {
      try {
        const res = await mobileScannerApi.pollScans(mobileScansCursor);
        if (!active || !res) return;
        const scans = Array.isArray(res.scans) ? res.scans : [];
        if (res.cursor) setMobileScansCursor(res.cursor);
        for (const scan of scans) {
          if (scan?.code) {
            playScanSuccessSound();
            if (mobileScanMode === 'inventory') {
              handleScanForInventory(scan.code);
            } else {
              handleScanForSale(scan.code);
            }
          }
        }
      } catch {
        // ignore
      }
    }, 1500);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activePage, mobileScansCursor, mobileScanMode, activeUser]);

  const handleGenerateMobilePairing = async () => {
    try {
      const res = await mobileScannerApi.regeneratePairing();
      if (res) setMobilePairing(res);
    } catch (err) {
      window.alert(err?.message || 'Could not generate mobile pairing code.');
    }
  };

  const handleRevokeMobileDevice = async (deviceId) => {
    try {
      const res = await mobileScannerApi.revokeDevice(deviceId);
      if (res?.devices && mobilePairing) {
        setMobilePairing((prev) => (prev ? { ...prev, devices: res.devices } : prev));
      }
    } catch (err) {
      window.alert(err?.message || 'Could not revoke device.');
    }
  };

  useEffect(() => {
    if (activeUser?.token) {
      setAuthToken(
        activeUser.token,
        activeUser.ownerId || activeUser.email,
        activeUser.offlineToken
      );
    } else {
      setAuthToken('', null);
    }
  }, [activeUser]);

  useEffect(() => {
    window.localStorage.removeItem('dukaglass_auth_users_v1');
  }, []);

  useEffect(() => {
    if (!activeUser || (!activeUser.password && !activeUser.resetToken)) return;
    const safeUser = { ...activeUser };
    delete safeUser.password;
    delete safeUser.resetToken;
    delete safeUser.confirmationCode;
    setActiveUser(safeUser);
  }, [activeUser, setActiveUser]);

  useEffect(() => {
    if (navigator.onLine) {
      syncOfflineMutations().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handleSyncComplete = () => setSyncRevision((revision) => revision + 1);
    window.addEventListener('shopmanagement-sync-complete', handleSyncComplete);
    return () => window.removeEventListener('shopmanagement-sync-complete', handleSyncComplete);
  }, []);

  useEffect(() => {
    if (!activeUser) return;
    let active = true;

    async function hydrateFromBackend() {
      try {
        if (!activeUser.token && isDesktopApp()) {
          try {
            const local = await authApi.desktopSession();
            if (local?.access_token) {
              setAuthToken(local.access_token, 'local-desktop-owner', local.offline_token || local.access_token);
            }
          } catch {
            // Backend may not be reachable yet; hydration results will mark it offline.
          }
        }
        const [prods, sales, custs, exps, cfg, sups, posRes, shiftsRes] = await Promise.allSettled([
          inventoryApi.listProducts(),
          salesApi.listSales(),
          customersApi.listCustomers(),
          reportsApi.listExpenses(),
          settingsApi.getSettings(),
          suppliersApi.listSuppliers(),
          suppliersApi.listPurchaseOrders(),
          staffApi.listShifts(),
        ]);

        if (!active) return;

        const anySucceeded = [prods, sales, custs, exps, cfg, sups, posRes, shiftsRes].some(
          (r) => r.status === 'fulfilled'
        );
        setBackendOnline(anySucceeded);

        if (prods.status === 'fulfilled' && Array.isArray(prods.value)) {
          setProducts(
            prods.value.map((p) => ({
              ...p,
              barcode: p.barcode || p.sku || '',
              cost: Number(p.cost),
              price: Number(p.price),
              stock: Number(p.stock),
              minStock: Number(p.min_stock ?? p.minStock ?? 5),
            }))
          );
        }

        if (sales.status === 'fulfilled' && Array.isArray(sales.value)) {
          setSalesHistory(
            sales.value.map((s) => ({
              receiptNo: s.receipt_no,
              date: new Date(s.created_at).toLocaleString(),
              createdAt: s.created_at,
              customerId: s.customer_id ?? null,
              customerName: s.customer_name,
              items: (s.items || []).map((i) => ({
                id: i.product_id,
                name: i.product_name,
                unit: i.unit,
                qty: Number(i.qty),
                price: Number(i.unit_price),
                cost: Number(i.unit_cost),
                itemDiscountPct: Number(i.discount_pct),
              })),
              subtotal: Number(s.subtotal),
              discountAmount: Number(s.discount_amount),
              tax: Number(s.tax_amount),
              total: Number(s.total),
              profit: Number(s.profit),
              paymentMethod: s.payment_method,
              cashTendered: s.cash_tendered == null ? null : Number(s.cash_tendered),
              changeDue: s.change_due == null ? null : Number(s.change_due),
              paymentDetails: s.payment_details || null,
              status: s.status,
            }))
          );
        }

        if (custs.status === 'fulfilled' && Array.isArray(custs.value)) {
          setCustomers(
            custs.value.map((c) => ({
              ...c,
              email: c.email || '',
              totalSpent: Number(c.total_spent ?? c.totalSpent ?? 0),
              visits: Number(c.visits ?? 0),
              points: Number(c.points ?? 0),
            }))
          );
        }

        if (exps.status === 'fulfilled' && Array.isArray(exps.value)) {
          setExpenses(
            exps.value.map((e) => ({
              ...e,
              amount: Number(e.amount),
              date: new Date(e.created_at).toLocaleDateString(),
            }))
          );
        }

        if (cfg.status === 'fulfilled' && cfg.value) {
          setShopSettings((prev) => ({
            ...prev,
            shopName: cfg.value.shop_name || prev.shopName,
            location: cfg.value.location || prev.location,
            kraPin: cfg.value.kra_pin || prev.kraPin,
            currency: cfg.value.currency || prev.currency,
            vatRate: Number(cfg.value.vat_rate ?? prev.vatRate),
            receiptFooter: cfg.value.receipt_footer || prev.receiptFooter,
            paymentOptions: Array.isArray(cfg.value.payment_options) && cfg.value.payment_options.length > 0
              ? cfg.value.payment_options
              : (Array.isArray(prev.paymentOptions) ? prev.paymentOptions : DEFAULT_PAYMENT_OPTIONS),
          }));
          if (Array.isArray(cfg.value.payment_options) && cfg.value.payment_options.length > 0) {
            const enabled = cfg.value.payment_options.filter((o) => o.enabled !== false);
            if (enabled.length > 0) {
              setPaymentMethod((prev) =>
                enabled.some((o) => o.label === prev) ? prev : enabled[0].label
              );
            }
          }
        } else if (Array.isArray(getPaymentOptions(shopSettings)) && !getPaymentOptions(shopSettings).some((o) => o.label === paymentMethod)) {
          const enabled = getPaymentOptions(shopSettings);
          if (enabled.length > 0) setPaymentMethod(enabled[0].label);
        }

        if (sups.status === 'fulfilled' && Array.isArray(sups.value)) {
          setSuppliers(sups.value.map((x) => ({ id: x.id, name: x.name, contact: x.contact || '', category: x.category || 'General' })));
        }
        if (posRes.status === 'fulfilled' && Array.isArray(posRes.value)) {
          const supplierNameById = new Map((sups.status === 'fulfilled' && Array.isArray(sups.value) ? sups.value : []).map((sv) => [String(sv.id), sv.name]));
          const productNameById = new Map((prods.status === 'fulfilled' && Array.isArray(prods.value) ? prods.value : []).map((pv) => [String(pv.id), pv.name]));
          setPurchaseOrders(posRes.value.map((x) => ({
            id: x.po_number || x.id,
            backendId: x.id,
            supplierId: x.supplier_id,
            supplierName: supplierNameById.get(String(x.supplier_id)) || `Supplier #${x.supplier_id}`,
            productId: x.product_id,
            productName: productNameById.get(String(x.product_id)) || `Product #${x.product_id}`,
            qty: Number(x.qty || 0),
            unitCost: Number(x.unit_cost || 0),
            batchCode: x.batch_code || '',
            expiryDate: x.expiry_date || 'N/A',
            status: x.status,
            createdAt: x.created_at ? new Date(x.created_at).toLocaleDateString() : '',
          })));
        }
        if (shiftsRes.status === 'fulfilled' && Array.isArray(shiftsRes.value)) {
          setShiftLogs(shiftsRes.value.map((x) => ({
            id: x.id,
            staffName: x.staff_name,
            openingCash: Number(x.opening_cash || 0),
            closingCash: x.closing_cash == null ? null : Number(x.closing_cash),
            status: x.status,
            openedAt: x.opened_at ? new Date(x.opened_at).toLocaleString() : '',
            closedAt: x.closed_at ? new Date(x.closed_at).toLocaleString() : null,
          })));
        }
      } catch {
        if (active) setBackendOnline(false);
      }
    }

    hydrateFromBackend();
    return () => {
      active = false;
    };
  }, [
    activeUser,
    syncRevision,
    setProducts,
    setSalesHistory,
    setCustomers,
    setExpenses,
    setShopSettings,
    setSuppliers,
    setPurchaseOrders,
    setShiftLogs,
  ]);

  const handleRegisterAccount = (newUser) => {
    const record = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      emailConfirmed: newUser.emailConfirmed,
    };
    setAuthUsers((prev) => [...prev.filter((user) => user.email !== record.email), record]);
    setPendingConfirmEmail(record.email);
    return record;
  };

  const handleConfirmEmail = (targetEmail) => {
    const cleanEmail = String(targetEmail || '').trim().toLowerCase();
    setAuthUsers((prev) =>
      prev.map((user) => (
        user.email.toLowerCase() === cleanEmail
          ? { ...user, emailConfirmed: true }
          : user
      ))
    );
    if (pendingConfirmEmail.toLowerCase() === cleanEmail) {
      setPendingConfirmEmail('');
    }
    return true;
  };

  if (!activeUser) {
    return (
      <>
        <LaunchSplash shopName={shopSettings.shopName} />
        <AuthView
        shopName={shopSettings.shopName}
        pendingConfirmationEmail={pendingConfirmEmail}
        sessionNotice={sessionNotice}
        onLoginSuccess={(user) => {
          setAuthUsers((prev) => {
            const cleanEmail = String(user.email || '').toLowerCase();
            const matched = prev.find((entry) => entry.email.toLowerCase() === cleanEmail);
            if (matched) {
              return prev.map((entry) => (
                entry.email.toLowerCase() === cleanEmail
                  ? { ...entry, ...user, emailConfirmed: true }
                  : entry
              ));
            }
            return [...prev, {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
              emailConfirmed: true,
            }];
          });
          setActiveUser(user);
        }}
        onRegisterAccount={handleRegisterAccount}
        onConfirmEmail={handleConfirmEmail}
        />
      </>
    );
  }

  const currentStaff = activeUser || STAFF_ACCOUNTS[0];
  const isAdminSession = String(currentStaff.role || 'Admin').toLowerCase() === 'admin';

  const staffAccounts = useMemo(() => {
    const list = Array.isArray(authUsers) ? [...authUsers] : [];
    const activeEmail = String(activeUser?.email || '').toLowerCase();
    const activeIndex = activeEmail ? list.findIndex((u) => String(u.email || '').toLowerCase() === activeEmail) : -1;
    const activeRecord = {
      id: activeUser?.id || STAFF_ACCOUNTS[0].id,
      name: activeUser?.name || STAFF_ACCOUNTS[0].name,
      email: activeUser?.email || STAFF_ACCOUNTS[0].email,
      role: activeUser?.role || 'Admin',
      pinHash: activeUser?.pinHash || '',
    };
    if (activeIndex >= 0) {
      list[activeIndex] = { ...list[activeIndex], ...activeRecord, pinHash: list[activeIndex].pinHash || activeRecord.pinHash };
    } else {
      list.unshift(activeRecord);
    }
    return list.map((u) => ({
      ...u,
      role: u.role || 'Cashier',
      pinHash: u.pinHash || '',
    }));
  }, [authUsers, activeUser]);

  const findProductByCode = (rawCode) => {
    const needle = normalizeCode(rawCode).toLowerCase();
    if (!needle) return null;
    return (
      products.find((p) => {
        const sku = normalizeCode(p.sku).toLowerCase();
        const barcode = normalizeCode(p.barcode).toLowerCase();
        const idStr = String(p.id ?? '').trim().toLowerCase();
        return (
          (sku && sku === needle) ||
          (barcode && barcode === needle) ||
          (idStr && idStr === needle)
        );
      }) || null
    );
  };

  const addToCart = (product) => {
    if (!product || Number(product.stock) <= 0) return;
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.qty >= product.stock) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, qty: Number((item.qty + 1).toFixed(3)) } : item
        );
      }
      return [...prev, { ...product, qty: 1, itemDiscountPct: 0 }];
    });
  };

  const handleScanForInventory = (rawCode) => {
    const code = normalizeCode(rawCode);
    if (!code) return;
    playScanSuccessSound();
    const existing = findProductByCode(code);
    setScannerOpen(false);
    setScannerMode('inventory');
    setActivePage('inventory');
    setScannedNewSku('');
    requestAnimationFrame(() => {
      setScannedNewSku(code);
    });
    setScanNotice(
      existing
        ? `Barcode "${code}" picked (matches "${existing.name}"). Pre-filled in Add Product.`
        : `Barcode "${code}" picked. Auto-filled into Add Product.`
    );
  };

  const handleScanForSale = (rawCode, preMatchedProduct = null) => {
    const code = normalizeCode(rawCode);
    if (!code) return;
    playScanSuccessSound();

    const matched = preMatchedProduct || findProductByCode(code);
    if (matched) {
      addToCart(matched);
      setScanNotice(`Added "${matched.name}" (${code}) to cart.`);
      setScannerOpen(false);
      return;
    }

    // Unknown barcode from POS opens the exact same Add Product modal used by InventoryView,
    // keeping the cashier right on the POS terminal.
    setScannerOpen(false);
    setScannedNewSku('');
    requestAnimationFrame(() => {
      setScannedNewSku(code);
    });
    setScanNotice(`Barcode "${code}" is not in inventory yet. Complete Add Product below to save it.`);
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

  const handleCheckout = async ({
    lineItems,
    discountAmount,
    subtotal,
    tax,
    total,
    paymentMethod: chosenMethod,
    cashTendered,
    changeDue,
    paymentDetails,
  }) => {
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
      customerId: linkedCustomer?.id ?? null,
      customerName: linkedCustomer ? linkedCustomer.name : 'Walk-in Customer',
      items: lineItems ? [...lineItems] : [...cart],
      subtotal,
      discountAmount,
      tax,
      total,
      profit: subtotal - totalCost,
      paymentMethod: chosenMethod || paymentMethod,
      cashTendered: cashTendered ?? null,
      changeDue: changeDue ?? null,
      paymentDetails: paymentDetails || null,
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

    try {
      const createdSale = await posApi.checkout({
        customer_id: linkedCustomer?.id ?? null,
        discount_pct: Number(discountPercent || 0),
        payment_method: saleRecord.paymentMethod,
        cash_tendered: cashTendered ?? null,
        change_due: changeDue ?? null,
        payment_details: paymentDetails || null,
        items: (lineItems || cart).map((item) => ({
          product_id: item.id,
          qty: Number(item.qty),
          item_discount_pct: Number(item.itemDiscountPct || 0),
          discount_pct: Number(item.itemDiscountPct || 0),
        })),
      });
      setBackendOnline(true);
      if (createdSale?.receipt_no) {
        const reconciled = {
          receiptNo: createdSale.receipt_no,
          customerId: createdSale.customer_id ?? saleRecord.customerId,
          status: createdSale.status || saleRecord.status,
          paymentMethod: createdSale.payment_method || saleRecord.paymentMethod,
          cashTendered: createdSale.cash_tendered == null ? saleRecord.cashTendered : Number(createdSale.cash_tendered),
          changeDue: createdSale.change_due == null ? saleRecord.changeDue : Number(createdSale.change_due),
          paymentDetails: createdSale.payment_details || saleRecord.paymentDetails,
        };
        setReceiptData((prev) => (prev ? { ...prev, ...reconciled } : prev));
        setSalesHistory((prev) =>
          prev.map((s) =>
            s.receiptNo === saleRecord.receiptNo ? { ...s, ...reconciled } : s
          )
        );
      }
    } catch {
      setBackendOnline(false);
    }
  };

  const handleRefundSale = async (receiptNo) => {
    const target = salesHistory.find((s) => s.receiptNo === receiptNo);
    if (!target || target.status === 'Refunded') return;
    if (!window.confirm(`Refund ${receiptNo}? This will mark it refunded and restore stock/loyalty where possible.`)) return;

    // Optimistic local update (desktop/local-first)
    setSalesHistory((prev) =>
      prev.map((s) => (s.receiptNo === receiptNo ? { ...s, status: 'Refunded' } : s))
    );
    setProducts((prev) =>
      prev.map((p) => {
        const refundedItem = (target.items || []).find((i) => String(i.id) === String(p.id));
        if (!refundedItem) return p;
        return { ...p, stock: Number((Number(p.stock || 0) + Number(refundedItem.qty || 0)).toFixed(3)) };
      })
    );
    if (target.customerId != null) {
      setCustomers((prev) =>
        prev.map((c) => {
          if (String(c.id) !== String(target.customerId)) return c;
          const pointsBack = Math.max(0, Math.floor(Number(target.total || 0) / 100));
          return {
            ...c,
            totalSpent: Math.max(0, Number(c.totalSpent || 0) - Number(target.total || 0)),
            visits: Math.max(0, Number(c.visits || 0) - 1),
            points: Math.max(0, Number(c.points || 0) - pointsBack),
          };
        })
      );
    }

    try {
      const refunded = await salesApi.refundSale(receiptNo);
      setBackendOnline(true);
      if (refunded) {
        setSalesHistory((prev) =>
          prev.map((s) =>
            s.receiptNo === receiptNo
              ? {
                  ...s,
                  status: refunded.status || 'Refunded',
                  receiptNo: refunded.receipt_no || s.receiptNo,
                  total: Number(refunded.total ?? s.total),
                }
              : s
          )
        );
      }
    } catch (err) {
      setBackendOnline(false);
      window.alert(`Refund saved locally, but backend sync failed: ${err?.message || 'Unknown error'}`);
    }
  };

  const handleAddProduct = async (newProd) => {
    const cleanSku = normalizeCode(newProd.sku || newProd.barcode || `SKU-${Date.now()}`);
    const cleanBarcode = normalizeCode(newProd.barcode || cleanSku);
    const localProduct = {
      ...newProd,
      sku: cleanSku,
      barcode: cleanBarcode,
    };

    setProducts((prev) => [localProduct, ...prev]);

    try {
      const saved = await inventoryApi.createProduct({
        sku: cleanSku,
        barcode: cleanBarcode,
        name: localProduct.name,
        category: localProduct.category || 'General',
        unit: localProduct.unit || 'pcs',
        allow_decimal: Boolean(localProduct.allowDecimal),
        cost: Number(localProduct.cost || 0),
        price: Number(localProduct.price || 0),
        stock: Number(localProduct.stock || 0),
        min_stock: Number(localProduct.minStock ?? 5),
      });
      setBackendOnline(true);
      if (saved?.id) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === localProduct.id
              ? {
                ...p,
                id: saved.id,
                sku: saved.sku || cleanSku,
                barcode: saved.barcode || cleanBarcode,
                cost: Number(saved.cost ?? p.cost),
                price: Number(saved.price ?? p.price),
                stock: Number(saved.stock ?? p.stock),
                minStock: Number(saved.min_stock ?? p.minStock),
              }
              : p
          )
        );
      }
    } catch {
      setBackendOnline(false);
    }
  };

  const handleUpdateProduct = async (updatedProd) => {
    setProducts((prev) =>
      prev.map((item) => (item.id === updatedProd.id ? updatedProd : item))
    );

    try {
      const payload = {
        name: updatedProd.name,
        category: updatedProd.category,
        unit: updatedProd.unit,
        allow_decimal: Boolean(updatedProd.allowDecimal),
        cost: Number(updatedProd.cost || 0),
        price: Number(updatedProd.price || 0),
        stock: Number(updatedProd.stock || 0),
        min_stock: Number(updatedProd.minStock ?? 5),
      };
      if (updatedProd.sku) payload.sku = updatedProd.sku;
      if (updatedProd.barcode) payload.barcode = updatedProd.barcode;
      await inventoryApi.updateProduct(updatedProd.id, payload);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  };

  const handleRestock = async (productId, qty) => {
    const delta = Number(qty || 0);
    if (!delta) return;

    const target = products.find((p) => p.id === productId);
    const nextStock = Math.max(0, Number(((target?.stock || 0) + delta).toFixed(3)));

    setProducts((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, stock: nextStock } : item))
    );

    try {
      await inventoryApi.updateProduct(productId, { stock: nextStock });
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  };

  const handleAddCustomer = async (cust) => {
    setCustomers((prev) => [cust, ...prev]);

    try {
      const saved = await customersApi.createCustomer({
        name: cust.name,
        phone: cust.phone || '',
        email: cust.email || '',
      });
      setBackendOnline(true);
      if (saved?.id) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === cust.id ? { ...c, id: saved.id } : c))
        );
      }
    } catch {
      setBackendOnline(false);
    }
  };

  const handleAddExpense = async (exp) => {
    setExpenses((prev) => [exp, ...prev]);

    try {
      const saved = await reportsApi.createExpense({
        title: exp.title,
        category: exp.category || 'Utilities',
        amount: Number(exp.amount || 0),
      });
      setBackendOnline(true);
      if (saved?.id) {
        setExpenses((prev) =>
          prev.map((e) => (e.id === exp.id ? { ...e, id: saved.id } : e))
        );
      }
    } catch {
      setBackendOnline(false);
    }
  };

  const handleSaveSettings = async (nextSettings) => {
    setShopSettings(nextSettings);

    try {
      await settingsApi.updateSettings({
        shop_name: nextSettings.shopName,
        location: nextSettings.location,
        kra_pin: nextSettings.kraPin,
        currency: nextSettings.currency,
        vat_rate: Number(nextSettings.vatRate ?? 0),
        receipt_footer: nextSettings.receiptFooter || '',
        payment_options: Array.isArray(nextSettings.paymentOptions) ? nextSettings.paymentOptions : undefined,
      });
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    }
  };

  const handleExportCSV = (reportParams = {}) => {
    generateReportCsv({
      period: 'all',
      customStart: '',
      customEnd: '',
      salesHistory,
      expenses,
      products,
      shopSettings,
      generatedBy: currentStaff?.name || 'Staff',
      ...reportParams,
    });
  };

  const handleSwitchStaff = (staff) => {
    // Keep admin's backend token and owner storage key while changing the active staff identity.
    const preservedOwnerId = activeUser?.ownerId || activeUser?.auth_user_id || activeUser?.email || 'local-desktop-owner';
    setActiveUser({
      ...activeUser,
      ownerId: preservedOwnerId,
      auth_user_id: activeUser?.auth_user_id || preservedOwnerId,
      id: staff.id,
      name: staff.name,
      email: staff.email,
      role: staff.role || 'Cashier',
      pinHash: staff.pinHash || activeUser?.pinHash || '',
    });
    if (String(staff.role || 'Cashier').toLowerCase() !== 'admin' &&
        ['reports', 'settings', 'staff'].includes(activePage)) {
      setActivePage('pos');
    }
    setScanNotice(`Active staff switched to ${staff.name} (${staff.role || 'Cashier'}).`);
  };

  const handleSetStaffPin = (staffId, pin) => {
    const pinHash = hashPin(pin);
    setAuthUsers((prev) =>
      prev.map((u) => (String(u.id) === String(staffId) ? { ...u, pinHash } : u))
    );
    if (String(activeUser?.id) === String(staffId)) {
      setActiveUser((prev) => (prev ? { ...prev, pinHash } : prev));
    }
  };

  const handleAddProductFromPos = (newProd) => {
    handleAddProduct(newProd);
    setScanNotice(`"${newProd.name}" saved to inventory. Tap its card to add it to the order.`);
  };

  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
  const grossProfit = salesHistory
    .filter((s) => s.status !== 'Refunded')
    .reduce((sum, s) => sum + s.profit, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netProfit = grossProfit - totalExpenses;

  return (
    <>
      <LaunchSplash shopName={shopSettings.shopName} />
      <AmbientBackground />

      <div className="app-shell">
        <Sidebar
          shopName={shopSettings.shopName}
          activePage={activePage}
          onSelectPage={setActivePage}
          lowStockCount={lowStockCount}
          currentStaff={currentStaff}
          backendOnline={backendOnline}
          isAdmin={isAdminSession}
          onSwitchStaff={() => setStaffPinOpen(true)}
          onLock={() => { setAuthToken('', null); setActiveUser(null); }}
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
              setScanNotice('');
              setScannerMode('sell');
              setScannerOpen(true);
            }}
            onAddProduct={handleAddProductFromPos}
            scannedNewSku={scannedNewSku}
            scanNotice={scanNotice}
            onClearScannedNewSku={() => {
              setScannedNewSku('');
              setScanNotice('');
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
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onOpenScanner={() => {
              setScanNotice('');
              setScannerMode('inventory');
              setScannerOpen(true);
            }}
            scannedNewSku={scannedNewSku}
            scanNotice={scanNotice}
            onClearScannedNewSku={() => {
              setScannedNewSku('');
              setScanNotice('');
            }}
          />
        )}

        {activePage === 'mobile' && (
          <MobileScannerView
            pairingInfo={mobilePairing}
            onGeneratePairing={handleGenerateMobilePairing}
            onPollScans={async (since) => await mobileScannerApi.pollScans(since)}
            onRemoteScan={(code) => handleScanForSale(code)}
            onManualScan={(code) => {
              if (mobileScanMode === 'inventory') handleScanForInventory(code);
              else handleScanForSale(code);
            }}
            onRevokeDevice={handleRevokeMobileDevice}
            scanMode={mobileScanMode}
            onScanModeChange={setMobileScanMode}
            currency={shopSettings.currency}
          />
        )}

        {activePage === 'sales' && (
          <SalesView
            salesHistory={salesHistory}
            currency={shopSettings.currency}
            onViewReceipt={(sale) => setReceiptData(sale)}
            onRefundSale={handleRefundSale}
          />
        )}

        {activePage === 'customers' && (
          <CustomersView
            customers={customers}
            currency={shopSettings.currency}
            onAddCustomer={handleAddCustomer}
          />
        )}

        {activePage === 'suppliers' && (
          <SuppliersView
            suppliers={suppliers}
            purchaseOrders={purchaseOrders}
            batches={[]}
            products={products}
            currency={shopSettings.currency}
            onCreatePO={async (po) => {
              setPurchaseOrders((prev) => [po, ...prev]);
              try {
                const supplierId = Number(po.supplierId);
                const productId = Number(po.productId);
                if (Number.isFinite(supplierId) && Number.isFinite(productId)) {
                  await suppliersApi.createPurchaseOrder({
                    supplier_id: supplierId,
                    product_id: productId,
                    qty: Number(po.qty || 0),
                    unit_cost: Number(po.unitCost || 0),
                    batch_code: po.batchCode || null,
                    expiry_date: po.expiryDate && po.expiryDate !== 'N/A' ? po.expiryDate : null,
                  });
                  const [freshPOs, freshProducts] = await Promise.all([suppliersApi.listPurchaseOrders(), inventoryApi.listProducts()]);
                  setPurchaseOrders((freshPOs || []).map((x) => ({
                    id: x.po_number || x.id,
                    backendId: x.id,
                    supplierId: x.supplier_id,
                    supplierName: suppliers.find((s) => String(s.id) === String(x.supplier_id))?.name || `Supplier #${x.supplier_id}`,
                    productId: x.product_id,
                    productName: products.find((p) => String(p.id) === String(x.product_id))?.name || `Product #${x.product_id}`,
                    qty: Number(x.qty || 0),
                    unitCost: Number(x.unit_cost || 0),
                    batchCode: x.batch_code || '',
                    expiryDate: x.expiry_date || 'N/A',
                    status: x.status,
                    createdAt: x.created_at ? new Date(x.created_at).toLocaleDateString() : '',
                  })));
                  setProducts((freshProducts || []).map((p) => ({ ...p, barcode: p.barcode || p.sku || '', cost: Number(p.cost), price: Number(p.price), stock: Number(p.stock), minStock: Number(p.min_stock ?? p.minStock ?? 5) })));
                  setBackendOnline(true);
                }
              } catch { setBackendOnline(false); }
            }}
            onReceivePO={async (poId) => {
              const target = purchaseOrders.find((p) => String(p.id) === String(poId));
              setPurchaseOrders((prev) => prev.map((p) => (String(p.id) === String(poId) ? { ...p, status: 'Received' } : p)));
              try {
                const backendId = target?.backendId ?? (Number.isFinite(Number(poId)) ? Number(poId) : null);
                if (backendId != null) {
                  await suppliersApi.receivePurchaseOrder(backendId);
                  const freshProducts = await inventoryApi.listProducts();
                  setProducts((freshProducts || []).map((p) => ({ ...p, barcode: p.barcode || p.sku || '', cost: Number(p.cost), price: Number(p.price), stock: Number(p.stock), minStock: Number(p.min_stock ?? p.minStock ?? 5) })));
                }
                setBackendOnline(true);
              } catch { setBackendOnline(false); }
            }}
            onAddSupplier={async (supplier) => {
              setSuppliers((prev) => [supplier, ...prev]);
              try {
                const saved = await suppliersApi.createSupplier({ name: supplier.name, contact: supplier.contact || 'N/A', category: supplier.category || 'General' });
                if (saved?.id) setSuppliers((prev) => prev.map((s) => (s.id === supplier.id ? { ...s, id: saved.id } : s)));
                setBackendOnline(true);
              } catch { setBackendOnline(false); }
            }}
          />
        )}

        {activePage === 'staff' && (
          <StaffView
            staffAccounts={staffAccounts.map((u) => ({ id: u.id, name: u.name, role: u.role, pinHash: u.pinHash }))}
            permissions={permissions}
            shiftLogs={shiftLogs}
            currentStaff={currentStaff}
            currency={shopSettings.currency}
            onAddStaff={(staff) => {
              const localUser = {
                id: staff.id,
                name: staff.name,
                email: `${String(staff.name).toLowerCase().replace(/[^a-z0-9]+/g,'.')}@local.pos`,
                role: staff.role,
                pinHash: hashPin(staff.pin),
                emailConfirmed: true,
              };
              setAuthUsers((prev) => [...prev, localUser]);
            }}
            onSetStaffPin={handleSetStaffPin}
            onTogglePermission={(key) => setPermissions((prev) => ({ ...prev, [key]: !prev[key] }))}
            onOpenShift={async (staffName, openingCash) => {
              const tempId = `local-${Date.now()}`;
              const local = { id: tempId, staffName, openingCash, closingCash: null, status: 'Open', openedAt: new Date().toLocaleString(), closedAt: null };
              setShiftLogs((prev) => [local, ...prev]);
              try {
                const created = await staffApi.openShift({ staff_name: staffName, opening_cash: Number(openingCash || 0) });
                setShiftLogs((prev) => prev.map((shift) => (
                  String(shift.id) === tempId
                    ? {
                        id: created.id,
                        staffName: created.staff_name,
                        openingCash: Number(created.opening_cash || 0),
                        closingCash: created.closing_cash == null ? null : Number(created.closing_cash),
                        status: created.status,
                        openedAt: created.opened_at ? new Date(created.opened_at).toLocaleString() : local.openedAt,
                        closedAt: created.closed_at ? new Date(created.closed_at).toLocaleString() : null,
                      }
                    : shift
                )));
                setBackendOnline(true);
              } catch {
                setBackendOnline(false);
              }
            }}
            onCloseShift={async (shiftId, closingCash) => {
              try {
                const numericId = Number(shiftId);
                if (String(shiftId).startsWith('local-')) return;
                if (!Number.isSafeInteger(numericId) || numericId <= 0 || String(numericId).length >= 13) return;
                const closed = await staffApi.closeShift(numericId, { closing_cash: Number(closingCash || 0) });
                setShiftLogs((prev) => prev.map((shift) => (
                  String(shift.id) === String(shiftId)
                    ? {
                        id: closed.id,
                        staffName: closed.staff_name,
                        openingCash: Number(closed.opening_cash || 0),
                        closingCash: closed.closing_cash == null ? null : Number(closed.closing_cash),
                        status: closed.status,
                        openedAt: closed.opened_at ? new Date(closed.opened_at).toLocaleString() : shift.openedAt,
                        closedAt: closed.closed_at ? new Date(closed.closed_at).toLocaleString() : null,
                      }
                    : shift
                )));
                setBackendOnline(true);
              } catch {
                setBackendOnline(false);
              }
            }}
          />
        )}

        {activePage === 'reports' && (
          <ReportsView
            salesHistory={salesHistory}
            expenses={expenses}
            products={products}
            shopSettings={shopSettings}
            currentStaff={currentStaff}
            onAddExpense={handleAddExpense}
            onExportCSV={handleExportCSV}
          />
        )}

        {activePage === 'settings' && (
          <SettingsView settings={shopSettings} onSaveSettings={handleSaveSettings} />
        )}
      </div>

      <ScannerModal
        isOpen={scannerOpen}
        initialMode={scannerMode}
        products={products}
        onClose={() => setScannerOpen(false)}
        onScanSell={handleScanForSale}
        onScanInventoryRestock={handleScanForInventory}
        onScanNewProduct={handleScanForInventory}
      />

      <ReceiptModal
        receipt={receiptData}
        shopSettings={shopSettings}
        onClose={() => setReceiptData(null)}
      />

      <StaffPinModal
        isOpen={staffPinOpen}
        staffAccounts={staffAccounts}
        currentStaff={currentStaff}
        onClose={() => setStaffPinOpen(false)}
        onSwitchStaff={handleSwitchStaff}
      />
    </>
  );
}