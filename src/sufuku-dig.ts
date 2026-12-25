import {
  diggingPairs,
  puzzleHasDiggingSymmetry,
  type DiggingMethod,
} from "./digging";
import {
  generateSufukuGrid,
  getVariant,
  gridsEqual,
  regionCount,
  regionIndex,
  validateSufuku,
  type Digit,
  type Grid,
  type Variant,
  type VariantId,
} from "./sufuku";

export type PuzzleCell = Digit | 0;
export type Puzzle = PuzzleCell[][];

export type SufukuPuzzle = {
  variantId: VariantId;
  diggingMethod: DiggingMethod;
  solution: Grid;
  puzzle: Puzzle;
  clues: number;
  dug: number;
};

const STEP_LIMIT = 500_000;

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

function clonePuzzle(puzzle: Puzzle): Puzzle {
  return puzzle.map((row) => row.slice());
}

function emptyRem(): number[] {
  return [0, 0, 0, 0, 0, 0, 0];
}

function fullRem(variant: Variant): number[] {
  const rem = emptyRem();
  for (const digit of variant.digits) {
    rem[digit] = variant.counts[digit] ?? 0;
  }
  return rem;
}

type Snapshot = {
  grid: Int8Array;
  rowRem: number[][];
  colRem: number[][];
  boxRem: number[][];
  empty: number;
  ok: boolean;
  steps: number;
};

class SufukuSolver {
  readonly variant: Variant;
  readonly size: number;
  readonly digits: readonly Digit[];
  readonly regions: number;
  grid: Int8Array;
  rowRem: number[][];
  colRem: number[][];
  boxRem: number[][];
  empty: number;
  ok: boolean;
  steps: number;
  exhausted: boolean;

  constructor(variant: Variant, puzzle: Puzzle) {
    this.variant = variant;
    this.size = variant.size;
    this.digits = variant.digits;
    this.regions = regionCount(variant);
    this.grid = new Int8Array(this.size * this.size);
    this.rowRem = Array.from({ length: this.size }, () => fullRem(variant));
    this.colRem = Array.from({ length: this.size }, () => fullRem(variant));
    this.boxRem = Array.from({ length: this.regions }, () => fullRem(variant));
    this.empty = this.size * this.size;
    this.ok = true;
    this.steps = 0;
    this.exhausted = false;

    if (puzzle.length !== this.size) {
      this.ok = false;
      return;
    }

    for (let r = 0; r < this.size; r += 1) {
      const row = puzzle[r];
      if (!row || row.length !== this.size) {
        this.ok = false;
        return;
      }
      for (let c = 0; c < this.size; c += 1) {
        const value = row[c];
        if (value === 0) continue;
        if (!this.digits.includes(value)) {
          this.ok = false;
          return;
        }
        this.place(r, c, value);
        if (!this.ok) return;
      }
    }
  }

  idx(r: number, c: number): number {
    return r * this.size + c;
  }

  place(r: number, c: number, digit: Digit): void {
    const i = this.idx(r, c);
    const current = this.grid[i];
    if (current !== 0) {
      if (current !== digit) this.ok = false;
      return;
    }
    const box = regionIndex(this.variant, r, c);
    if (
      this.rowRem[r][digit] <= 0 ||
      this.colRem[c][digit] <= 0 ||
      this.boxRem[box][digit] <= 0
    ) {
      this.ok = false;
      return;
    }
    this.grid[i] = digit;
    this.rowRem[r][digit] -= 1;
    this.colRem[c][digit] -= 1;
    this.boxRem[box][digit] -= 1;
    this.empty -= 1;
  }

  candidates(r: number, c: number): Digit[] {
    const box = regionIndex(this.variant, r, c);
    const out: Digit[] = [];
    for (const digit of this.digits) {
      if (
        this.rowRem[r][digit] > 0 &&
        this.colRem[c][digit] > 0 &&
        this.boxRem[box][digit] > 0
      ) {
        out.push(digit);
      }
    }
    return out;
  }

  snapshot(): Snapshot {
    return {
      grid: this.grid.slice(),
      rowRem: this.rowRem.map((row) => row.slice()),
      colRem: this.colRem.map((row) => row.slice()),
      boxRem: this.boxRem.map((row) => row.slice()),
      empty: this.empty,
      ok: this.ok,
      steps: this.steps,
    };
  }

  restore(snapshot: Snapshot): void {
    this.grid = snapshot.grid.slice();
    this.rowRem = snapshot.rowRem.map((row) => row.slice());
    this.colRem = snapshot.colRem.map((row) => row.slice());
    this.boxRem = snapshot.boxRem.map((row) => row.slice());
    this.empty = snapshot.empty;
    this.ok = snapshot.ok;
    this.steps = snapshot.steps;
  }

