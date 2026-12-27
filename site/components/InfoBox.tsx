// The info box on character, place and lore pages, like a Wikipedia infobox:
//
//   ┌──────────────┐
//   │   portrait   │  ← the `portrait` property, or the note's first image, or an icon
//   │ Celestia     │  ← name
//   │ Race   Fairy │  ← rows: status, the properties in INFO_BOX_ROWS, short "- **Faith:**" facts
//   │ S1 S2 S6 …   │  ← sessions the note mentions (not on player characters' pages)
//   │ Linked from 6│  ← how many notes link here
//   └──────────────┘
//
// On desktop it floats to the right of the text. On phones it sits above it.
// Styles: quartz/styles/site/_info-box.scss

import type { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import type { FullSlug } from "@quartz-community/types"
import { Emblem } from "./Emblem"
import { categoryOf, statusClass, statusOf } from "../helpers/categories"
import { textWithLinks } from "../helpers/links"
import { markdownToText } from "../helpers/markdownText"
import { imageUrl, propertiesOf, readMarkdown, textOf, type Properties } from "../helpers/notes"
import { readSessionLog, sessionLink, sessionsMentionedIn } from "../helpers/sessionLog"

/** Properties shown as rows, in this order. Add a property name here to show it. */
const INFO_BOX_ROWS = [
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

/** Short facts written in a note's text, like "- **Faith:** Bahamut.", that also become rows. */
const FACTS_FROM_TEXT = [
  "Faith",
  "Age",
  "Race",
  "Species",
  "Class",
  "Faction",
  "Location",
  "Home",
  "Patron",
  "Alignment",
  "Title",
]

type Row = { label: string; value: string }

export const InfoBox = () => {
  const Box: QuartzComponent = ({
    fileData: page,
    allFiles: allNotes,
    tree: pageContent,
  }: QuartzComponentProps) => {
    const pageAddress = page.slug as FullSlug
    const category = categoryOf(pageAddress)
    // Folder listings Quartz generates have no file of their own, so no info box.
    if (!category?.hasInfoBox || !page.filePath) return null

    const properties = propertiesOf(page)
    const markdown = readMarkdown(page)
    const name = page.frontmatter?.title
    const portraitUrl = findPortrait(properties, pageAddress, pageContent)
    const rows = buildRows(properties, pageAddress, markdown)

    // Player characters are in every session, so their chips would just list them all.
    const isPlayerCharacter = pageAddress.startsWith("characters/players/")
    const sessionLog = readSessionLog(allNotes)
    const sessions = isPlayerCharacter
      ? []
      : sessionsMentionedIn(markdown).filter(
          (sessionNumber) => !sessionLog || sessionLink(sessionLog, sessionNumber, pageAddress),
        )

    const characterSheet = textOf(properties.sheet)
    const linkedFromCount = allNotes.filter(
      (note) => note.slug !== pageAddress && note.links?.includes(pageAddress as never),
    ).length

    return (
      <aside class={`crypt-infobox crypt-cat-${category.icon}`}>
        <div class="crypt-infobox-portrait">
          {portraitUrl ? (
            <img src={portraitUrl} alt={`Portrait of ${name}`} />
          ) : (
            <Emblem name={category.icon} />
          )}
        </div>

        <div class="crypt-infobox-name">{name}</div>

        {rows.length > 0 && (
          <dl>
            {rows.map((row) => (
              <>
                <dt>{row.label}</dt>
                <dd class={row.label === "Status" ? statusClass(row.value) : undefined}>
                  {textWithLinks(row.value, pageAddress, allNotes)}
                </dd>
              </>
            ))}
          </dl>
        )}

        {sessions.length > 0 && (
          <div class="crypt-infobox-sessions">
            <span class="crypt-infobox-label">
              {sessions.length === 1 ? "Appears in" : `First seen · Session ${sessions[0]}`}
            </span>
            <div class="crypt-chips">
              {sessions.map((sessionNumber) => {
                const link = sessionLink(sessionLog, sessionNumber, pageAddress)
                if (!link) return <span class="crypt-chip">S{sessionNumber}</span>
                return (
                  <a class="crypt-chip internal" href={link} data-no-popover="true">
                    S{sessionNumber}
                  </a>
                )
              })}
            </div>
          </div>
        )}

        {characterSheet && (
          <a class="crypt-sheet-link external" href={characterSheet} target="_blank" rel="noopener">
            {characterSheet.includes("dndbeyond.com") ? "D&D Beyond sheet ↗" : "Character sheet ↗"}
          </a>
        )}

        {linkedFromCount > 0 && (
          <div class="crypt-infobox-foot">
            Linked from {linkedFromCount} {linkedFromCount === 1 ? "note" : "notes"}
          </div>
        )}
      </aside>
    )
  }
  return Box
}

/**
 * The portrait: the `portrait` (or `image`) property, or else the first image in the note.
 * A borrowed first image is marked so the stylesheet hides it in the text below, where it
 * would otherwise show twice.
 */
function findPortrait(
  properties: Properties,
  pageAddress: FullSlug,
  pageContent: unknown,
): string | undefined {
  const portraitProperty = textOf(properties.portrait) ?? textOf(properties.image)
  if (portraitProperty) return imageUrl(pageAddress, portraitProperty)

  const firstImage = findFirstImage(pageContent)
  if (!firstImage) return undefined
  firstImage.properties!["data-crypt-portrait"] = "true"
  return firstImage.properties!.src as string
}

/** The rows of the info box: status, then properties, then facts from the text, then aliases. */
function buildRows(properties: Properties, pageAddress: string, markdown: string): Row[] {
  const rows: Row[] = []

  const status = statusOf(pageAddress, properties)
  if (status) rows.push({ label: "Status", value: status })

  for (const propertyName of INFO_BOX_ROWS) {
    const value = properties[propertyName]
    const text = Array.isArray(value)
      ? value.filter((item) => textOf(item)).join(", ")
      : textOf(value)
    if (text) rows.push({ label: capitalize(propertyName), value: text })
  }

  for (const fact of factsFromText(markdown)) {
    const alreadyShown = rows.some((row) => row.label.toLowerCase() === fact.label.toLowerCase())
    if (!alreadyShown) rows.push(fact)
  }

  const aliases = Array.isArray(properties.aliases)
    ? (properties.aliases as string[]).filter(Boolean)
    : []
  if (aliases.length > 0) rows.push({ label: "Also known as", value: aliases.join(", ") })

  return rows
}

/** Bullets like "- **Faith:** Bahamut." whose label is in FACTS_FROM_TEXT and whose value is short. */
function factsFromText(markdown: string): Row[] {
  const facts: Row[] = []
  const factBullet = /^\s*[-*]\s+\*\*([A-Za-z ]+?):?\*\*:?\s*(.+)$/gm
  for (const [, label, rest] of markdown.matchAll(factBullet)) {
    const factLabel = label.trim()
    if (!FACTS_FROM_TEXT.includes(factLabel)) continue
    // keep only the first sentence, without its full stop
    const value = markdownToText(rest)
      .replace(/\.$/, "")
      .split(/(?<=\.)\s/)[0]
      .replace(/\.$/, "")
    if (value.length > 0 && value.length <= 48) facts.push({ label: factLabel, value })
  }
  return facts
}

const capitalize = (word: string) => word[0].toUpperCase() + word.slice(1)

type HtmlNode = {
  type: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HtmlNode[]
}

/** The first <img> in the page's content, in reading order. */
function findFirstImage(pageContent: unknown): HtmlNode | undefined {
  const toVisit: HtmlNode[] = [pageContent as HtmlNode]
  while (toVisit.length > 0) {
    const node = toVisit.shift()!
    const isImage =
      node.type === "element" && node.tagName === "img" && typeof node.properties?.src === "string"
    if (isImage) return node
    if (node.children) toVisit.unshift(...node.children)
  }
  return undefined
}
