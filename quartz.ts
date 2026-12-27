// Wires this site's additions into Quartz.
//
// Which build this is comes from CRYPT_MODE (set by `npm run players`):
//   - player site: only published notes, with DM text removed before anything is built
//   - DM site: everything, with DM-only sections outlined so you can see what players won't
//   - both: map pins link to their notes; the player site drops secret map layers (site/maps.ts)

import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { DmHomePage, InfoBox, PageHeading, PlayerHomePage, SiteScripts } from "./site/components"
import { isPlayerBuild, PlayerPublish, StripDm } from "./site/players"
import { MarkDm } from "./site/dmMarks"
import { MapPins } from "./site/maps"

const config = await loadQuartzConfig()

// quartz.ts is also loaded by the workers that read the notes, so this applies there too.
if (isPlayerBuild) {
  config.plugins.transformers.unshift(StripDm)
  config.plugins.filters.push(PlayerPublish)
} else {
  config.plugins.transformers.push(MarkDm)
}
// After the TTRPG Tools maps plugin, which config.plugins.transformers already holds.
config.plugins.transformers.push(MapPins)

export default config

// What goes above each page's text, in order. Quartz's own breadcrumbs stay first; the rest
// of Quartz's items (like the table of contents trigger) stay where they were.
const quartzLayout = await loadQuartzLayout()
const [breadcrumbs, ...otherQuartzItems] = quartzLayout.defaults.beforeBody ?? []

export const layout = await loadQuartzLayout({
  defaults: {
    beforeBody: [
      SiteScripts(),
      ...(breadcrumbs ? [breadcrumbs] : []),
      PageHeading(),
      ...otherQuartzItems,
      InfoBox(),
      isPlayerBuild ? PlayerHomePage() : DmHomePage(), // each draws only on the home page
    ],
  },
})
