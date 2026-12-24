import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { playScanSuccessSound } from '../../utils/soundUtils';
import './ScannerModal.css';

const READER_ELEMENT_ID = 'duka-qr-reader';

function normalizeCode(value) {
    return String(value || '').trim();
}

export default function ScannerModal({
    isOpen,
    initialMode = 'sell',
    products = [],
    onClose,
    onScanSell,
    onScanInventoryRestock,
    onScanNewProduct,
}) {
    const [mode, setMode] = useState(initialMode);
    const [manualCode, setManualCode] = useState('');
    const [statusMessage, setStatusMessage] = useState('');
    const [statusType, setStatusType] = useState(''); // '' | 'error' | 'success'

    const inputRef = useRef(null);
    const lastPickedRef = useRef({ code: '', at: 0 });

    const latestRef = useRef({
        mode: initialMode,
        products,
        onScanSell,
        onScanInventoryRestock,
        onScanNewProduct,
    });

    useEffect(() => {
        latestRef.current = {
            mode,
            products,
            onScanSell,
            onScanInventoryRestock,
            onScanNewProduct,
        };
    }, [mode, products, onScanSell, onScanInventoryRestock, onScanNewProduct]);

    useEffect(() => {
        if (!isOpen) return;
        setMode(initialMode);
        latestRef.current.mode = initialMode;
        setManualCode('');
        setStatusMessage('');
        setStatusType('');
        lastPickedRef.current = { code: '', at: 0 };

        const timer = setTimeout(() => {
            inputRef.current?.focus();
        }, 80);

        return () => clearTimeout(timer);
    }, [initialMode, isOpen]);

    const findProduct = (code, list) => {
        const needle = normalizeCode(code).toLowerCase();
        if (!needle) return null;
        return (
            (list || []).find((p) => {
                const sku = normalizeCode(p.sku).toLowerCase();
                const barcode = normalizeCode(p.barcode).toLowerCase();
                const idStr = String(p.id ?? '').trim().toLowerCase();
                return (
                    (sku && sku === needle) ||
                    (barcode && barcode === needle) ||
                    (idStr && idStr === needle)
                );
            }) || null
        );
    };

    const handlePickedCode = (rawCode, overrideMode) => {
        const code = normalizeCode(rawCode);
        if (!code) return;

        const now = Date.now();
        if (lastPickedRef.current.code === code && now - lastPickedRef.current.at < 700) {
            return;
        }
        lastPickedRef.current = { code, at: now };

        const activeMode = overrideMode || latestRef.current.mode;
        const currentProducts = latestRef.current.products;

        setManualCode(code);
        playScanSuccessSound();

        if (activeMode === 'inventory') {
            const existing = findProduct(code, currentProducts);
            setStatusType('success');
            setStatusMessage(
                existing
                    ? `Picked "${code}" (${existing.name}) — filling Add to Inventory...`
                    : `Picked "${code}" — filling Add to Inventory...`
            );
            if (typeof latestRef.current.onScanNewProduct === 'function') {
                latestRef.current.onScanNewProduct(code);
            } else if (typeof latestRef.current.onScanInventoryRestock === 'function') {
                latestRef.current.onScanInventoryRestock(code);
            }
            return;
        }

        const matched = findProduct(code, currentProducts);
        if (matched) {
            setStatusType('success');
            setStatusMessage(`Matched "${matched.name}" (${code}) — adding to cart...`);
            if (typeof latestRef.current.onScanSell === 'function') {
                latestRef.current.onScanSell(code, matched);
            }
        } else {
            setStatusType('error');
            setStatusMessage(`"${code}" is not in inventory.`);
            if (typeof latestRef.current.onScanSell === 'function') {
                latestRef.current.onScanSell(code, null);
            }
        }
    };

    useEffect(() => {
        if (!isOpen) return;

        let cancelled = false;
        let isRunning = false;

        const html5Qr = new Html5Qrcode(READER_ELEMENT_ID, {
            formatsToSupport: [
                Html5QrcodeSupportedFormats.QR_CODE,
                Html5QrcodeSupportedFormats.EAN_13,
                Html5QrcodeSupportedFormats.EAN_8,
                Html5QrcodeSupportedFormats.CODE_128,
                Html5QrcodeSupportedFormats.CODE_39,
                Html5QrcodeSupportedFormats.CODE_93,
                Html5QrcodeSupportedFormats.UPC_A,
                Html5QrcodeSupportedFormats.UPC_E,
                Html5QrcodeSupportedFormats.DATA_MATRIX,
            ],
            experimentalFeatures: {
                useBarCodeDetectorIfSupported: true,
            },
            verbose: false,
        });

        const config = {
            fps: 15,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
                const width = Math.max(180, Math.floor(viewfinderWidth * 0.8));
                const height = Math.max(120, Math.floor(viewfinderHeight * 0.6));
                return { width, height };
            },
        };

        const onDecodeSuccess = (decodedText) => {
            if (cancelled) return;
            handlePickedCode(decodedText);
        };

        const onDecodeFailure = () => { };

        async function startWebcam() {
            try {
                await html5Qr.start({ facingMode: 'user' }, config, onDecodeSuccess, onDecodeFailure);
                if (cancelled) {
                    await html5Qr.stop();
                    await html5Qr.clear();
                    return;
                }
                isRunning = true;
            } catch {
                if (cancelled) return;
                try {
                    const cameras = await Html5Qrcode.getCameras();
                    if (cameras && cameras.length > 0 && !cancelled) {
                        await html5Qr.start(cameras[0].id, config, onDecodeSuccess, onDecodeFailure);
                        if (cancelled) {
                            await html5Qr.stop();
                            await html5Qr.clear();
                            return;
                        }
                        isRunning = true;
                    } else if (!cancelled) {
                        setStatusType('error');
                        setStatusMessage('No webcam detected. Scan with USB scanner or type code below.');
                    }
                } catch (err) {
                    if (!cancelled) {
                        setStatusType('error');
                        setStatusMessage(
                            err?.message
                                ? `Webcam error: ${err.message}. Check camera permissions.`
                                : 'Could not start webcam. Check camera permissions.'
                        );
                    }
                }
            }
        }

        startWebcam();

        return () => {
            cancelled = true;
            if (isRunning) {
                isRunning = false;
                html5Qr
                    .stop()
                    .then(() => html5Qr.clear())
                    .catch(() => { });
            }
        };
    }, [isOpen, mode]);

    if (!isOpen) return null;

    const handleManualSubmit = (e) => {
        e.preventDefault();
        const cleaned = normalizeCode(manualCode);
        if (!cleaned) return;
        lastPickedRef.current = { code: '', at: 0 };
        handlePickedCode(cleaned, mode);
    };

    const handleModeSwitch = (nextMode) => {
        setMode(nextMode);
        latestRef.current.mode = nextMode;
        lastPickedRef.current = { code: '', at: 0 };
        setStatusMessage('');
        setStatusType('');
        setTimeout(() => inputRef.current?.focus(), 40);
    };

    return (
        <div className="modal-backdrop" onClick={onClose}>
            <div className="scanner-modal-card" onClick={(e) => e.stopPropagation()}>
                <div className="scanner-header">
                    <h3>{mode === 'inventory' ? 'Scan Barcode / QR to Add' : 'Scan Barcode / QR to Sell'}</h3>
                    <button type="button" className="qty-btn" onClick={onClose}>
                        ✕
                    </button>
                </div>

                <div className="scanner-mode-switch">
                    <button
                        type="button"
                        className={`scanner-mode-btn ${mode === 'sell' ? 'active' : ''}`}
                        onClick={() => handleModeSwitch('sell')}
                    >
                        Sell (POS)
                    </button>
                    <button
                        type="button"
                        className={`scanner-mode-btn ${mode === 'inventory' ? 'active' : ''}`}
                        onClick={() => handleModeSwitch('inventory')}
                    >
                        Add to Inventory
                    </button>
                </div>

                <div className="scanner-viewport-wrap">
                    <div id={READER_ELEMENT_ID} />
                    <p className="scanner-viewport-note">
                        {mode === 'inventory'
                            ? 'Hold barcode or QR code in front of your webcam to auto-fill Add to Inventory.'
                            : 'Hold barcode or QR code in front of your webcam to match inventory and add to cart.'}
                    </p>
                </div>

                <form onSubmit={handleManualSubmit} className="scanner-manual-row">
                    <input
                        ref={inputRef}
                        type="text"
                        className="scanner-code-input"
                        placeholder={
                            mode === 'inventory'
                                ? 'Scanned code appears here or type manually...'
                                : 'Scanned code appears here or type to lookup...'
                        }
                        value={manualCode}
                        onChange={(e) => {
                            const val = e.target.value;
                            setManualCode(val);
                            if (val.endsWith('\n') || val.endsWith('\r')) {
                                lastPickedRef.current = { code: '', at: 0 };
                                handlePickedCode(val, mode);
                            }
                        }}
                    />
                    <button
                        type="submit"
                        className="checkout-btn"
                        style={{ width: 'auto', padding: '10px 16px' }}
                    >
                        {mode === 'inventory' ? 'Auto-Fill' : 'Match & Add'}
                    </button>
                </form>

                {statusMessage && (
                    <div className={`scanner-status-banner ${statusType}`}>{statusMessage}</div>
                )}
            </div>
        </div>
    );
}