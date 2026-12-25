export type Digit = 1 | 2 | 3 | 4 | 5 | 6;
export type Grid = Digit[][];
export type VariantId =
  | "13"
  | "123"
  | "24"
  | "15"
  | "234"
  | "135"
  | "45"
  | "36"
  | "126";
export type HighlightFilter = "all" | `${Digit}`;

export type Variant = {
  id: VariantId;
  name: string;
  size: number;
  regionRows: number;
  regionCols: number;
  digits: readonly Digit[];
  counts: Partial<Record<Digit, number>>;
  description: string;
};

export type VariantGroup = {
  size: number;
  label: string;
  ids: readonly VariantId[];
};

const ALL_DIGITS: readonly Digit[] = [1, 2, 3, 4, 5, 6];

export const VARIANTS: Record<VariantId, Variant> = {
  "13": {
    id: "13",
    name: "13",
    size: 4,
    regionRows: 2,
    regionCols: 2,
    digits: [1, 3],
    counts: { 1: 1, 3: 3 },
    description:
      "Each row, column, and outlined region must contain exactly one 1, and three 3s.",
  },
  "123": {
    id: "123",
    name: "123",
    size: 6,
    regionRows: 2,
    regionCols: 3,
    digits: [1, 2, 3],
    counts: { 1: 1, 2: 2, 3: 3 },
    description:
      "Each row, column, and outlined region must contain exactly one 1, two 2s, and three 3s.",
  },
  "24": {
    id: "24",
    name: "24",
    size: 6,
    regionRows: 2,
    regionCols: 3,
    digits: [2, 4],
    counts: { 2: 2, 4: 4 },
    description:
      "Each row, column, and outlined region must contain exactly two 2s, and four 4s.",
  },
  "15": {
    id: "15",
    name: "15",
    size: 6,
    regionRows: 2,
    regionCols: 3,
    digits: [1, 5],
    counts: { 1: 1, 5: 5 },
    description:
      "Each row, column, and outlined region must contain exactly one 1, and five 5s.",
  },
  "234": {
    id: "234",
    name: "234",
    size: 9,
    regionRows: 3,
    regionCols: 3,
    digits: [2, 3, 4],
    counts: { 2: 2, 3: 3, 4: 4 },
    description:
      "Each row, column, and outlined region must contain exactly two 2s, three 3s, and four 4s.",
  },
  "135": {
    id: "135",
    name: "135",
    size: 9,
    regionRows: 3,
    regionCols: 3,
    digits: [1, 3, 5],
    counts: { 1: 1, 3: 3, 5: 5 },
    description:
      "Each row, column, and outlined region must contain exactly one 1, three 3s, and five 5s.",
  },
  "45": {
    id: "45",
    name: "45",
    size: 9,
    regionRows: 3,
    regionCols: 3,
    digits: [4, 5],
    counts: { 4: 4, 5: 5 },
    description:
      "Each row, column, and outlined region must contain exactly four 4s, and five 5s.",
  },
  "36": {
    id: "36",
    name: "36",
    size: 9,
    regionRows: 3,
    regionCols: 3,
    digits: [3, 6],
    counts: { 3: 3, 6: 6 },
    description:
      "Each row, column, and outlined region must contain exactly three 3s, and six 6s.",
  },
  "126": {
    id: "126",
    name: "126",
    size: 9,
    regionRows: 3,
    regionCols: 3,
    digits: [1, 2, 6],
    counts: { 1: 1, 2: 2, 6: 6 },
    description:
      "Each row, column, and outlined region must contain exactly one 1, two 2s, and six 6s.",
  },
};

export const VARIANT_IDS: readonly VariantId[] = [
  "13",
  "123",
  "24",
  "15",
  "234",
  "135",
  "45",
  "36",
  "126",
];

export const VARIANT_GROUPS: readonly VariantGroup[] = [
  { size: 4, label: "4×4", ids: ["13"] },
  { size: 6, label: "6×6", ids: ["123", "24", "15"] },
  { size: 9, label: "9×9", ids: ["234", "135", "45", "36", "126"] },
];

export function getVariant(id: VariantId): Variant {
  return VARIANTS[id];
}

export function regionCount(variant: Variant): number {
  return (variant.size / variant.regionRows) * (variant.size / variant.regionCols);
}

export function regionIndex(variant: Variant, r: number, c: number): number {
  const boxesPerBand = variant.size / variant.regionCols;
  return (
    Math.floor(r / variant.regionRows) * boxesPerBand +
    Math.floor(c / variant.regionCols)
  );
}

export function totalCount(variant: Variant, digit: Digit): number {
  return (variant.counts[digit] ?? 0) * variant.size;
}

export function isRegionRightEdge(variant: Variant, c: number): boolean {
  return (c + 1) % variant.regionCols === 0 && c !== variant.size - 1;
}

export function isRegionBottomEdge(variant: Variant, r: number): boolean {
  return (r + 1) % variant.regionRows === 0 && r !== variant.size - 1;
}

function shuffle<T>(items: T[]): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function emptyCounts(): Record<Digit, number> {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
}

