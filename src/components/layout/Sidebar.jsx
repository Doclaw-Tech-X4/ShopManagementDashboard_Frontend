import {
    LayoutGrid,
    ShoppingBag,
    Package,
    Receipt,
    Users,
    BarChart3,
    Settings,
    Lock,
    Store,
    UserCog,
    Smartphone,
} from 'lucide-react';
import logo from './logo.png';

const NAV_ITEMS = [
    { id: 'pos', label: 'POS Terminal', icon: ShoppingBag },
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'sales', label: 'Sales History', icon: Receipt },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'suppliers', label: 'Suppliers & POs', icon: Store },
    { id: 'mobile', label: 'Mobile Scanner', icon: Smartphone },
    { id: 'staff', label: 'Staff & Shifts', icon: Lock, adminOnly: true },
    { id: 'reports', label: 'Reports & P&L', icon: BarChart3, adminOnly: true },
    { id: 'settings', label: 'Settings', icon: Settings, adminOnly: true },
];

export default function Sidebar({
    shopName = 'Doclawtech ENT',
    activePage,
    onSelectPage,
    lowStockCount = 0,
    currentStaff,
    backendOnline = false,
    onLock,
    onSwitchStaff,
    isAdmin = true,
}) {
    const visibleNav = NAV_ITEMS.filter((item) => isAdmin || !item.adminOnly);

    return (
        <aside className="glass-panel sidebar">
            <div>
                <div className="brand">
                    <div className="brand-badge">
                        <img src={logo} alt={shopName} />
                    </div>
                    <span>{shopName}</span>
                </div>

                <div style={{ padding: '12px 8px 0' }}>
                    <span className={`sync-pill ${backendOnline ? 'online' : 'offline'}`}>
                        <span className="sync-dot" />
                        <span>{backendOnline ? 'Online' : 'Offline'}</span>
                    </span>
                </div>

                <nav className="nav-links">
                    {visibleNav.map((item) => {
                        const Icon = item.icon;
                        const isActive = activePage === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                className={`nav-item ${isActive ? 'active' : ''}`}
                                onClick={() => onSelectPage(item.id)}
                            >
                                <Icon size={18} />
                                <span style={{ flex: 1 }}>{item.label}</span>
                                {item.id === 'inventory' && lowStockCount > 0 && (
                                    <span className="badge-count">{lowStockCount}</span>
                                )}
                            </button>
                        );
                    })}
                </nav>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', paddingTop: '16px' }}>
                {currentStaff && (
                    <div
                        style={{
                            padding: '10px 12px',
                            borderRadius: '12px',
                            background: 'rgba(255, 255, 255, 0.72)',
                            border: '1px solid rgba(203, 213, 225, 0.8)',
                        }}
                    >
                        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{currentStaff.name}</div>
                        <div className="stock-badge">{currentStaff.role}</div>
                    </div>
                )}

                {onSwitchStaff && (
                    <button
                        type="button"
                        className="secondary-btn switch-staff-btn"
                        style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                        onClick={onSwitchStaff}
                        title="Switch active staff using their PIN"
                    >
                        <UserCog size={15} />
                        <span>Switch Staff (PIN)</span>
                    </button>
                )}

                <button
                    type="button"
                    className="secondary-btn"
                    style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
                    onClick={onLock}
                >
                    <Lock size={15} />
                    <span>Lock / Sign Out</span>
                </button>
            </div>
        </aside>
    );
}
