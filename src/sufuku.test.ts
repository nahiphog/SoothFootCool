import { describe, expect, it } from "vitest";
import {
  VARIANTS,
  VARIANT_GROUPS,
  VARIANT_IDS,
  countDigits,
  formatGridText,
  generateFallbackSufuku,
  generateSufukuGrid,
  getVariant,
  regionCount,
  regionIndex,
  totalCount,
  tryBacktrackSufuku,
  unusedDigit,
  validateSufuku,
  type Digit,
  type Grid,
  type VariantId,
} from "./sufuku";
import {
  DIGGING_METHODS,
  diggingPairs,
  diggingPartner,
  puzzleHasDiggingSymmetry,
} from "./digging";
import {
  countSufukuSolutions,
  digSufuku,
  formatPuzzleText,
  generateSufukuPuzzle,
  isMinimalPuzzle,
  puzzleClueCount,
  puzzleMatchesSolution,
  solveSufuku,
  type Puzzle,
} from "./sufuku-dig";

function flatten(grid: Grid): Digit[] {
  return grid.flat();
}

function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => row.slice());
}

describe("variant catalog", () => {
  it("lists all nine named variants", () => {
    expect(VARIANT_IDS).toHaveLength(9);
    expect(VARIANT_GROUPS.flatMap((group) => group.ids)).toEqual([...VARIANT_IDS]);
  });
});

describe("variant region layouts", () => {
  it("maps 13 cells onto four 2x2 regions", () => {
    const variant = getVariant("13");
    expect(regionCount(variant)).toBe(4);
    expect(regionIndex(variant, 0, 0)).toBe(0);
    expect(regionIndex(variant, 0, 1)).toBe(0);
    expect(regionIndex(variant, 1, 0)).toBe(0);
    expect(regionIndex(variant, 0, 2)).toBe(1);
    expect(regionIndex(variant, 2, 0)).toBe(2);
    expect(regionIndex(variant, 3, 3)).toBe(3);
  });

  it.each(["123", "24", "15"] as const)(
    "maps %s cells onto six 2x3 regions",
    (variantId) => {
      const variant = getVariant(variantId);
      expect(regionCount(variant)).toBe(6);
      expect(regionIndex(variant, 0, 0)).toBe(0);
      expect(regionIndex(variant, 1, 2)).toBe(0);
      expect(regionIndex(variant, 0, 3)).toBe(1);
      expect(regionIndex(variant, 2, 0)).toBe(2);
      expect(regionIndex(variant, 3, 5)).toBe(3);
      expect(regionIndex(variant, 4, 0)).toBe(4);
      expect(regionIndex(variant, 5, 5)).toBe(5);
    },
  );

  it.each(["234", "135", "45", "36", "126"] as const)(
    "maps %s cells onto nine 3x3 regions",
    (variantId) => {
      const variant = getVariant(variantId);
      expect(regionCount(variant)).toBe(9);
      expect(regionIndex(variant, 0, 0)).toBe(0);
      expect(regionIndex(variant, 2, 2)).toBe(0);
      expect(regionIndex(variant, 0, 3)).toBe(1);
      expect(regionIndex(variant, 3, 0)).toBe(3);
      expect(regionIndex(variant, 8, 8)).toBe(8);
    },
  );
});

