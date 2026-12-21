const desktopApiBase =
    typeof window !== 'undefined' && window.desktopConfig?.apiBase
        ? window.desktopConfig.apiBase
        : null;

const API_BASE = String(
    desktopApiBase || import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

let authToken = null;

export function setAuthToken(token) {
    authToken = token || null;
}

export function getAuthToken() {
    return authToken;
}

async function request(path, { method = 'GET', body = null, headers = {}, token = authToken } = {}) {
    const finalHeaders = { ...headers };

    if (body !== null && !(body instanceof FormData) && !finalHeaders['Content-Type']) {
        finalHeaders['Content-Type'] = 'application/json';
    }

    if (token) {
        finalHeaders.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${path}`, {
        method,
        headers: finalHeaders,
        body: body === null ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });

    if (response.status === 204) {
        return null;
    }

    const contentType = response.headers.get('content-type') || '';
    const data = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        const detail =
            typeof data === 'object' && data !== null
                ? data.detail || data.message || JSON.stringify(data)
                : String(data || `HTTP ${response.status}`);
        throw new Error(detail);
    }

    return data;
}

// --- Auth & Email Verification ---
export const authApi = {
    register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
    login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
    confirmEmail: (payload) => request('/api/auth/confirm-email', { method: 'POST', body: payload }),
    forgotPassword: (payload) => request('/api/auth/forgot-password', { method: 'POST', body: payload }),
    resetPassword: (payload) => request('/api/auth/reset-password', { method: 'POST', body: payload }),
    me: (token) => request('/api/auth/me', { token }),
};

// --- POS & Held Orders ---
export const posApi = {
    checkout: (payload) => request('/api/pos/checkout', { method: 'POST', body: payload }),
    listHeld: () => request('/api/pos/held'),
    createHeld: (payload) => request('/api/pos/held', { method: 'POST', body: payload }),
    deleteHeld: (holdId) => request(`/api/pos/held/${holdId}`, { method: 'DELETE' }),
};

// --- Inventory & Batches ---
export const inventoryApi = {
    listProducts: () => request('/api/inventory/products'),
    createProduct: (payload) => request('/api/inventory/products', { method: 'POST', body: payload }),
    updateProduct: (productId, payload) =>
        request(`/api/inventory/products/${productId}`, { method: 'PATCH', body: payload }),
    importCsv: (file) => {
        const form = new FormData();
        form.append('file', file);
        return request('/api/inventory/import-csv', { method: 'POST', body: form });
    },
    listBatches: () => request('/api/inventory/batches'),
};

// --- Sales & Refunds ---
export const salesApi = {
    listSales: () => request('/api/sales'),
    refundSale: (receiptNo) =>
        request(`/api/sales/${encodeURIComponent(receiptNo)}/refund`, { method: 'POST' }),
};

// --- Customers ---
export const customersApi = {
    listCustomers: () => request('/api/customers'),
    createCustomer: (payload) => request('/api/customers', { method: 'POST', body: payload }),
    deleteCustomer: (customerId) =>
        request(`/api/customers/${customerId}`, { method: 'DELETE' }),
};

// --- Suppliers & Purchase Orders ---
export const suppliersApi = {
    listSuppliers: () => request('/api/suppliers'),
    createSupplier: (payload) => request('/api/suppliers', { method: 'POST', body: payload }),
    listPurchaseOrders: () => request('/api/suppliers/purchase-orders'),
    createPurchaseOrder: (payload) =>
        request('/api/suppliers/purchase-orders', { method: 'POST', body: payload }),
    receivePurchaseOrder: (poId) =>
        request(`/api/suppliers/purchase-orders/${poId}/receive`, { method: 'POST' }),
};

// --- Staff, Permissions & Shifts ---
export const staffApi = {
    getPermissions: () => request('/api/staff/permissions'),
    updatePermissions: (payload) =>
        request('/api/staff/permissions', { method: 'PUT', body: payload }),
    listShifts: () => request('/api/staff/shifts'),
    openShift: (payload) => request('/api/staff/shifts/open', { method: 'POST', body: payload }),
    closeShift: (shiftId, payload) =>
        request(`/api/staff/shifts/${shiftId}/close`, { method: 'POST', body: payload }),
};

// --- Reports & Expenses ---
export const reportsApi = {
    getSummary: ({ period = 'all', startDate = null, endDate = null } = {}) => {
        const params = new URLSearchParams({ period });
        if (startDate) params.set('start_date', startDate);
        if (endDate) params.set('end_date', endDate);
        return request(`/api/reports/summary?${params.toString()}`);
    },
    listExpenses: () => request('/api/reports/expenses'),
    createExpense: (payload) => request('/api/reports/expenses', { method: 'POST', body: payload }),
};

// --- Shop Settings ---
export const settingsApi = {
    getSettings: () => request('/api/settings'),
    updateSettings: (payload) => request('/api/settings', { method: 'PUT', body: payload }),
};