import fs from "node:fs"
import path from "node:path"
import YAML from "yaml"
import type { Root } from "hast"
import type { VFile } from "vfile"
import { pathToRoot, slugifyFilePath } from "@quartz-community/utils"
import type { FilePath, FullSlug } from "@quartz-community/types"
import type {
  QuartzFilterPluginInstance,
  QuartzTransformerPluginInstance,
} from "../quartz/plugins/types"

/** Player build: set CRYPT_MODE=players (see the `players` npm scripts). */
export const isPlayerBuild = process.env.CRYPT_MODE === "players"

const truthy = (v: unknown) =>
  v === true || (typeof v === "string" && /^(true|yes)$/i.test(v.trim()))

/**
 * What players can see: notes marked `publish: true`, plus handouts marked `given: yes`.
 * Everything else (Planning, Resources, unrevealed NPCs, …) never reaches the player site.
 */
export const PlayerPublish: QuartzFilterPluginInstance = {
  name: "CryptPlayerPublish",
  shouldPublish(ctx, [, vfile]) {
    const fm = (vfile.data.frontmatter ?? {}) as Record<string, unknown>
    const publish = isPublishedForPlayers(fm)
    if (publish) warnSpoilers(ctx.argv.directory, vfile)
    return publish
  },
}

/** The rule above, for a note's properties: `publish: true`, or a handout with `given: yes`. */
export function isPublishedForPlayers(properties: Record<string, unknown>): boolean {
  const isHandout = String(properties.type ?? "").toLowerCase() === "handout"
  return truthy(properties.publish) || (isHandout && truthy(properties.given))
}

let spoilerWords: string[] | undefined

/** `spoilerWords` from the vault's index.md: names players shouldn't see yet. */
function loadSpoilerWords(contentDir: string): string[] {
  if (spoilerWords) return spoilerWords
  try {
    const src = fs.readFileSync(path.join(contentDir, "index.md"), "utf8")
    const fm = src.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ""
    const list = (YAML.parse(fm) ?? {}).spoilerWords
    spoilerWords = Array.isArray(list) ? list.filter((w) => typeof w === "string" && w.trim()) : []
  } catch {
    spoilerWords = []
  }
  return spoilerWords
}

/** Print a build warning when a published page mentions a spoiler word (DM text is already gone). */
function warnSpoilers(contentDir: string, vfile: VFile) {
  const fm = (vfile.data.frontmatter ?? {}) as Record<string, unknown>
  warnIfSpoilers(
    contentDir,
    `"${vfile.data.relativePath}"`,
    `${fm.title ?? ""} ${vfile.data.text ?? ""}`,
  )
}

/** Print a build warning when `text`, which players will see, mentions a spoiler word. */
export function warnIfSpoilers(contentDir: string, where: string, text: string) {
  const words = loadSpoilerWords(contentDir)
  const haystack = text.toLowerCase()
  const hits = words.filter((w) => haystack.includes(w.toLowerCase()))
  if (hits.length > 0) console.warn(`⚠ Spoiler check: ${where} mentions ${hits.join(", ")}`)
}

/** A heading that starts a DM-only section: "## DM", "## DM notes", "### Who she is (secret)". */
export const DM_HEADING = /^(?:dm\b.*|.*\((?:dm|secret)\))$/i
/** A line or bullet that starts with "DM:" (optionally bold): DM-only, with its sub-bullets. */
const DM_LINE = /^(\s*)(?:[-*+]\s+|\d+[.)]\s+)?(?:\*\*|__)?dm:/i
const indentOf = (line: string) => line.match(/^\s*/)![0].replace(/\t/g, "    ").length

/**
 * Removes DM-only text before the markdown is parsed, so it is absent from the HTML, the
 * search index and link previews (hiding it with CSS would still ship it):
 * - sections under a heading that starts with "DM" or ends in "(secret)"/"(DM)", up to the next
 *   heading of the same or a higher level
 * - lines and bullets that start with "DM:", with everything indented under them
 * - `> [!dm]` / `> [!secret]` callouts, including all their quoted lines
 * - `*Source: …*` bookkeeping lines
 * Obsidian `%% comments %%` are already stripped by obsidian-flavored-markdown.
 */
export function stripDmText(src: string): string {
  const out: string[] = []
  let inCallout = false
  let sectionLevel = 0 // > 0 while inside a DM heading section
  let lineIndent = -1 // >= 0 while skipping the children of a "DM:" line
  let inFence = false
  let inFrontmatter = src.startsWith("---\n")
  const lines = src.split("\n")
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (inFrontmatter) {
      out.push(line)
      if (i > 0 && line === "---") inFrontmatter = false
      continue
    }
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    const heading = inFence ? null : line.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)
    if (heading) {
      const level = heading[1].length
      if (sectionLevel && level <= sectionLevel) sectionLevel = 0
      if (!sectionLevel && DM_HEADING.test(heading[2])) sectionLevel = level
    }
    if (sectionLevel) continue
    if (lineIndent >= 0) {
      if (line.trim() !== "" && indentOf(line) > lineIndent) continue
      lineIndent = -1
    }
    if (!inFence) {
      const dmLine = line.match(DM_LINE)
      if (dmLine) {
        lineIndent = indentOf(line)
        continue
      }
    }
    if (/^\s*>\s*\[!(dm|secret)\]/i.test(line)) {
      inCallout = true
      continue
    }
    if (inCallout) {
      if (/^\s*>/.test(line)) continue
      inCallout = false
    }
    if (/^\s*\*Source:.*\*\s*$/.test(line)) continue
    out.push(line)
  }
  return out.join("\n")
}

const IMAGE_PROPERTIES = ["portrait", "image", "hero"]

/**
 * With `publishAssets: referenced`, only images used in a published page's body are copied.
 * Images set as properties (portraits, the home page map) aren't in the body, so mark them with
 * an invisible element the asset emitter picks up (it reads `data` attributes, and nothing loads).
 */
function referencePropertyImages() {
  return (tree: Root, file: VFile) => {
    const fm = (file.data.frontmatter ?? {}) as Record<string, unknown>
    const slug = file.data.slug as FullSlug | undefined
    if (!slug) return
    for (const key of IMAGE_PROPERTIES) {
      const raw = fm[key]
      if (typeof raw !== "string" || !raw.trim()) continue
      let p = raw
        .replace(/^!?\[\[/, "")
        .replace(/(\|.*)?\]\]$/, "")
        .trim()
      if (!p.includes("/")) p = `_media/${p}`
      tree.children.push({
        type: "element",
        tagName: "span",
        properties: { hidden: true, data: `${pathToRoot(slug)}/${slugifyFilePath(p as FilePath)}` },
        children: [],
      })
    }
  }
}

export const StripDm: QuartzTransformerPluginInstance = {
  name: "CryptStripDm",
  textTransform: (_ctx, src) => stripDmText(src),
  htmlPlugins: () => [referencePropertyImages],
}
