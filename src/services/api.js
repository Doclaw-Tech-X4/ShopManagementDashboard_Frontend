const desktopApiBase =
    typeof window !== 'undefined' && window.desktopConfig?.apiBase
        ? window.desktopConfig.apiBase
        : null;

const API_BASE = String(
    desktopApiBase || import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '');

let authToken = null;
const OFFLINE_MUTATION_QUEUE_KEY = 'dukaglass_offline_mutations_v1';
const isDesktopMode =
    typeof window !== 'undefined' &&
    (
        window.desktopConfig?.mode === 'desktop' ||
        window.desktopConfig?.apiBase ||
        window.location.protocol === 'file:'
    );

export function getAppMode() {
    return isDesktopMode ? 'desktop' : 'web';
}

export function isDesktopApp() {
    return isDesktopMode;
}

function readMutationQueue() {
    try {
        return JSON.parse(window.localStorage.getItem(OFFLINE_MUTATION_QUEUE_KEY) || '[]');
    } catch {
        return [];
    }
}

function writeMutationQueue(queue) {
    window.localStorage.setItem(OFFLINE_MUTATION_QUEUE_KEY, JSON.stringify(queue));
}

function queueOfflineMutation(path, method, body, headers) {
    if (body instanceof FormData) {
        return;
    }
    const queue = readMutationQueue();
    queue.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        path,
        method,
        body,
        headers,
        queuedAt: new Date().toISOString(),
    });
    writeMutationQueue(queue);
}

export async function syncOfflineMutations() {
    if (isDesktopMode || !navigator.onLine) {
        return { synced: 0, remaining: readMutationQueue().length };
    }

    const queue = readMutationQueue();
    if (!queue.length) return { synced: 0, remaining: 0 };

    let synced = 0;
    const remaining = [];
    for (const mutation of queue) {
        try {
            await request(mutation.path, {
                method: mutation.method,
                body: mutation.body,
                headers: mutation.headers,
            });
            synced += 1;
        } catch (error) {
            remaining.push(mutation);
        }
    }
    writeMutationQueue(remaining);
    if (typeof window !== 'undefined' && synced > 0) {
        window.dispatchEvent(new CustomEvent('shopmanagement-sync-complete', {
            detail: { synced, remaining: remaining.length },
        }));
    }
    return { synced, remaining: remaining.length };
}

if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
        syncOfflineMutations().catch(() => {});
    });
}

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

    const isMutation = method !== 'GET';
    const isAuthRequest = path.startsWith('/api/auth/');
    const shouldQueueOffline =
        !isDesktopMode &&
        isMutation &&
        !isAuthRequest &&
        typeof navigator !== 'undefined' &&
        !navigator.onLine;

    if (shouldQueueOffline) {
        queueOfflineMutation(path, method, body, headers);
        const error = new Error('Offline change queued for synchronization');
        error.code = 'OFFLINE_MUTATION_QUEUED';
        throw error;
    }

    let response;
    try {
        response = await fetch(`${API_BASE}${path}`, {
            method,
            headers: finalHeaders,
            body: body === null ? undefined : body instanceof FormData ? body : JSON.stringify(body),
        });
    } catch (error) {
        if (!isDesktopMode && isMutation && !isAuthRequest) {
            queueOfflineMutation(path, method, body, headers);
            const offlineError = new Error('Offline change queued for synchronization');
            offlineError.code = 'OFFLINE_MUTATION_QUEUED';
            throw offlineError;
        }
        throw error;
    }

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

export const runtimeApi = {
    getMode: () => request('/api/runtime'),
};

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