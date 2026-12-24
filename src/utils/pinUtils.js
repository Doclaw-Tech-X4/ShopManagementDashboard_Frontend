export const DEFAULT_ADMIN_PIN = '1234';

/** Simple deterministic local PIN hash (not for server auth — local quick-switch only). */
export function hashPin(pin) {
    const clean = String(pin || '').trim();
    if (!clean) return '';
    let h = 2166136261;
    const salted = `dukaglass-pin::${clean}::v1`;
    for (let i = 0; i < salted.length; i += 1) {
        h ^= salted.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}

export function verifyPin(pin, storedHash, isAdmin = false) {
    const clean = String(pin || '').trim();
    if (!clean) return false;
    if (storedHash) return hashPin(clean) === String(storedHash);
    // Admin quick-switch works with the default PIN until a custom PIN is set in Staff & Shifts.
    return isAdmin && clean === DEFAULT_ADMIN_PIN;
}

export function hasPin(staff, isAdmin = false) {
    return Boolean(staff?.pinHash) || Boolean(isAdmin);
}
