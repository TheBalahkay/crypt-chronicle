import type { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import type { QuartzPluginData } from "../../quartz/plugins/vfile"
import { resolveRelative } from "@quartz-community/utils"
import type { FullSlug } from "@quartz-community/types"
import { assetUrl, linkify } from "./index"
import { inlineHtml, readSource } from "./lib"
import { stripDmText } from "../players"

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined)
const fmOf = (f: QuartzPluginData) => (f.frontmatter ?? {}) as Record<string, unknown>
const typeOf = (f: QuartzPluginData) => String(fmOf(f).type ?? "").toLowerCase()
const sessionNum = (f: QuartzPluginData) =>
  Math.max(0, ...(String(fmOf(f).session ?? "").match(/\d+/g) ?? []).map(Number))
const asList = (v: unknown) =>
  (Array.isArray(v) ? v : typeof v === "string" ? [v] : []).filter(
    (x): x is string => typeof x === "string" && x.trim() !== "",
  )

/** Player-facing body text of a note: no frontmatter, title, DM callouts, embeds or quote markers. */
function excerpt(f: QuartzPluginData, max = 260): string {
  const body = stripDmText(readSource(f).replace(/^---\n[\s\S]*?\n---\n/, ""))
  const text = body
    .split("\n")
    .filter((l) => !/^#\s/.test(l) && !/^\s*!\[\[/.test(l))
    .map((l) => l.replace(/^\s*>\s?/, "").replace(/^\s*[-*]\s+/, "• "))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text
}

function firstEmbed(f: QuartzPluginData): string | undefined {
  const m = readSource(f).match(/!\[\[([^\]|]+\.(?:png|jpe?g|webp|gif))(?:\|[^\]]*)?\]\]/i)
  return m?.[1]
}

/** Resolve "[[Target]]" strings to the slugs of notes on the site. */
function resolveTargets(values: string[], allFiles: QuartzPluginData[]): FullSlug[] {
  const slugs: FullSlug[] = []
  for (const v of values) {
    const target = v
      .replace(/^\[\[/, "")
      .replace(/(\|.*)?\]\]$/, "")
      .split("#")[0]
      .trim()
      .toLowerCase()
    const file = allFiles.find(
      (f) => f.filePath?.split("/").pop()?.replace(/\.md$/, "").toLowerCase() === target,
    )
    if (file?.slug) slugs.push(file.slug)
  }
  return slugs
}

const TILTS = ["-0.8deg", "0.9deg", "-1.3deg", "0.5deg", "1.4deg", "-0.4deg", "1deg"]

/**
 * The player home page: a pinboard at the party's current base, filled from the vault.
 * Clipping = latest `type: Recap` note; parchment = handouts; index card = `type: Thread`
 * notes, with red string to the notes listed in their `clues`; polaroids = characters with a
 * portrait; the rest comes from index.md properties.
 */
