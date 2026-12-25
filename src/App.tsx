import { useCallback, useEffect, useMemo, useState } from "react";
import {
  VARIANTS,
  VARIANT_GROUPS,
  VARIANT_IDS,
  countPhrase,
  formatGridText,
  getVariant,
  gridsEqual,
  isRegionBottomEdge,
  isRegionRightEdge,
  totalCount,
  validateSufuku,
  type Digit,
  type Grid,
  type HighlightFilter,
  type Variant,
  type VariantId,
} from "./sufuku";
import {
  DIGGING_METHODS,
  DIGGING_METHOD_LABELS,
  type DiggingMethod,
} from "./digging";
import {
  formatPuzzleText,
  generateSufukuPuzzle,
  type Puzzle,
  type SufukuPuzzle,
} from "./sufuku-dig";
import {
  applyTheme,
  persistTheme,
  resolveTheme,
  type Theme,
} from "./theme";
import "./App.css";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the textarea copy path.
  }

  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

function makeInitialBoards(): Record<VariantId, SufukuPuzzle> {
  return Object.fromEntries(
    VARIANT_IDS.map((id) => [id, generateSufukuPuzzle(id, "single")]),
  ) as Record<VariantId, SufukuPuzzle>;
}

function makeInitialGenerations(): Record<VariantId, number> {
  return Object.fromEntries(VARIANT_IDS.map((id) => [id, 1])) as Record<
    VariantId,
    number
  >;
}

type CopyTarget = "puzzle" | "solution" | null;

function cellClasses(
  variant: Variant,
  r: number,
  c: number,
  extra: string[],
): string {
  return [
    "cell",
    ...extra,
    isRegionRightEdge(variant, c) ? "region-right" : "",
    isRegionBottomEdge(variant, r) ? "region-bottom" : "",
    c === variant.size - 1 ? "edge-right" : "",
    r === variant.size - 1 ? "edge-bottom" : "",
  ]
    .filter(Boolean)
    .join(" ");
}

function PuzzleGrid({
  variant,
  puzzle,
  highlight,
  onDigitClick,
}: {
  variant: Variant;
  puzzle: Puzzle;
  highlight: HighlightFilter;
  onDigitClick: (digit: Digit) => void;
}) {
  const activeDigit =
    highlight === "all" ? null : (Number(highlight) as Digit);

  return (
    <div
      className={`grid grid-${variant.size}`}
      role="grid"
      aria-label={`Dug ${variant.size} by ${variant.size} Sufuku puzzle`}
      style={{
        gridTemplateColumns: `repeat(${variant.size}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${variant.size}, minmax(0, 1fr))`,
      }}
    >
      {puzzle.map((row, r) =>
        row.map((value, c) => {
          const digit = value === 0 ? null : value;
          const isHighlighted =
            digit !== null && activeDigit !== null && digit === activeDigit;
          const isDimmed =
            digit !== null && activeDigit !== null && digit !== activeDigit;
          const classes = cellClasses(variant, r, c, [
            digit === null ? "is-empty" : "is-given",
            isHighlighted ? "is-highlighted" : "",
            isDimmed ? "is-dimmed" : "",
          ]);

          return (
            <button
              key={`puzzle-${r}-${c}`}
              type="button"
              className={classes}
              onClick={() => {
                if (digit !== null) onDigitClick(digit);
              }}
              aria-label={
                digit === null
                  ? `Row ${r + 1}, column ${c + 1}: empty`
                  : `Row ${r + 1}, column ${c + 1}: ${digit}`
              }
            >
              {digit ?? ""}
            </button>
          );
        }),
      )}
    </div>
  );
}

