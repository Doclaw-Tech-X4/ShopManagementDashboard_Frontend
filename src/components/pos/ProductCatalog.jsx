import { Search, ScanBarcode, Plus, CheckCircle2 } from 'lucide-react';

export default function ProductCatalog({
    products,
    categories,
    search,
    onSearchChange,
    selectedCategory,
    onSelectCategory,
    onAddToCart,
    onOpenScanner,
    onOpenAddProduct,
    scanNotice = '',
    currency,
}) {
    const filteredProducts = products.filter((p) => {
        const q = search.toLowerCase().trim();
        const matchesSearch =
            !q ||
            String(p.name || '').toLowerCase().includes(q) ||
            String(p.sku || '').toLowerCase().includes(q) ||
            String(p.barcode || '').toLowerCase().includes(q);
        const matchesCat = selectedCategory === 'All' || p.category === selectedCategory;
        return matchesSearch && matchesCat;
    });

    return (
        <section className="catalog-section">
            <div className="top-bar glass-panel">
                <div className="search-box">
                    <Search size={18} color="var(--text-muted)" />
                    <input
                        type="text"
                        placeholder="Search name, SKU, or barcode..."
                        value={search}
                        onChange={(e) => onSearchChange(e.target.value)}
                    />
                </div>
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                    <button
                        type="button"
                        className="checkout-btn"
                        style={{
                            width: 'auto',
                            padding: '10px 14px',
                            fontSize: '0.86rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            whiteSpace: 'nowrap',
                        }}
                        onClick={onOpenAddProduct}
                    >
                        <Plus size={17} />
                        <span>Add Product</span>
                    </button>
                    <button
                        type="button"
                        className="secondary-btn"
                        style={{
                            padding: '10px 14px',
                            fontSize: '0.86rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            whiteSpace: 'nowrap',
                        }}
                        onClick={onOpenScanner}
                    >
                        <ScanBarcode size={17} />
                        <span>Scan to Sell</span>
                    </button>
                </div>
            </div>

            {scanNotice && (
                <div className="pos-scan-notice">
                    <CheckCircle2 size={16} />
                    <span>{scanNotice}</span>
                </div>
            )}

            <div className="category-pills">
                {categories.map((cat) => (
                    <button
                        key={cat}
                        className={`pill ${selectedCategory === cat ? 'active' : ''}`}
                        onClick={() => onSelectCategory(cat)}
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
                            onClick={() => onAddToCart(product)}
                            style={{
                                opacity: outOfStock ? 0.5 : 1,
                                cursor: outOfStock ? 'not-allowed' : 'pointer',
                            }}
                        >
                            <div>
                                <span className="product-tag">{product.category}</span>
                                <h4 className="product-title">{product.name}</h4>
                            </div>
                            <div className="product-meta">
                                <span className="product-price">
                                    {currency} {product.price.toLocaleString()}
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
    );
}