describe.each(VARIANT_IDS)("variant %s", (variantId: VariantId) => {
  const variant = VARIANTS[variantId];

  it("generates mathematically verified completed grids", () => {
    for (let i = 0; i < 20; i += 1) {
      const grid = generateSufukuGrid(variantId);
      expect(grid).toHaveLength(variant.size);
      expect(grid.every((row) => row.length === variant.size)).toBe(true);
      expect(validateSufuku(grid, variant)).toBe(true);

      const totals = countDigits(flatten(grid), variant);
      for (const digit of variant.digits) {
        expect(totals[digit]).toBe(totalCount(variant, digit));
      }
    }
  });

  it("rejects a grid with the wrong row counts", () => {
    const grid = cloneGrid(generateSufukuGrid(variantId));
    const original = grid[0][0];
    const replacement = variant.digits.find((digit) => digit !== original);
    grid[0][0] = replacement ?? original;
    expect(validateSufuku(grid, variant)).toBe(false);
  });

  it("rejects a digit that does not belong to the variant", () => {
    const grid = cloneGrid(generateSufukuGrid(variantId));
    grid[0][0] = unusedDigit(variant);
    expect(validateSufuku(grid, variant)).toBe(false);
  });

  it("rejects a grid of the wrong size", () => {
    const grid = generateSufukuGrid(variantId);
    expect(validateSufuku(grid.slice(0, variant.size - 1), variant)).toBe(false);
  });

  it("produces more than one distinct completed grid", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 10; i += 1) {
      seen.add(formatGridText(generateSufukuGrid(variantId)));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it("formats one space-separated row per line", () => {
    const grid = generateSufukuGrid(variantId);
    const lines = formatGridText(grid).split("\n");
    const pattern = new RegExp(`^\\d( \\d){${variant.size - 1}}$`);
    expect(lines).toHaveLength(variant.size);
    expect(lines.every((line) => pattern.test(line))).toBe(true);
  });

  it("can complete a grid by backtracking", () => {
    const grid = tryBacktrackSufuku(variant, 30000);
    expect(grid).not.toBeNull();
    expect(validateSufuku(grid as Grid, variant)).toBe(true);
  });

  it("keeps the fallback construction valid after rectangle swaps", () => {
    for (let i = 0; i < 12; i += 1) {
      expect(validateSufuku(generateFallbackSufuku(variantId), variant)).toBe(
        true,
      );
    }
  });
});

describe("cross-variant validation", () => {
  it("does not accept a 234 grid as another variant", () => {
    const grid = generateSufukuGrid("234");
    expect(validateSufuku(grid, getVariant("13"))).toBe(false);
    expect(validateSufuku(grid, getVariant("123"))).toBe(false);
    expect(validateSufuku(grid, getVariant("135"))).toBe(false);
  });
});

describe.each(VARIANT_IDS)("dug puzzle %s", (variantId: VariantId) => {
  const variant = VARIANTS[variantId];

  it("digs a unique puzzle that matches its completed grid", () => {
    for (let i = 0; i < 6; i += 1) {
      const generated = generateSufukuPuzzle(variantId);
      expect(validateSufuku(generated.solution, variant)).toBe(true);
      expect(puzzleMatchesSolution(generated.puzzle, generated.solution)).toBe(
        true,
      );
      expect(generated.clues).toBe(puzzleClueCount(generated.puzzle));
      expect(generated.dug).toBe(
        variant.size * variant.size - generated.clues,
      );
      expect(generated.dug).toBeGreaterThan(0);
      expect(countSufukuSolutions(generated.puzzle, variant, 2)).toBe(1);

      const solved = solveSufuku(generated.puzzle, variant);
      expect(solved).not.toBeNull();
      expect(solved).toEqual(generated.solution);
    }
  });

  it("keeps dug puzzles minimal", () => {
    const generated = generateSufukuPuzzle(variantId);
    expect(isMinimalPuzzle(generated.puzzle, variant)).toBe(true);
  });

  it("formats blanks as dots", () => {
    const generated = generateSufukuPuzzle(variantId);
    const lines = formatPuzzleText(generated.puzzle).split("\n");
    const pattern = new RegExp(`^[\\d.]( [\\d.]){${variant.size - 1}}$`);
    expect(lines).toHaveLength(variant.size);
    expect(lines.every((line) => pattern.test(line))).toBe(true);
    expect(formatPuzzleText(generated.puzzle)).toContain(".");
  });

  it("generates and digs quickly", () => {
    const started = performance.now();
    for (let i = 0; i < 4; i += 1) {
      generateSufukuPuzzle(variantId);
    }
    expect(performance.now() - started).toBeLessThan(2000);
  });
});

describe("puzzle solver", () => {
  it("finds the unique completion of a fully filled valid grid", () => {
    const grid = generateSufukuGrid("234");
    const puzzle = grid.map((row) => row.slice()) as Puzzle;
    expect(countSufukuSolutions(puzzle, getVariant("234"), 2)).toBe(1);
    expect(solveSufuku(puzzle, getVariant("234"))).toEqual(grid);
  });

  it("detects that an empty grid is not unique", () => {
    const variant = getVariant("13");
    const empty: Puzzle = Array.from({ length: variant.size }, () =>
      Array<0>(variant.size).fill(0),
    );
    expect(countSufukuSolutions(empty, variant, 2)).toBe(2);
  });

  it("refuses to dig from an invalid completed grid", () => {
    const grid = cloneGrid(generateSufukuGrid("15"));
    grid[0][0] = unusedDigit(getVariant("15"));
    expect(() => digSufuku(grid, getVariant("15"))).toThrow();
  });
});

describe.each([4, 6, 9] as const)("digging geometry on %s", (size) => {
  it.each(DIGGING_METHODS)(
    "pairs every cell reversibly for %s",
    (method) => {
      const pairs = diggingPairs(size, method);
      const seen = new Set<string>();

      for (let r = 0; r < size; r += 1) {
        for (let c = 0; c < size; c += 1) {
          const partner = diggingPartner(r, c, size, method);
          const again = diggingPartner(partner.r, partner.c, size, method);
          expect(again).toEqual({ r, c });
          expect(partner.r).toBeGreaterThanOrEqual(0);
          expect(partner.c).toBeGreaterThanOrEqual(0);
          expect(partner.r).toBeLessThan(size);
          expect(partner.c).toBeLessThan(size);
        }
      }

      for (const pair of pairs) {
        expect(pair.length === 1 || pair.length === 2).toBe(true);
        if (pair.length === 2) {
          expect(diggingPartner(pair[0].r, pair[0].c, size, method)).toEqual(
            pair[1],
          );
          expect(diggingPartner(pair[1].r, pair[1].c, size, method)).toEqual(
            pair[0],
          );
        } else {
          expect(diggingPartner(pair[0].r, pair[0].c, size, method)).toEqual(
            pair[0],
          );
        }
        for (const cell of pair) {
          const key = `${cell.r},${cell.c}`;
          expect(seen.has(key)).toBe(false);
          seen.add(key);
        }
      }

      expect(seen.size).toBe(size * size);
    },
  );
});

describe.each([
  ["13", 4],
  ["123", 6],
  ["234", 9],
] as const)("symmetric digging for %s", (variantId, size) => {
  const variant = VARIANTS[variantId];

  it.each(DIGGING_METHODS)(
    "keeps %s puzzles unique and symmetric",
    (method) => {
      for (let i = 0; i < 3; i += 1) {
        const generated = generateSufukuPuzzle(variantId, method);
        expect(generated.diggingMethod).toBe(method);
        expect(generated.puzzle).toHaveLength(size);
        expect(puzzleHasDiggingSymmetry(generated.puzzle, method)).toBe(true);
        expect(puzzleMatchesSolution(generated.puzzle, generated.solution)).toBe(
          true,
        );
        expect(countSufukuSolutions(generated.puzzle, variant, 2)).toBe(1);
        expect(solveSufuku(generated.puzzle, variant)).toEqual(
          generated.solution,
        );
        expect(generated.dug).toBeGreaterThan(0);
      }
    },
  );
});
