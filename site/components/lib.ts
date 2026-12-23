import fs from "node:fs"
import path from "node:path"
import type { QuartzPluginData } from "../../quartz/plugins/vfile"
import { isPlayerBuild, stripDmText } from "../players"

export type Category = {
  label: string
  emblem: Emblem
  infobox: boolean
}

export type Emblem =
  "shield" | "skull" | "crown" | "flame" | "leaf" | "gem" | "banner" | "scroll" | "egg" | "tower"

const CATEGORIES: [prefix: string, cat: Category][] = [
  ["characters/players/departed/", { label: "Departed Rider", emblem: "egg", infobox: true }],
  ["characters/players/", { label: "Rider of the Spark", emblem: "egg", infobox: true }],
  [
    "characters/villains/dwarven-forces/",
    { label: "Kor'ak'Zhal Forces", emblem: "tower", infobox: true },
  ],
  ["characters/villains/", { label: "Villain", emblem: "skull", infobox: true }],
  ["characters/npcs/", { label: "Character", emblem: "shield", infobox: true }],
  ["characters/", { label: "Character", emblem: "shield", infobox: true }],
  ["lore/gods/", { label: "Deity", emblem: "crown", infobox: true }],
  ["lore/primordials/", { label: "Primordial", emblem: "flame", infobox: true }],
  ["lore/fey/", { label: "The Fey", emblem: "leaf", infobox: true }],
  ["lore/items/", { label: "Artifact", emblem: "gem", infobox: true }],
  ["lore/organizations/", { label: "Faction", emblem: "banner", infobox: true }],
  ["lore/events/", { label: "Event", emblem: "scroll", infobox: true }],
  ["lore/places/", { label: "Place", emblem: "tower", infobox: true }],
  ["lore/", { label: "Lore", emblem: "scroll", infobox: true }],
  ["sessions/", { label: "Chronicle", emblem: "scroll", infobox: false }],
  ["handouts/", { label: "Handout", emblem: "scroll", infobox: false }],
  ["threads/", { label: "Open question", emblem: "scroll", infobox: false }],
  ["chronicle/", { label: "Chronicle", emblem: "scroll", infobox: false }],
  ["planning/", { label: "DM Planning", emblem: "scroll", infobox: false }],
  ["resources/", { label: "Resource", emblem: "scroll", infobox: false }],
]

export function categoryFor(slug: string): Category | undefined {
  return CATEGORIES.find(([prefix]) => slug.startsWith(prefix))?.[1]
}

export function statusFor(slug: string, fm: Record<string, unknown>): string | undefined {
  if (typeof fm.status === "string") return fm.status
  if (/deceased|\/dead\//.test(slug)) return "Deceased"
  if (slug.startsWith("characters/players/departed/")) return "Departed"
  if (slug.startsWith("characters/villains/alive/")) return "At large"
  return undefined
}

/** A note's markdown. On the player site, DM-only text is already removed (like on the page). */
export function readSource(file: QuartzPluginData): string {
  if (!file.filePath) return ""
  try {
    const src = fs.readFileSync(path.resolve(file.filePath), "utf8")
    return isPlayerBuild ? stripDmText(src) : src
  } catch {
    return ""
  }
}

/** Session numbers a note refers to, from "S6:" / "Session 6" style references. */
export function sessionRefs(source: string): number[] {
  const found = new Set<number>()
  for (const m of source.matchAll(/\b(?:S|Session\s+)(\d{1,2})\b/g)) {
    const n = Number(m[1])
    if (n > 0 && n < 100) found.add(n)
  }
  return [...found].sort((a, b) => a - b)
}

const FACT_KEYS = [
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

/** Short "- **Faith:** Bahamut." facts written as bullets in the note body. */
export function bodyFacts(source: string): [string, string][] {
  const facts: [string, string][] = []
  const re = /^\s*[-*]\s+\*\*([A-Za-z ]+?):?\*\*:?\s*(.+)$/gm
  for (const m of source.matchAll(re)) {
    const key = m[1].trim()
    if (!FACT_KEYS.includes(key)) continue
    const value = inlineText(m[2])
      .replace(/\.$/, "")
      .split(/(?<=\.)\s/)[0]
      .replace(/\.$/, "")
    if (value.length > 0 && value.length <= 48) facts.push([key, value])
  }
  return facts
}

export function inlineText(md: string): string {
  return md
    .replace(/!\[\[[^\]]*\]\]/g, "")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, (_, t: string) => t.split("#")[0])
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim()
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** Tiny markdown-to-HTML for one paragraph: bold, italics, wikilinks as plain text. */
export function inlineHtml(md: string): string {
  return escapeHtml(md)
    .replace(/!\[\[[^\]]*\]\]/g, "")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, (_, t: string) => t.split("#")[0])
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    .replace(/`([^`]+)`/g, "<code>$1</code>")
}

/** github-slugger compatible heading id. */
export function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-")
}

export type Session = { n: number; title: string; anchor: string; summary: string; party?: string }

/** Parse "### Session N: Title" entries out of Sessions/Session Log.md. */
export function sessions(
  allFiles: QuartzPluginData[],
): { slug: string; list: Session[] } | undefined {
  const log = allFiles.find((f) => f.slug === "sessions/session-log")
  if (!log) return undefined
  const src = readSource(log)
  const list: Session[] = []
  const blocks = src.split(/^### /m).slice(1)
  for (const block of blocks) {
    const [heading, ...rest] = block.split("\n")
    const m = heading.match(/^Session\s+(\d+):\s*(.+)$/)
    if (!m) continue
    const lines = rest.map((l) => l.trim()).filter(Boolean)
    const party = lines.find((l) => /^\*\*(New )?party:\*\*/i.test(l))
    const paras = lines.filter(
      (l) =>
        l !== party &&
        !/^(Prep|Raw|Prep and recap)\b.*:/i.test(l) &&
        !/^\*\(.*\)\*$/.test(l) &&
        l !== "---",
    )
    list.push({
      n: Number(m[1]),
      title: m[2].replace(/\s*\(.*\)\s*$/, ""),
      anchor: headingId(heading.trim()),
      summary: paras.join(" "),
      party: party?.replace(/^\*\*(New )?party:\*\*\s*/i, ""),
    })
  }
  return { slug: log.slug!, list: list.sort((a, b) => a.n - b.n) }
}

type HastNode = {
  type: string
  tagName?: string
  properties?: Record<string, unknown>
  children?: HastNode[]
}

/** First embedded image in a page's content tree. */
export function firstImage(tree: unknown): HastNode | undefined {
  const stack: HastNode[] = [tree as HastNode]
  while (stack.length) {
    const node = stack.shift()!
    if (
      node.type === "element" &&
      node.tagName === "img" &&
      typeof node.properties?.src === "string"
    )
      return node
    if (node.children) stack.unshift(...node.children)
  }
  return undefined
}
