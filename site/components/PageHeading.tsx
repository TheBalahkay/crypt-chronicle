// The top of every page except the home page:
//
//   VILLAIN  [Deceased]           ← label (category or `type`) and status
//   Gate-Warden Brek              ← title
//   The man who ran the pipeline  ← epithet
//   When: [Session 6]             ← from the `session` property (handouts, events, items)
//
// Styles: quartz/styles/site/_page-heading.scss

import type { QuartzComponent, QuartzComponentProps } from "../../quartz/components/types"
import type { FullSlug } from "@quartz-community/types"
import { categoryOf, statusClass, statusOf } from "../helpers/categories"
import { propertiesOf, textOf } from "../helpers/notes"
import { readSessionLog, sessionLink, sessionsInProperty } from "../helpers/sessionLog"

export const PageHeading = () => {
  const Heading: QuartzComponent = ({
    fileData: page,
    allFiles: allNotes,
  }: QuartzComponentProps) => {
    if (page.slug === "index") return null

    const pageAddress = page.slug as FullSlug
    const properties = propertiesOf(page)
    const category = categoryOf(pageAddress)
    const label = textOf(properties.type) ?? category?.label
    const status = statusOf(pageAddress, properties)
    const epithet = textOf(properties.epithet)
    // The handout parchment styling keys off this, e.g. data-kind="handout"
    const kind = (label ?? "").toLowerCase().replace(/[^a-z]+/g, "-")

    const sessionProperty = textOf(properties.session)
    const sessions = sessionProperty ? sessionsInProperty(sessionProperty) : []
    const sessionLog = sessions.length > 0 ? readSessionLog(allNotes) : undefined
    const sessionsLabel = pageAddress.startsWith("handouts/") ? "Received in" : "When"

    return (
      <header class="crypt-heading" data-kind={kind}>
        {category && (
          <div class="crypt-eyebrow">
            <span>{label}</span>
            {status && <span class={`crypt-status ${statusClass(status)}`}>{status}</span>}
          </div>
        )}

        <h1 class="article-title">{page.frontmatter?.title}</h1>

        {epithet && <p class="crypt-epithet">{epithet}</p>}

        {sessions.length > 0 && (
          <div class="crypt-received">
            <span>{sessionsLabel}</span>
            <div class="crypt-chips">
              {sessions.map((sessionNumber) => {
                const link = sessionLink(sessionLog, sessionNumber, pageAddress)
                if (!link) return <span class="crypt-chip">Session {sessionNumber}</span>
                return (
                  <a class="crypt-chip internal" href={link} data-no-popover="true">
                    Session {sessionNumber}
                  </a>
                )
              })}
            </div>
          </div>
        )}
      </header>
    )
  }
  return Heading
}
