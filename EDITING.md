# Editing the site yourself

This guide is for changing how the wiki **looks and works**: colors, fonts, layout, the info box, the home pages. To change what it **says**, edit your notes in the vault instead (see `Resources/Wiki Style Guide.md` there).

You don't need to know Quartz to make most changes. Each recipe below names the file and the lines to change.

## The loop

Every change follows the same five steps.

1. **Run the site** you're changing, in a terminal:
   ```sh
   crypt-players   # the player site, http://localhost:8090
   crypt-dm        # the DM site, http://localhost:8080
   ```
   (These shortcuts come from `scripts/crypt.zsh`; see [Setup](#setup). Without them: `cd ~/repos/personal/crypt-chronicle && npm run players`.)
2. **Edit a file** in this repo (VS Code, or any editor).
3. **Restart the site** to see it: press `Ctrl+C` in that terminal, then run the command again. Note edits reload by themselves; changes to this repo don't.
4. **Check it** in the browser on desktop *and* narrow. In Chrome, open DevTools (`Cmd+Option+I`) and click the phone icon to see the mobile layout. Check both themes with the moon/sun button.
5. **Publish** with `crypt-site-push "What you changed"`. GitHub rebuilds the player site in about two minutes.

If you break something, `git diff` shows what you changed and `git checkout -- <file>` throws a file's changes away.

## Where things live

| You want to change… | File |
|---|---|
| Colors, fonts, spacing, anything visual | `quartz/styles/custom.scss` |
| Base colors and fonts Quartz uses everywhere | `quartz.config.yaml` → `theme` |
| Page heading (eyebrow, title, epithet, "When") | `site/components/index.tsx` → `ArticleHeading` |
| Info box (portrait, rows, session chips) | `site/components/index.tsx` → `Infobox` |
| DM home page | `site/components/index.tsx` → `Landing` |
| Player home page (story so far + the board) | `site/components/Board.tsx` |
| Folder → label and icon ("Villain", skull) | `site/components/lib.ts` → `CATEGORIES` |
| The little icons | `site/components/Emblem.tsx` |
| What players can see, and DM-text stripping | `site/players.ts` |
| Which components appear, and where | `quartz.ts` |

`custom.scss` is split into labelled sections (`// Theme tokens`, `// Left sidebar`, `// Infobox`, `// Player home page`…). Search for the section name to jump to it.

## How the styles work

**Two themes.** Light is the "Cartographer's Journal" (parchment), dark is the "Silver Moon Tome" (night sky). Dark is the default. Rules for one theme start with:

```scss
:root[saved-theme="dark"] .something { … }
:root[saved-theme="light"] .something { … }
```

A rule without either applies to both.

**Theme tokens.** The first section of `custom.scss` defines variables like `--crypt-accent` (link and highlight color) and `--crypt-card` (card background), once for light and once for dark. Change a token and every place that uses it changes. Quartz's own colors (`--light`, `--dark`, `--gray`, `--secondary`, …) come from `quartz.config.yaml`.

**Mobile.** Phone-only rules go inside:

```scss
@media all and ($mobile) { … }   // narrower than 800px
```

**Finding the right selector.** In Chrome, right-click the thing you want to change → **Inspect**. The Elements panel shows its classes (our own all start with `crypt-`) and, on the right, which rules style it and from which line. You can edit values there to try them live, then copy the winner into `custom.scss`.

## Recipes

### Change the accent color

In `custom.scss`, under `// Theme tokens`, change `--crypt-accent` (and `--crypt-accent-soft`, the same color with transparency) in the light block, the dark block, or both. Links, bullets, chips and drop caps follow.

### Change a font

Fonts load from Google Fonts. In `site/components/index.tsx`, `FONT_HREF` lists the families. Add yours there (copy the family part of the URL from fonts.google.com), then use it in `custom.scss`, for example `--bodyFont: "Literata", Georgia, serif;` in the dark theme block.

### Make the info box show another property

In `site/components/index.tsx`, add the property name to `INFOBOX_KEYS`, in the order you want it shown. Any note with that property in its frontmatter now gets a row:

```ts
const INFOBOX_KEYS = [
  "race",
  "class",
  "rank",    // ← new: shows "Rank" for notes that set `rank:`
  …
]
```

Values like `"[[Kor'ak'Zhal]]"` become links automatically.

### Give a folder its own label and icon

In `site/components/lib.ts`, add a line to `CATEGORIES`. More specific folders go first, because the first match wins:

```ts
["lore/events/", { label: "Event", emblem: "scroll", infobox: true }],
```

`label` is the small word above the title, `emblem` is the icon when there's no portrait (`shield`, `skull`, `crown`, `flame`, `leaf`, `gem`, `banner`, `scroll`, `egg`, `tower`), and `infobox: false` hides the info box for that folder.

### Change the player home page

`site/components/Board.tsx` builds it top to bottom: the story-so-far section, then the board's header, the clipping, "Where we stand", loose threads, handouts, photos, maps and "Did you know". Each piece is one block in the `return (…)`. To reorder them, move the blocks. To change how many handouts or photos it shows, change the numbers in `.slice(0, 7)` and `.slice(0, 4)` near the top.

### Change text the site writes itself

Search the repo for the words, e.g. `rg "Read the whole story" site` in a terminal, or `Cmd+Shift+F` in VS Code. Most of it is in `site/components/`.

## Rules that protect the player site

- **Don't take DM stripping out of the player build.** `site/players.ts` removes DM sections before the page is built, so they never reach players' browsers. Hiding something with CSS still ships it to the browser.
- **Some Quartz files carry small fixes for this site**, marked `Dragon's Crypt patch` (search for it). If you upgrade Quartz, re-check them; the list is in the README.
- **Check the player build before you push:** `crypt-players`, then read the terminal for `⚠ Spoiler check` lines.

## When something goes wrong

| Problem | Fix |
|---|---|
| `Port 8090 is already in use` | The site is already running in another terminal. Use that one, or close it with `Ctrl+C` |
| My change doesn't show | Restart the site, then hard-refresh the browser (`Cmd+Shift+R`) |
| The terminal shows a red error after an edit | Usually a typo in the file you just changed: a missing `}`, `)` or quote. The error names the file and line |
| Type check before pushing | `npx tsc --noEmit`. No output means it's fine |
| The live site didn't update | GitHub → `crypt-chronicle` → **Actions**. A red run shows what failed; **Run workflow** redeploys by hand |

## Setup

Once, on this Mac:

1. Add this line to the end of `~/.zshrc`, then open a new terminal:
   ```sh
   source ~/repos/personal/crypt-chronicle/scripts/crypt.zsh
   ```
   That gives you `crypt-push`, `crypt-site-push`, `crypt-dm`, `crypt-players`, `crypt-status` and `bgit`. The file explains each one.
2. Run `npm install` in this folder (only needed again after a Quartz upgrade).

## Going further

- Quartz's own documentation: https://quartz.jzhao.xyz/ (the `docs/` folder in this repo is a local copy).
- The components are [Preact](https://preactjs.com/) written as TSX: HTML-like markup inside TypeScript. Each component is a function that receives the current page (`fileData`) and every page on the site (`allFiles`) and returns markup.
- `AGENTS.md` has the detailed technical notes kept for AI assistants. It's also a good map for you.
