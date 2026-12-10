import {
    LayoutDashboard,
    ShoppingCart,
    Package,
    Receipt,
    Users,
    BarChart3,
    Settings,
    Store,
    Lock,
} from 'lucide-react';

const NAV_ITEMS = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'pos', label: 'POS Terminal', icon: ShoppingCart },
    { id: 'inventory', label: 'Inventory', icon: Package },
    { id: 'sales', label: 'Sales & Orders', icon: Receipt },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
    shopName,
    activePage,
    onSelectPage,
    lowStockCount,
    currentStaff,
    onLock,
}) {
    return (
        <aside className="sidebar glass-panel">
            <div>
                <div className="brand">
                    <div className="brand-badge">
                        <Store size={20} />
                    </div>
                    <span style={{ fontSize: '1.05rem' }}>{shopName.split(' ')[0]}</span>
                </div>

                <nav className="nav-links">
                    {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            className={`nav-item ${activePage === id ? 'active' : ''}`}
                            onClick={() => onSelectPage(id)}
                        >
                            <Icon size={18} />
                            <span>{label}</span>
                            {id === 'inventory' && lowStockCount > 0 && (
                                <span
                                    className="badge-count"
                                    style={{ marginLeft: 'auto', background: 'var(--danger)' }}
                                >
                                    {lowStockCount}
                                </span>
                            )}
                        </button>
                    ))}
                </nav>
            </div>

            <div
                className="glass-panel"
                style={{
                    padding: '12px',
                    borderRadius: '14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                }}
            >
                <div>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700 }}>{currentStaff.name}</p>
                    <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {currentStaff.role} • #01
                    </p>
                </div>
                <button
                    onClick={onLock}
                    className="icon-pill-btn"
                    title="Lock Screen"
                    style={{ padding: '8px' }}
                >
                    <Lock size={15} />
                </button>
            </div>
        </aside>
    );
}