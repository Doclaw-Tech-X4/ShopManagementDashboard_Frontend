import { useState } from 'react';
import { Search, UserPlus, Award } from 'lucide-react';
import AddCustomerModal from './AddCustomerModal';

export default function CustomersView({ customers, currency, onAddCustomer }) {
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);

    const filtered = customers.filter(
        (c) => c.name.toLowerCase().includes(search.toLowerCase()) || c.phone.includes(search)
    );

    return (
        <>
            <main className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                    <h2>Customers & Loyalty</h2>
                    <div style={{ display: 'flex', gap: '12px', flex: 1, maxWidth: '500px' }}>
                        <div className="search-box">
                            <Search size={16} color="var(--text-muted)" />
                            <input
                                type="text"
                                placeholder="Search customer name or phone..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <button
                            className="checkout-btn"
                            style={{
                                width: 'auto',
                                padding: '10px 16px',
                                fontSize: '0.88rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                whiteSpace: 'nowrap',
                            }}
                            onClick={() => setShowModal(true)}
                        >
                            <UserPlus size={16} /> Add Customer
                        </button>
                    </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
                    {filtered.map((cust) => (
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
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    marginTop: '16px',
                                    paddingTop: '12px',
                                    borderTop: '1px solid rgba(255,255,255,0.8)',
                                    fontSize: '0.85rem',
                                }}
                            >
                                <span style={{ color: 'var(--text-muted)' }}>{cust.visits} purchases</span>
                                <strong>
                                    {currency} {cust.totalSpent.toLocaleString()}
                                </strong>
                            </div>
                        </div>
                    ))}
                </div>
            </main>

            {showModal && (
                <AddCustomerModal
                    onClose={() => setShowModal(false)}
                    onSave={(customer) => {
                        onAddCustomer(customer);
                        setShowModal(false);
                    }}
                />
            )}
        </>
    );
}