  unitCells(): { cells: [number, number][]; rem: number[] }[] {
    const units: { cells: [number, number][]; rem: number[] }[] = [];
    for (let r = 0; r < this.size; r += 1) {
      const cells: [number, number][] = [];
      for (let c = 0; c < this.size; c += 1) cells.push([r, c]);
      units.push({ cells, rem: this.rowRem[r] });
    }
    for (let c = 0; c < this.size; c += 1) {
      const cells: [number, number][] = [];
      for (let r = 0; r < this.size; r += 1) cells.push([r, c]);
      units.push({ cells, rem: this.colRem[c] });
    }
    const boxesPerBand = this.size / this.variant.regionCols;
    for (let region = 0; region < this.regions; region += 1) {
      const startR =
        Math.floor(region / boxesPerBand) * this.variant.regionRows;
      const startC = (region % boxesPerBand) * this.variant.regionCols;
      const cells: [number, number][] = [];
      for (let dr = 0; dr < this.variant.regionRows; dr += 1) {
        for (let dc = 0; dc < this.variant.regionCols; dc += 1) {
          cells.push([startR + dr, startC + dc]);
        }
      }
      units.push({ cells, rem: this.boxRem[region] });
    }
    return units;
  }

  propagate(): boolean {
    if (!this.ok) return false;
    let changed = true;
    while (changed && this.ok) {
      changed = false;

      for (let r = 0; r < this.size; r += 1) {
        for (let c = 0; c < this.size; c += 1) {
          if (this.grid[this.idx(r, c)] !== 0) continue;
          const options = this.candidates(r, c);
          if (options.length === 0) {
            this.ok = false;
            return false;
          }
          if (options.length === 1) {
            this.place(r, c, options[0]);
            if (!this.ok) return false;
            changed = true;
          }
        }
      }

      for (const unit of this.unitCells()) {
        for (const digit of this.digits) {
          const need = unit.rem[digit];
          if (need < 0) {
            this.ok = false;
            return false;
          }
          if (need === 0) continue;
          const spots: [number, number][] = [];
          for (const [r, c] of unit.cells) {
            if (this.grid[this.idx(r, c)] !== 0) continue;
            if (this.candidates(r, c).includes(digit)) spots.push([r, c]);
          }
          if (spots.length < need) {
            this.ok = false;
            return false;
          }
          if (spots.length === need) {
            for (const [r, c] of spots) {
              if (this.grid[this.idx(r, c)] === 0) {
                this.place(r, c, digit);
                if (!this.ok) return false;
                changed = true;
              }
            }
          }
        }
      }
    }
    return this.ok;
  }

  chooseCell(): { r: number; c: number; options: Digit[] } | null {
    let bestR = -1;
    let bestC = -1;
    let best: Digit[] = [];
    let bestCount = this.digits.length + 1;

    for (let r = 0; r < this.size; r += 1) {
      for (let c = 0; c < this.size; c += 1) {
        if (this.grid[this.idx(r, c)] !== 0) continue;
        const options = this.candidates(r, c);
        if (options.length === 0) return null;
        if (options.length < bestCount) {
          bestCount = options.length;
          bestR = r;
          bestC = c;
          best = options;
          if (bestCount === 1) {
            return { r: bestR, c: bestC, options: best };
          }
        }
      }
    }

    if (bestR === -1) return null;
    return { r: bestR, c: bestC, options: best };
  }

  toGrid(): Grid {
    const grid: Grid = [];
    for (let r = 0; r < this.size; r += 1) {
      const row: Digit[] = [];
      for (let c = 0; c < this.size; c += 1) {
        row.push(this.grid[this.idx(r, c)] as Digit);
      }
      grid.push(row);
    }
    return grid;
  }

  findSolution(): Grid | null {
    this.steps += 1;
    if (this.steps > STEP_LIMIT) {
      this.exhausted = true;
      return null;
    }
    if (!this.propagate()) return null;
    if (this.empty === 0) return this.toGrid();

    const choice = this.chooseCell();
    if (!choice) return null;

    for (const digit of choice.options) {
      const snapshot = this.snapshot();
      this.place(choice.r, choice.c, digit);
      const found = this.findSolution();
      if (found) return found;
      this.restore(snapshot);
      if (this.exhausted) return null;
    }
    return null;
  }

