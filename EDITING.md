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

Each part of the page has one component (the markup) and one stylesheet (the look), named after what you see:

| On the page | Markup | Styles (`quartz/styles/site/`) |
|---|---|---|
| Colors and fonts for both themes | | `_theme.scss` |
| Background, body text | | `_page.scss` |
| Left sidebar; the header bar on phones | | `_left-sidebar-and-mobile-header.scss` |
| Page heading (label, title, epithet, "When") | `site/components/PageHeading.tsx` | `_page-heading.scss` |
| Text: headings, lists, tables, links | | `_article-text.scss` |
| Callouts (`> [!dm]`, `> [!handout]`…) | | `_callouts.scss` |
| Info box (portrait, rows, session chips) | `site/components/InfoBox.tsx` | `_info-box.scss` |
| DM home page | `site/components/DmHomePage.tsx` | `_dm-home-page.scss` |
| Player home page (story so far, the board) | `site/components/PlayerHomePage.tsx` | `_player-home-page.scss` |
| Handout pages as parchment | | `_handouts.scss` |
| "Join the table", character sheet links | | `_table-and-sheet-links.scss` |
| Fonts, dark by default, stale-page reload | `site/components/SiteScripts.tsx` | |
| Folder → label and icon ("Villain", skull) | `site/helpers/categories.ts` | |
| The little icons | `site/components/Emblem.tsx` | |
| What players can see, and DM-text stripping | `site/players.ts` | |
| Interactive maps: pin links, secret layers off the player site | `site/maps.ts` | (the maps plugin's own styles) |
| Image sizes and format (WebP) on the live player site | `scripts/optimize-images.mjs` | |
| Which components appear, and where | `quartz.ts` | |
| Base colors and fonts Quartz uses everywhere | `quartz.config.yaml` → `theme` | |

`quartz/styles/custom.scss` lists the stylesheets in the order they load. Every component and stylesheet starts with a comment saying what it covers (the components and the info box also sketch their layout), so read the top of a file first.

`site/helpers/` holds the shared pieces: reading a note and its properties (`notes.ts`), the Session Log (`sessionLog.ts`), links in properties (`links.tsx`) and markdown to text (`markdownText.ts`).

### Words you'll see in the code

- **page**: the note being shown. **allNotes**: every note on the site.
- **properties**: a note's frontmatter (`race:`, `portrait:`, `publish:`).
- **page address**: the note's path on the site, like `characters/villains/malthus`. Quartz calls it a *slug*.
- **markdown**: the note's text as written in Obsidian.

## How the styles work

**Two themes.** Light is the "Cartographer's Journal" (parchment), dark is the "Silver Moon Tome" (night sky). Dark is the default. Rules for one theme start with:

```scss
:root[saved-theme="dark"] .something { … }
:root[saved-theme="light"] .something { … }
```

A rule without either applies to both.

**Theme tokens.** `_theme.scss` defines variables like `--crypt-accent` (link and highlight color) and `--crypt-card` (card background), once for light and once for dark. Change a token and every place that uses it changes. Quartz's own colors (`--light`, `--dark`, `--gray`, `--secondary`, …) come from `quartz.config.yaml`.

**Mobile.** Phone-only rules go inside:

```scss
@media all and ($mobile) { … }   // narrower than 800px
```

Put them *after* the desktop rules they change. When two rules are equally specific, the later one wins, and a media query doesn't make a rule more specific.

**Order matters.** Files load in the order listed in `custom.scss`, and within a file, later rules beat earlier ones. If your change does nothing, Inspect the element: Chrome strikes through the rules that lost.

**Finding the right selector.** In Chrome, right-click the thing you want to change → **Inspect**. The Elements panel shows its classes (our own all start with `crypt-`) and, on the right, the rules that style it. Those line numbers point into the built CSS file, not yours, so search `quartz/styles/site/` for the class name instead (`Cmd+Shift+F` in VS Code). You can edit values in Chrome to try them live, then copy the winner into the matching file.

## Recipes

### Worked example: the portrait on phones

On phones, the info box's portrait sits on top of the box, cropped wider than tall. To change that:

1. Right-click the portrait on your phone-width page → **Inspect**. The image is inside `<div class="crypt-infobox-portrait">`.
2. The table above says the info box is styled in `quartz/styles/site/_info-box.scss`. The comment at its top maps each class to what it is.
3. The phone layout is the block starting `// On phones:` at the end of `.crypt-infobox`:
   ```scss
   @media all and ($mobile) {
     float: none;              // don't float beside the text
     width: auto;              // full width
     margin: 0 0 1.5rem;

     & .crypt-infobox-portrait {
       aspect-ratio: 4 / 3;    // ← 1 makes it square again; 3 / 4 makes it tall
     }

     & .crypt-infobox-portrait img {
       object-position: center 20%;   // which part of the picture stays in view when cropped
     }
   }
   ```
4. Restart, then check a page with a portrait (Celestia) and one without (a place) at phone width, in both themes.

### Change the accent color

In `quartz/styles/site/_theme.scss`, change `--crypt-accent` (and `--crypt-accent-soft`, the same color with transparency) in the light block, the dark block, or both. Links, bullets, chips and drop caps follow.

### Change a font

Fonts load from Google Fonts. In `site/components/SiteScripts.tsx`, `GOOGLE_FONTS_URL` lists the families. Add yours there (copy the family part of the URL from fonts.google.com), then use it in `_theme.scss`, for example `--bodyFont: "Literata", Georgia, serif;` in the dark theme block.

### Make the info box show another property

In `site/components/InfoBox.tsx`, add the property name to `INFO_BOX_ROWS`, in the order you want it shown. Any note with that property in its frontmatter now gets a row:

```ts
const INFO_BOX_ROWS = [
  "race",
  "class",
  "rank",    // ← new: shows "Rank" for notes that set `rank:`
  …
]
```

Values like `"[[Kor'ak'Zhal]]"` become links automatically.

### Give a folder its own label and icon

In `site/helpers/categories.ts`, add a line to `CATEGORIES`. More specific folders go first, because the first match wins:

```ts
["lore/events/", { label: "Event", icon: "scroll", hasInfoBox: true }],
```

`label` is the small word above the title, `icon` is shown when there's no portrait (`shield`, `skull`, `crown`, `flame`, `leaf`, `gem`, `banner`, `scroll`, `egg`, `tower`), and `hasInfoBox: false` hides the info box for that folder.

### Change the player home page

`site/components/PlayerHomePage.tsx` builds it top to bottom. The comment at the top lists every piece and which note or property it comes from, and each piece is one block in the `return (…)`, marked with a `{/* … */}` comment. To reorder them, move the blocks. To change how many handouts, photos or maps it shows, change `MOST_HANDOUTS`, `MOST_PHOTOS` or `MOST_MAPS` near the top.

### Images: how they're shrunk

You can add images to the vault in any size or format. When the player site is published, `scripts/optimize-images.mjs` runs after the build and:
- shrinks images wider than 1,600px (2,400px for files with "map" in the name, so zooming stays sharp),
- converts them to WebP, which is usually 5–20 times smaller than PNG for paintings,
- points every page at the new files.

The originals in your vault are never changed. `npm run players` shows the originals (it skips this step so it can rebuild quickly); `npm run players:build` runs it, so you can see the result in `public-players/`. To change the limits or the quality, edit the three numbers at the top of the script.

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
- The components are [Preact](https://preactjs.com/) written as TSX: HTML-like markup inside TypeScript. Each component is a function that receives the current page and every note on the site, and returns markup. Quartz names those `fileData` and `allFiles`; our components rename them `page` and `allNotes` on the first line.
- `site/research-human-readable-code.md` explains why the code is laid out this way.
- `AGENTS.md` has the detailed technical notes kept for AI assistants. It's also a good map for you.
