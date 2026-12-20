/**
 * Pure-JS ISO/IEC 18004 QR Code encoder (Versions 1-10, Byte mode, EC Level M).
 * Produces crisp, offline, zero-dependency SVG QR codes for UPI and payment links.
 */

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    EXP[i] = EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function polyMul(p, q) {
  const out = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return out;
}

export function rsGeneratorPoly(degree) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    poly = polyMul(poly, new Uint8Array([1, EXP[i]]));
  }
  return poly;
}

export function rsComputeEcc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

// EC Level M specifications for Versions 1..10 (ISO/IEC 18004 Table 9)
// Each entry: [version, totalDataCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...], alignmentCenters]
const VERSION_SPECS_M = [
  null,
  [1, 16, 10, [[1, 16]], []],
  [2, 28, 16, [[1, 28]], [6, 18]],
  [3, 44, 26, [[1, 44]], [6, 22]],
  [4, 64, 18, [[2, 32]], [6, 26]],
  [5, 86, 24, [[2, 43]], [6, 30]],
  [6, 108, 16, [[4, 27]], [6, 34]],
  [7, 124, 18, [[4, 31]], [6, 22, 38]],
  [8, 154, 22, [[2, 38], [2, 39]], [6, 24, 42]],
  [9, 182, 22, [[3, 36], [2, 37]], [6, 26, 46]],
  [10, 216, 26, [[4, 43], [1, 44]], [6, 28, 50]],
];

function selectVersion(byteLen) {
  for (let v = 1; v < VERSION_SPECS_M.length; v++) {
    const dataCodewords = VERSION_SPECS_M[v][1];
    const countBits = v <= 9 ? 8 : 16;
    const totalBitsNeeded = 4 + countBits + byteLen * 8;
    if (totalBitsNeeded <= dataCodewords * 8) {
      return v;
    }
  }
  throw new Error('QR payload exceeds supported Version 10 capacity (213 bytes).');
}

function encodeBytes(bytes, version) {
  const [, totalDataCodewords, ecPerBlock, groups] = VERSION_SPECS_M[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode indicator for Byte mode: 0100
  pushBits(0b0100, 4);
  // Character count indicator
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  // Payload bytes
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }
  // Terminator (up to 4 zero bits)
  const capacityBits = totalDataCodewords * 8;
  const termLen = Math.min(4, capacityBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(totalDataCodewords);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    data[i] = b;
  }
  // Alternate pad codewords 0xEC, 0x11
  let padToggle = 0;
  for (let i = bits.length / 8; i < totalDataCodewords; i++) {
    data[i] = padToggle % 2 === 0 ? 0xec : 0x11;
    padToggle++;
  }

  // Split into RS blocks
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [count, len] of groups) {
    for (let b = 0; b < count; b++) {
      const slice = data.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEcc(slice, ecPerBlock));
    }
  }

  // Interleave data codewords, then EC codewords
  const out = [];
  const maxDataLen = Math.max(...dataBlocks.map((bl) => bl.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const bl of dataBlocks) {
      if (i < bl.length) out.push(bl[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      out.push(ec[i]);
    }
  }
  return new Uint8Array(out);
}

// BCH(15, 5) format info with mask 0x5412 (EC level M = 00)
export function formatBits(maskPattern) {
  const ecBits = 0b00; // Level M
  const data = (ecBits << 3) | (maskPattern & 7);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return (((data << 10) | rem) ^ 0x5412) & 0x7fff;
}

// BCH(18, 6) version info (versions >= 7)
export function versionBits(version) {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x1f25 << (i - 12);
    }
  }
  return ((version << 12) | rem) & 0x3ffff;
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function penaltyScore(grid, size) {
  let score = 0;

  // Rule 1: 5+ consecutive same-color modules in row/col
  const evalRuns = (isRow) => {
    for (let i = 0; i < size; i++) {
      let runColor = isRow ? grid[i][0] : grid[0][i];
      let runLen = 1;
      for (let j = 1; j < size; j++) {
        const val = isRow ? grid[i][j] : grid[j][i];
        if (val === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = val;
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
  };
  evalRuns(true);
  evalRuns(false);

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 3: Finder-like pattern 10111010000 or 00001011101
  const matchPattern = (arr, start) => {
    let a = true;
    let b = true;
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let k = 0; k < 11; k++) {
      if (arr[start + k] !== p1[k]) a = false;
      if (arr[start + k] !== p2[k]) b = false;
      if (!a && !b) return false;
    }
    return true;
  };
  const colBuf = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    for (let c = 0; c <= size - 11; c++) {
      if (matchPattern(grid[i], c)) score += 40;
    }
    for (let r = 0; r < size; r++) colBuf[r] = grid[r][i];
    for (let r = 0; r <= size - 11; r++) {
      if (matchPattern(colBuf, r)) score += 40;
    }
  }

  // Rule 4: Dark module ratio
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += grid[r][c];
  }
  const pct = (dark * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  score += k * 10;

  return score;
}

function createBaseMatrix(version) {
  const size = 17 + version * 4;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setModule = (r, c, val, isFunc = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = val ? 1 : 0;
    if (isFunc) reserved[r][c] = 1;
  };

  const drawFinder = (top, left) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setModule(rr, cc, inOuter && (onBorder || inCore), true);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setModule(6, i, i % 2 === 0, true);
    setModule(i, 6, i % 2 === 0, true);
  }

  // Alignment patterns
  const centers = VERSION_SPECS_M[version][4];
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      const cy = centers[i];
      const cx = centers[j];
      // Skip finder overlaps
      if ((i === 0 && j === 0) || (i === 0 && j === centers.length - 1) || (i === centers.length - 1 && j === 0)) {
        continue;
      }
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const isDark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
          setModule(cy + r, cx + c, isDark, true);
        }
      }
    }
  }

  // Dark module
  setModule(4 * version + 9, 8, 1, true);

  // Reserve format info slots
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1;
  }
  for (let i = 0; i < 7; i++) {
    reserved[size - 1 - i][8] = 1;
  }

  // Version info for v >= 7
  if (version >= 7) {
    const vBits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setModule(b, a, bit, true);
      setModule(a, b, bit, true);
    }
  }

  return { size, grid, reserved };
}

