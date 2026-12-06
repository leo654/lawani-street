# Design system conventions

These conventions apply to the active Next.js application in `src/`.

## Token ownership

- `src/styles/design-tokens.css` owns foundational brand values and established `--ll-*` aliases.
- `src/styles/design-tokens-standard.css` owns semantic token mappings for color, type, spacing and motion.
- `src/styles/theme-system.css` owns light/dark theme values.
- `src/styles/motion-system.css` owns shared timing and easing; feature motion stays with its page or component.
- `src/styles/button-system.css` and `src/styles/button-unified.css` own shared button geometry and variants. Route files should select the shared variant rather than restate button dimensions.

Keep aliases in the foundation layer and map semantic tokens to them. Do not redefine a shared alias in a later stylesheet because that makes its meaning depend on which route loaded first.

## Stylesheet composition

Each file in `src/styles/entries/` is the import manifest for one route family. Preserve its import order: the later files intentionally refine the earlier shared base. Each entry must import a stylesheet only once.

`src/components/site/PageStylesheet.tsx` switches route styles during in-app navigation. Keep each entry's marker at the top so it can be identified and disabled correctly.

The large `lamalama-ui-site.css` and `lamalama-ui.css` files are compatibility baselines with accumulated cascade behavior. Avoid adding new feature-specific rules there. Put new rules in the existing focused files (`case-study-*`, `work-*`, `index-*`, button/menu systems, or motion files) and import each from the route entry that owns it.

When extracting legacy rules from a baseline, keep their original order in the entry and compare the affected routes at desktop and mobile widths. Do not change responsive breakpoints globally as part of an unrelated component edit.

## Component rules

- Use semantic design tokens for new styles; use established `--ll-*` aliases when touching older rules in the compatibility baseline.
- Keep hover, focus-visible, active and disabled states together with the component's base styles.
- Preserve visible keyboard focus and give controls a usable touch target.
- Every animation must respect `prefers-reduced-motion`.
- Avoid duplicate imports, repeated override blocks and new `!important` declarations unless an external inline style requires them.
