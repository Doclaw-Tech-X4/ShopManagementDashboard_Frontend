import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
    AlertCircle,
    Bluetooth,
    Boxes,
    Camera,
    Check,
    Clock,
    Copy,
    Keyboard,
    QrCode,
    Radio,
    RefreshCw,
    ShieldCheck,
    ShoppingCart,
    Smartphone,
    Trash2,
    Unplug,
    Wifi,
} from 'lucide-react';
import './MobileScannerView.css';

const POLL_INTERVAL_MS = 1500;
const BLE_SERVICE_UUIDS = [
    '000018f0-0000-1000-8000-00805f9b34fb',
    '0000ffe0-0000-1000-8000-00805f9b34fb',
    '6e400001-b5a3-f393-e0a9-e50e24dcca9e',
];

function normalizeCode(value) {
    return String(value ?? '').trim();
}

function parseExpiry(expiresAt) {
    if (expiresAt === null || expiresAt === undefined || expiresAt === '') return null;
    let ms;
    if (typeof expiresAt === 'number') {
        ms = expiresAt < 1e12 ? expiresAt * 1000 : expiresAt;
    } else {
        ms = new Date(expiresAt).getTime();
    }
    return Number.isFinite(ms) ? ms : null;
}

function formatCountdown(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

function formatTime(value) {
    if (!value) return '';
    try {
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return '';
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch {
        return '';
    }
}

function normalizeDevices(devices) {
    if (!Array.isArray(devices)) return [];
    return devices.map((raw, idx) => {
        if (typeof raw === 'string' || typeof raw === 'number') {
            return { id: String(raw), name: String(raw), lastSeen: '' };
        }
        const item = raw && typeof raw === 'object' ? raw : {};
        const id = String(
            item.id ?? item.device_id ?? item.deviceId ?? item.clientId ?? item.name ?? idx
        );
        const name = String(
            item.name ?? item.deviceName ?? item.device_name ?? item.label ?? `Device ${idx + 1}`
        );
        const lastSeen = item.lastSeen ?? item.last_seen ?? item.lastScan ?? item.at ?? '';
        return { id, name, lastSeen };
    });
}

function hexToAscii(hex) {
    let out = '';
    for (let i = 0; i + 1 < hex.length; i += 2) {
        const byte = parseInt(hex.slice(i, i + 2), 16);
        if (Number.isNaN(byte)) return '';
        out += String.fromCharCode(byte);
    }
    return out;
}

function decodeBlePayload(bytes) {
    try {
        let text = '';
        if (typeof TextDecoder !== 'undefined') {
            text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        } else {
            text = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
        }
        // Keep ASCII printables plus line breaks used as scan delimiters.
        text = text.replace(/[^\x20-\x7E\r\n]/g, '').trim();
        if (!text) return '';

        // Some BLE scanners send hex-encoded ASCII instead of plain UTF-8.
        if (/^[0-9a-fA-F]{8,}$/.test(text) && text.length % 2 === 0) {
            const ascii = hexToAscii(text);
            const printable = ascii.replace(/[^\x20-\x7E]/g, '').length;
            if (ascii && /[A-Za-z]/.test(ascii) && printable / ascii.length >= 0.85) {
                return ascii.trim();
            }
        }
        return text;
    } catch {
        return '';
    }
}

function isWebBluetoothAvailable() {
    return typeof navigator !== 'undefined' && Boolean(navigator.bluetooth);
}

export default function MobileScannerView({
    pairingInfo = null,
    onGeneratePairing,
    scansCursor = null,
    onPollScans,
    onRemoteScan,
    onManualScan,
    onRevokeDevice,
    scanMode,
    onScanModeChange,
    currency,
}) {
    const [activeTab, setActiveTab] = useState('wifi');
    const [internalScanMode, setInternalScanMode] = useState('sell');
    const [qrDataUrl, setQrDataUrl] = useState('');
    const [now, setNow] = useState(() => Date.now());
    const [copied, setCopied] = useState(false);
    const [manualCode, setManualCode] = useState('');
    const [feed, setFeed] = useState([]);

    const [bleStatus, setBleStatus] = useState({ type: '', text: '' });
    const [bleConnecting, setBleConnecting] = useState(false);
    const [bleConnected, setBleConnected] = useState(false);
    const [bleDeviceName, setBleDeviceName] = useState('');

    const activeScanMode = scanMode === 'inventory' || scanMode === 'sell' ? scanMode : internalScanMode;

    const callbacksRef = useRef({
        onGeneratePairing,
        onPollScans,
        onRemoteScan,
        onManualScan,
        onRevokeDevice,
        onScanModeChange,
    });

    const mountedRef = useRef(true);
    const cursorRef = useRef(scansCursor ?? null);
    const seenScanKeysRef = useRef(new Set());
    const pollInFlightRef = useRef(false);
    const localSeqRef = useRef(0);
    const copiedTimerRef = useRef(null);

    const bleDeviceRef = useRef(null);
    const bleDeviceNameRef = useRef('');
    const bleCleanupsRef = useRef([]);
    const bleBuffersRef = useRef(new Map());

    const lanUrl = String(pairingInfo?.lanUrl || '').trim().replace(/\/+$/, '');
    const mobileUrl = useMemo(() => (lanUrl ? `${lanUrl}/mobile` : ''), [lanUrl]);

    const pairingCode = useMemo(() => {
        const digits = String(pairingInfo?.pairingCode ?? '').replace(/\D/g, '');
        return digits ? digits.slice(-6).padStart(6, '0') : '------';
    }, [pairingInfo?.pairingCode]);

    const expiryMs = useMemo(() => parseExpiry(pairingInfo?.expiresAt), [pairingInfo?.expiresAt]);
    const devices = useMemo(() => normalizeDevices(pairingInfo?.devices), [pairingInfo?.devices]);

    // Keep latest callbacks available to async timers/listeners without re-creating them.
    useEffect(() => {
        callbacksRef.current = {
            onGeneratePairing,
            onPollScans,
            onRemoteScan,
            onManualScan,
            onRevokeDevice,
            onScanModeChange,
        };
    }, [onGeneratePairing, onPollScans, onRemoteScan, onManualScan, onRevokeDevice, onScanModeChange]);

    useEffect(() => {
        if (scansCursor !== undefined && scansCursor !== null) {
            cursorRef.current = scansCursor;
        }
    }, [scansCursor]);

    useEffect(() => {
        if (expiryMs === null) return undefined;
        const timer = setInterval(() => {
            if (mountedRef.current) setNow(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, [expiryMs]);

    const remainingSeconds = expiryMs === null
        ? null
        : Math.max(0, Math.ceil((expiryMs - now) / 1000));
    const isExpired = remainingSeconds !== null && remainingSeconds <= 0;
    const displayedQr = mobileUrl ? qrDataUrl : '';

    useEffect(() => {
        if (!mobileUrl) return undefined;
        let cancelled = false;
        QRCode.toDataURL(mobileUrl, {
            width: 220,
            margin: 2,
            color: { dark: '#0f172a', light: '#ffffff' },
        })
            .then((url) => {
                if (!cancelled) setQrDataUrl(url);
            })
            .catch(() => {
                if (!cancelled) setQrDataUrl('');
            });
        return () => { cancelled = true; };
    }, [mobileUrl, pairingInfo?.pairingCode]);

    const appendFeedEntry = useCallback((entry) => {
        if (!mountedRef.current) return;
        setFeed((prev) => [entry, ...prev].slice(0, 25));
    }, []);

    const emitLocalScan = useCallback((rawCode, deviceName) => {
        const code = normalizeCode(rawCode);
        if (!code) return;
        callbacksRef.current.onManualScan?.(code);
        appendFeedEntry({
            id: `local-${++localSeqRef.current}`,
            code,
            deviceName: deviceName || 'Manual Entry',
            at: new Date().toISOString(),
        });
    }, [appendFeedEntry]);

    // Poll the backend for fresh phone scans while this view is mounted.
    const hasPoller = typeof onPollScans === 'function';
    useEffect(() => {
        if (!hasPoller) return undefined;

        let cancelled = false;
        const tick = async () => {
            if (cancelled || pollInFlightRef.current) return;
            if (typeof document !== 'undefined' && document.hidden) return;
            const poller = callbacksRef.current.onPollScans;
            if (typeof poller !== 'function') return;

            pollInFlightRef.current = true;
            try {
                const result = await poller(cursorRef.current);
                if (cancelled) return;

                const scans = Array.isArray(result)
                    ? result
                    : (result && Array.isArray(result.scans) ? result.scans : []);

                if (result && !Array.isArray(result) && result.cursor !== undefined && result.cursor !== null) {
                    cursorRef.current = result.cursor;
                }

                if (scans.length) {
                    const incoming = [];
                    for (const scan of scans) {
                        const code = normalizeCode(scan?.code);
                        if (!code) continue;
                        const key = scan?.id !== undefined && scan?.id !== null
                            ? `id:${scan.id}`
                            : `code:${code}:${scan?.at || ''}:${scan?.deviceName || ''}`;
                        if (seenScanKeysRef.current.has(key)) continue;
                        seenScanKeysRef.current.add(key);

                        const deviceName = normalizeCode(scan?.deviceName) || 'Mobile Scanner';
                        incoming.push({
                            id: `remote-${key}`,
                            code,
                            deviceName,
                            at: scan?.at || new Date().toISOString(),
                        });
                        callbacksRef.current.onRemoteScan?.(code, deviceName);
                    }
                    if (incoming.length) {
                        setFeed((prev) => [...incoming.reverse(), ...prev].slice(0, 25));
                    }
                }
            } catch {
                // Polling errors are intentionally silent.
            } finally {
                pollInFlightRef.current = false;
            }
        };

        tick();
        const interval = setInterval(tick, POLL_INTERVAL_MS);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [hasPoller]);

    const cleanupBluetooth = useCallback((resetState = false) => {
        const cleanups = bleCleanupsRef.current;
        bleCleanupsRef.current = [];
        for (const cleanup of cleanups) {
            try {
                cleanup();
            } catch {
                // Ignore per-listener cleanup errors.
            }
        }
        const device = bleDeviceRef.current;
        bleDeviceRef.current = null;
        bleDeviceNameRef.current = '';
        bleBuffersRef.current.clear();
        if (device?.gatt?.connected) {
            try {
                device.gatt.disconnect();
            } catch {
                // Ignore disconnect errors.
            }
        }
        if (resetState && mountedRef.current) {
            setBleConnected(false);
            setBleConnecting(false);
            setBleDeviceName('');
        }
    }, []);

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            cleanupBluetooth(false);
            if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
        };
    }, [cleanupBluetooth]);

    const handleBleCharacteristicValue = useCallback((characteristic, event) => {
        const dataView = event?.target?.value;
        if (!dataView || typeof dataView.getUint8 !== 'function') return;

        const bytes = new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
        const decoded = decodeBlePayload(bytes);
        if (!decoded) return;

        const key = characteristic?.uuid || 'default';
        const combined = (bleBuffersRef.current.get(key) || '') + decoded;
        const parts = combined.split(/[\r\n]+/);
        const remainder = parts.pop() || '';
        bleBuffersRef.current.set(key, remainder);

        const deviceName = bleDeviceNameRef.current || 'Bluetooth Scanner';
        for (const part of parts) {
            const code = part.trim();
            if (code.length >= 4) emitLocalScan(code, deviceName);
        }

        // Some scanners transmit a complete code with no trailing newline.
        if (remainder.trim().length >= 4) {
            bleBuffersRef.current.set(key, '');
            emitLocalScan(remainder.trim(), deviceName);
        }
    }, [emitLocalScan]);

    const connectBluetooth = useCallback(async () => {
        if (!isWebBluetoothAvailable()) {
            setBleStatus({
                type: 'error',
                text: 'Web Bluetooth is unavailable in this browser. Use Chrome/Edge on HTTPS or localhost, or pair the scanner as a Windows HID keyboard below.',
            });
            return;
        }

        cleanupBluetooth(true);
        setBleConnecting(true);
        setBleStatus({ type: '', text: 'Select a Bluetooth Low Energy scanner…' });

        try {
            const device = await navigator.bluetooth.requestDevice({
                acceptAllDevices: true,
                optionalServices: BLE_SERVICE_UUIDS,
            });
            const server = await device.gatt.connect();
            const services = await server.getPrimaryServices();
            let subscribedCount = 0;

            for (const service of services) {
                let characteristics = [];
                try {
                    characteristics = await service.getCharacteristics();
                } catch {
                    continue;
                }

                for (const characteristic of characteristics) {
                    const props = characteristic.properties || {};
                    if (props.notify || props.indicate) {
                        const listener = (event) => handleBleCharacteristicValue(characteristic, event);
                        try {
                            await characteristic.startNotifications();
                            characteristic.addEventListener('characteristicvaluechanged', listener);
                            subscribedCount += 1;
                            bleCleanupsRef.current.push(() => {
                                characteristic.removeEventListener('characteristicvaluechanged', listener);
                                const stop = characteristic.stopNotifications();
                                if (stop && typeof stop.catch === 'function') stop.catch(() => {});
                            });
                        } catch {
                            // Skip characteristics that reject notifications.
                        }
                    }
                    if (props.read) {
                        try {
                            const value = await characteristic.readValue();
                            handleBleCharacteristicValue(characteristic, { target: { value } });
                        } catch {
                            // Initial read is optional.
                        }
                    }
                }
            }

            const name = device.name || 'BLE Barcode Scanner';
            const disconnectListener = () => {
                if (!mountedRef.current) return;
                setBleConnected(false);
                setBleDeviceName('');
                setBleStatus({ type: 'error', text: 'Bluetooth scanner disconnected.' });
            };
            device.addEventListener('gattserverdisconnected', disconnectListener);
            bleCleanupsRef.current.push(() => {
                device.removeEventListener('gattserverdisconnected', disconnectListener);
            });

            bleDeviceRef.current = device;
            bleDeviceNameRef.current = name;
            if (mountedRef.current) {
                setBleConnected(true);
                setBleDeviceName(name);
                setBleStatus(
                    subscribedCount > 0
                        ? { type: 'success', text: `Connected to ${name}. Listening for barcode notifications…` }
                        : { type: 'error', text: `Connected to ${name}, but no notify characteristics were found. Try a HID pairing below.` }
                );
            }
        } catch (err) {
            cleanupBluetooth(false);
            if (mountedRef.current) {
                if (err?.name === 'NotFoundError') {
                    setBleStatus({ type: '', text: 'Bluetooth scanner selection cancelled.' });
                } else {
                    setBleStatus({
                        type: 'error',
                        text: err?.message || 'Could not connect to the Bluetooth scanner.',
                    });
                }
            }
        } finally {
            if (mountedRef.current) setBleConnecting(false);
        }
    }, [cleanupBluetooth, handleBleCharacteristicValue]);

    const handleCopyLink = async () => {
        if (!mobileUrl) return;
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(mobileUrl);
            } else if (typeof document !== 'undefined') {
                const textarea = document.createElement('textarea');
                textarea.value = mobileUrl;
                textarea.style.position = 'fixed';
                textarea.style.opacity = '0';
                document.body.appendChild(textarea);
                textarea.select();
                try {
                    document.execCommand('copy');
                } finally {
                    document.body.removeChild(textarea);
                }
            }
            setCopied(true);
            if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
            copiedTimerRef.current = setTimeout(() => setCopied(false), 1800);
        } catch {
            // Ignore clipboard permission failures.
        }
    };

    const handleGenerate = () => {
        setQrDataUrl('');
        setNow(Date.now());
        callbacksRef.current.onGeneratePairing?.();
    };

    const handleScanModeChange = (mode) => {
        setInternalScanMode(mode);
        callbacksRef.current.onScanModeChange?.(mode);
    };

    const handleManualSubmit = (event) => {
        event?.preventDefault?.();
        const code = manualCode.trim();
        if (!code) return;
        emitLocalScan(code, 'Manual Entry');
        setManualCode('');
    };

    const handleManualChange = (event) => {
        const value = event.target.value;
        // Classic Bluetooth HID scanners type the barcode followed by Enter/CR.
        if (value.endsWith('\n') || value.endsWith('\r')) {
            emitLocalScan(value.trim(), 'HID Scanner');
            setManualCode('');
            return;
        }
        setManualCode(value);
    };

    const modeHint = activeScanMode === 'inventory'
        ? 'Remote scans are routed to Add to Inventory.'
        : 'Remote scans add products to the active POS cart.';

    return (
        <main className="mobile-scan-root">
            <section className="glass-panel mobile-scan-hero">
                <div className="mobile-scan-hero-top">
                    <div className="mobile-scan-hero-title-wrap">
                        <span className="mobile-scan-hero-icon"><Smartphone size={22} /></span>
                        <div>
                            <h2>Mobile Scanner</h2>
                            <p className="mobile-scan-subtitle">
                                Use any phone on the same network — or a Bluetooth scanner — as a wireless barcode gun.
                            </p>
                        </div>
                    </div>
                    <div className="mobile-scan-hero-actions">
                        <span className="mobile-scan-live-chip">
                            <span className="mobile-scan-dot" />
                            {currency ? `${currency} Live Terminal` : 'Live Terminal'}
                        </span>
                        <button
                            type="button"
                            className="secondary-btn mobile-scan-generate-btn"
                            onClick={handleGenerate}
                            disabled={!onGeneratePairing}
                        >
                            <RefreshCw size={15} /> Regenerate
                        </button>
                    </div>
                </div>

                <div className="mobile-scan-mode-row">
                    <div className="mobile-scan-mode-bar">
                        <button
                            type="button"
                            className={`mobile-scan-mode-btn ${activeScanMode === 'sell' ? 'active' : ''}`}
                            onClick={() => handleScanModeChange('sell')}
                        >
                            <ShoppingCart size={15} /> Sell (POS)
                        </button>
                        <button
                            type="button"
                            className={`mobile-scan-mode-btn ${activeScanMode === 'inventory' ? 'active' : ''}`}
                            onClick={() => handleScanModeChange('inventory')}
                        >
                            <Boxes size={15} /> Add to Inventory
                        </button>
                    </div>
                    <span className="mobile-scan-mode-hint">{modeHint}</span>
                </div>
            </section>

            <div className="mobile-scan-grid">
                <div className="mobile-scan-main">
                    <section className="glass-panel mobile-scan-card">
                        <div className="mobile-scan-tabs">
                            <button
                                type="button"
                                className={`mobile-scan-tab ${activeTab === 'wifi' ? 'active' : ''}`}
                                onClick={() => setActiveTab('wifi')}
                            >
                                <Wifi size={16} /> Wi-Fi / Same Network
                            </button>
                            <button
                                type="button"
                                className={`mobile-scan-tab ${activeTab === 'bluetooth' ? 'active' : ''}`}
                                onClick={() => setActiveTab('bluetooth')}
                            >
                                <Bluetooth size={16} /> Bluetooth
                            </button>
                        </div>

                        {activeTab === 'wifi' ? (
                            <div className="mobile-scan-wifi-layout">
                                <div className="mobile-scan-qr-column">
                                    <div className="mobile-scan-qr-frame">
                                        {displayedQr ? (
                                            <img
                                                src={displayedQr}
                                                alt="Mobile scanner pairing QR code"
                                                className="mobile-scan-qr-img"
                                            />
                                        ) : (
                                            <div className="mobile-scan-qr-placeholder">
                                                <QrCode size={46} />
                                                <span>{mobileUrl ? 'Generating QR…' : 'LAN address unavailable'}</span>
                                            </div>
                                        )}
                                    </div>

                                    <div className="mobile-scan-code-box">
                                        <span className="mobile-scan-code-label">6-DIGIT PAIRING CODE</span>
                                        <div className={`mobile-scan-code-value ${isExpired ? 'expired' : ''}`}>
                                            {pairingCode}
                                        </div>
                                        <div className="mobile-scan-timer-row">
                                            <Clock size={14} />
                                            <span className={`mobile-scan-timer ${isExpired ? 'expired' : ''}`}>
                                                {remainingSeconds === null
                                                    ? 'Valid for 10 minutes'
                                                    : isExpired
                                                        ? 'Code expired — regenerate to pair'
                                                        : `Expires in ${formatCountdown(remainingSeconds)}`}
                                            </span>
                                        </div>
                                    </div>

                                    {isExpired && (
                                        <div className="mobile-scan-expired-banner">
                                            <AlertCircle size={15} /> Pairing window ended. Generate a fresh code for new phones.
                                        </div>
                                    )}

                                    <div className="mobile-scan-link-row">
                                        <span className="mobile-scan-link-text" title={mobileUrl}>
                                            {mobileUrl || 'Waiting for LAN URL…'}
                                        </span>
                                        <button
                                            type="button"
                                            className="secondary-btn mobile-scan-copy-btn"
                                            onClick={handleCopyLink}
                                            disabled={!mobileUrl}
                                        >
                                            {copied ? <Check size={14} /> : <Copy size={14} />}
                                            {copied ? 'Copied' : 'Copy Link'}
                                        </button>
                                    </div>
                                </div>

                                <div className="mobile-scan-steps-column">
                                    <div className="mobile-scan-card-head">
                                        <Camera size={17} />
                                        <span>Connect a phone</span>
                                    </div>
                                    <ol className="mobile-scan-steps">
                                        <li className="mobile-scan-step">
                                            <span className="mobile-scan-step-num">1</span>
                                            <span>Connect your phone to the same Wi-Fi / LAN network as this POS computer.</span>
                                        </li>
                                        <li className="mobile-scan-step">
                                            <span className="mobile-scan-step-num">2</span>
                                            <span>Scan the QR code above (or open the copied link) in the phone browser.</span>
                                        </li>
                                        <li className="mobile-scan-step">
                                            <span className="mobile-scan-step-num">3</span>
                                            <span>Allow camera access and enter the 6-digit pairing code shown here.</span>
                                        </li>
                                        <li className="mobile-scan-step">
                                            <span className="mobile-scan-step-num">4</span>
                                            <span>Point the phone camera at barcodes — scans appear in this dashboard instantly.</span>
                                        </li>
                                    </ol>
                                    <div className="mobile-scan-meta-row">
                                        {pairingInfo?.lanPort && (
                                            <span className="stock-badge mobile-scan-meta-chip">
                                                Port {pairingInfo.lanPort}
                                            </span>
                                        )}
                                        <span className="stock-badge mobile-scan-meta-chip">
                                            {devices.length} active {devices.length === 1 ? 'device' : 'devices'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="mobile-scan-bt-panel">
                                <div className="mobile-scan-card-head">
                                    <Bluetooth size={17} />
                                    <span>Bluetooth Scanner</span>
                                </div>
                                <p className="mobile-scan-bt-intro">
                                    Connect a Bluetooth Low Energy (BLE) barcode scanner directly, or pair a classic
                                    Bluetooth HID scanner in Windows and use the manual field below.
                                </p>

                                <div className="mobile-scan-bt-actions">
                                    <button
                                        type="button"
                                        className="checkout-btn mobile-scan-bt-btn"
                                        onClick={connectBluetooth}
                                        disabled={bleConnecting}
                                    >
                                        {bleConnecting ? <RefreshCw size={15} className="mobile-scan-spin" /> : <Bluetooth size={15} />}
                                        {bleConnecting ? 'Connecting…' : bleConnected ? 'Choose Another Scanner' : 'Connect BLE Scanner'}
                                    </button>
                                    {bleConnected && (
                                        <button
                                            type="button"
                                            className="secondary-btn"
                                            onClick={() => cleanupBluetooth(true)}
                                        >
                                            <Unplug size={15} /> Disconnect
                                        </button>
                                    )}
                                </div>

                                {bleStatus.text && (
                                    <div className={`mobile-scan-bt-status ${bleStatus.type}`}>{bleStatus.text}</div>
                                )}

                                {bleConnected && (
                                    <div className="mobile-scan-bt-name">
                                        <Radio size={14} /> Listening on <strong>{bleDeviceName}</strong>
                                    </div>
                                )}

                                <div className="mobile-scan-hid-box">
                                    <div className="mobile-scan-hid-title">
                                        <Keyboard size={16} /> Classic Bluetooth HID barcode scanners (Windows)
                                    </div>
                                    <p>
                                        Most cordless barcode scanners pair as a <strong>Bluetooth keyboard</strong>,
                                        not BLE. In Windows go to{' '}
                                        <strong>Settings → Bluetooth &amp; devices → Add device → Bluetooth</strong>,
                                        select your scanner, then click the barcode field below and pull the trigger —
                                        the code types itself and submits on Enter.
                                    </p>
                                    <p className="mobile-scan-hid-list">
                                        Web Bluetooth only detects BLE GATT scanners on Chrome / Edge (HTTPS or localhost).
                                        Classic HID scanners must be paired with Windows first.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="mobile-scan-manual-box">
                            <div className="mobile-scan-manual-title">
                                <Keyboard size={15} /> Manual / HID Barcode Input
                            </div>
                            <form className="mobile-scan-manual-form" onSubmit={handleManualSubmit}>
                                <div className="mobile-scan-manual-row">
                                    <div className="mobile-scan-manual-field">
                                        <Keyboard size={16} />
                                        <input
                                            type="text"
                                            value={manualCode}
                                            onChange={handleManualChange}
                                            placeholder="Scan from an HID scanner or type a barcode and press Enter…"
                                            autoComplete="off"
                                            spellCheck="false"
                                        />
                                    </div>
                                    <button
                                        type="submit"
                                        className="checkout-btn mobile-scan-submit-btn"
                                        disabled={!manualCode.trim()}
                                    >
                                        Send Scan
                                    </button>
                                </div>
                            </form>
                        </div>
                    </section>

                    <section className="glass-panel mobile-scan-card mobile-scan-feed">
                        <div className="mobile-scan-card-head">
                            <QrCode size={17} />
                            <span>Recent Remote Scans</span>
                            <span className="stock-badge mobile-scan-count">{feed.length}</span>
                        </div>
                        {feed.length === 0 ? (
                            <div className="mobile-scan-empty">
                                <Camera size={20} />
                                <p>No scans yet. Pair a phone or scan a barcode to see it appear here live.</p>
                            </div>
                        ) : (
                            <div className="mobile-scan-feed-list">
                                {feed.map((item) => (
                                    <div key={item.id} className="mobile-scan-feed-item">
                                        <span className="product-tag">{item.code}</span>
                                        <div className="mobile-scan-feed-main">
                                            <span className="mobile-scan-feed-device">{item.deviceName}</span>
                                            <span className="stock-badge mobile-scan-feed-time">
                                                {formatTime(item.at)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                <aside className="mobile-scan-side">
                    <section className="glass-panel mobile-scan-card mobile-scan-devices">
                        <div className="mobile-scan-card-head">
                            <Smartphone size={17} />
                            <span>Active Devices</span>
                            <span className="stock-badge mobile-scan-count">{devices.length}</span>
                        </div>
                        {devices.length === 0 ? (
                            <p className="mobile-scan-empty-text">No paired devices yet.</p>
                        ) : (
                            <div className="mobile-scan-device-list">
                                {devices.map((device) => (
                                    <div key={device.id} className="mobile-scan-device-item">
                                        <div className="mobile-scan-device-info">
                                            <span className="mobile-scan-device-name">{device.name}</span>
                                            {device.lastSeen && (
                                                <span className="stock-badge mobile-scan-device-meta">
                                                    Last scan: {formatTime(device.lastSeen)}
                                                </span>
                                            )}
                                        </div>
                                        {onRevokeDevice && (
                                            <button
                                                type="button"
                                                className="mobile-scan-revoke-btn"
                                                onClick={() => onRevokeDevice(device.id)}
                                                title={`Revoke ${device.name}`}
                                                aria-label={`Revoke ${device.name}`}
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section className="glass-panel mobile-scan-card mobile-scan-security">
                        <div className="mobile-scan-card-head">
                            <ShieldCheck size={17} />
                            <span>Security &amp; Privacy</span>
                        </div>
                        <ul className="mobile-scan-security-list">
                            <li>The pairing code expires automatically after <strong>10 minutes</strong> and can be regenerated anytime.</li>
                            <li>The LAN mobile scanner can only submit barcode scans — it <strong>cannot access POS data, sales, or settings</strong>.</li>
                            <li>Revoke a paired device instantly from Active Devices to cut off its access.</li>
                        </ul>
                    </section>
                </aside>
            </div>
        </main>
    );
}
