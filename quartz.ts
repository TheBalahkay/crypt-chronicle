import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import { ArticleHeading, FontLoader, Infobox, Landing } from "./site/components"
import { Board } from "./site/components/Board"
import { isPlayerBuild, PlayerPublish, StripDm } from "./site/players"
import { MarkDm } from "./site/dmMarks"

const config = await loadQuartzConfig()

// Player build (CRYPT_MODE=players): only published notes, DM text removed before parsing.
// quartz.ts is also loaded by the parse workers, so these apply there too.
if (isPlayerBuild) {
  config.plugins.transformers.unshift(StripDm)
  config.plugins.filters.push(PlayerPublish)
} else {
  // DM site: outline the DM-only sections and lines so you can see what players won't
  config.plugins.transformers.push(MarkDm)
}

export default config

// Site components live in site/components and are slotted around the plugin layout:
// the heading goes right after the breadcrumbs, the infobox and home page after the rest.
const base = await loadQuartzLayout()
const [breadcrumbs, ...restBeforeBody] = base.defaults.beforeBody ?? []
export const layout = await loadQuartzLayout({
  defaults: {
    beforeBody: [
      FontLoader(),
      ...(breadcrumbs ? [breadcrumbs] : []),
      ArticleHeading(),
      ...restBeforeBody,
      Infobox(),
      isPlayerBuild ? Board() : Landing(),
    ],
  },
})
