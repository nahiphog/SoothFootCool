export type DiggingMethod =
  | "single"
  | "double"
  | "diagonal-double-1"
  | "diagonal-double-2"
  | "horizontal-double"
  | "vertical-double";

export type DiggingCell = {
  r: number;
  c: number;
};

export const DIGGING_METHODS: readonly DiggingMethod[] = [
  "single",
  "double",
  "diagonal-double-1",
  "diagonal-double-2",
  "horizontal-double",
  "vertical-double",
];

export const DIGGING_METHOD_LABELS: Record<DiggingMethod, string> = {
  single: "Single",
  double: "Double",
  "diagonal-double-1": "Main diagonal",
  "diagonal-double-2": "Anti-diagonal",
  "horizontal-double": "Horizontal",
  "vertical-double": "Vertical",
};

export function diggingPartner(
  r: number,
  c: number,
  size: number,
  method: DiggingMethod,
): DiggingCell {
  const last = size - 1;
  if (method === "single") return { r, c };
  if (method === "double") return { r: last - r, c: last - c };
  if (method === "diagonal-double-1") return { r: c, c: r };
  if (method === "diagonal-double-2") return { r: last - c, c: last - r };
  if (method === "horizontal-double") return { r: last - r, c };
  return { r, c: last - c };
}

export function diggingPairs(
  size: number,
  method: DiggingMethod,
): DiggingCell[][] {
  const pairs: DiggingCell[][] = [];
  const seen = new Set<string>();

  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const key = `${r},${c}`;
      if (seen.has(key)) continue;
      const partner = diggingPartner(r, c, size, method);
      seen.add(key);
      seen.add(`${partner.r},${partner.c}`);
      if (partner.r === r && partner.c === c) {
        pairs.push([{ r, c }]);
      } else {
        pairs.push([
          { r, c },
          partner,
        ]);
      }
    }
  }

  return pairs;
}

export function puzzleHasDiggingSymmetry(
  puzzle: readonly (readonly number[])[],
  method: DiggingMethod,
): boolean {
  const size = puzzle.length;
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      const partner = diggingPartner(r, c, size, method);
      const cellDug = puzzle[r][c] === 0;
      const partnerDug = puzzle[partner.r][partner.c] === 0;
      if (cellDug !== partnerDug) return false;
    }
  }
  return true;
}
