// Reading a note: its properties (frontmatter), its markdown, and the images it names.

import fs from "node:fs"
import path from "node:path"
import { pathToRoot, slugifyFilePath } from "@quartz-community/utils"
import type { FilePath, FullSlug } from "@quartz-community/types"
import type { QuartzPluginData } from "../../quartz/plugins/vfile"
import { isPlayerBuild, stripDmText } from "../players"

export type Note = QuartzPluginData
export type Properties = Record<string, unknown>

/** A note's properties (the frontmatter at the top of the file). */
export function propertiesOf(note: Note): Properties {
  return (note.frontmatter ?? {}) as Properties
}

/** A property's text, or undefined when it's missing, empty or not text. */
export function textOf(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined
}

/** A property that can be one value or a list (`clues:`), always as a list of texts. */
export function listOf(value: unknown): string[] {
  const values = Array.isArray(value) ? value : typeof value === "string" ? [value] : []
  return values.filter((item): item is string => typeof item === "string" && item.trim() !== "")
}

/** The `type` property in lower case ("recap", "thread", "handout"…). */
export function typeOf(note: Note): string {
  return String(propertiesOf(note).type ?? "").toLowerCase()
}

/** The note's file name without ".md", in lower case: what a [[wikilink]] points at. */
export function fileNameOf(note: Note): string | undefined {
  return note.filePath?.split("/").pop()?.replace(/\.md$/, "").toLowerCase()
}

/**
 * The note's markdown, read from the vault. On the player site the DM-only text is removed
 * first, exactly as it is on the page, so nothing built from this can leak it.
 */
export function readMarkdown(note: Note): string {
  if (!note.filePath) return ""
  try {
    const markdown = fs.readFileSync(path.resolve(note.filePath), "utf8")
    return isPlayerBuild ? stripDmText(markdown) : markdown
  } catch {
    return ""
  }
}

/** The note's markdown without its properties block, as players would see it. */
export function readPlayerText(note: Note): string {
  return stripDmText(readMarkdown(note).replace(/^---\n[\s\S]*?\n---\n/, ""))
}

/**
 * The address of an image named in a property ("[[x.png]]", "_media/x.png" or "x.png"),
 * relative to the page it's shown on.
 */
export function imageUrl(onPage: FullSlug, imageProperty: string): string {
  if (/^https?:\/\//.test(imageProperty)) return imageProperty
  let imagePath = imageProperty
    .replace(/^!?\[\[/, "")
    .replace(/(\|.*)?\]\]$/, "")
    .trim()
  if (!imagePath.includes("/")) imagePath = `_media/${imagePath}`
  return `${pathToRoot(onPage)}/${slugifyFilePath(imagePath as FilePath)}`
}
