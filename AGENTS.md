## Dragon's Crypt wiki (Quartz 5 site)

A Quartz v5.5.0 site that renders the Obsidian vault at `../Dragons-crypt` (the campaign "Shadows of the Silver Egg"; site title "Dragon's Crypt"). The vault is the only content source; never put campaign content in this repo. See `../Dragons-crypt/AGENTS.md` for vault conventions.

### Git
- `origin` is the **private** repo `TheBalahkay/crypt-chronicle` (`git@github-personal:TheBalahkay/crypt-chronicle.git`), branch `main`. `upstream` is Quartz itself (`jackyzha0/quartz`, branch `v5`).
- Commits use the personal identity from `~/repos/personal/.gitconfig` automatically (an `includeIf` in `~/.gitconfig`); never change git config. Push with `GIT_SSH_COMMAND="ssh -o IdentitiesOnly=yes -i ~/.ssh/keys/balahkay" git push origin main`. For `gh`, use `GH_TOKEN=$(gh auth token --user TheBalahkay)`, since the active gh account is a work account.
- GitHub Actions is **disabled** on the repo; the inherited `.github/workflows` are Quartz's own CI (v5 branch, tags) and don't apply.
- Quartz upgrades: `git fetch upstream` then merge a release tag, and re-apply the `dispatcher.ts` patch if it conflicts. Don't push tags.

### For the DM
- `EDITING.md` is the DM's own guide to changing the site (the edit-restart-check-push loop, where things live, recipes). Keep it current when you move or rename things it mentions.
- `scripts/crypt.zsh` holds the DM's terminal shortcuts (`crypt-push`, `crypt-site-push`, `crypt-dm`, `crypt-players`, `crypt-status`, `bgit`), loaded from `~/.zshrc`.

### Commands
- `npm run dm` (same as `npm run wiki`): build and serve at http://localhost:8080 with live reload (`-d ../Dragons-crypt`). Edits in the vault rebuild automatically. Changes to `quartz.ts`, `site/components/*` or `quartz.config.yaml` need a restart.
- `npm run wiki:build`: one-off build into `public/`.
- `npx tsc --noEmit`: type-checks `quartz.ts` and everything it imports (including `site/components`).

### Where things live
- `quartz.config.yaml`: site config. Theme colors and fonts, ignore patterns (`_archive`, `mcp`, `_templates`, `AGENTS.md`, `*.html`). `article-title`, `content-meta`, `og-image` and `cname` are disabled. Dates use frontmatter, then the filesystem (git dates are off; the vault repo is separate from this one).
- `quartz.ts`: inserts the site components into `beforeBody` around the plugin layout.
- `site/components/` (one component per file, re-exported from `index.ts`): `PageHeading` (label, status, title, epithet, "When" chips), `InfoBox` (properties + short body facts + `S6:` session mentions + backlink count), `DmHomePage` and `PlayerHomePage` (each renders only on the `index` page; `quartz.ts` picks one per build), `SiteScripts` (extra Google fonts, dark default, `data-scrolled`, `data-framed`, player-only stale-page reload), `Emblem` (icons).
- `site/helpers/`: `categories.ts` (folder → label/icon/info box, status), `notes.ts` (`propertiesOf`, `textOf`, `listOf`, `readMarkdown`, `readPlayerText`, `imageUrl`), `sessionLog.ts` (Session Log parser for `### Session N: Title`, `sessionLink`, `sessionsInProperty`), `links.tsx` (`textWithLinks` for wikilinks in properties), `markdownText.ts`.
- `quartz/styles/custom.scss` only `@use`s `quartz/styles/site/_*.scss` in order (one file per part of the page; order matters for the cascade). Light mode is the "Cartographer's Journal", dark mode the "Silver Moon Tome". Theme tokens are `--crypt-*` variables in `_theme.scss`. Callout types: `dm`/`secret`, `handout`/`letter`, `readaloud`, `quote`. Pages whose `type` is `Handout` (vault `Handouts/`) render their body as a parchment sheet in both themes, keyed off `.crypt-heading[data-kind]`. Article body width is capped at 70ch.
- `site/research-*.md`: research notes (hosting options; wiki-writing practice; human-readable code).
- The home page settings note is `../Dragons-crypt/index.md` (`tagline`, `hero`, `heroCaption`).