function remainingCounts(variant: Variant): Record<Digit, number> {
  const counts = emptyCounts();
  for (const digit of variant.digits) {
    counts[digit] = variant.counts[digit] ?? 0;
  }
  return counts;
}

function isVariantDigit(variant: Variant, value: number): value is Digit {
  return variant.digits.includes(value as Digit);
}

export function tryBacktrackSufuku(
  variant: Variant,
  maxSteps: number,
): Grid | null {
  const size = variant.size;
  const grid: (Digit | 0)[][] = Array.from({ length: size }, () =>
    Array<Digit | 0>(size).fill(0),
  );
  const regions = regionCount(variant);
  const rowRem = Array.from({ length: size }, () => remainingCounts(variant));
  const colRem = Array.from({ length: size }, () => remainingCounts(variant));
  const boxRem = Array.from({ length: regions }, () => remainingCounts(variant));
  const cellTotal = size * size;

  let steps = 0;

  function solve(filled: number): boolean {
    if (filled === cellTotal) return true;
    steps += 1;
    if (steps > maxSteps) return false;

    let bestR = -1;
    let bestC = -1;
    let bestCandidates: Digit[] = [];
    let bestCount = variant.digits.length + 1;

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (grid[r][c] !== 0) continue;
        const b = regionIndex(variant, r, c);
        const candidates: Digit[] = [];
        for (let i = 0; i < variant.digits.length; i += 1) {
          const d = variant.digits[i];
          if (rowRem[r][d] > 0 && colRem[c][d] > 0 && boxRem[b][d] > 0) {
            candidates.push(d);
          }
        }
        if (candidates.length === 0) return false;
        if (candidates.length < bestCount) {
          bestCount = candidates.length;
          bestR = r;
          bestC = c;
          bestCandidates = candidates;
          if (bestCount === 1) break;
        }
      }
      if (bestCount === 1) break;
    }

    if (bestR === -1) return false;
    const b = regionIndex(variant, bestR, bestC);
    const ordered =
      bestCandidates.length > 1 ? shuffle(bestCandidates) : bestCandidates;

    for (let i = 0; i < ordered.length; i += 1) {
      const d = ordered[i];
      grid[bestR][bestC] = d;
      rowRem[bestR][d] -= 1;
      colRem[bestC][d] -= 1;
      boxRem[b][d] -= 1;

      if (solve(filled + 1)) return true;

      grid[bestR][bestC] = 0;
      rowRem[bestR][d] += 1;
      colRem[bestC][d] += 1;
      boxRem[b][d] += 1;
    }

    return false;
  }

  if (!solve(0)) return null;
  return grid as Grid;
}

function baseSudokuSymbol(variant: Variant, r: number, c: number): number {
  if (variant.size === 4) {
    return (c + 2 * (r % 2) + Math.floor(r / 2)) % 4;
  }
  if (variant.size === 6) {
    return (c + 3 * (r % 2) + Math.floor(r / 2)) % 6;
  }
  return ((r % 3) * 3 + Math.floor(r / 3) + c) % 9;
}

function shuffledBandOrder(bandCount: number, bandSize: number): number[] {
  const bandOrder = shuffle(Array.from({ length: bandCount }, (_, i) => i));
  const order: number[] = [];
  for (let i = 0; i < bandOrder.length; i += 1) {
    const band = bandOrder[i];
    const inBand = shuffle(Array.from({ length: bandSize }, (_, j) => j));
    for (let j = 0; j < inBand.length; j += 1) {
      order.push(band * bandSize + inBand[j]);
    }
  }
  return order;
}

function digitMapFor(variant: Variant): Digit[] {
  const map: Digit[] = [];
  for (const digit of variant.digits) {
    const count = variant.counts[digit] ?? 0;
    for (let i = 0; i < count; i += 1) {
      map.push(digit);
    }
  }
  return map;
}

