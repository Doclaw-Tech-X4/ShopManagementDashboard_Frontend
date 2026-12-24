import { useEffect, useRef, useState } from 'react';
import logo from './logo.png';
import { playLaunchSound, stopLaunchSound } from '../../utils/soundUtils';
import './LaunchSplash.css';

function extractPalette(img) {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0, 48, 48);
        const { data } = ctx.getImageData(0, 0, 48, 48);
        const buckets = [];
        for (let i = 0; i < data.length; i += 4) {
            const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
            if (a < 140) continue;
            const max = Math.max(r, g, b);
            const min = Math.min(r, g, b);
            const saturation = max === 0 ? 0 : (max - min) / max;
            const brightness = (r + g + b) / 3;
            // Prefer vivid, non-white, non-black logo tones.
            if (saturation < 0.18 || brightness < 45 || brightness > 235) continue;
            const key = `${Math.round(r / 32)}-${Math.round(g / 32)}-${Math.round(b / 32)}`;
            const existing = buckets.find((bkt) => bkt.key === key);
            const score = saturation * 100 + (1 - Math.abs(brightness - 140) / 140) * 40;
            if (existing) {
                existing.weight += 1;
                existing.score += score;
            } else {
                buckets.push({ key, r, g, b, weight: 1, score });
            }
        }
        if (buckets.length === 0) return null;
        buckets.sort((a, b) => b.score * Math.log2(b.weight + 1) - a.score * Math.log2(a.weight + 1));
        const toHex = (c) => `#${[c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
        return {
            primary: toHex(buckets[0]),
            secondary: toHex(buckets[1] || buckets[0]),
            accent: toHex(buckets[2] || buckets[1] || buckets[0]),
        };
    } catch {
        return null;
    }
}

export default function LaunchSplash({ shopName = 'Doclawtech POS' }) {
    const [phase, setPhase] = useState('enter'); // 'enter' | 'leave' | 'gone'
    const [palette, setPalette] = useState(null);
    const hostRef = useRef(null);
    const finishedRef = useRef(false);

    const finish = () => {
        if (finishedRef.current) return;
        finishedRef.current = true;
        stopLaunchSound();
        setPhase('leave');
        window.setTimeout(() => setPhase('gone'), 620);
    };

    useEffect(() => {
        const img = new Image();
        img.onload = () => setPalette(extractPalette(img));
        img.src = logo;

        playLaunchSound();
        const holdTimer = window.setTimeout(finish, 4800);
        return () => {
            window.clearTimeout(holdTimer);
            stopLaunchSound();
        };
    }, []);

    if (phase === 'gone') return null;

    const style = {
        '--splash-primary': palette?.primary || '#2563eb',
        '--splash-secondary': palette?.secondary || '#4f46e5',
        '--splash-accent': palette?.accent || '#0ea5e9',
    };

    const sparkles = [
        { top: '18%', left: '26%', delay: '0.2s', size: 7 },
        { top: '26%', left: '74%', delay: '0.55s', size: 5 },
        { top: '68%', left: '22%', delay: '0.4s', size: 6 },
        { top: '76%', left: '72%', delay: '0.75s', size: 8 },
        { top: '42%', left: '14%', delay: '0.9s', size: 4 },
        { top: '38%', left: '86%', delay: '0.35s', size: 6 },
        { top: '58%', left: '82%', delay: '1.0s', size: 4 },
        { top: '14%', left: '58%', delay: '0.65s', size: 5 },
    ];

    return (
        <div
            ref={hostRef}
            className={`launch-splash ${phase === 'leave' ? 'is-leaving' : ''}`}
            style={style}
            onClick={finish}
            role="status"
            aria-label="Launching Doclawtech POS"
        >
            <div className="splash-aurora splash-aurora-one" />
            <div className="splash-aurora splash-aurora-two" />
            <div className="splash-grid" />

            <div className="splash-stage">
                <div className="splash-orbit orbit-outer" />
                <div className="splash-orbit orbit-inner" />
                <div className="splash-pulse pulse-one" />
                <div className="splash-pulse pulse-two" />
                <div className="splash-pulse pulse-three" />

                <div className="splash-logo-halo" />
                <div className="splash-logo-frame">
                    <img src={logo} alt="" className="splash-logo-img" />
                    <span className="splash-logo-shimmer" />
                    <span className="splash-logo-ring" />
                </div>

                {sparkles.map((s, idx) => (
                    <span
                        key={idx}
                        className="splash-sparkle"
                        style={{
                            top: s.top,
                            left: s.left,
                            width: `${s.size}px`,
                            height: `${s.size}px`,
                            animationDelay: s.delay,
                        }}
                    />
                ))}
            </div>

            <div className="splash-copy">
                <div className="splash-title">{shopName || 'Doclawtech POS'}</div>
                <div className="splash-subtitle">Smart Retail • Seamless Checkout</div>
                <div className="splash-progress"><span /></div>
            </div>
        </div>
    );
}
