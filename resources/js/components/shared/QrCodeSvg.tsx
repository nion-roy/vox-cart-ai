import React, { useMemo } from 'react';

/**
 * Lightweight, 100% offline QR Code SVG encoder (Byte mode, EC Level L, Versions 1-4).
 * Encodes up to 78 UTF-8 bytes cleanly for order/company verification links.
 */
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
        GF_EXP[i] = x;
        GF_LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) {
        GF_EXP[i] = GF_EXP[i - 255];
    }
})();

function gfMul(a: number, b: number): number {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGenerator(ecLen: number): Uint8Array {
    let poly = new Uint8Array([1]);
    for (let i = 0; i < ecLen; i++) {
        const next = new Uint8Array(poly.length + 1);
        const factor = GF_EXP[i];
        for (let j = 0; j < poly.length; j++) {
            next[j] ^= poly[j];
            next[j + 1] ^= gfMul(poly[j], factor);
        }
        poly = next;
    }
    return poly;
}

function rsRemainder(data: Uint8Array, ecLen: number): Uint8Array {
    const gen = rsGenerator(ecLen);
    const res = new Uint8Array(data.length + ecLen);
    res.set(data);
    for (let i = 0; i < data.length; i++) {
        const coef = res[i];
        if (coef !== 0) {
            for (let j = 0; j < gen.length; j++) {
                res[i + j] ^= gfMul(gen[j], coef);
            }
        }
    }
    return res.slice(data.length);
}

// Version specs for EC Level L: [size, dataCodewords, ecCodewords, alignmentCenter]
const VERSION_SPECS: Array<{ version: number; size: number; dataCw: number; ecCw: number; align?: number }> = [
    { version: 1, size: 21, dataCw: 19, ecCw: 7 },
    { version: 2, size: 25, dataCw: 34, ecCw: 10, align: 18 },
    { version: 3, size: 29, dataCw: 55, ecCw: 15, align: 22 },
    { version: 4, size: 33, dataCw: 80, ecCw: 20, align: 26 },
    { version: 5, size: 37, dataCw: 108, ecCw: 26, align: 30 },
    { version: 6, size: 41, dataCw: 136, ecCw: 18, align: 34 },
];

function encodeQrMatrix(text: string): number[][] {
    const bytes = new TextEncoder().encode(text);
    const spec =
        VERSION_SPECS.find((s) => bytes.length + 2 <= s.dataCw) ?? VERSION_SPECS[VERSION_SPECS.length - 1];
    const maxBytes = spec.dataCw - 2;
    const payload = bytes.slice(0, maxBytes);

    // Build bit stream: 0100 (Byte mode) + 8-bit length + payload + 0000 terminator
    const bits: number[] = [];
    const pushBits = (val: number, len: number) => {
        for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(payload.length, 8);
    for (const b of payload) pushBits(b, 8);
    pushBits(0, Math.min(4, spec.dataCw * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);

    const data = new Uint8Array(spec.dataCw);
    for (let i = 0; i < bits.length / 8; i++) {
        let byte = 0;
        for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i * 8 + b];
        data[i] = byte;
    }
    const padBytes = [0xec, 0x11];
    for (let i = bits.length / 8, p = 0; i < spec.dataCw; i++, p++) {
        data[i] = padBytes[p % 2];
    }

    const ec = rsRemainder(data, spec.ecCw);
    const allBytes = new Uint8Array(data.length + ec.length);
    allBytes.set(data);
    allBytes.set(ec, data.length);

    const n = spec.size;
    const grid: number[][] = Array.from({ length: n }, () => Array(n).fill(-1));
    const reserved: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

    const setModule = (r: number, c: number, val: number) => {
        if (r >= 0 && r < n && c >= 0 && c < n) {
            grid[r][c] = val;
            reserved[r][c] = true;
        }
    };

    const drawFinder = (r0: number, c0: number) => {
        for (let r = -1; r <= 7; r++) {
            for (let c = -1; c <= 7; c++) {
                const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
                const dark =
                    inBox &&
                    (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
                setModule(r0 + r, c0 + c, dark ? 1 : 0);
            }
        }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    if (spec.align) {
        const ac = spec.align;
        for (let r = -2; r <= 2; r++) {
            for (let c = -2; c <= 2; c++) {
                const dark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
                setModule(ac + r, ac + c, dark ? 1 : 0);
            }
        }
    }

    for (let i = 8; i < n - 8; i++) {
        setModule(6, i, i % 2 === 0 ? 1 : 0);
        setModule(i, 6, i % 2 === 0 ? 1 : 0);
    }

    // Reserve format info areas & dark module
    setModule(n - 8, 8, 1);
    for (let i = 0; i < 9; i++) {
        if (i !== 6) {
            reserved[8][i] = true;
            reserved[i][8] = true;
        }
    }
    for (let i = 0; i < 8; i++) {
        reserved[8][n - 1 - i] = true;
        reserved[n - 1 - i][8] = true;
    }

    // Place data bits in zig-zag with mask 0 ((r + c) % 2 === 0)
    let bitIdx = 0;
    const totalBits = allBytes.length * 8;
    let upward = true;
    for (let col = n - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        for (let step = 0; step < n; step++) {
            const row = upward ? n - 1 - step : step;
            for (const dc of [0, -1]) {
                const c = col + dc;
                if (!reserved[row][c]) {
                    const bit = bitIdx < totalBits ? (allBytes[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1 : 0;
                    bitIdx++;
                    const masked = (row + c) % 2 === 0 ? bit ^ 1 : bit;
                    grid[row][c] = masked;
                }
            }
        }
        upward = !upward;
    }

    // Format string for EC Level L (01) + Mask 0 (000) -> 15-bit BCH: 111011111000100
    const formatBits = '111011111000100';
    for (let i = 0; i < 6; i++) {
        const v = Number(formatBits[i]);
        grid[8][i] = v;
        grid[n - 1 - i][8] = v;
    }
    grid[8][7] = Number(formatBits[6]);
    grid[8][8] = Number(formatBits[7]);
    grid[7][8] = Number(formatBits[8]);
    grid[n - 7][8] = Number(formatBits[6]);
    grid[8][n - 8] = Number(formatBits[7]);
    for (let i = 9; i < 15; i++) {
        const v = Number(formatBits[i]);
        grid[14 - i][8] = v;
        grid[8][n - 15 + i] = v;
    }

    return grid;
}

export function QrCodeSvg({
    value,
    size = 56,
    className,
}: {
    value: string;
    size?: number;
    className?: string;
}) {
    const matrix = useMemo(() => encodeQrMatrix(value || 'VoxCart'), [value]);
    const n = matrix.length;

    return (
        <svg
            width={size}
            height={size}
            viewBox={`-2 -2 ${n + 4} ${n + 4}`}
            className={className}
            shapeRendering="crispEdges"
            aria-label={`QR Code for ${value}`}
        >
            <rect x={-2} y={-2} width={n + 4} height={n + 4} fill="#ffffff" />
            {matrix.map((row, r) =>
                row.map((cell, c) =>
                    cell === 1 ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
                )
            )}
        </svg>
    );
}