export function generateFallbackSufuku(variantId: VariantId = "234"): Grid {
  const variant = getVariant(variantId);
  const size = variant.size;
  const digitMap = digitMapFor(variant);
  const symbolOrder = shuffle(Array.from({ length: size }, (_, i) => i));
  const rowOrder = shuffledBandOrder(size / variant.regionRows, variant.regionRows);
  const colOrder = shuffledBandOrder(size / variant.regionCols, variant.regionCols);
  const transpose =
    variant.regionRows === variant.regionCols && Math.random() < 0.5;

  const grid: Grid = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const rr = transpose ? colOrder[c] : rowOrder[r];
      const cc = transpose ? rowOrder[r] : colOrder[c];
      return digitMap[symbolOrder[baseSudokuSymbol(variant, rr, cc)]];
    }),
  );

  const bandCount = size / variant.regionRows;
  const stackCount = size / variant.regionCols;

  for (let iter = 0; iter < 300; iter += 1) {
    const sameBand = Math.random() < 0.5;
    let r1: number;
    let r2: number;
    let c1: number;
    let c2: number;

    if (sameBand) {
      const band = Math.floor(Math.random() * bandCount);
      const a = Math.floor(Math.random() * variant.regionRows);
      const b = (a + 1 + Math.floor(Math.random() * (variant.regionRows - 1))) %
        variant.regionRows;
      r1 = band * variant.regionRows + a;
      r2 = band * variant.regionRows + b;
      c1 = Math.floor(Math.random() * size);
      c2 = Math.floor(Math.random() * size);
      if (c1 === c2) continue;
    } else {
      const stack = Math.floor(Math.random() * stackCount);
      const a = Math.floor(Math.random() * variant.regionCols);
      const b = (a + 1 + Math.floor(Math.random() * (variant.regionCols - 1))) %
        variant.regionCols;
      c1 = stack * variant.regionCols + a;
      c2 = stack * variant.regionCols + b;
      r1 = Math.floor(Math.random() * size);
      r2 = Math.floor(Math.random() * size);
      if (r1 === r2) continue;
    }

    const v11 = grid[r1][c1];
    const v12 = grid[r1][c2];
    const v21 = grid[r2][c1];
    const v22 = grid[r2][c2];

    if (v11 !== v12 && v11 === v22 && v12 === v21) {
      grid[r1][c1] = v12;
      grid[r1][c2] = v11;
      grid[r2][c1] = v11;
      grid[r2][c2] = v12;
      if (!validateSufuku(grid, variant)) {
        grid[r1][c1] = v11;
        grid[r1][c2] = v12;
        grid[r2][c1] = v21;
        grid[r2][c2] = v22;
      }
    }
  }

  return grid;
}

export function countDigits(
  values: readonly number[],
  variant: Variant,
): Record<Digit, number> {
  const counts = emptyCounts();
  for (let i = 0; i < values.length; i += 1) {
    const value = values[i];
    if (isVariantDigit(variant, value)) {
      counts[value] += 1;
    }
  }
  return counts;
}

function countsMatch(variant: Variant, counts: Record<Digit, number>): boolean {
  for (let i = 0; i < variant.digits.length; i += 1) {
    const digit = variant.digits[i];
    if (counts[digit] !== (variant.counts[digit] ?? 0)) {
      return false;
    }
  }
  return true;
}

export function validateSufuku(grid: Grid, variant: Variant): boolean {
  const size = variant.size;
  if (!Array.isArray(grid) || grid.length !== size) return false;

  for (let r = 0; r < size; r += 1) {
    if (!Array.isArray(grid[r]) || grid[r].length !== size) return false;
    for (let c = 0; c < size; c += 1) {
      if (!isVariantDigit(variant, grid[r][c])) return false;
    }
  }

  for (let i = 0; i < size; i += 1) {
    const rowCounts = emptyCounts();
    const colCounts = emptyCounts();
    for (let j = 0; j < size; j += 1) {
      rowCounts[grid[i][j]] += 1;
      colCounts[grid[j][i]] += 1;
    }
    if (!countsMatch(variant, rowCounts) || !countsMatch(variant, colCounts)) {
      return false;
    }
  }

  const regions = regionCount(variant);
  for (let region = 0; region < regions; region += 1) {
    const boxCounts = emptyCounts();
    const boxesPerBand = size / variant.regionCols;
    const startR = Math.floor(region / boxesPerBand) * variant.regionRows;
    const startC = (region % boxesPerBand) * variant.regionCols;
    for (let dr = 0; dr < variant.regionRows; dr += 1) {
      for (let dc = 0; dc < variant.regionCols; dc += 1) {
        boxCounts[grid[startR + dr][startC + dc]] += 1;
      }
    }
    if (!countsMatch(variant, boxCounts)) return false;
  }

  return true;
}

export function generateSufukuGrid(variantId: VariantId = "234"): Grid {
  const variant = getVariant(variantId);
  const stepLimit = variant.size <= 4 ? 4000 : variant.size <= 6 ? 12000 : 20000;

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const direct = tryBacktrackSufuku(variant, stepLimit);
    if (direct && validateSufuku(direct, variant)) {
      return direct;
    }
  }

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const fallback = generateFallbackSufuku(variantId);
    if (validateSufuku(fallback, variant)) {
      return fallback;
    }
  }

  throw new Error(`Unable to generate a valid Sufuku ${variantId} grid`);
}

export function formatGridText(grid: Grid): string {
  return grid.map((row) => row.join(" ")).join("\n");
}

export function gridsEqual(a: Grid, b: Grid): boolean {
  if (a.length !== b.length) return false;
  for (let r = 0; r < a.length; r += 1) {
    if (a[r].length !== b[r].length) return false;
    for (let c = 0; c < a[r].length; c += 1) {
      if (a[r][c] !== b[r][c]) return false;
    }
  }
  return true;
}

export function countPhrase(digit: Digit, count: number): string {
  const words = ["zero", "one", "two", "three", "four", "five", "six"];
  const noun = count === 1 ? `${digit}` : `${digit}s`;
  return `${words[count] ?? String(count)} ${noun}`;
}

export function unusedDigit(variant: Variant): Digit {
  const found = ALL_DIGITS.find((digit) => !variant.digits.includes(digit));
  return found ?? 1;
}