export const Board = () => {
  const C: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
    if (fileData.slug !== "index") return null
    const slug = fileData.slug as FullSlug
    const fm = fmOf(fileData)
    const href = (target: string) => resolveRelative(slug, target as FullSlug)
    const has = (prefix: string) => allFiles.some((f) => f.slug?.startsWith(prefix))
    let tilt = 0
    const nextTilt = () => ({ "--tilt": TILTS[tilt++ % TILTS.length] }) as Record<string, string>

    const recap = allFiles
      .filter((f) => typeOf(f) === "recap")
      .sort((a, b) => sessionNum(b) - sessionNum(a))[0]
    // the campaign summary (`type: Summary`): its opening paragraphs lead the home page
    const story = allFiles.find((f) => typeOf(f) === "summary")
    const storyParas = story
      ? stripDmText(readSource(story).replace(/^---\n[\s\S]*?\n---\n/, ""))
          .split(/^##\s/m)[0]
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter((p) => p && !/^#\s/.test(p) && !/^!\[\[/.test(p))
      : []
    const threads = allFiles.filter(
      (f) => typeOf(f) === "thread" && String(fmOf(f).status ?? "open").toLowerCase() !== "closed",
    )
    // the newest handouts, plus any handout an open thread points to, so every string has an end
    const clueSlugs = new Set(
      threads.flatMap((t) => resolveTargets(asList(fmOf(t).clues), allFiles)),
    )
    const allHandouts = allFiles
      .filter((f) => typeOf(f) === "handout")
      .sort((a, b) => sessionNum(b) - sessionNum(a))
    const handouts = allHandouts.filter((f, i) => i < 3 || clueSlugs.has(f.slug!)).slice(0, 7)
    // the party first, then the people they've met who have a portrait
    const people = allFiles
      .filter((f) => f.slug?.startsWith("characters/") && str(fmOf(f).portrait))
      .sort(
        (a, b) =>
          Number(b.slug!.startsWith("characters/players/")) -
          Number(a.slug!.startsWith("characters/players/")),
      )
      .slice(0, 4)
    const dyk = asList(fm.didYouKnow)
    const hero = str(fm.hero)
    // place maps: published places with a portrait image, the party's current base first
    const base = (str(fm.base) ?? "").toLowerCase()
    const places = allFiles
      .filter((f) => f.slug?.startsWith("lore/places/") && str(fmOf(f).portrait))
      .sort(
        (a, b) =>
          Number(String(b.frontmatter?.title).toLowerCase() === base) -
          Number(String(a.frontmatter?.title).toLowerCase() === base),
      )
      .slice(0, 4)

    return (
      <>
      {story && storyParas.length > 0 && (
        <section class="crypt-story">
          <p class="crypt-note-label">The story so far</p>
          <h1>{str(fmOf(story).headline) ?? story.frontmatter?.title}</h1>
          {storyParas.map((p) => (
            <p dangerouslySetInnerHTML={{ __html: inlineHtml(p) }} />
          ))}
          <a class="crypt-btn internal" href={href(story.slug!)}>
            Read the whole story
          </a>
        </section>
      )}
      <div class="crypt-board">
        <header class="crypt-board-head">
          <h1>The Board at {str(fm.base) ?? "Camp"}</h1>
          <p>Everything the party knows, pinned where you can see it.</p>
          <p class="crypt-board-promise">No spoilers: only what your characters know.</p>
          {str(fm.table) && (
            <a class="crypt-table-btn external" href={str(fm.table)} target="_blank" rel="noopener">
              Join the table on Owlbear Rodeo ↗
            </a>
          )}
        </header>

        <div class="crypt-board-pins">
          <svg class="crypt-string" aria-hidden="true"></svg>

          {recap && (
            <article class="crypt-note crypt-clipping" style={nextTilt()} data-pin={recap.slug}>
              <span class="crypt-note-label">Previously, in Session {sessionNum(recap)}</span>
              <h2>{str(fmOf(recap).headline) ?? recap.frontmatter?.title}</h2>
              <p dangerouslySetInnerHTML={{ __html: inlineHtml(excerpt(recap, 420)) }} />
              <a class="crypt-note-go internal" href={href(recap.slug!)}>
                Read the full recap ☞
              </a>
            </article>
          )}

          {(str(fm.location) || str(fm.situation)) && (
            <article class="crypt-note crypt-card-here" style={nextTilt()}>
              <span class="crypt-note-label">Where we stand</span>
              {str(fm.location) && <h3>{str(fm.location)}</h3>}
              {str(fm.situation) && <p>{linkify(str(fm.situation)!, slug, allFiles)}</p>}
            </article>
          )}

          {threads.length > 0 && (
            <article class="crypt-note crypt-index-card" style={nextTilt()}>
              <span class="crypt-note-label">Loose threads</span>
              <h3>What we still don't know</h3>
              <ol>
                {threads.map((t) => {
                  const clues = resolveTargets(asList(fmOf(t).clues), allFiles)
                  return (
                    <li data-pin={t.slug} data-clues={clues.join(" ")}>
                      <a class="internal" href={href(t.slug!)}>
                        {t.frontmatter?.title}
                      </a>
                      {str(fmOf(t).hint) && <small>{str(fmOf(t).hint)}</small>}
                      {clues.length > 0 && (
                        <span class="crypt-clues">
                          {clues.map((c) => {
                            const file = allFiles.find((f) => f.slug === c)
                            return (
                              <a class="crypt-clue internal" href={href(c)}>
                                {file?.frontmatter?.title}
                              </a>
                            )
                          })}
                        </span>
                      )}
                    </li>
                  )
                })}
              </ol>
            </article>
          )}

          {handouts.map((h) => {
            const img = firstEmbed(h)
            return (
              <a
                class="crypt-note crypt-handout internal"
                href={href(h.slug!)}
                style={nextTilt()}
                data-pin={h.slug}
              >
                <span class="crypt-note-label">
                  Handout{sessionNum(h) ? ` · S${sessionNum(h)}` : ""}
                </span>
                <h3>{h.frontmatter?.title}</h3>
                {img ? (
                  <img src={assetUrl(slug, img)} alt="" loading="lazy" />
                ) : (
                  <p
                    class="crypt-handout-text"
                    dangerouslySetInnerHTML={{ __html: inlineHtml(excerpt(h, 180)) }}
                  />
                )}
              </a>
            )
          })}

          {people.map((p) => (
            <a
              class="crypt-note crypt-polaroid internal"
              href={href(p.slug!)}
              style={nextTilt()}
              data-pin={p.slug}
            >
              <img src={assetUrl(slug, str(fmOf(p).portrait)!)} alt="" loading="lazy" />
              <b>{p.frontmatter?.title}</b>
              {str(fmOf(p).epithet) && <span>{str(fmOf(p).epithet)}</span>}
            </a>
          ))}

          {places.map((pl) => (
            <a
              class="crypt-note crypt-pinned-map internal"
              href={href(pl.slug!)}
              style={nextTilt()}
              data-pin={pl.slug}
            >
              <img src={assetUrl(slug, str(fmOf(pl).portrait)!)} alt="" loading="lazy" />
              <span class="crypt-map-caption">
                <b>{pl.frontmatter?.title}</b>
                {str(fmOf(pl).epithet) && <span>{str(fmOf(pl).epithet)}</span>}
              </span>
            </a>
          ))}

          {hero && places.length === 0 && (
            <figure class="crypt-note crypt-pinned-map" style={nextTilt()}>
              <img src={assetUrl(slug, hero)} alt={str(fm.heroCaption) ?? ""} loading="lazy" />
              {str(fm.heroCaption) && <figcaption>{str(fm.heroCaption)}</figcaption>}
            </figure>
          )}

          {dyk.length > 0 && (
            <article class="crypt-note crypt-overheard" style={nextTilt()}>
              <span class="crypt-note-label">Overheard at {str(fm.base) ?? "camp"}</span>
              <h3>Did you know…</h3>
              {dyk.map((d) => (
                <p>… {linkify(d.replace(/^(…|\.\.\.)\s*/, ""), slug, allFiles)}</p>
              ))}
            </article>
          )}
        </div>

        <nav class="crypt-board-nav">
          {story && (
            <a class="internal" href={href(story.slug!)}>
              The story so far
            </a>
          )}
          {has("chronicle/") && (
            <a class="internal" href={href("chronicle/")}>
              Session recaps
            </a>
          )}
          {has("lore/places/") && (
            <a class="internal" href={href("lore/places/")}>
              Places
            </a>
          )}
          {has("characters/") && (
            <a class="internal" href={href("characters/")}>
              People you've met
            </a>
          )}
          {has("handouts/") && (
            <a class="internal" href={href("handouts/")}>
              All handouts
            </a>
          )}
          {has("threads/") && (
            <a class="internal" href={href("threads/")}>
              Open questions
            </a>
          )}
        </nav>
      </div>
      </>
    )
  }

  // Red string from each open question to its clues; hovering a question lights its strings.
  C.afterDOMLoaded = `
    function cryptDrawString() {
      const board = document.querySelector(".crypt-board-pins");
      const svg = board && board.querySelector("svg.crypt-string");
      if (!svg || getComputedStyle(svg).display === "none") return;
      const r = board.getBoundingClientRect();
      const pin = (el) => {
        const note = el.closest(".crypt-note") || el;
        const b = note.getBoundingClientRect();
        return [b.left + b.width / 2 - r.left, b.top - r.top + 2];
      };
      const paths = [];
      board.querySelectorAll("[data-clues]").forEach((q) => {
        const from = q.getBoundingClientRect();
        const start = [from.left - r.left + 6, from.top + from.height / 2 - r.top];
        (q.dataset.clues || "").split(" ").filter(Boolean).forEach((s) => {
          const t = board.querySelector('.crypt-note[data-pin="' + CSS.escape(s) + '"]');
          if (!t) return;
          const [x2, y2] = pin(t), [x1, y1] = start;
          const mx = (x1 + x2) / 2, my = Math.max(y1, y2) + 50;
          paths.push('<path data-from="' + q.dataset.pin + '" data-to="' + s + '" d="M' + x1 + " " + y1 + " Q" + mx + " " + my + " " + x2 + " " + y2 + '"/>');
        });
      });
      svg.setAttribute("viewBox", "0 0 " + r.width + " " + r.height);
      svg.innerHTML = paths.join("");
    }
    function cryptLight(q, on) {
      document.querySelectorAll('.crypt-string path[data-from="' + CSS.escape(q.dataset.pin) + '"]').forEach((p) => {
        p.classList.toggle("is-lit", on);
        const t = document.querySelector('.crypt-note[data-pin="' + CSS.escape(p.dataset.to) + '"]');
        if (t) t.classList.toggle("is-lit", on);
      });
    }
    document.addEventListener("nav", () => {
      if (!document.querySelector(".crypt-board-pins")) return;
      cryptDrawString();
      if (document.fonts) document.fonts.ready.then(cryptDrawString);
      window.addEventListener("resize", cryptDrawString);
      window.addCleanup(() => window.removeEventListener("resize", cryptDrawString));
      document.querySelectorAll(".crypt-board-pins [data-clues]").forEach((q) => {
        const on = () => cryptLight(q, true), off = () => cryptLight(q, false);
        q.addEventListener("mouseenter", on);
        q.addEventListener("mouseleave", off);
        window.addCleanup(() => { q.removeEventListener("mouseenter", on); q.removeEventListener("mouseleave", off); });
      });
    });`
  return C
}
