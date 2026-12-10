import { useEffect, useState } from 'react';
import { Search, Plus, ScanBarcode } from 'lucide-react';
import AddProductModal from './AddProductModal';

export default function InventoryView({
    products,
    currency,
    onRestock,
    onAddProduct,
    onOpenScanner,
    scannedNewSku,
    onClearScannedNewSku,
}) {
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        if (scannedNewSku) {
            setShowModal(true);
        }
    }, [scannedNewSku]);

    const filtered = products.filter(
        (p) =>
            p.name.toLowerCase().includes(search.toLowerCase()) ||
            p.sku.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <>
            <main className="glass-panel" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px' }}>
                    <h2>Inventory & Products</h2>
                    <div style={{ display: 'flex', gap: '10px', flex: 1, maxWidth: '620px' }}>
                        <div className="search-box">
                            <Search size={16} color="var(--text-muted)" />
                            <input
                                type="text"
                                placeholder="Filter by name or SKU..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <button
                            type="button"
                            className="icon-pill-btn"
                            style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}
                            onClick={onOpenScanner}
                        >
                            <ScanBarcode size={16} />
                            <span>Scan Stock</span>
                        </button>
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
                            {filtered.map((prod) => (
                                <tr key={prod.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.5)' }}>
                                    <td style={{ padding: '12px', fontWeight: 600 }}>{prod.sku}</td>
                                    <td style={{ padding: '12px', fontWeight: 700 }}>{prod.name}</td>
                                    <td style={{ padding: '12px' }}>
                                        <span className="product-tag">{prod.category}</span>
                                    </td>
                                    <td style={{ padding: '12px' }}>
                                        {currency} {prod.cost.toLocaleString()}
                                    </td>
                                    <td style={{ padding: '12px', fontWeight: 600 }}>
                                        {currency} {prod.price.toLocaleString()}
                                    </td>
                                    <td style={{ padding: '12px' }}>
                                        <span
                                            style={{
                                                padding: '4px 10px',
                                                borderRadius: '999px',
                                                fontSize: '0.78rem',
                                                fontWeight: 700,
                                                background:
                                                    prod.stock <= prod.minStock
                                                        ? 'rgba(239,68,68,0.15)'
                                                        : 'rgba(16,185,129,0.15)',
                                                color: prod.stock <= prod.minStock ? 'var(--danger)' : 'var(--success)',
                                            }}
                                        >
                                            {prod.stock} units
                                        </span>
                                    </td>
                                    <td style={{ padding: '12px' }}>
                                        <button className="icon-pill-btn" onClick={() => onRestock(prod.id, 5)}>
                                            +5 Stock
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </main>

            {showModal && (
                <AddProductModal
                    currency={currency}
                    initialSku={scannedNewSku}
                    onClose={() => {
                        setShowModal(false);
                        onClearScannedNewSku();
                    }}
                    onSave={(product) => {
                        onAddProduct(product);
                        setShowModal(false);
                        onClearScannedNewSku();
                    }}
                />
            )}
        </>
    );
}