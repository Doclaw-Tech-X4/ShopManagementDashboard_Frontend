import { useState } from 'react';
import { X } from 'lucide-react';

export default function AddProductModal({ currency, onClose, onSave }) {
    const [form, setForm] = useState({
        sku: '',
        name: '',
        category: 'Accessories',
        price: '',
        cost: '',
        stock: '',
        minStock: '5',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!form.name || !form.price) return;
        onSave({
            id: Date.now(),
            sku: form.sku || `SKU-${Date.now().toString().slice(-4)}`,
            name: form.name,
            category: form.category,
            price: Number(form.price),
            cost: Number(form.cost) || 0,
            stock: Number(form.stock) || 0,
            minStock: Number(form.minStock) || 5,
        });
    };

    const fields = [
        { label: 'Product Name', key: 'name', type: 'text', placeholder: 'e.g. Logitech Webcam C920', required: true },
        { label: 'SKU Code', key: 'sku', type: 'text', placeholder: 'e.g. PER-004' },
        { label: 'Category', key: 'category', type: 'text', placeholder: 'Accessories' },
        { label: `Cost Price (${currency})`, key: 'cost', type: 'number', placeholder: '4500' },
        { label: `Selling Price (${currency})`, key: 'price', type: 'number', placeholder: '6200', required: true },
        { label: 'Initial Stock', key: 'stock', type: 'number', placeholder: '15' },
    ];

    return (
        <div className="modal-backdrop">
            <form className="modal-card" onSubmit={handleSubmit}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3>Add New Product</h3>
                    <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                        <X size={18} />
                    </button>
                </div>

                {fields.map((field) => (
                    <div key={field.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>{field.label}</label>
                        <input
                            type={field.type}
                            required={field.required}
                            placeholder={field.placeholder}
                            value={form[field.key]}
                            onChange={(e) => setForm({ ...form, [field.key]: e.target.value })}
                            style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid #cbd5e1', outline: 'none' }}
                        />
                    </div>
                ))}

                <button type="submit" className="checkout-btn">
                    Save Product
                </button>
            </form>
        </div>
    );
}