function writeFormatInfo(grid, size, mask) {
  const bits = formatBits(mask);
  // Top-left & bottom-left + top-right copies per ISO/IEC 18004 Fig. 25
  // Bit 14 (MSB) placed at (8,0) / (size-1, 8)
  for (let i = 0; i < 15; i++) {
    const bit = (bits >>> i) & 1;
    // Vertical copy (left)
    if (i < 6) {
      grid[i][8] = bit;
    } else if (i < 8) {
      grid[i + 1][8] = bit;
    } else {
      grid[size - 15 + i][8] = bit;
    }
    // Horizontal copy
    if (i < 8) {
      grid[8][size - i - 1] = bit;
    } else if (i < 9) {
      grid[8][15 - i] = bit;
    } else {
      grid[8][14 - i] = bit;
    }
  }
}

function placeDataBits(grid, reserved, size, codewords) {
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--; // Skip vertical timing column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) {
          let bit = 0;
          if (bitIndex < totalBits) {
            bit = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
            bitIndex++;
          }
          grid[r][c] = bit;
        }
      }
    }
    upward = !upward;
  }
}

function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(String(str));
  }
  const encoded = unescape(encodeURIComponent(String(str)));
  const out = new Uint8Array(encoded.length);
  for (let i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i);
  return out;
}

export function encodeQrMatrix(text) {
  const bytes = utf8Bytes(text);
  const version = selectVersion(bytes.length);
  const codewords = encodeBytes(bytes, version);
  const { size, grid: base, reserved } = createBaseMatrix(version);

  // Place unmasked data once
  placeDataBits(base, reserved, size, codewords);

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row) => Uint8Array.from(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && maskBit(mask, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    writeFormatInfo(candidate, size, mask);
    const s = penaltyScore(candidate, size);
    if (s < bestScore) {
      bestScore = s;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  return { version, size, mask: bestMask, matrix: bestGrid };
}

export function qrSvg(text, sizePx = 112, fg = '#0f172a', bg = '#ffffff') {
  try {
    const { size, matrix } = encodeQrMatrix(text);
    const margin = 4;
    const total = size + margin * 2;
    let paths = '';
    for (let r = 0; r < size; r++) {
      let c = 0;
      while (c < size) {
        if (matrix[r][c] === 1) {
          let run = 1;
          while (c + run < size && matrix[r][c + run] === 1) run++;
          paths += `M${c + margin},${r + margin}h${run}v1h-${run}z`;
          c += run;
        } else {
          c++;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" role="img" aria-label="Payment QR code"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${paths}" fill="${fg}"/></svg>`;
  } catch {
    return '';
  }
}
