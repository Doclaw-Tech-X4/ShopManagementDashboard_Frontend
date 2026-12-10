import { useEffect, useState } from 'react';

export default function useLocalStorageState(key, initialValue) {
    const [state, setState] = useState(() => {
        try {
            const raw = window.localStorage.getItem(key);
            if (raw === null) {
                return typeof initialValue === 'function' ? initialValue() : initialValue;
            }
            return JSON.parse(raw);
        } catch {
            return typeof initialValue === 'function' ? initialValue() : initialValue;
        }
    });

    useEffect(() => {
        try {
            window.localStorage.setItem(key, JSON.stringify(state));
        } catch {
            // Ignore storage quota or private-browsing write errors
        }
    }, [key, state]);

    return [state, setState];
}