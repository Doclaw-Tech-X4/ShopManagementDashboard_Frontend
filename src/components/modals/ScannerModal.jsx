import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, ScanBarcode, X, ShoppingCart, PackagePlus } from 'lucide-react';
import './ScannerModal.css';

const READER_ELEMENT_ID = 'duka-qr-reader';

export default function ScannerModal({
    isOpen,
    initialMode = 'sell', // 'sell' | 'inventory'
    products,
    onClose,
    onScanSell,
    onScanInventoryRestock,
    onScanNewProduct,
}) {
    const [mode, setMode] = useState(initialMode);
    const [manualCode, setManualCode] = useState('');
    const [restockQty, setRestockQty] = useState(1);
    const [cameraActive, setCameraActive] = useState(false);
    const [feedback, setFeedback] = useState(null); // { type: 'info' | 'success' | 'error', text: string }

    const html5QrRef = useRef(null);
    const lastScanRef = useRef({ code: '', timestamp: 0 });

    useEffect(() => {
        setMode(initialMode);
        setFeedback(null);
    }, [initialMode, isOpen]);

    const stopCamera = async () => {
        const instance = html5QrRef.current;
        if (instance && instance.isScanning) {
            try {
                await instance.stop();
                await instance.clear();
            } catch {
                // Ignore cleanup errors on unmount/stop
            }
        }
        setCameraActive(false);
    };

    const processScannedCode = (rawCode) => {
        const code = rawCode.trim();
        if (!code) return;

        // Debounce duplicate camera frames within 1.2 seconds
        const now = Date.now();
        if (lastScanRef.current.code === code && now - lastScanRef.current.timestamp < 1200) {
            return;
        }
        lastScanRef.current = { code, timestamp: now };

        const matchedProduct = products.find(
            (p) =>
                p.sku.toLowerCase() === code.toLowerCase() ||
                String(p.id) === code
        );

        if (mode === 'sell') {
            if (!matchedProduct) {
                setFeedback({ type: 'error', text: `No product found for code "${code}".` });
                return;
            }
            if (matchedProduct.stock <= 0) {
                setFeedback({ type: 'error', text: `"${matchedProduct.name}" is out of stock.` });
                return;
            }
            onScanSell(matchedProduct);
            setFeedback({
                type: 'success',
                text: `Added "${matchedProduct.name}" (${matchedProduct.sku}) to POS cart.`,
            });
            return;
        }

        // mode === 'inventory'
        const qtyToAdd = Math.max(1, Number(restockQty) || 1);
        if (matchedProduct) {
            onScanInventoryRestock(matchedProduct.id, qtyToAdd);
            setFeedback({
                type: 'success',
                text: `Restocked "${matchedProduct.name}" by +${qtyToAdd} units.`,
            });
        } else {
            setFeedback({
                type: 'info',
                text: `New code "${code}" detected — opening Add Product with SKU pre-filled.`,
            });
            stopCamera();
            onScanNewProduct(code);
        }
    };

    const startCamera = async () => {
        setFeedback(null);
        try {
            if (!html5QrRef.current) {
                html5QrRef.current = new Html5Qrcode(READER_ELEMENT_ID);
            }
            if (html5QrRef.current.isScanning) return;

            await html5QrRef.current.start(
                { facingMode: 'environment' },
                { fps: 10, qrbox: { width: 240, height: 160 } },
                (decodedText) => {
                    processScannedCode(decodedText);
                },
                () => {
                    // Per-frame decode misses are normal while scanning
                }
            );
            setCameraActive(true);
        } catch {
            setCameraActive(false);
            setFeedback({
                type: 'error',
                text: 'Camera unavailable or permission denied. Use manual/USB barcode input or sample SKUs below.',
            });
        }
    };

    useEffect(() => {
        if (!isOpen) {
            stopCamera();
            return;
        }
        startCamera();
        return () => {
            stopCamera();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    if (!isOpen) return null;

    const handleManualSubmit = (e) => {
        e.preventDefault();
        processScannedCode(manualCode);
        setManualCode('');
    };

    return (
        <div className="modal-backdrop">
            <div className="scanner-modal-card">
                <div className="scanner-header">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <ScanBarcode size={20} color="var(--primary)" />
                        <h3 style={{ fontSize: '1.05rem' }}>Barcode & QR Scanner</h3>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            stopCamera();
                            onClose();
                        }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="scanner-mode-switch">
                    <button
                        type="button"
                        className={`scanner-mode-btn ${mode === 'sell' ? 'active' : ''}`}
                        onClick={() => {
                            setMode('sell');
                            setFeedback(null);
                        }}
                    >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <ShoppingCart size={14} /> Sell (POS Cart)
                        </span>
                    </button>
                    <button
                        type="button"
                        className={`scanner-mode-btn ${mode === 'inventory' ? 'active' : ''}`}
                        onClick={() => {
                            setMode('inventory');
                            setFeedback(null);
                        }}
                    >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <PackagePlus size={14} /> Add to Inventory
                        </span>
                    </button>
                </div>

                <div className="scanner-viewport-wrap">
                    <div id={READER_ELEMENT_ID} />
                    {!cameraActive && (
                        <div style={{ padding: '18px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                            Camera preview stopped or unavailable.
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <button
                        type="button"
                        className="icon-pill-btn"
                        onClick={cameraActive ? stopCamera : startCamera}
                    >
                        {cameraActive ? <CameraOff size={15} /> : <Camera size={15} />}
                        <span>{cameraActive ? 'Stop Camera' : 'Start Camera'}</span>
                    </button>

                    {mode === 'inventory' && (
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', fontWeight: 600 }}>
                            <span>Restock Qty:</span>
                            <input
                                type="number"
                                min={1}
                                value={restockQty}
                                onChange={(e) => setRestockQty(e.target.value)}
                                style={{
                                    width: '68px',
                                    padding: '6px 8px',
                                    borderRadius: '8px',
                                    border: '1px solid #cbd5e1',
                                    background: '#ffffff',
                                }}
                            />
                        </label>
                    )}
                </div>

                <form onSubmit={handleManualSubmit} className="scanner-manual-row">
                    <input
                        type="text"
                        className="scanner-code-input"
                        placeholder="Scan with USB scanner or enter SKU (e.g. ACC-001)..."
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="checkout-btn"
                        style={{ width: 'auto', padding: '10px 16px', fontSize: '0.86rem' }}
                    >
                        {mode === 'sell' ? 'Add Item' : 'Process'}
                    </button>
                </form>

                <div className="scanner-quick-chips">
                    {products.slice(0, 4).map((p) => (
                        <button
                            key={p.id}
                            type="button"
                            className="scanner-chip"
                            onClick={() => processScannedCode(p.sku)}
                        >
                            Test: {p.sku}
                        </button>
                    ))}
                    <button
                        type="button"
                        className="scanner-chip"
                        onClick={() => processScannedCode('NEW-9001')}
                    >
                        Test New: NEW-9001
                    </button>
                </div>

                {feedback && (
                    <div className={`scanner-status-banner ${feedback.type}`}>
                        {feedback.text}
                    </div>
                )}
            </div>
        </div>
    );
}