### Writing code here (the DM edits this too)
Rules from `site/research-human-readable-code.md`; follow them for every change:
- Write for Blake: he knows the campaign and edits TypeScript/SCSS occasionally. Name things after what's on the page (`portrait`, `properties`, `pageAddress`, `allNotes`), in full words. One-letter names only for a loop index.
- One component per file, named for what it draws, with a comment at the top sketching it and naming its stylesheet. The stylesheet in `quartz/styles/site/` has the matching name.
- Split long expressions into named steps. Comments say why (a workaround, a gotcha), not what the next line does. No speculative options or layers.
- SCSS: nest at most three levels; keep a part's phone rules in one `@media all and ($mobile)` block placed after the desktop rules it overrides (media queries add no specificity); keep theme overrides with their part.
- After a refactor, prove the output is unchanged: build both sites into temp folders before and after and compare every page (ignore `prescript-/postscript-/index-` hashes and `sitemap.xml` dates), and diff the compiled CSS rule by rule.
- Keep `EDITING.md` true in the same commit when files or names it mentions change.

### Gotchas
- Hover previews (`.popover`) stay in the DOM after they close, so `body:has(...)` selectors must exclude them (`:not(.popover *)`). The handout parchment rule does; before that, hovering a handout link turned the whole page into parchment.
- Component plugins in v5 are npm packages; don't edit `node_modules/@quartz-community/*`. Local components go in `site/components` and are wired in `quartz.ts`.
- Link restyling in `_article-text.scss` uses `:where(a.internal, a.external)` on purpose. Unlayered rules with higher specificity override card, chip and button padding.
- Headless Chrome screenshots for visual checks: `--force-dark-mode --blink-settings=preferredColorScheme=0` for dark. Chrome's minimum window width is about 500px, so test "mobile" at 600px.