function SolutionGrid({
  variant,
  solution,
  puzzle,
  highlight,
  onDigitClick,
}: {
  variant: Variant;
  solution: Grid;
  puzzle: Puzzle;
  highlight: HighlightFilter;
  onDigitClick: (digit: Digit) => void;
}) {
  const activeDigit =
    highlight === "all" ? null : (Number(highlight) as Digit);

  return (
    <div
      className={`grid grid-${variant.size}`}
      role="grid"
      aria-label={`Completed ${variant.size} by ${variant.size} Sufuku grid`}
      style={{
        gridTemplateColumns: `repeat(${variant.size}, minmax(0, 1fr))`,
        gridTemplateRows: `repeat(${variant.size}, minmax(0, 1fr))`,
      }}
    >
      {solution.map((row, r) =>
        row.map((digit, c) => {
          const isGiven = puzzle[r][c] !== 0;
          const isHighlighted =
            activeDigit !== null && digit === activeDigit;
          const isDimmed = activeDigit !== null && digit !== activeDigit;
          const classes = cellClasses(variant, r, c, [
            isGiven ? "is-given" : "is-dug",
            isHighlighted ? "is-highlighted" : "",
            isDimmed ? "is-dimmed" : "",
          ]);

          return (
            <button
              key={`solution-${r}-${c}`}
              type="button"
              className={classes}
              onClick={() => onDigitClick(digit)}
              aria-label={`Row ${r + 1}, column ${c + 1}: ${digit}${
                isGiven ? ", given clue" : ", dug cell"
              }`}
            >
              {digit}
            </button>
          );
        }),
      )}
    </div>
  );
}

