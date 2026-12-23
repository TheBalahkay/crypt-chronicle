import type { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { pathToRoot, resolveRelative, slugifyFilePath } from "@quartz-community/utils"
import type { FilePath, FullSlug } from "@quartz-community/types"
import type { QuartzPluginData } from "../../quartz/plugins/vfile"
import { Emblem, SparkMark } from "./Emblem"
import { isPlayerBuild } from "../players"
import {
  bodyFacts,
  categoryFor,
  firstImage,
  inlineHtml,
  readSource,
  sessionRefs,
  sessions,
  statusFor,
} from "./lib"

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined)
const isIndex = (slug?: string) => slug === "index"

/** Resolve a frontmatter image ("[[x.png]]", "_media/x.png" or "x.png") to a URL relative to the page. */
export function assetUrl(slug: FullSlug, raw: string): string {
  if (/^https?:\/\//.test(raw)) return raw
  let p = raw
    .replace(/^!?\[\[/, "")
    .replace(/(\|.*)?\]\]$/, "")
    .trim()
  if (!p.includes("/")) p = `_media/${p}`
  return `${pathToRoot(slug)}/${slugifyFilePath(p as FilePath)}`
}

/** Identifies this build of the site; pages compare it with the server's to spot a newer deploy. */
const BUILD_ID = (process.env.GITHUB_SHA ?? String(Date.now())).slice(0, 12)

/**
 * Player site: GitHub Pages lets browsers reuse a page for 10 minutes, so a page opened from
 * the cache (or a tab left open) can be older than the last deploy. This script is bundled
 * into prescript-<hash>.js, and BUILD_ID changes that hash on every build, so the prescript
 * file a page names identifies its build. On load, and on later navigations at most once a
 * minute, re-fetch the current page from the server; if it names a different prescript (a
 * newer deploy, or the page is gone), reload once. Navigations themselves already revalidate
 * (fetchCanonical patch).
 */
const STALE_CHECK = `
    window.cryptBuild = "${BUILD_ID}";
    let cryptChecked = 0;
    const cryptPrescript = (html) => html?.match(/prescript-[0-9a-f]+\\.js/)?.[0];
    // this code runs inside prescript-<hash>.js, so the running script names this page's build
    const cryptMine = cryptPrescript(document.currentScript?.src);
    document.addEventListener("nav", async () => {
      if (Date.now() - cryptChecked < 60000) return;
      cryptChecked = Date.now();
      try {
        const mine = cryptMine;
        const res = await fetch(location.href.split("#")[0], { cache: "no-cache" });
        const live = cryptPrescript(await res.text());
        if (mine && live && live !== mine && sessionStorage.getItem("cryptReloadedFor") !== live) {
          sessionStorage.setItem("cryptReloadedFor", live);
          location.reload();
        }
      } catch {}
    });`

const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=IM+Fell+English+SC&family=IM+Fell+English:ital@0;1&family=Spectral:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap"

/** Extra Google fonts (light theme faces, Literata for dark body text); the config only takes one header/body pair. */
export const FontLoader = () => {
  const C: QuartzComponent = () => null
  C.beforeDOMLoaded = `
    ${isPlayerBuild ? 'document.documentElement.dataset.site = "players";' + STALE_CHECK : ""}
    // dark (the Silver Moon Tome) is the default until someone picks a theme with the toggle
    if (!localStorage.getItem("theme")) {
      localStorage.setItem("theme", "dark");
      document.documentElement.setAttribute("saved-theme", "dark");
    }
    // the mobile header turns into a frosted bar once the page scrolls under it
    const cryptScrolled = () =>
      document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 8);
    window.addEventListener("scroll", cryptScrolled, { passive: true });
    cryptScrolled();
    // inside a virtual tabletop (Owlbear Rodeo extension popover): hide "join the table" links
    if (window.self !== window.top) document.documentElement.dataset.framed = "true";
    if (!document.getElementById("crypt-fonts")) {
      const l = document.createElement("link");
      l.id = "crypt-fonts"; l.rel = "stylesheet"; l.href = ${JSON.stringify(FONT_HREF)};
      document.head.appendChild(l);
    }`
  return C
}

/** Eyebrow (category and status), title and epithet. Replaces the stock article title. */
export const ArticleHeading = () => {
  const C: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
    if (isIndex(fileData.slug)) return null
    const slug = fileData.slug!
    const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
    const cat = categoryFor(slug)
    const status = statusFor(slug, fm)
    const epithet = str(fm.epithet)
    const kind = (str(fm.type) ?? cat?.label ?? "").toLowerCase().replace(/[^a-z]+/g, "-")
    // handouts, events and items record when: `session: "S8"`, "S6, S7" or a range, "S2–S4"
    const received = str(fm.session)
      ?.split(/,|\band\b/)
      .flatMap((part) => {
        const [a, b] = (part.match(/\d+/g) ?? []).map(Number)
        if (a === undefined) return []
        if (b === undefined || b <= a || b - a > 20) return b === undefined ? [a] : [a, b]
        return Array.from({ length: b - a + 1 }, (_, i) => a + i)
      })
      .filter((n) => n > 0)
    const log = received?.length ? sessions(allFiles) : undefined
    return (
      <header class="crypt-heading" data-kind={kind}>
        {cat && (
          <div class="crypt-eyebrow">
            <span>{str(fm.type) ?? cat.label}</span>
            {status && (
              <span
                class={`crypt-status crypt-status-${status.toLowerCase().replace(/\s+/g, "-")}`}
              >
                {status}
              </span>
            )}
          </div>
        )}
        <h1 class="article-title">{fileData.frontmatter?.title}</h1>
        {epithet && <p class="crypt-epithet">{epithet}</p>}
        {received && received.length > 0 && (
          <div class="crypt-received">
            <span>{slug.startsWith("handouts/") ? "Received in" : "When"}</span>
            <div class="crypt-chips">
              {received.map((n) => {
                const s = log?.list.find((x) => x.n === n)
                return log && s ? (
                  <a
                    class="crypt-chip internal"
                    href={`${resolveRelative(slug, log.slug as FullSlug)}#${s.anchor}`}
                    data-no-popover="true"
                  >
                    Session {n}
                  </a>
                ) : (
                  <span class="crypt-chip">Session {n}</span>
                )
              })}
            </div>
          </div>
        )}
      </header>
    )
  }
  return C
}

