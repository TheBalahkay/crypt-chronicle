// The vault's Session Log ("Sessions/Session Log.md"), read into a list of sessions, plus the
// helpers that turn "S6" or "Session 6" into a link to that session's entry.

import { resolveRelative } from "@quartz-community/utils"
import type { FullSlug } from "@quartz-community/types"
import { headingId } from "./markdownText"
import { readMarkdown, type Note } from "./notes"

export type Session = {
  number: number
  title: string
  /** The heading id of its entry in the Session Log, for links (#session-6-…). */
  headingId: string
  summary: string
  party?: string
}

export type SessionLog = { address: string; sessions: Session[] }

const SESSION_LOG_ADDRESS = "sessions/session-log"

/** Reads every "### Session N: Title" entry in the Session Log, in order. */
export function readSessionLog(allNotes: Note[]): SessionLog | undefined {
  const logNote = allNotes.find((note) => note.slug === SESSION_LOG_ADDRESS)
  if (!logNote) return undefined

  const sessions: Session[] = []
  const entries = readMarkdown(logNote).split(/^### /m).slice(1)
  for (const entry of entries) {
    const [heading, ...body] = entry.split("\n")
    const match = heading.match(/^Session\s+(\d+):\s*(.+)$/)
    if (!match) continue

    const lines = body.map((line) => line.trim()).filter(Boolean)
    const partyLine = lines.find((line) => /^\*\*(New )?party:\*\*/i.test(line))
    const summaryLines = lines.filter(
      (line) =>
        line !== partyLine &&
        !/^(Prep|Raw|Prep and recap)\b.*:/i.test(line) && // "Prep: `Session 01/`" pointers
        !/^\*\(.*\)\*$/.test(line) && // "*(Two drop-in players…)*" asides
        line !== "---",
    )
    sessions.push({
      number: Number(match[1]),
      title: match[2].replace(/\s*\(.*\)\s*$/, ""),
      headingId: headingId(heading.trim()),
      summary: summaryLines.join(" "),
      party: partyLine?.replace(/^\*\*(New )?party:\*\*\s*/i, ""),
    })
  }
  sessions.sort((a, b) => a.number - b.number)
  return { address: logNote.slug!, sessions }
}

/** A link from `fromPage` to a session's entry in the Session Log, if that session is logged. */
export function sessionLink(
  log: SessionLog | undefined,
  sessionNumber: number,
  fromPage: FullSlug,
): string | undefined {
  const session = log?.sessions.find((s) => s.number === sessionNumber)
  if (!log || !session) return undefined
  return `${resolveRelative(fromPage, log.address as FullSlug)}#${session.headingId}`
}

/** Every session a note's text refers to, as "S6:" or "Session 6", in order. */
export function sessionsMentionedIn(markdown: string): number[] {
  const found = new Set<number>()
  for (const match of markdown.matchAll(/\b(?:S|Session\s+)(\d{1,2})\b/g)) {
    const sessionNumber = Number(match[1])
    if (sessionNumber > 0 && sessionNumber < 100) found.add(sessionNumber)
  }
  return [...found].sort((a, b) => a - b)
}

/**
 * The sessions in a `session` property: "S8", a list ("S6, S7") or a range ("S2–S4", which
 * means 2, 3 and 4).
 */
export function sessionsInProperty(sessionProperty: string): number[] {
  return sessionProperty
    .split(/,|\band\b/)
    .flatMap((part) => {
      const [first, last] = (part.match(/\d+/g) ?? []).map(Number)
      if (first === undefined) return []
      if (last === undefined) return [first]
      const isRange = last > first && last - first <= 20
      if (!isRange) return [first, last]
      return Array.from({ length: last - first + 1 }, (_, i) => first + i)
    })
    .filter((sessionNumber) => sessionNumber > 0)
}
