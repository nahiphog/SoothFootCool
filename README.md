# Sufuku

A standalone generator for unique Sufuku puzzles and completed grids in nine variants.

## 4×4

- **13** — 2×2 regions. Each row, column, and outlined region contains exactly one 1 and three 3s.

## 6×6

Each 6×6 variant uses six 2×3 outlined regions.

- **123** — one 1, two 2s, and three 3s
- **24** — two 2s and four 4s
- **15** — one 1 and five 5s

## 9×9

Each 9×9 variant uses nine 3×3 outlined regions.

- **234** — two 2s, three 3s, and four 4s
- **135** — one 1, three 3s, and five 5s
- **45** — four 4s and five 5s
- **36** — three 3s and six 6s
- **126** — one 1, two 2s, and six 6s

## Scripts

```bash
npm install
npm run dev
npm test
npm run build
```

The production build is published to GitHub Pages at [https://nahiphog.github.io/SoothFootCool/](https://nahiphog.github.io/SoothFootCool/) on every push to `main`.

Choose a variant and a digging method, then use `Generate` for a fresh completed grid and a unique-solution dug puzzle. Digging can remove single cells or symmetric pairs: 180° double, main diagonal, anti-diagonal, horizontal mirror, or vertical mirror. The dug puzzle and completed grid appear side by side. Digit filters and cell clicks highlight matching values on both grids. `Copy` writes the dug puzzle with `.` for blanks, or the completed grid as plain text.
