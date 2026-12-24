import { useEffect, useState } from 'react';
import ProductCatalog from './ProductCatalog';
import CartPanel from './CartPanel';
import AddProductModal from '../inventory/AddProductModal';

export default function PosWorkspace({
    products,
    cart,
    customers,
    selectedCustomerId,
    onSelectCustomer,
    discountPercent,
    onDiscountChange,
    heldOrders,
    onAddToCart,
    onUpdateQty,
    onSetExactQty,
    onUpdateItemDiscount,
    onClearCart,
    onHoldOrder,
    onResumeOrder,
    onOpenScanner,
    onAddProduct,
    scannedNewSku = '',
    scanNotice = '',
    onClearScannedNewSku,
    paymentMethod,
    onSelectPaymentMethod,
    onCheckout,
    shopSettings,
}) {
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    useEffect(() => {
        if (scannedNewSku) setIsAddModalOpen(true);
    }, [scannedNewSku]);

    const categories = ['All', ...new Set(products.map((p) => p.category))];

    const closeAddModal = () => {
        setIsAddModalOpen(false);
        if (onClearScannedNewSku) onClearScannedNewSku();
    };

    return (
        <main className="pos-workspace">
            <ProductCatalog
                products={products}
                categories={categories}
                search={search}
                onSearchChange={setSearch}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onAddToCart={onAddToCart}
                onOpenScanner={onOpenScanner}
                onOpenAddProduct={() => {
                    if (onClearScannedNewSku) onClearScannedNewSku();
                    setIsAddModalOpen(true);
                }}
                scanNotice={scanNotice}
                currency={shopSettings.currency}
            />

            <CartPanel
                cart={cart}
                customers={customers}
                selectedCustomerId={selectedCustomerId}
                onSelectCustomer={onSelectCustomer}
                discountPercent={discountPercent}
                onDiscountChange={onDiscountChange}
                heldOrders={heldOrders}
                onHoldOrder={onHoldOrder}
                onResumeOrder={onResumeOrder}
                onUpdateQty={onUpdateQty}
                onSetExactQty={onSetExactQty}
                onUpdateItemDiscount={onUpdateItemDiscount}
                onClearCart={onClearCart}
                paymentMethod={paymentMethod}
                onSelectPaymentMethod={onSelectPaymentMethod}
                onCheckout={onCheckout}
                shopSettings={shopSettings}
            />

            <AddProductModal
                isOpen={isAddModalOpen}
                initialSku={scannedNewSku}
                currency={shopSettings.currency}
                onClose={closeAddModal}
                onSave={(newProduct) => {
                    if (onAddProduct) onAddProduct(newProduct);
                    closeAddModal();
                }}
            />
        </main>
    );
}
