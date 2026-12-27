// The DM site's home page, top to bottom:
//
//   1. "Previously, in Session N": the latest Session Log entry, next to the map (`hero` in index.md)
//   2. Four section cards: Characters, Lore, Chronicle, The DM's Desk
//   3. "The road so far": every session as a timeline
//   4. "The DM's desk" links and "Recently inked" (the six notes edited last)
//
// The player site's home page is PlayerHomePage.tsx instead.
// Styles: quartz/styles/site/_dm-home-page.scss

import type { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { resolveRelative } from "@quartz-community/utils"
import type { FullSlug } from "@quartz-community/types"
import { Emblem, SparkMark } from "./Emblem"
import { categoryOf, type IconName } from "../helpers/categories"
import { markdownToHtml } from "../helpers/markdownText"
import { imageUrl, propertiesOf, textOf } from "../helpers/notes"
import { readSessionLog } from "../helpers/sessionLog"

/** The four cards under the latest session. Each counts the notes in its folder. */
const SECTION_CARDS: { title: string; folder: string; description: string; icon: IconName }[] = [
  {
    title: "Characters",
    folder: "characters/",
    description: "Riders, allies, villains, and the people the party has wronged.",
    icon: "shield",
  },
  {
    title: "Lore",
    folder: "lore/",
    description: "Gods, primordials, the fey courts, relics, and the Keeper dragons.",
    icon: "crown",
  },
  {
    title: "Chronicle",
    folder: "sessions/",
    description: "Every session: prep, raw recaps, and what actually happened.",
    icon: "scroll",
  },
  {
    title: "The DM's Desk",
    folder: "planning/",
    description: "Arcs, planned scenes, the idea pile, and one-shots to fold in.",
    icon: "flame",
  },
]

/** "The DM's desk" links: the vault's main notes, by page address. */
const DESK_LINKS = [
  { address: "02-current-state", title: "Current State", note: "Read before prepping" },
  { address: "01-campaign-bible", title: "Campaign Bible", note: "Canon wins" },
  {
    address: "03-contradictions--and--open-questions",
    title: "Open Questions",
    note: "Decisions waiting",
  },
  { address: "00-start-here", title: "Start Here", note: "How the vault works" },
]

const ROMAN_NUMERALS = [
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
const romanNumeral = (n: number) => ROMAN_NUMERALS[n] ?? String(n)

export const DmHomePage = () => {
  const HomePage: QuartzComponent = ({
    fileData: page,
    allFiles: allNotes,
  }: QuartzComponentProps) => {
    if (page.slug !== "index") return null

    const homeAddress = page.slug as FullSlug
    const settings = propertiesOf(page) // the properties in the vault's index.md
    const linkTo = (address: string) => resolveRelative(homeAddress, address as FullSlug)
    const noteExists = (address: string) => allNotes.some((note) => note.slug === address)

    const sessionLog = readSessionLog(allNotes)
    const latestSession = sessionLog?.sessions.at(-1)
    const linkToSession = (headingId: string) => `${linkTo(sessionLog!.address)}#${headingId}`

    const map = textOf(settings.hero)
    const mapCaption = textOf(settings.heroCaption)

    const recentlyEdited = allNotes
      .filter(
        (note) =>
          note.slug &&
          note.slug !== "index" &&
          !note.slug.endsWith("/index") && // folder listings
          !note.slug.startsWith("tags/") &&
          note.dates?.modified &&
          !note.frontmatter?.unlisted,
      )
      .sort((a, b) => b.dates!.modified.getTime() - a.dates!.modified.getTime())
      .slice(0, 6)

    return (
      <div class="crypt-landing">
        {/* 1. The latest session, and the map */}
        <section class="crypt-hero">
          <div class="crypt-hero-text">
            <SparkMark class="crypt-hero-mark" />
            <p class="crypt-kicker">
              {textOf(settings.tagline) ?? "A Chronicle of the Last Riders"}
            </p>
            {latestSession ? (
              <>
                <p class="crypt-eyebrow">Previously, in Session {latestSession.number}</p>
                <h2 class="crypt-hero-title">{latestSession.title}</h2>
                <p
                  class="crypt-hero-summary"
                  dangerouslySetInnerHTML={{ __html: markdownToHtml(latestSession.summary) }}
                />
                <div class="crypt-actions">
                  <a class="crypt-btn internal" href={linkToSession(latestSession.headingId)}>
                    Read the full recap
                  </a>
                  {noteExists("02-current-state") && (
                    <a class="crypt-btn crypt-btn-quiet internal" href={linkTo("02-current-state")}>
                      Where things stand
                    </a>
                  )}
                </div>
              </>
            ) : (
              <h2 class="crypt-hero-title">{page.frontmatter?.title}</h2>
            )}
          </div>
          {map && (
            <figure class="crypt-hero-figure">
              <img src={imageUrl(homeAddress, map)} alt={mapCaption ?? ""} />
              {mapCaption && <figcaption>{mapCaption}</figcaption>}
            </figure>
          )}
        </section>

        {/* 2. Section cards */}
        <section class="crypt-cards">
          {SECTION_CARDS.map((card) => {
            const noteCount = allNotes.filter(
              (note) => note.slug?.startsWith(card.folder) && !note.slug.endsWith("/index"),
            ).length
            return (
              <a class="crypt-card internal" href={linkTo(card.folder)}>
                <Emblem name={card.icon} class="crypt-card-emblem" />
                <span class="crypt-card-count">
                  {noteCount} {noteCount === 1 ? "entry" : "entries"}
                </span>
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </a>
            )
          })}
        </section>

        {/* 3. Timeline of every session */}
        {sessionLog && sessionLog.sessions.length > 0 && (
          <section class="crypt-timeline-wrap">
            <h3 class="crypt-section-title">The road so far</h3>
            <ol class="crypt-timeline">
              {sessionLog.sessions.map((session) => (
                <li class={session === latestSession ? "is-now" : undefined}>
                  <a
                    class="internal"
                    href={linkToSession(session.headingId)}
                    data-no-popover="true"
                  >
                    <span class="crypt-tl-n">{romanNumeral(session.number)}</span>
                    <span class="crypt-tl-title">{session.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* 4. The DM's desk, and recently edited notes */}
        <section class="crypt-split">
          <div>
            <h3 class="crypt-section-title">The DM's desk</h3>
            <ul class="crypt-desk">
              {DESK_LINKS.filter((link) => noteExists(link.address)).map((link) => (
                <li>
                  <a class="internal" href={linkTo(link.address)}>
                    {link.title}
                  </a>
                  <span>{link.note}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 class="crypt-section-title">Recently inked</h3>
            <ul class="crypt-desk">
              {recentlyEdited.map((note) => (
                <li>
                  <a class="internal" href={linkTo(note.slug!)}>
                    {note.frontmatter?.title}
                  </a>
                  <span>{categoryOf(note.slug!)?.label ?? "Note"}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    )
  }
  return HomePage
}
