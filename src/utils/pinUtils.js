export const DEFAULT_ADMIN_PIN = '1234';

const PBKDF2_ITERATIONS = 100000;
const SALT_BYTES = 16;

function toHex(bytes) {
    return Array.from(new Uint8Array(bytes))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

function fromHex(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i += 1) {
        out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
}

/** Legacy unsalted hash kept only to verify PINs saved by older builds. */
function legacyHashPin(pin) {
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

function fallbackHash(pin, saltHex) {
    // Deterministic local-only fallback when Web Crypto is unavailable.
    let h = 2166136261;
    const salted = `dukaglass-pin-v2::${saltHex}::${String(pin || '').trim()}`;
    for (let round = 0; round < 64; round += 1) {
        for (let i = 0; i < salted.length; i += 1) {
            h ^= salted.charCodeAt(i) + round;
            h = Math.imul(h, 16777619);
        }
    }
    return (h >>> 0).toString(16).padStart(8, '0') + (h >>> 0).toString(16).padStart(8, '0');
}

const subtle = () => (typeof globalThis !== 'undefined' ? globalThis.crypto?.subtle : null);

/** Salted PBKDF2-SHA256 PIN hash for local staff quick-switch. */
export async function hashPin(pin) {
    const clean = String(pin || '').trim();
    if (!clean) return '';
    const api = subtle();
    if (!api || typeof globalThis.crypto?.getRandomValues !== 'function') {
        const salt = Array.from({ length: SALT_BYTES }, () =>
            Math.floor(Math.random() * 256).toString(16).padStart(2, '0')).join('');
        return `local2$${salt}$${fallbackHash(clean, salt)}`;
    }
    const saltBytes = new Uint8Array(SALT_BYTES);
    globalThis.crypto.getRandomValues(saltBytes);
    const keyMaterial = await api.importKey(
        'raw',
        new TextEncoder().encode(clean),
        'PBKDF2',
        false,
        ['deriveBits']
    );
    const bits = await api.deriveBits(
        { name: 'PBKDF2', salt: saltBytes, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
        keyMaterial,
        256
    );
    return `pbkdf2$${toHex(saltBytes)}$${toHex(bits)}`;
}

export async function verifyPin(pin, storedHash, isAdmin = false) {
    const clean = String(pin || '').trim();
    if (!clean) return false;
    const stored = String(storedHash || '');
    if (!stored) {
        // Admin quick-switch works with the default PIN until a custom PIN is set in Staff & Shifts.
        return isAdmin && clean === DEFAULT_ADMIN_PIN;
    }
    if (/^[0-9a-f]{8}$/i.test(stored)) {
        return legacyHashPin(clean) === stored.toLowerCase();
    }
    const parts = stored.split('$');
    if (parts.length !== 3) return false;
    const [scheme, saltHex, expected] = parts;
    if (scheme === 'local2') {
        return fallbackHash(clean, saltHex) === expected;
    }
    if (scheme !== 'pbkdf2') return false;
    const api = subtle();
    if (!api) return false;
    try {
        const keyMaterial = await api.importKey(
            'raw',
            new TextEncoder().encode(clean),
            'PBKDF2',
            false,
            ['deriveBits']
        );
        const bits = await api.deriveBits(
            { name: 'PBKDF2', salt: fromHex(saltHex), iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
            keyMaterial,
            256
        );
        return toHex(bits) === expected.toLowerCase();
    } catch {
        return false;
    }
}

export function hasPin(staff, isAdmin = false) {
    return Boolean(staff?.pinHash) || Boolean(isAdmin);
}
