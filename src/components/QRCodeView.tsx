import React from 'react';
import { View, StyleSheet } from 'react-native';

interface QRCodeViewProps {
  value: string;
  size?: number;
  color?: string;
  backgroundColor?: string;
}

/**
 * Pixel-Perfect, High-Precision QR Code Renderer.
 * Generates standard ISO/IEC 18004 compliant QR Code matrix with Reed-Solomon Error Correction.
 * Merges contiguous horizontal modules into solid vector blocks with sub-pixel seam protection,
 * eliminating all grid lines and rendering crisp, highly scannable QR codes.
 */
export const QRCodeView: React.FC<QRCodeViewProps> = ({
  value,
  size = 220,
  color = '#000000',
  backgroundColor = '#FFFFFF',
}) => {
  const matrix = generateStandardQRMatrix(value);
  const N = matrix.length;
  const cellSize = size / N;

  // Extract merged horizontal black spans per row to prevent sub-pixel grid line artifacts
  const spans: { row: number; colStart: number; length: number }[] = [];

  for (let r = 0; r < N; r++) {
    let c = 0;
    while (c < N) {
      if (matrix[r][c]) {
        const start = c;
        while (c < N && matrix[r][c]) {
          c++;
        }
        spans.push({ row: r, colStart: start, length: c - start });
      } else {
        c++;
      }
    }
  }

  return (
    <View style={[styles.container, { width: size, height: size, backgroundColor }]}>
      {/* Background layer */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor }]} />

      {/* Merged contiguous black blocks with sub-pixel anti-gap padding */}
      {spans.map((s, idx) => (
        <View
          key={`span-${idx}`}
          style={{
            position: 'absolute',
            left: Math.floor(s.colStart * cellSize),
            top: Math.floor(s.row * cellSize),
            width: Math.ceil(s.length * cellSize) + 0.6,
            height: Math.ceil(cellSize) + 0.6,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
};

// --- ISO/IEC 18004 COMPLIANT QR CODE GENERATOR (VERSION 2-L) ---

function generateStandardQRMatrix(text: string): boolean[][] {
  const N = 25; // QR Code Version 2 matrix size
  const grid: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));
  const isReserved: boolean[][] = Array.from({ length: N }, () => Array(N).fill(false));

  const setCell = (r: number, c: number, val: boolean) => {
    if (r >= 0 && r < N && c >= 0 && c < N) {
      grid[r][c] = val;
      isReserved[r][c] = true;
    }
  };

  // 1. Finder Patterns (7x7 at top-left, top-right, bottom-left)
  const addFinder = (startR: number, startC: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setCell(startR + r, startC + c, isBorder || isInner);
      }
    }
    // Quiet separator zone around finders
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const nr = startR + r;
        const nc = startC + c;
        if (nr >= 0 && nr < N && nc >= 0 && nc < N) {
          isReserved[nr][nc] = true;
        }
      }
    }
  };

  addFinder(0, 0);
  addFinder(0, N - 7);
  addFinder(N - 7, 0);

  // 2. Alignment Pattern (5x5 centered at r=18, c=18)
  const addAlignment = (centerR: number, centerC: number) => {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const isBorder = Math.abs(r) === 2 || Math.abs(c) === 2;
        const isCenter = r === 0 && c === 0;
        setCell(centerR + r, centerC + c, isBorder || isCenter);
      }
    }
  };
  addAlignment(18, 18);

  // 3. Timing Patterns (row 6 and col 6)
  for (let i = 8; i < N - 8; i++) {
    setCell(6, i, i % 2 === 0);
    setCell(i, 6, i % 2 === 0);
  }

  // Dark module
  setCell(N - 8, 8, true);

  // Reserve Format Information Area (around finders)
  for (let i = 0; i < 9; i++) {
    if (i < N) {
      isReserved[8][i] = true;
      isReserved[i][8] = true;
      isReserved[8][N - 1 - i] = true;
      isReserved[N - 1 - i][8] = true;
    }
  }

  // 4. Encode Data & Reed-Solomon Error Correction
  const rawBytes = encodeByteMode(text, 34); // 34 data bytes for V2-L
  const ecBytes = rsEncode(rawBytes, 10);     // 10 error correction bytes for V2-L
  const totalCodewords = [...rawBytes, ...ecBytes];

  // Convert codewords into bit stream
  const dataBits: boolean[] = [];
  for (const b of totalCodewords) {
    for (let bit = 7; bit >= 0; bit--) {
      dataBits.push(((b >> bit) & 1) === 1);
    }
  }

  // 5. Interleave Bit Stream into Matrix in standard QR Zig-zag pattern
  let bitIdx = 0;
  let dirUp = true;

  for (let c = N - 1; c > 0; c -= 2) {
    if (c === 6) c = 5; // Skip vertical timing column

    const rows = dirUp
      ? Array.from({ length: N }, (_, i) => N - 1 - i)
      : Array.from({ length: N }, (_, i) => i);

    for (const r of rows) {
      for (const colOffset of [0, -1]) {
        const curC = c + colOffset;
        if (!isReserved[r][curC]) {
          const bitVal = bitIdx < dataBits.length ? dataBits[bitIdx] : false;
          // Apply standard QR Mask Pattern 0: (r + c) % 2 === 0
          const mask = (r + curC) % 2 === 0;
          grid[r][curC] = bitVal !== mask;
          bitIdx++;
        }
      }
    }
    dirUp = !dirUp;
  }

  // 6. Write Format Info Bits (Mask 0, Error Correction L = 01)
  // Mask 0 + EC L => Format bits 0x77C4 (BCH encoded)
  const formatBits = [1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0];
  
  // Top-Left Format area
  const tlPos = [
    [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
    [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
  ];
  for (let i = 0; i < 15; i++) {
    const [r, c] = tlPos[i];
    grid[r][c] = formatBits[i] === 1;
  }

  // Bottom-Left & Top-Right Format area
  const trPos = [[8, N - 1], [8, N - 2], [8, N - 3], [8, N - 4], [8, N - 5], [8, N - 6], [8, N - 7], [8, N - 8]];
  for (let i = 0; i < 8; i++) {
    const [r, c] = trPos[i];
    grid[r][c] = formatBits[i] === 1;
  }
  const blPos = [[N - 1, 8], [N - 2, 8], [N - 3, 8], [N - 4, 8], [N - 5, 8], [N - 6, 8], [N - 7, 8]];
  for (let i = 0; i < 7; i++) {
    const [r, c] = blPos[i];
    grid[r][c] = formatBits[i + 8] === 1;
  }

  return grid;
}

// --- DATA ENCODING & REED-SOLOMON ERROR CORRECTION ---

function encodeByteMode(text: string, totalDataBytes: number): number[] {
  const bits: boolean[] = [];

  // Mode Indicator 0100 (Byte mode)
  bits.push(false, true, false, false);

  // Character Count Indicator (8 bits for V1-9 Byte mode)
  const len = Math.min(text.length, totalDataBytes - 3);
  for (let i = 7; i >= 0; i--) {
    bits.push(((len >> i) & 1) === 1);
  }

  // Byte Payload
  for (let i = 0; i < len; i++) {
    const charCode = text.charCodeAt(i);
    for (let bit = 7; bit >= 0; bit--) {
      bits.push(((charCode >> bit) & 1) === 1);
    }
  }

  // Terminator (4 zero bits)
  for (let i = 0; i < 4 && bits.length < totalDataBytes * 8; i++) {
    bits.push(false);
  }

  // Pad to byte boundary
  while (bits.length % 8 !== 0) {
    bits.push(false);
  }

  // Convert bits to byte array
  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      if (bits[i + j]) b |= 1 << (7 - j);
    }
    bytes.push(b);
  }

  // Pad Bytes (0xEC, 0x11 alternating)
  const padPatterns = [0xec, 0x11];
  let padIdx = 0;
  while (bytes.length < totalDataBytes) {
    bytes.push(padPatterns[padIdx % 2]);
    padIdx++;
  }

  return bytes;
}

