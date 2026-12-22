import { useCallback, useEffect, useState } from 'react';

function readStorageValue(key, initialValue) {
    try {
        const raw = window.localStorage.getItem(key);
        if (raw !== null) return JSON.parse(raw);
    } catch {
        // Fall back to the initial value if browser storage is unavailable or invalid.
    }
    return typeof initialValue === 'function' ? initialValue() : initialValue;
}

export default function useLocalStorageState(key, initialValue) {
    const [valuesByKey, setValuesByKey] = useState(() => ({
        [key]: readStorageValue(key, initialValue),
    }));
    const state = Object.prototype.hasOwnProperty.call(valuesByKey, key)
        ? valuesByKey[key]
        : readStorageValue(key, initialValue);

    useEffect(() => {
        try {
            window.localStorage.setItem(key, JSON.stringify(state));
        } catch {
            // Ignore storage quota or private-browsing write errors.
        }
    }, [key, state]);

    const setState = useCallback((nextValue) => {
        setValuesByKey((previous) => {
            const currentValue = Object.prototype.hasOwnProperty.call(previous, key)
                ? previous[key]
                : readStorageValue(key, initialValue);
            const value = typeof nextValue === 'function'
                ? nextValue(currentValue)
                : nextValue;
            return { ...previous, [key]: value };
        });
    }, [initialValue, key]);

    return [state, setState];
}