/** Properties shown as info box rows, in this order. */
const INFOBOX_KEYS = [
  "race",
  "class",
  "region",
  "ruler",
  "leader",
  "population",
  "faction",
  "location",
  "home",
  "headquarters",
  "faith",
  "patron",
  "kin",
  "age",
]

/** Turn "[[Target|Label]]" in a property value into links to the matching notes. */
export function linkify(value: string, slug: FullSlug, allFiles: QuartzPluginData[]) {
  const parts = value.split(/(\[\[[^\]]+\]\])/g).filter(Boolean)
  return parts.map((part) => {
    const m = part.match(/^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]$/)
    if (!m) return part
    const target = m[1].trim().toLowerCase()
    const label = m[2]?.trim() ?? m[1].trim()
    const file = allFiles.find((f) => {
      const base = f.filePath?.split("/").pop()?.replace(/\.md$/, "").toLowerCase()
      const aliases = (f.frontmatter?.aliases as string[] | undefined) ?? []
      return base === target || aliases.some((a) => a.toLowerCase() === target)
    })
    return file?.slug ? (
      <a class="internal" href={resolveRelative(slug, file.slug)}>
        {label}
      </a>
    ) : (
      label
    )
  })
}

/** Wiki-style info box built from frontmatter, short body facts, session references and backlinks. */
export const Infobox = () => {
  const C: QuartzComponent = ({ fileData, allFiles, tree }: QuartzComponentProps) => {
    const slug = fileData.slug!
    const cat = categoryFor(slug)
    // generated folder listings have no source file; folder notes (Celestia/Celestia.md) do
    if (!cat?.infobox || !fileData.filePath) return null
    const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
    const source = readSource(fileData)

    let portrait: string | undefined
    const fmPortrait = str(fm.portrait) ?? str(fm.image)
    if (fmPortrait) portrait = assetUrl(slug, fmPortrait)
    else {
      const img = firstImage(tree)
      if (img) {
        portrait = img.properties!.src as string
        img.properties!["data-crypt-portrait"] = "true"
      }
    }

    const rows: [string, string][] = []
    const status = statusFor(slug, fm)
    if (status) rows.push(["Status", status])
    for (const key of INFOBOX_KEYS) {
      const raw = fm[key]
      const v = Array.isArray(raw) ? raw.filter((x) => str(x)).join(", ") : str(raw)
      if (v) rows.push([key[0].toUpperCase() + key.slice(1), v])
    }
    for (const [k, v] of bodyFacts(source)) {
      if (!rows.some(([rk]) => rk.toLowerCase() === k.toLowerCase())) rows.push([k, v])
    }
    const aliases = Array.isArray(fm.aliases) ? (fm.aliases as string[]).filter(Boolean) : []
    if (aliases.length) rows.push(["Also known as", aliases.join(", ")])

    const log = sessions(allFiles)
    // the PCs are in every session, so their chips would just list them all
    const refs = slug.startsWith("characters/players/")
      ? []
      : sessionRefs(source).filter((n) => !log || log.list.some((s) => s.n === n))
    const sessionHref = (n: number) => {
      const s = log?.list.find((x) => x.n === n)
      return log && s ? `${resolveRelative(slug, log.slug as FullSlug)}#${s.anchor}` : undefined
    }
    const backlinks = allFiles.filter(
      (f) => f.slug !== slug && f.links?.includes(slug as never),
    ).length
    const name = fileData.frontmatter?.title

    return (
      <aside class={`crypt-infobox crypt-cat-${cat.emblem}`}>
        <div class="crypt-infobox-portrait">
          {portrait ? (
            <img src={portrait} alt={`Portrait of ${name}`} />
          ) : (
            <Emblem name={cat.emblem} />
          )}
        </div>
        <div class="crypt-infobox-name">{name}</div>
        {rows.length > 0 && (
          <dl>
            {rows.map(([k, v]) => (
              <>
                <dt>{k}</dt>
                <dd
                  class={
                    k === "Status"
                      ? `crypt-status-${v.toLowerCase().replace(/\s+/g, "-")}`
                      : undefined
                  }
                >
                  {linkify(v, slug, allFiles)}
                </dd>
              </>
            ))}
          </dl>
        )}
        {refs.length > 0 && (
          <div class="crypt-infobox-sessions">
            <span class="crypt-infobox-label">
              {refs.length === 1 ? "Appears in" : `First seen · Session ${refs[0]}`}
            </span>
            <div class="crypt-chips">
              {refs.map((n) => {
                const href = sessionHref(n)
                return href ? (
                  <a class="crypt-chip internal" href={href} data-no-popover="true">
                    S{n}
                  </a>
                ) : (
                  <span class="crypt-chip">S{n}</span>
                )
              })}
            </div>
          </div>
        )}
        {str(fm.sheet) && (
          <a class="crypt-sheet-link external" href={str(fm.sheet)} target="_blank" rel="noopener">
            {/dndbeyond\.com/.test(str(fm.sheet)!) ? "D&D Beyond sheet ↗" : "Character sheet ↗"}
          </a>
        )}
        {backlinks > 0 && (
          <div class="crypt-infobox-foot">
            Linked from {backlinks} {backlinks === 1 ? "note" : "notes"}
          </div>
        )}
      </aside>
    )
  }
  return C
}

