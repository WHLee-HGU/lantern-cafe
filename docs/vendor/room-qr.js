// Standalone QR Model 2 encoder for ASCII links, byte mode, correction level M.
// Returns rows of booleans. The renderer adds the four-module white border.
(() => {
  'use strict';

  // Versions 1–10. Each row lists parity bytes per block and the sizes of
  // the data blocks in transmission order. Version 10 holds 213 URL bytes.
  const layouts = [
    [10, [16]], [16, [28]], [26, [44]], [18, [32,32]], [24, [43,43]],
    [16, [27,27,27,27]], [18, [31,31,31,31]], [22, [38,38,39,39]],
    [22, [36,36,36,37,37]], [26, [43,43,43,43,44]]
  ];

  // QR's Reed-Solomon field uses x^8 + x^4 + x^3 + x^2 + 1.
  function multiply(a, b) {
    let product = 0;
    while (b) {
      if (b & 1) product ^= a;
      a = (a << 1) ^ (a & 128 ? 0x11d : 0);
      b >>>= 1;
    }
    return product;
  }

  function generator(degree) {
    const poly = [1];
    for (let i = 0, root = 1; i < degree; i++, root = multiply(root, 2)) {
      poly.push(0);
      for (let j = poly.length - 1; j > 0; j--) poly[j] ^= multiply(poly[j-1], root);
    }
    return poly;
  }

  function parity(data, poly) {
    const tail = Array(poly.length - 1).fill(0);
    for (const byte of data) {
      const factor = byte ^ tail.shift();
      tail.push(0);
      for (let i = 0; i < tail.length; i++) tail[i] ^= multiply(poly[i+1], factor);
    }
    return tail;
  }

  function encode(text, version, capacity) {
    const [degree, lengths] = layouts[version - 1];
    const data = [];
    let position = 0;
    function append(value, count) {
      for (let i = count - 1; i >= 0; i--, position++) {
        if (position % 8 === 0) data.push(0);
        data[data.length - 1] |= ((value >>> i) & 1) << (7 - position % 8);
      }
    }
    append(4, 4);
    append(text.length, version < 10 ? 8 : 16);
    for (let i = 0; i < text.length; i++) append(text.charCodeAt(i), 8);
    append(0, 4); // The byte-mode terminator completes the last byte.
    for (let i = 0; data.length < capacity; i++) data.push(i % 2 ? 0x11 : 0xec);

    const poly = generator(degree);
    const blocks = lengths.map(length => data.splice(0, length));
    const checks = blocks.map(block => parity(block, poly));
    const result = [];
    for (const group of [blocks, checks]) {
      for (let i = 0; i < group[group.length - 1].length; i++) {
        for (const block of group) if (i < block.length) result.push(block[i]);
      }
    }
    return result;
  }

  // Append BCH check bits to a format or version field.
  function field(value, degree, poly) {
    let remainder = value << degree;
    for (let i = 31 - Math.clz32(remainder); i >= degree; i--) {
      if (remainder & (1 << i)) remainder ^= poly << (i - degree);
    }
    return (value << degree) | remainder;
  }
  const bit = (value, index) => Boolean((value >>> index) & 1);

  function frame(version) {
    const n = version * 4 + 17;
    const rows = Array.from({ length:n }, () => Array(n).fill(null));
    function target(cx, cy, radius) {
      for (let y = -radius; y <= radius; y++) {
        for (let x = -radius; x <= radius; x++) {
          if (cx+x < 0 || cx+x >= n || cy+y < 0 || cy+y >= n) continue;
          const d = Math.max(Math.abs(x), Math.abs(y));
          rows[cy+y][cx+x] = radius === 4 ? d !== 4 && d !== 2 : d !== 1;
        }
      }
    }
    target(3,3,4);
    target(n-4,3,4);
    target(3,n-4,4);
    for (let i = 8; i < n-8; i++) rows[i][6] = rows[6][i] = i % 2 === 0;

    const end = n-7;
    const centers = version === 1 ? [] : version < 7 ? [6,end] : [6,(n-1)/2,end];
    for (const y of centers) for (const x of centers) {
      if ((x === 6 && (y === 6 || y === end)) || (x === end && y === 6)) continue;
      target(x,y,2);
    }
    if (version >= 7) {
      const info = field(version, 12, 0x1f25);
      for (let i = 0; i < 18; i++) {
        const a = n-11 + i%3, b = Math.floor(i/3);
        rows[a][b] = rows[b][a] = bit(info, i);
      }
    }
    return rows;
  }

  function format(rows, mask) {
    const n = rows.length;
    // The two high format bits are 00 for level M.
    const info = field(mask, 10, 0x537) ^ 0x5412;
    for (let i = 0; i <= 5; i++) rows[i][8] = bit(info, i);
    rows[7][8] = bit(info, 6);
    rows[8][8] = bit(info, 7);
    rows[8][7] = bit(info, 8);
    for (let i = 9; i < 15; i++) rows[8][14-i] = bit(info, i);
    for (let i = 0; i < 8; i++) rows[8][n-1-i] = bit(info, i);
    for (let i = 8; i < 15; i++) rows[n-15+i][8] = bit(info, i);
    rows[n-8][8] = true;
  }

  const masks = [
    (x,y) => (x+y)%2,
    (x,y) => y%2,
    (x,y) => x%3,
    (x,y) => (x+y)%3,
    (x,y) => (Math.floor(y/2) + Math.floor(x/3))%2,
    (x,y) => (x*y)%2 + (x*y)%3,
    (x,y) => ((x*y)%2 + (x*y)%3)%2,
    (x,y) => ((x+y)%2 + (x*y)%3)%2
  ];

  function fill(base, bytes, mask) {
    const rows = base.map(row => row.slice()), n = rows.length;
    format(rows, mask);
    let index = 0, up = true;
    for (let right = n-1; right > 0; right -= 2) {
      if (right === 6) right--; // The timing column is already filled.
      for (let i = 0; i < n; i++) {
        const y = up ? n-1-i : i;
        for (let x = right; x >= right-1; x--) {
          if (rows[y][x] !== null) continue;
          const dark = bit(bytes[index >>> 3] || 0, 7 - index%8);
          rows[y][x] = masks[mask](x,y) === 0 ? !dark : dark;
          index++;
        }
      }
      up = !up;
    }
    return rows;
  }

  function linePenalty(line) {
    let score = 0, run = 0, previous, pattern = 0;
    // Include the white quiet zone in the search for finder-like patterns.
    for (let i = 0; i < line.length + 4; i++) {
      const dark = line[i];
      if (i < line.length) {
        run = dark === previous ? run + 1 : 1;
        previous = dark;
        if (run >= 5) score += run === 5 ? 3 : 1;
      }
      pattern = ((pattern << 1) & 0x7ff) | (dark ? 1 : 0);
      if (pattern === 0b10111010000 || pattern === 0b00001011101) score += 40;
    }
    return score;
  }

  function penalty(rows) {
    const n = rows.length;
    let score = 0, count = 0;
    for (let y = 0; y < n; y++) {
      score += linePenalty(rows[y]) + linePenalty(rows.map(row => row[y]));
      for (let x = 0; x < n; x++) {
        const dark = rows[y][x];
        if (dark) count++;
        if (x && y && rows[y][x-1] === dark && rows[y-1][x] === dark && rows[y-1][x-1] === dark) score += 3;
      }
    }
    return score + 10 * Math.floor(Math.abs(20*count - 10*n*n) / (n*n));
  }

  window.cafeQR = function cafeQR(text) {
    if (typeof text !== 'string' || !text || /[^\x00-\x7f]/.test(text)) {
      throw new TypeError('Expected a nonempty ASCII URL');
    }
    const capacities = layouts.map(([,sizes]) => sizes.reduce((a,b) => a+b));
    const version = 1 + capacities.findIndex((size,i) => text.length <= size - (i < 9 ? 2 : 3));
    if (!version) throw new RangeError('URL exceeds 213 ASCII bytes');
    const bytes = encode(text, version, capacities[version-1]);
    const base = frame(version);
    let best, lowest = Infinity;
    for (let mask = 0; mask < masks.length; mask++) {
      const rows = fill(base, bytes, mask);
      const score = penalty(rows);
      if (score < lowest) { best = rows; lowest = score; }
    }
    return best;
  };
})();