function App() {
  const [variantId, setVariantId] = useState<VariantId>("234");
  const [diggingMethod, setDiggingMethod] = useState<DiggingMethod>("single");
  const [boards, setBoards] = useState<Record<VariantId, SufukuPuzzle>>(
    makeInitialBoards,
  );
  const [generations, setGenerations] = useState<Record<VariantId, number>>(
    makeInitialGenerations,
  );
  const [highlight, setHighlight] = useState<HighlightFilter>("all");
  const [copied, setCopied] = useState<CopyTarget>(null);
  const [theme, setTheme] = useState<Theme>(() => resolveTheme());

  const variant = getVariant(variantId);
  const board = boards[variantId];
  const isValid = useMemo(
    () => validateSufuku(board.solution, variant),
    [board.solution, variant],
  );
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const regenerateBoard = useCallback(
    (id: VariantId, method: DiggingMethod, avoidSameSolution: boolean) => {
      setBoards((current) => {
        const previous = current[id];
        let next = generateSufukuPuzzle(id, method);
        for (
          let attempt = 0;
          attempt < 10 &&
          avoidSameSolution &&
          gridsEqual(next.solution, previous.solution);
          attempt += 1
        ) {
          next = generateSufukuPuzzle(id, method);
        }
        return {
          ...current,
          [id]: next,
        };
      });
      setGenerations((current) => ({
        ...current,
        [id]: current[id] + 1,
      }));
      setCopied(null);
    },
    [],
  );

  const handleVariantChange = useCallback(
    (next: VariantId) => {
      setVariantId(next);
      setHighlight("all");
      setCopied(null);
      if (boards[next].diggingMethod !== diggingMethod) {
        regenerateBoard(next, diggingMethod, false);
      }
    },
    [boards, diggingMethod, regenerateBoard],
  );

  const handleMethodChange = useCallback(
    (next: DiggingMethod) => {
      if (next === diggingMethod) return;
      setDiggingMethod(next);
      setCopied(null);
      regenerateBoard(variantId, next, false);
    },
    [diggingMethod, regenerateBoard, variantId],
  );

  const handleGenerate = useCallback(() => {
    regenerateBoard(variantId, diggingMethod, true);
  }, [diggingMethod, regenerateBoard, variantId]);

  const handleCopyPuzzle = useCallback(async () => {
    const ok = await copyText(formatPuzzleText(board.puzzle));
    setCopied(ok ? "puzzle" : null);
  }, [board.puzzle]);

  const handleCopySolution = useCallback(async () => {
    const ok = await copyText(formatGridText(board.solution));
    setCopied(ok ? "solution" : null);
  }, [board.solution]);

  const handleCellClick = useCallback((digit: Digit) => {
    const key = String(digit) as HighlightFilter;
    setHighlight((current) => (current === key ? "all" : key));
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      persistTheme(next);
      return next;
    });
  }, []);

  const highlightOptions: { value: HighlightFilter; label: string; count: number }[] =
    [
      { value: "all", label: "All", count: variant.size * variant.size },
      ...variant.digits.map((digit) => ({
        value: String(digit) as HighlightFilter,
        label: `${digit}s`,
        count: totalCount(variant, digit),
      })),
    ];

  return (
    <div className="page">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            {variant.digits.join(" ")}
          </span>
          <div>
            <p className="eyebrow">Puzzle and solution generator</p>
            <h1>Sufuku</h1>
          </div>
        </div>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={
            theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
        >
          {theme === "dark" ? "Light" : "Dark"}
        </button>
      </header>

      <div className="variant-select" aria-label="Sufuku variant">
        {VARIANT_GROUPS.map((group) => (
          <div key={group.size} className="variant-group">
            <p className="variant-group-label">{group.label}</p>
            <div className="variant-group-options" role="group" aria-label={`${group.label} variants`}>
              {group.ids.map((id) => {
                const option = VARIANTS[id];
                return (
                  <button
                    key={id}
                    type="button"
                    className={
                      variantId === id ? "variant is-active" : "variant"
                    }
                    aria-pressed={variantId === id}
                    onClick={() => handleVariantChange(id)}
                  >
                    {option.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="method-select" aria-label="Digging method">
        <p className="variant-group-label">Digging</p>
        <div className="variant-group-options" role="group" aria-label="Digging methods">
          {DIGGING_METHODS.map((method) => (
            <button
              key={method}
              type="button"
              className={
                diggingMethod === method ? "variant is-active" : "variant"
              }
              aria-pressed={diggingMethod === method}
              onClick={() => handleMethodChange(method)}
            >
              {DIGGING_METHOD_LABELS[method]}
            </button>
          ))}
        </div>
      </div>

      <p className="lede">{variant.description}</p>

      <section className="panel" aria-labelledby="grid-heading">
        <div className="panel-head">
          <div>
            <h2 id="grid-heading">Dug puzzle and solution</h2>
            <p className="panel-copy">
              Generate a unique {variant.size}×{variant.size} Sufuku{" "}
              {variant.name} puzzle and its completed grid.
            </p>
          </div>
          <div className="actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleGenerate}
            >
              Generate
            </button>
          </div>
        </div>

        <div className="toolbar">
          <div
            className="segmented"
            role="group"
            aria-label="Highlight digits"
          >
            {highlightOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={
                  highlight === option.value ? "segment is-active" : "segment"
                }
                aria-pressed={highlight === option.value}
                onClick={() => setHighlight(option.value)}
              >
                {option.label}
                <span className="count">{option.count}</span>
              </button>
            ))}
          </div>
          <p
            className={isValid ? "status is-valid" : "status is-invalid"}
            role="status"
            aria-live="polite"
          >
            {isValid
              ? `Unique ${variant.name} puzzle #${generations[variantId]}`
              : "Invalid grid"}
          </p>
        </div>

        <div className="boards">
          <article className="board" aria-labelledby="puzzle-heading">
            <div className="board-head">
              <div>
                <h3 id="puzzle-heading">Dug Puzzle</h3>
                <p className="board-meta">
                  {board.clues} clues · {board.dug} dug ·{" "}
                  {DIGGING_METHOD_LABELS[board.diggingMethod]}
                </p>
              </div>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={handleCopyPuzzle}
              >
                {copied === "puzzle" ? "Copied" : "Copy"}
              </button>
            </div>
            <PuzzleGrid
              variant={variant}
              puzzle={board.puzzle}
              highlight={highlight}
              onDigitClick={handleCellClick}
            />
          </article>

          <article className="board" aria-labelledby="solution-heading">
            <div className="board-head">
              <div>
                <h3 id="solution-heading">Completed Grid</h3>
                <p className="board-meta">Given clues stay bold</p>
              </div>
              <button
                type="button"
                className="btn btn-quiet"
                onClick={handleCopySolution}
              >
                {copied === "solution" ? "Copied" : "Copy"}
              </button>
            </div>
            <SolutionGrid
              variant={variant}
              solution={board.solution}
              puzzle={board.puzzle}
              highlight={highlight}
              onDigitClick={handleCellClick}
            />
          </article>
        </div>

        <ul className="legend" aria-label="Required digit counts">
          {variant.digits.map((digit) => (
            <li key={digit}>
              <span className={`swatch swatch-${digit}`}>{digit}</span>
              {countPhrase(digit, variant.counts[digit] ?? 0)} in every row,
              column, and region
            </li>
          ))}
        </ul>

        <p className="hint">
          Click Generate for a new unique puzzle, or click any filled digit to
          highlight every matching cell on both grids.
        </p>
      </section>
    </div>
  );
}

export default App;
