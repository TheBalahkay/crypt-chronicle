// The player site's home page, top to bottom:
//
//   1. "The story so far": the opening paragraphs of the note with `type: Summary`
//      (Chronicle/The Story So Far.md), up to its first "##" heading
//   2. The board at the party's base (`base` in index.md), with notes pinned to it:
//      - the clipping: the newest note with `type: Recap` (Chronicle/)
//      - "Where we stand": `location` and `situation` from index.md
//      - the index card of loose threads: notes with `type: Thread` and `status: open`,
//        with red string running to the handouts listed in their `clues`
//      - handouts: the newest three, plus any a thread points to
//      - photos: characters with a `portrait`, the party first
//      - maps: places with a `portrait`, the party's base first
//      - "Did you know…": `didYouKnow` from index.md
//   3. Links to the story, recaps, places, people, handouts and open questions
//
// The DM site's home page is DmHomePage.tsx instead.
// Styles: quartz/styles/site/_player-home-page.scss

import type { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import { resolveRelative } from "@quartz-community/utils"
import type { FullSlug } from "@quartz-community/types"
import { textWithLinks } from "../helpers/links"
import { markdownToHtml, shorten } from "../helpers/markdownText"
import {
  fileNameOf,
  imageUrl,
  listOf,
  propertiesOf,
  readMarkdown,
  readPlayerText,
  textOf,
  typeOf,
  type Note,
} from "../helpers/notes"

const HANDOUTS_ALWAYS_SHOWN = 3
const MOST_HANDOUTS = 7
const MOST_PHOTOS = 4
const MOST_MAPS = 4

// Each pinned note is turned slightly, in this order, so the board looks hand-pinned.
const TILTS = ["-0.8deg", "0.9deg", "-1.3deg", "0.5deg", "1.4deg", "-0.4deg", "1deg"]

export const PlayerHomePage = () => {
  const HomePage: QuartzComponent = ({
    fileData: page,
    allFiles: allNotes,
  }: QuartzComponentProps) => {
    if (page.slug !== "index") return null

    const homeAddress = page.slug as FullSlug
    const settings = propertiesOf(page) // the properties in the vault's index.md
    const linkTo = (address: string) => resolveRelative(homeAddress, address as FullSlug)
    const folderHasNotes = (folder: string) =>
      allNotes.some((note) => note.slug?.startsWith(folder))

    let pinCount = 0
    const nextTilt = () =>
      ({ "--tilt": TILTS[pinCount++ % TILTS.length] }) as Record<string, string>

    const story = allNotes.find((note) => typeOf(note) === "summary")
    const storyOpening = story ? openingParagraphs(story) : []

    const latestRecap = allNotes
      .filter((note) => typeOf(note) === "recap")
      .sort((a, b) => latestSessionOf(b) - latestSessionOf(a))[0]

    const openThreads = allNotes.filter(
      (note) =>
        typeOf(note) === "thread" &&
        String(propertiesOf(note).status ?? "open").toLowerCase() !== "closed",
    )

    // The newest handouts, plus any handout an open thread points to, so every string has an end.
    const handoutsThreadsPointTo = new Set(
      openThreads.flatMap((thread) => notesNamed(listOf(propertiesOf(thread).clues), allNotes)),
    )
    const handouts = allNotes
      .filter((note) => typeOf(note) === "handout")
      .sort((a, b) => latestSessionOf(b) - latestSessionOf(a))
      .filter(
        (handout, i) => i < HANDOUTS_ALWAYS_SHOWN || handoutsThreadsPointTo.has(handout.slug!),
      )
      .slice(0, MOST_HANDOUTS)

    const isPlayerCharacter = (note: Note) => note.slug!.startsWith("characters/players/")
    const photos = allNotes
      .filter((note) => note.slug?.startsWith("characters/") && textOf(propertiesOf(note).portrait))
      .sort((a, b) => Number(isPlayerCharacter(b)) - Number(isPlayerCharacter(a)))
      .slice(0, MOST_PHOTOS)

    const baseName = (textOf(settings.base) ?? "").toLowerCase()
    const isBase = (note: Note) => String(note.frontmatter?.title).toLowerCase() === baseName
    const maps = allNotes
      .filter(
        (note) => note.slug?.startsWith("lore/places/") && textOf(propertiesOf(note).portrait),
      )
      .sort((a, b) => Number(isBase(b)) - Number(isBase(a)))
      .slice(0, MOST_MAPS)

    const homeMap = textOf(settings.hero)
    const homeMapCaption = textOf(settings.heroCaption)
    const didYouKnow = listOf(settings.didYouKnow)
    const owlbearRoom = textOf(settings.table)

    return (
      <>
        {/* 1. The story so far */}
        {story && storyOpening.length > 0 && (
          <section class="crypt-story">
            <p class="crypt-note-label">The story so far</p>
            <h1>{textOf(propertiesOf(story).headline) ?? story.frontmatter?.title}</h1>
            {storyOpening.map((paragraph) => (
              <p dangerouslySetInnerHTML={{ __html: markdownToHtml(paragraph) }} />
            ))}
            <a class="crypt-btn internal" href={linkTo(story.slug!)}>
              Read the whole story
            </a>
          </section>
        )}

        {/* 2. The board */}
        <div class="crypt-board">
          <header class="crypt-board-head">
            <h1>The Board at {textOf(settings.base) ?? "Camp"}</h1>
            <p>Everything the party knows</p>
            {/* <p class="crypt-board-promise">No spoilers: only what your characters know.</p> */}
            {owlbearRoom && (
              <a class="crypt-table-btn external" href={owlbearRoom} target="_blank" rel="noopener">
                Join the table on Owlbear Rodeo ↗
              </a>
            )}
          </header>

          <div class="crypt-board-pins">
            {/* the red string is drawn into this by the script at the bottom of this file */}
            <svg class="crypt-string" aria-hidden="true"></svg>

            {latestRecap && (
              <article
                class="crypt-note crypt-clipping"
                style={nextTilt()}
                data-pin={latestRecap.slug}
              >
                <span class="crypt-note-label">
                  Previously, in Session {latestSessionOf(latestRecap)}
                </span>
                <h2>
                  {textOf(propertiesOf(latestRecap).headline) ?? latestRecap.frontmatter?.title}
                </h2>
                <p
                  dangerouslySetInnerHTML={{ __html: markdownToHtml(excerpt(latestRecap, 420)) }}
                />
                <a class="crypt-note-go internal" href={linkTo(latestRecap.slug!)}>
                  Read the full recap ☞
                </a>
              </article>
            )}

            {(textOf(settings.location) || textOf(settings.situation)) && (
              <article class="crypt-note crypt-card-here" style={nextTilt()}>
                <span class="crypt-note-label">Where we stand</span>
                {textOf(settings.location) && <h3>{textOf(settings.location)}</h3>}
                {textOf(settings.situation) && (
                  <p>{textWithLinks(textOf(settings.situation)!, homeAddress, allNotes)}</p>
                )}
              </article>
            )}

            {openThreads.length > 0 && (
              <article class="crypt-note crypt-index-card" style={nextTilt()}>
                <span class="crypt-note-label">Loose threads</span>
                <h3>What we still don't know</h3>
                <ol>
                  {openThreads.map((thread) => {
                    const clues = notesNamed(listOf(propertiesOf(thread).clues), allNotes)
                    const hint = textOf(propertiesOf(thread).hint)
                    return (
                      <li data-pin={thread.slug} data-clues={clues.join(" ")}>
                        <a class="internal" href={linkTo(thread.slug!)}>
                          {thread.frontmatter?.title}
                        </a>
                        {hint && <small>{hint}</small>}
                        {clues.length > 0 && (
                          <span class="crypt-clues">
                            {clues.map((clueAddress) => (
                              <a class="crypt-clue internal" href={linkTo(clueAddress)}>
                                {
                                  allNotes.find((note) => note.slug === clueAddress)?.frontmatter
                                    ?.title
                                }
                              </a>
                            ))}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ol>
              </article>
            )}

            {handouts.map((handout) => {
              const picture = firstPictureIn(handout)
              const session = latestSessionOf(handout)
              return (
                <a
                  class="crypt-note crypt-handout internal"
                  href={linkTo(handout.slug!)}
                  style={nextTilt()}
                  data-pin={handout.slug}
                >
                  <span class="crypt-note-label">Handout{session ? ` · S${session}` : ""}</span>
                  <h3>{handout.frontmatter?.title}</h3>
                  {picture ? (
                    <img src={imageUrl(homeAddress, picture)} alt="" loading="lazy" />
                  ) : (
                    <p
                      class="crypt-handout-text"
                      dangerouslySetInnerHTML={{ __html: markdownToHtml(excerpt(handout, 180)) }}
                    />
                  )}
                </a>
              )
            })}

            {photos.map((person) => (
              <a
                class="crypt-note crypt-polaroid internal"
                href={linkTo(person.slug!)}
                style={nextTilt()}
                data-pin={person.slug}
              >
                <img
                  src={imageUrl(homeAddress, textOf(propertiesOf(person).portrait)!)}
                  alt=""
                  loading="lazy"
                />
                <b>{person.frontmatter?.title}</b>
                {textOf(propertiesOf(person).epithet) && (
                  <span>{textOf(propertiesOf(person).epithet)}</span>
                )}
              </a>
            ))}

            {maps.map((place) => (
              <a
                class="crypt-note crypt-pinned-map internal"
                href={linkTo(place.slug!)}
                style={nextTilt()}
                data-pin={place.slug}
              >
                <img
                  src={imageUrl(homeAddress, textOf(propertiesOf(place).portrait)!)}
                  alt=""
                  loading="lazy"
                />
                <span class="crypt-map-caption">
                  <b>{place.frontmatter?.title}</b>
                  {textOf(propertiesOf(place).epithet) && (
                    <span>{textOf(propertiesOf(place).epithet)}</span>
                  )}
                </span>
              </a>
            ))}

            {homeMap && maps.length === 0 && (
              <figure class="crypt-note crypt-pinned-map" style={nextTilt()}>
                <img
                  src={imageUrl(homeAddress, homeMap)}
                  alt={homeMapCaption ?? ""}
                  loading="lazy"
                />
                {homeMapCaption && <figcaption>{homeMapCaption}</figcaption>}
              </figure>
            )}

            {didYouKnow.length > 0 && (
              <article class="crypt-note crypt-overheard" style={nextTilt()}>
                <span class="crypt-note-label">Overheard at {textOf(settings.base) ?? "camp"}</span>
                <h3>Did you know…</h3>
                {didYouKnow.map((line) => (
                  <p>
                    … {textWithLinks(line.replace(/^(…|\.\.\.)\s*/, ""), homeAddress, allNotes)}
                  </p>
                ))}
              </article>
            )}
          </div>

          {/* 3. Links to the rest of the site */}
          <nav class="crypt-board-nav">
            {story && (
              <a class="internal" href={linkTo(story.slug!)}>
                The story so far
              </a>
            )}
            {folderHasNotes("chronicle/") && (
              <a class="internal" href={linkTo("chronicle/")}>
                Session recaps
              </a>
            )}
            {folderHasNotes("lore/places/") && (
              <a class="internal" href={linkTo("lore/places/")}>
                Places
              </a>
            )}
            {folderHasNotes("characters/") && (
              <a class="internal" href={linkTo("characters/")}>
                People you've met
              </a>
            )}
            {folderHasNotes("handouts/") && (
              <a class="internal" href={linkTo("handouts/")}>
                All handouts
              </a>
            )}
            {folderHasNotes("threads/") && (
              <a class="internal" href={linkTo("threads/")}>
                Open questions
              </a>
            )}
          </nav>
        </div>
      </>
    )
  }

  // Draws red string from each loose thread to its clues on the board, and lights a thread's
  // strings while you hover it. On phones the stylesheet hides the string (the notes stack).
  HomePage.afterDOMLoaded = `
    function drawRedString() {
      const board = document.querySelector(".crypt-board-pins");
      const stringLayer = board && board.querySelector("svg.crypt-string");
      if (!stringLayer || getComputedStyle(stringLayer).display === "none") return;
      const boardBox = board.getBoundingClientRect();
      const pinOf = (element) => {
        const note = element.closest(".crypt-note") || element;
        const box = note.getBoundingClientRect();
        return [box.left + box.width / 2 - boardBox.left, box.top - boardBox.top + 2];
      };
      const strings = [];
      board.querySelectorAll("[data-clues]").forEach((thread) => {
        const threadBox = thread.getBoundingClientRect();
        const [x1, y1] = [threadBox.left - boardBox.left + 6, threadBox.top + threadBox.height / 2 - boardBox.top];
        (thread.dataset.clues || "").split(" ").filter(Boolean).forEach((clueAddress) => {
          const clue = board.querySelector('.crypt-note[data-pin="' + CSS.escape(clueAddress) + '"]');
          if (!clue) return;
          const [x2, y2] = pinOf(clue);
          const sagX = (x1 + x2) / 2, sagY = Math.max(y1, y2) + 50;
          strings.push('<path data-from="' + thread.dataset.pin + '" data-to="' + clueAddress + '" d="M' + x1 + " " + y1 + " Q" + sagX + " " + sagY + " " + x2 + " " + y2 + '"/>');
        });
      });
      stringLayer.setAttribute("viewBox", "0 0 " + boardBox.width + " " + boardBox.height);
      stringLayer.innerHTML = strings.join("");
    }
    function lightStrings(thread, lit) {
      document.querySelectorAll('.crypt-string path[data-from="' + CSS.escape(thread.dataset.pin) + '"]').forEach((string) => {
        string.classList.toggle("is-lit", lit);
        const clue = document.querySelector('.crypt-note[data-pin="' + CSS.escape(string.dataset.to) + '"]');
        if (clue) clue.classList.toggle("is-lit", lit);
      });
    }
    document.addEventListener("nav", () => {
      if (!document.querySelector(".crypt-board-pins")) return;
      drawRedString();
      if (document.fonts) document.fonts.ready.then(drawRedString);
      window.addEventListener("resize", drawRedString);
      window.addCleanup(() => window.removeEventListener("resize", drawRedString));
      document.querySelectorAll(".crypt-board-pins [data-clues]").forEach((thread) => {
        const lightUp = () => lightStrings(thread, true), dim = () => lightStrings(thread, false);
        thread.addEventListener("mouseenter", lightUp);
        thread.addEventListener("mouseleave", dim);
        window.addCleanup(() => {
          thread.removeEventListener("mouseenter", lightUp);
          thread.removeEventListener("mouseleave", dim);
        });
      });
    });`
  return HomePage
}

/** The highest session number in a note's `session` property ("S6", "S2–S4" → 4), or 0. */
function latestSessionOf(note: Note): number {
  const numbers = (String(propertiesOf(note).session ?? "").match(/\d+/g) ?? []).map(Number)
  return Math.max(0, ...numbers)
}

/** The addresses of the notes named in a list of "[[Note]]" links, by file name. */
function notesNamed(links: string[], allNotes: Note[]): FullSlug[] {
  const addresses: FullSlug[] = []
  for (const link of links) {
    const target = link
      .replace(/^\[\[/, "")
      .replace(/(\|.*)?\]\]$/, "")
      .split("#")[0]
      .trim()
      .toLowerCase()
    const note = allNotes.find((candidate) => fileNameOf(candidate) === target)
    if (note?.slug) addresses.push(note.slug)
  }
  return addresses
}

/** A note's player-facing text on one line: no title, images or quote marks; bullets as "•". */
function excerpt(note: Note, maxLength: number): string {
  const text = readPlayerText(note)
    .split("\n")
    .filter((line) => !/^#\s/.test(line) && !/^\s*!\[\[/.test(line))
    .map((line) => line.replace(/^\s*>\s?/, "").replace(/^\s*[-*]\s+/, "• "))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
  return shorten(text, maxLength)
}

/** The opening paragraphs of a note: everything before its first "##" heading. */
function openingParagraphs(note: Note): string[] {
  return readPlayerText(note)
    .split(/^##\s/m)[0]
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph && !/^#\s/.test(paragraph) && !/^!\[\[/.test(paragraph))
}

/** The first picture embedded in a note (![[x.png]]), for a handout's thumbnail. */
function firstPictureIn(note: Note): string | undefined {
  const embed = readMarkdown(note).match(/!\[\[([^\]|]+\.(?:png|jpe?g|webp|gif))(?:\|[^\]]*)?\]\]/i)
  return embed?.[1]
}
