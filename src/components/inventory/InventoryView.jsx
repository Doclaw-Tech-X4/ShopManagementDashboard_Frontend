import { useEffect, useMemo, useState } from 'react';
import AddProductModal from './AddProductModal';
import EditProductModal from './EditProductModal';

export default function InventoryView({
    products = [],
    currency = 'KES',
    onRestock,
    onAddProduct,
    onUpdateProduct,
    onOpenScanner,
    scannedNewSku = '',
    scanNotice = '',
    onClearScannedNewSku,
}) {
    const [search, setSearch] = useState('');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState(null);

    useEffect(() => {
        if (scannedNewSku) {
            setIsAddModalOpen(true);
        }
    }, [scannedNewSku]);

    const handleCloseModal = () => {
        setIsAddModalOpen(false);
        if (onClearScannedNewSku) {
            onClearScannedNewSku();
        }
    };

    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        if (!q) return products;
        return products.filter(
            (p) =>
                String(p.name || '').toLowerCase().includes(q) ||
                String(p.sku || '').toLowerCase().includes(q) ||
                String(p.barcode || '').toLowerCase().includes(q) ||
                String(p.category || '').toLowerCase().includes(q)
        );
    }, [products, search]);

    return (
        <section className="catalog-section">
            <div className="glass-panel top-bar" style={{ flexWrap: 'wrap' }}>
                <div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Inventory</h2>
                    <p className="stock-badge">Manage products, barcodes, stock levels, and restocks</p>
                </div>

                <div className="cart-actions">
                    <button type="button" className="pill active" onClick={onOpenScanner}>
                        Scan Barcode
                    </button>
                    <button
                        type="button"
                        className="checkout-btn"
                        style={{ width: 'auto', padding: '10px 18px', fontSize: '0.9rem' }}
                        onClick={() => {
                            if (onClearScannedNewSku) onClearScannedNewSku();
                            setIsAddModalOpen(true);
                        }}
                    >
                        + Add Product
                    </button>
                </div>
            </div>

            {scanNotice && (
                <div
                    className="glass-panel"
                    style={{
                        padding: '12px 18px',
                        color: 'var(--primary)',
                        fontWeight: 600,
                        fontSize: '0.88rem',
                    }}
                >
                    {scanNotice}
                </div>
            )}

            <div className="glass-panel" style={{ padding: '14px 18px' }}>
                <div className="search-box">
                    <input
                        type="text"
                        placeholder="Search by product name, barcode, SKU, or category..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <div className="glass-panel" style={{ padding: '18px', overflowX: 'auto' }}>
                {filteredProducts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-muted)' }}>
                        <p style={{ fontWeight: 600 }}>No inventory items added yet.</p>
                        <p style={{ fontSize: '0.85rem', marginTop: '6px' }}>
                            Click Scan Barcode or + Add Product to add your items.
                        </p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {filteredProducts.map((product) => {
                            const isLow = Number(product.stock) <= Number(product.minStock ?? 5);
                            return (
                                <div key={product.id} className="cart-item">
                                    <div>
                                        <span className="product-tag">{product.barcode || product.sku}</span>
                                        <div className="product-title">{product.name}</div>
                                        <div className="stock-badge">
                                            {product.category || 'General'} ? Cost: {currency}{' '}
                                            {Number(product.cost || 0).toLocaleString()} ? Sell: {currency}{' '}
                                            {Number(product.price || 0).toLocaleString()}
                                        </div>
                                    </div>

                                    <div className="qty-controls">
                                        <span
                                            className="stock-badge"
                                            style={{
                                                color: isLow ? 'var(--danger)' : 'var(--text-main)',
                                                fontWeight: 700,
                                            }}
                                        >
                                            {product.stock} {product.unit || 'pcs'}
                                        </span>
                                        <button
                                            type="button"
                                            className="qty-btn"
                                            onClick={() => onRestock && onRestock(product.id, 1)}
                                            title="Restock +1"
                                        >
                                            +
                                        </button>
                                        <button
                                            type="button"
                                            className="icon-pill-btn"
                                            onClick={() => setEditingProduct(product)}
                                            title="Edit / Restock"
                                        >
                                            Edit
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <AddProductModal
                isOpen={isAddModalOpen}
                initialSku={scannedNewSku}
                currency={currency}
                onClose={handleCloseModal}
                onSave={(newProduct) => {
                    onAddProduct(newProduct);
                    handleCloseModal();
                }}
            />

            <EditProductModal
                product={editingProduct}
                currency={currency}
                onClose={() => setEditingProduct(null)}
                onSaveProduct={(updatedProduct) => {
                    if (onUpdateProduct) onUpdateProduct(updatedProduct);
                    setEditingProduct(null);
                }}
            />
        </section>
    );
}