const ROMAN = [
  "",
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
  "XIII",
  "XIV",
  "XV",
  "XVI",
  "XVII",
  "XVIII",
  "XIX",
  "XX",
]
const roman = (n: number) => ROMAN[n] ?? String(n)

const SECTIONS: {
  title: string
  prefix: string
  blurb: string
  emblem: Parameters<typeof Emblem>[0]["name"]
}[] = [
  {
    title: "Characters",
    prefix: "characters/",
    blurb: "Riders, allies, villains, and the people the party has wronged.",
    emblem: "shield",
  },
  {
    title: "Lore",
    prefix: "lore/",
    blurb: "Gods, primordials, the fey courts, relics, and the Keeper dragons.",
    emblem: "crown",
  },
  {
    title: "Chronicle",
    prefix: "sessions/",
    blurb: "Every session: prep, raw recaps, and what actually happened.",
    emblem: "scroll",
  },
  {
    title: "The DM's Desk",
    prefix: "planning/",
    blurb: "Arcs, planned scenes, the idea pile, and one-shots to fold in.",
    emblem: "flame",
  },
]

const DESK = [
  { slug: "02-current-state", label: "Current State", note: "Read before prepping" },
  { slug: "01-campaign-bible", label: "Campaign Bible", note: "Canon wins" },
  {
    slug: "03-contradictions--and--open-questions",
    label: "Open Questions",
    note: "Decisions waiting",
  },
  { slug: "00-start-here", label: "Start Here", note: "How the vault works" },
]