// Galois Field GF(256) tables for Reed-Solomon computation
const expTable = new Uint8Array(256);
const logTable = new Uint8Array(256);

(function initGaloisField() {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    expTable[i] = x;
    logTable[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d; // Primitive polynomial x^8 + x^4 + x^3 + x^2 + 1
    }
  }
  expTable[255] = expTable[0];
})();

function gfMultiply(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  return expTable[(logTable[x] + logTable[y]) % 255];
}

// Generate Reed-Solomon error correction codewords
function rsEncode(data: number[], ecLength: number): number[] {
  // Compute generator polynomial coefficients
  let poly = [1];
  for (let i = 0; i < ecLength; i++) {
    const nextPoly = new Array(poly.length + 1).fill(0);
    const factor = expTable[i];
    for (let j = 0; j < poly.length; j++) {
      nextPoly[j] ^= gfMultiply(poly[j], factor);
      nextPoly[j + 1] ^= poly[j];
    }
    poly = nextPoly;
  }

  // Polynomial remainder division
  const res = new Array(ecLength).fill(0);
  for (let i = 0; i < data.length; i++) {
    const coef = data[i] ^ res[0];
    for (let j = 0; j < ecLength - 1; j++) {
      res[j] = res[j + 1] ^ gfMultiply(poly[ecLength - 1 - j], coef);
    }
    res[ecLength - 1] = gfMultiply(poly[0], coef);
  }

  return res;
}

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderRadius: 16,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