### Player site (`npm run players`, http://localhost:8090)
- Same project, second config: `quartz.config.players.yaml` extends `quartz.config.yaml` (`publishAssets: referenced`). The npm script sets `CRYPT_MODE=players` and `QUARTZ_CONFIG_PATH`, outputs to `public-players/`. Port 8081 is taken by OrbStack on this machine, hence 8090 / wsPort 3010.
- `site/players.ts` (wired in `quartz.ts`, which the parse workers also load):
  - `PlayerPublish` filter: only `publish: true` notes, plus `type: Handout` notes with `given: yes`.
  - `StripDm` transformer (`stripDmText`): removes DM heading sections (heading text starts with `DM` or ends in `(secret)`/`(DM)`, up to the next heading of the same or higher level), `DM:` lines with their indented children, `> [!dm]`/`> [!secret]` callouts and `*Source: …*` lines before parsing (so they're absent from HTML, search and previews), and marks property images (`portrait`, `image`, `hero`) so `publishAssets: referenced` copies them.
- `readMarkdown` (`site/helpers/notes.ts`) also strips DM text in the player build, so infobox facts/session chips and board excerpts never read DM text.
- `PlayerPublish` prints `⚠ Spoiler check` warnings for published pages mentioning `spoilerWords` from the vault's `index.md`.
- DM site: `site/dmMarks.ts` (MarkDm) wraps DM heading sections in `.crypt-dm-section` and tags `DM:` lines `.crypt-dm-line`.
- `site/components/PlayerHomePage.tsx` replaces `DmHomePage` in the player build: clipping = newest `type: Recap` note (vault `Chronicle/`); index card = `type: Thread` notes (vault `Threads/`, `status`, `hint`, `clues` links) with red string to clue notes on the board; parchment = handouts (newest 3 plus any thread clue); polaroids = published characters with a `portrait`; header/location/situation/didYouKnow from `index.md`.
- Core patches (re-apply after a Quartz upgrade; all marked "Dragon's Crypt patch" except the first):
  - `quartz/plugins/pageTypes/dispatcher.ts` re-emits `index` on every partial rebuild, since both home pages aggregate all notes.
  - `quartz/plugins/builtins/links.ts` (`markUnpublishedLinks`): with `CRYPT_MODE=players`, a link to a filtered-out note becomes `<span class="crypt-unpublished">`, so unpublished addresses never ship. In watch mode, publishing that note later needs a server restart to restore the link.
  - `quartz/plugins/builtins/contentIndex.ts` (`buildContentIndex`): with `CRYPT_MODE=players`, `links` in `contentIndex.json` only lists published pages.
  - `quartz/components/scripts/util.ts` (`fetchCanonical`) and `quartz/components/renderPage.tsx` (the `contentIndex.json` fetch) use `cache: "no-cache"`, so SPA navigation, prefetch, popovers and search always revalidate (GitHub Pages sends `max-age=600`, and its headers can't be changed).
- Stale-page check (player build, `reloadIfOutOfDate` in `site/components/SiteScripts.tsx`): `BUILD_ID` changes the `prescript-<hash>.js` name on every build. On `nav` (at most once a minute) the page re-fetches itself with `no-cache` and reloads once if the server's copy names a different prescript. Tested against a server that caches like GitHub Pages: without it, a new tab after a deploy shows the old page.
- Player home page: a `crypt-story` section first (the opening paragraphs, before the first `##`, of the vault note with `type: Summary`, `Chronicle/The Story So Far.md`), then the board. Polaroids put PCs first.
- The info box skips session chips on `characters/players/` pages.
- Theme: `SiteScripts` sets dark as the default when nothing is in `localStorage.theme`, and sets `data-scrolled` on `<html>` for the mobile header (a full-width frosted bar at z-index 50 in `_left-sidebar-and-mobile-header.scss`).
- Visual checks: playwright-core with the installed Chrome works (`executablePath: /Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, `isMobile` at 390px); keep it outside this repo.

### Images
- `scripts/optimize-images.mjs <site folder>` runs after the player build (deploy workflow step "Shrink images", and `npm run players:build`): every `_media/*.png|jpg|webp` is resized (max 1600px wide, 2400px if the file name contains "map") and re-encoded as WebP q80 with `sharp` (a direct, exact-pinned dependency), the original is deleted, and `_media/<name>` references in `.html`/`.json`/`.xml` are rewritten, including `encodeURI` and `&#x27;`/`&#39;` forms (the maps plugin writes raw and %20-encoded paths). Kept as-is when WebP isn't smaller. Dec 2026: 24 MB → 3.6 MB.
- Not applied to `npm run players` / `npm run dm` (serve mode), so local previews show the original files.

### Interactive maps (TTRPG Tools - Maps)
- The vault's Obsidian plugin **TTRPG Tools - Maps** (id `zoom-map`) stores pins in `<image>.markers.json` (or inline, `storage: note`). The Quartz plugin `@quartz-community/obsidian-plugin-ttrpg-tools-maps` (an exact-pinned npm dependency, so `npm ci` installs it on CI; not in `quartz.lock.json`) turns each ```zoommap block into a `<div data-qz-ttrpg-map-data=… data-qz-ttrpg-map-cfg=…>` holding the **whole** marker file, and its emitter copies every base, overlay and sticker image.
- `site/maps.ts` (`MapPins`, pushed last in `quartz.ts`, so it runs after the plugin's transformer, order 55) rewrites both attributes and `file.data.ttrpgMaps`:
  - Both builds: a pin's `link` (`[[Note#Heading]]` or `Note`) becomes `resolvedHref` (relative URL). The plugin doesn't resolve links itself.
  - Player build: removes layers, draw layers, text layers and overlays whose name matches `DM_HEADING` (starts with "DM", ends in "(DM)"/"(secret)"), the pins and drawings on them, and their images from `resolvedImageUrls` (so the emitter doesn't copy them); drops links to unpublished notes (`isPublishedForPlayers`); runs the spoiler check on tooltips and layer/overlay names.
- Plugin bug (1.0.4): the map's `pointerdown` handler captures the pointer, so clicks never reach pin links. `letMapPinsBeClicked` in `SiteScripts.tsx` stops `pointerdown` on `.zm-marker-link` in the capture phase. Re-check after upgrading the plugin.
- Test with a scratch vault in /tmp (a note with a ```zoommap block, an image and a `.markers.json` with a secret layer), build both sites, and grep the page for the secret tooltips.

### Owlbear Rodeo / D&D Beyond
- Neither can be embedded in our pages (both send `X-Frame-Options: SAMEORIGIN`; D&D Beyond also restricts `frame-src`). So: index.md `table:` (Owlbear room URL) shows a "Join the table" button on the board, and a note's `sheet:` property shows a "D&D Beyond sheet" link in its infobox. Both open a new tab.
- The reverse works: `quartz/static/owlbear/manifest.json` makes the wiki an Owlbear Rodeo extension whose action popover loads the site root inside Owlbear. Needs the site hosted on HTTPS with `Access-Control-Allow-Origin: https://www.owlbear.rodeo` on the manifest (Cloudflare `_headers`). When framed, `SiteScripts` sets `data-framed="true"` on <html> and the table button hides.

### Not done yet (planned)
- Hosting on a Cloudflare Worker (`*.workers.dev`) behind Cloudflare Access email one-time PIN; per-player notes in a Worker + D1.
