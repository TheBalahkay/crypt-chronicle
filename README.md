# Dragon's Crypt

The wiki for the D&D campaign *Shadows of the Silver Egg*, built with [Quartz 5](https://quartz.jzhao.xyz/).

This repo holds only the site: theme, components and config. The campaign notes live in a separate, private Obsidian vault (`TheBalahkay/Dragons-crypt`), checked out next to this repo as `../Dragons-crypt`. No campaign content is stored here.

There are two builds of the same vault:

| Site | Who it's for | Where |
|---|---|---|
| **Player site** | The players. Only notes marked `publish: true` and handouts marked `given: yes`, with every DM section removed. The home page is the story so far plus a pinboard. | **https://thebalahkay.github.io/crypt-chronicle/** |
| **DM site** | You. Every note, with DM-only sections outlined. | Your Mac only: http://localhost:8080 |

## Running the sites

**Shortcuts:** add `source ~/repos/personal/crypt-chronicle/scripts/crypt.zsh` to `~/.zshrc` for `crypt-dm`, `crypt-players`, `crypt-push` (commit and push your notes), `crypt-site-push` and `crypt-status`. The file explains each one.

You need Node 22.22 or newer. The first time, install dependencies:

```sh
cd ~/repos/personal/crypt-chronicle
npm install
```

**The DM site:**

```sh
npm run dm
```

Open http://localhost:8080. It rebuilds as you edit notes in Obsidian; refresh the page to see changes. Stop it with `Ctrl+C`.

**A preview of the player site:**

```sh
npm run players
```

Open http://localhost:8090. The terminal prints a `⚠ Spoiler check` line for any published page that mentions a word from `spoilerWords` in the vault's `index.md`. Check it before you push.

You can run both at once in two terminals.

## Publishing

You don't deploy anything by hand. Push your notes:

```sh
cd ~/repos/personal/Dragons-crypt
git add -A && git commit -m "Session 10 notes"
git push
```

(Or just `crypt-push "Session 10 notes"` from anywhere. If plain `git push` signs in as your work account, see "Pushing as TheBalahkay" below.)

About two minutes later the player site is updated. Under the hood:

1. The vault's `.github/workflows/rebuild-wiki.yml` runs on every push and starts this repo's deploy workflow. It needs the `SITE_REBUILD_TOKEN` secret in the vault repo: a fine-grained token with access to `crypt-chronicle` only and **Actions: Read and write**.
2. `.github/workflows/deploy-players.yml` checks out the vault with a read-only deploy key (the `VAULT_DEPLOY_KEY` secret), builds the player site with `quartz.config.players.pages.yaml`, and publishes it to GitHub Pages.

Pushes to this repo (theme or component changes) redeploy too. To redeploy by hand, use **Actions → Deploy player site → Run workflow** on GitHub.

The DM site isn't hosted: a free GitHub Pages site is always public, even from a private repo.

## Changing the site

A step-by-step guide to changing colors, fonts, the info box and the home pages, with recipes: [`EDITING.md`](EDITING.md).

## Writing notes

How to shape notes, keep secrets out of the player site, and use the templates is in the vault: `Resources/Wiki Style Guide.md`.

## Where things live

| Path | What |
|---|---|
| `quartz.config.yaml` | DM site config: theme, fonts, plugins, ignore patterns |
| `quartz.config.players.yaml` | Player site config (extends the above) |
| `quartz.config.players.pages.yaml` | Player site on GitHub Pages (the public address) |
| `quartz.ts` | Wires the site components and the player-build filters into Quartz |
| `site/players.ts` | Player build: the `publish` filter, DM-text stripping, the spoiler check |
| `site/dmMarks.ts` | DM site: outlines DM-only sections |
| `site/components/` | One file per part of the page: `PageHeading`, `InfoBox`, `DmHomePage`, `PlayerHomePage`, `SiteScripts` |
| `site/helpers/` | Shared pieces: notes and properties, the Session Log, folder categories, links |
| `quartz/styles/site/` | The theme, one file per part of the page (loaded in order by `quartz/styles/custom.scss`): light "Cartographer's Journal", dark "Silver Moon Tome" (the default) |

Patches to Quartz's own code, to re-check after upgrading Quartz:
- `quartz/plugins/pageTypes/dispatcher.ts`: re-emits the home page on every rebuild.
- `quartz/plugins/builtins/links.ts`: on the player site, links to unpublished notes become plain text.
- `quartz/plugins/builtins/contentIndex.ts`: on the player site, the search index only lists links between published pages.
- `quartz/components/scripts/util.ts` and `quartz/components/renderPage.tsx`: pages and the search index are always rechecked with the server, never reused from the browser cache.

**Caching.** GitHub Pages tells browsers to reuse files for 10 minutes. The player site works around that: navigation always rechecks with the server, and a page opened from the cache checks whether a newer deploy exists and reloads itself if so.

More detail for AI assistants and future you: `AGENTS.md`.

## Pushing as TheBalahkay

Commits in `~/repos/personal/` already use your personal name and email (an `includeIf` in `~/.gitconfig`). Pushing is the catch: the SSH agent offers your work key first, so GitHub sees the work account. The permanent fix is one line in `~/.ssh/config`, under `Host github-personal`:

```
Host github-personal
  IdentityFile ~/.ssh/keys/balahkay
  IdentitiesOnly yes
  ...
```

Check it with `ssh -T github-personal`: it should say "Hi TheBalahkay!". After that, plain `git push` works in both repos, from the terminal or an editor. Until then, `crypt-push`, `crypt-site-push` and `bgit push` work around it.

## Upgrading Quartz

`upstream` is Quartz itself. Fetch and merge a release tag, then rebuild both sites and check the patches above:

```sh
git fetch upstream --tags
git merge v5.x.y
```

Built on [Quartz](https://github.com/jackyzha0/quartz) by jackyzha0 (MIT licence).