  countSolutions(limit: number): number {
    this.steps += 1;
    if (this.steps > STEP_LIMIT) {
      this.exhausted = true;
      return limit;
    }
    if (!this.propagate()) return 0;
    if (this.empty === 0) return 1;

    const choice = this.chooseCell();
    if (!choice) return 0;

    let total = 0;
    for (const digit of choice.options) {
      const snapshot = this.snapshot();
      this.place(choice.r, choice.c, digit);
      total += this.countSolutions(limit - total);
      this.restore(snapshot);
      if (this.exhausted || total >= limit) return total;
    }
    return total;
  }
}

export function solveSufuku(puzzle: Puzzle, variant: Variant): Grid | null {
  const solver = new SufukuSolver(variant, puzzle);
  const solution = solver.findSolution();
  if (solver.exhausted) {
    throw new Error("Sufuku solver exceeded its search budget");
  }
  if (!solution || !validateSufuku(solution, variant)) return null;
  return solution;
}

export function countSufukuSolutions(
  puzzle: Puzzle,
  variant: Variant,
  limit = 2,
): number {
  const solver = new SufukuSolver(variant, puzzle);
  const total = solver.countSolutions(limit);
  if (solver.exhausted) {
    throw new Error("Sufuku solver exceeded its search budget");
  }
  return total;
}

export function puzzleClueCount(puzzle: Puzzle): number {
  let clues = 0;
  for (const row of puzzle) {
    for (const value of row) {
      if (value !== 0) clues += 1;
    }
  }
  return clues;
}

export function formatPuzzleText(puzzle: Puzzle): string {
  return puzzle
    .map((row) => row.map((value) => (value === 0 ? "." : String(value))).join(" "))
    .join("\n");
}

export function puzzleMatchesSolution(puzzle: Puzzle, solution: Grid): boolean {
  if (puzzle.length !== solution.length) return false;
  for (let r = 0; r < puzzle.length; r += 1) {
    if (puzzle[r].length !== solution[r].length) return false;
    for (let c = 0; c < puzzle[r].length; c += 1) {
      const clue = puzzle[r][c];
      if (clue !== 0 && clue !== solution[r][c]) return false;
    }
  }
  return true;
}

export function digSufuku(
  solution: Grid,
  variant: Variant,
  method: DiggingMethod = "single",
): Puzzle {
  if (!validateSufuku(solution, variant)) {
    throw new Error("Cannot dig a puzzle from an invalid Sufuku grid");
  }

  const puzzle: Puzzle = solution.map((row) => row.slice());
  const pairs = shuffle(diggingPairs(variant.size, method));

  for (const pair of pairs) {
    const saved = pair.map(({ r, c }) => puzzle[r][c]);
    if (saved.every((value) => value === 0)) continue;

    for (const { r, c } of pair) {
      puzzle[r][c] = 0;
    }

    if (countSufukuSolutions(puzzle, variant, 2) !== 1) {
      pair.forEach(({ r, c }, index) => {
        puzzle[r][c] = saved[index];
      });
    }
  }

  if (!puzzleHasDiggingSymmetry(puzzle, method)) {
    throw new Error(`Dug puzzle lost ${method} symmetry`);
  }

  return puzzle;
}

export function isMinimalPuzzle(puzzle: Puzzle, variant: Variant): boolean {
  if (countSufukuSolutions(puzzle, variant, 2) !== 1) return false;
  for (let r = 0; r < puzzle.length; r += 1) {
    for (let c = 0; c < puzzle[r].length; c += 1) {
      const clue = puzzle[r][c];
      if (clue === 0) continue;
      const reduced = clonePuzzle(puzzle);
      reduced[r][c] = 0;
      if (countSufukuSolutions(reduced, variant, 2) === 1) return false;
    }
  }
  return true;
}

export function generateSufukuPuzzle(
  variantId: VariantId = "234",
  method: DiggingMethod = "single",
): SufukuPuzzle {
  const variant = getVariant(variantId);

  for (let attempt = 0; attempt < 8; attempt += 1) {
    const solution = generateSufukuGrid(variantId);
    const puzzle = digSufuku(solution, variant, method);
    const solved = solveSufuku(puzzle, variant);
    if (
      solved &&
      gridsEqual(solved, solution) &&
      countSufukuSolutions(puzzle, variant, 2) === 1 &&
      puzzleMatchesSolution(puzzle, solution) &&
      puzzleHasDiggingSymmetry(puzzle, method)
    ) {
      const clues = puzzleClueCount(puzzle);
      return {
        variantId,
        diggingMethod: method,
        solution,
        puzzle,
        clues,
        dug: variant.size * variant.size - clues,
      };
    }
  }

  throw new Error(
    `Unable to dig a unique Sufuku ${variantId} puzzle with ${method} digging`,
  );
}
