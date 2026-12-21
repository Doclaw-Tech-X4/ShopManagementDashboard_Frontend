import { useState } from 'react';
import ProductCatalog from './ProductCatalog';
import CartPanel from './CartPanel';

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
    paymentMethod,
    onSelectPaymentMethod,
    onCheckout,
    shopSettings,
}) {
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    const categories = ['All', ...new Set(products.map((p) => p.category))];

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
                currency={shopSettings.currency}
                vatRate={shopSettings.vatRate}
            />
        </main>
    );
}