/** Home page: latest session, map, section cards, session timeline and recently edited notes. */
export const Landing = () => {
  const C: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
    if (!isIndex(fileData.slug)) return null
    const slug = fileData.slug as FullSlug
    const fm = (fileData.frontmatter ?? {}) as Record<string, unknown>
    const log = sessions(allFiles)
    const latest = log?.list.at(-1)
    const hero = str(fm.hero)
    const href = (target: string) => resolveRelative(slug, target as FullSlug)
    const exists = (s: string) => allFiles.some((f) => f.slug === s)
    const recent = allFiles
      .filter(
        (f) =>
          f.slug &&
          f.slug !== "index" &&
          !f.slug.endsWith("/index") &&
          !f.slug.startsWith("tags/") &&
          f.dates?.modified &&
          !f.frontmatter?.unlisted,
      )
      .sort((a, b) => b.dates!.modified.getTime() - a.dates!.modified.getTime())
      .slice(0, 6)

    return (
      <div class="crypt-landing">
        <section class="crypt-hero">
          <div class="crypt-hero-text">
            <SparkMark class="crypt-hero-mark" />
            <p class="crypt-kicker">{str(fm.tagline) ?? "A Chronicle of the Last Riders"}</p>
            {latest ? (
              <>
                <p class="crypt-eyebrow">Previously, in Session {latest.n}</p>
                <h2 class="crypt-hero-title">{latest.title}</h2>
                <p
                  class="crypt-hero-summary"
                  dangerouslySetInnerHTML={{ __html: inlineHtml(latest.summary) }}
                />
                <div class="crypt-actions">
                  <a class="crypt-btn internal" href={`${href(log!.slug)}#${latest.anchor}`}>
                    Read the full recap
                  </a>
                  {exists("02-current-state") && (
                    <a class="crypt-btn crypt-btn-quiet internal" href={href("02-current-state")}>
                      Where things stand
                    </a>
                  )}
                </div>
              </>
            ) : (
              <h2 class="crypt-hero-title">{fileData.frontmatter?.title}</h2>
            )}
          </div>
          {hero && (
            <figure class="crypt-hero-figure">
              <img src={assetUrl(slug, hero)} alt={str(fm.heroCaption) ?? ""} />
              {str(fm.heroCaption) && <figcaption>{str(fm.heroCaption)}</figcaption>}
            </figure>
          )}
        </section>

        <section class="crypt-cards">
          {SECTIONS.map((s) => {
            const count = allFiles.filter(
              (f) => f.slug?.startsWith(s.prefix) && !f.slug.endsWith("/index"),
            ).length
            return (
              <a class="crypt-card internal" href={href(s.prefix)}>
                <Emblem name={s.emblem} class="crypt-card-emblem" />
                <span class="crypt-card-count">
                  {count} {count === 1 ? "entry" : "entries"}
                </span>
                <h3>{s.title}</h3>
                <p>{s.blurb}</p>
              </a>
            )
          })}
        </section>

        {log && log.list.length > 0 && (
          <section class="crypt-timeline-wrap">
            <h3 class="crypt-section-title">The road so far</h3>
            <ol class="crypt-timeline">
              {log.list.map((s) => (
                <li class={s === latest ? "is-now" : undefined}>
                  <a class="internal" href={`${href(log.slug)}#${s.anchor}`} data-no-popover="true">
                    <span class="crypt-tl-n">{roman(s.n)}</span>
                    <span class="crypt-tl-title">{s.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section class="crypt-split">
          <div>
            <h3 class="crypt-section-title">The DM's desk</h3>
            <ul class="crypt-desk">
              {DESK.filter((d) => exists(d.slug)).map((d) => (
                <li>
                  <a class="internal" href={href(d.slug)}>
                    {d.label}
                  </a>
                  <span>{d.note}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 class="crypt-section-title">Recently inked</h3>
            <ul class="crypt-desk">
              {recent.map((f) => (
                <li>
                  <a class="internal" href={href(f.slug!)}>
                    {f.frontmatter?.title}
                  </a>
                  <span>{categoryFor(f.slug!)?.label ?? "Note"}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    )
  }
  return C
}
