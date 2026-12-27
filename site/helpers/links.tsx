// Turns [[wikilinks]] written in a property ("[[Kor'ak'Zhal]]") into links on the page.

import { resolveRelative } from "@quartz-community/utils"
import type { FullSlug } from "@quartz-community/types"
import { fileNameOf, type Note } from "./notes"

/** Finds the note a [[wikilink]] target names, by file name or alias. */
export function findNote(target: string, allNotes: Note[]): Note | undefined {
  const wanted = target.split("#")[0].trim().toLowerCase()
  return allNotes.find((note) => {
    const aliases = (note.frontmatter?.aliases as string[] | undefined) ?? []
    return fileNameOf(note) === wanted || aliases.some((alias) => alias.toLowerCase() === wanted)
  })
}

/** Text with [[Target]] or [[Target|Label]] in it, with each link made clickable. */
export function textWithLinks(text: string, onPage: FullSlug, allNotes: Note[]) {
  const pieces = text.split(/(\[\[[^\]]+\]\])/g).filter(Boolean)
  return pieces.map((piece) => {
    const wikilink = piece.match(/^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]+))?\]\]$/)
    if (!wikilink) return piece

    const [, target, label] = wikilink
    const linkText = label?.trim() ?? target.trim()
    const note = findNote(target, allNotes)
    if (!note?.slug) return linkText
    return (
      <a class="internal" href={resolveRelative(onPage, note.slug)}>
        {linkText}
      </a>
    )
  })
}
