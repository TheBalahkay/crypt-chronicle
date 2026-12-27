// Maps made with the TTRPG Tools - Maps (zoom-map) Obsidian plugin, after the Quartz plugin
// (@quartz-community/obsidian-plugin-ttrpg-tools-maps) has turned each ```zoommap block into a
// map. That plugin puts the map's whole marker file into the page and copies every map image,
// so this runs right after it:
//
//   Both sites:   a pin's link ("[[Stonegate]]" or "Stonegate") becomes a real link to the note.
//   Player site:  secret layers are removed, with their pins, drawings and text. Secret
//                 overlays are removed, and their images aren't copied. A pin linking to an
//                 unpublished note keeps its place but loses the link.
//
// A layer or overlay is secret when its name follows the same rule as DM headings: it starts
// with "DM", or ends in "(DM)" or "(secret)". Hiding a layer in Obsidian doesn't keep it off the
// site; players can switch hidden layers back on.

import fs from "node:fs"
import path from "node:path"
import YAML from "yaml"
import type { Element, Root } from "hast"
import { visit } from "unist-util-visit"
import { resolveRelative, slugHeading, slugifyFilePath } from "@quartz-community/utils"
import type { BuildCtx, FilePath, FullSlug } from "@quartz-community/types"
import type { QuartzTransformerPluginInstance } from "../quartz/plugins/types"
import { DM_HEADING, isPlayerBuild, isPublishedForPlayers, warnIfSpoilers } from "./players"

type Named = { name?: string }
type MapImage = { destRel: string; url: string; sourcePath?: string }
type MapData = {
  layers?: (Named & { id: string })[]
  markers?: {
    layer?: string
    link?: string
    resolvedHref?: string
    tooltip?: string
    stickerPath?: string
  }[]
  overlays?: (Named & { path: string })[]
  drawLayers?: (Named & { id: string })[]
  drawings?: { layerId?: string }[]
  textLayers?: Named[]
}
type MapSettings = { imageOverlays?: (Named & { path: string })[] }
type ResolvedMap = {
  index: number
  data: MapData
  yaml: MapSettings
  resolvedImageUrls: MapImage[]
}

const isSecret = (thing: Named) => DM_HEADING.test((thing.name ?? "").trim())

/** "[[Stonegate#Gate|the gate]]" or "Stonegate#Gate" → { target: "Stonegate", heading: "Gate" } */
function parseLink(link: string): { target: string; heading?: string } {
  const inner = link.replace(/^\[\[/, "").replace(/\]\]$/, "").split("|")[0]
  const [target, heading] = inner.split("#")
  return { target: target.trim(), heading: heading?.trim() }
}

/** The notes a pin can link to, by file name and by path, and whether players can see each. */
class NoteFinder {
  private byName = new Map<string, FilePath>()
  private publishedCache = new Map<FilePath, boolean>()

  constructor(
    private contentDir: string,
    allFiles: FilePath[],
  ) {
    for (const file of allFiles) {
      if (!file.endsWith(".md")) continue
      const withoutExtension = file.replace(/\.md$/, "").toLowerCase()
      this.byName.set(withoutExtension, file)
      const fileName = withoutExtension.split("/").pop()!
      if (!this.byName.has(fileName)) this.byName.set(fileName, file)
    }
  }

  find(target: string): FilePath | undefined {
    return this.byName.get(target.replace(/\.md$/, "").toLowerCase())
  }

  isPublished(file: FilePath): boolean {
    if (!this.publishedCache.has(file)) {
      let properties: Record<string, unknown> = {}
      try {
        const markdown = fs.readFileSync(path.join(this.contentDir, file), "utf8")
        const frontmatter = markdown.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? ""
        properties = YAML.parse(frontmatter) ?? {}
      } catch {}
      this.publishedCache.set(file, isPublishedForPlayers(properties))
    }
    return this.publishedCache.get(file)!
  }
}

/** Player site: removes the secret parts of one map. Returns the image paths no longer used. */
function removeSecrets(map: ResolvedMap): string[] {
  const data = map.data
  const secretLayerIds = new Set((data.layers ?? []).filter(isSecret).map((layer) => layer.id))
  const secretDrawLayerIds = new Set(
    (data.drawLayers ?? []).filter(isSecret).map((layer) => layer.id),
  )

  const removedMarkers = (data.markers ?? []).filter((m) => secretLayerIds.has(m.layer ?? ""))
  data.layers = data.layers?.filter((layer) => !isSecret(layer))
  data.markers = data.markers?.filter((m) => !secretLayerIds.has(m.layer ?? ""))
  data.drawLayers = data.drawLayers?.filter((layer) => !isSecret(layer))
  data.drawings = data.drawings?.filter((d) => !secretDrawLayerIds.has(d.layerId ?? ""))
  data.textLayers = data.textLayers?.filter((layer) => !isSecret(layer))

  const removedOverlays = [
    ...(data.overlays ?? []).filter(isSecret),
    ...(map.yaml.imageOverlays ?? []).filter(isSecret),
  ]
  data.overlays = data.overlays?.filter((overlay) => !isSecret(overlay))
  map.yaml.imageOverlays = map.yaml.imageOverlays?.filter((overlay) => !isSecret(overlay))

  const stillUsed = new Set((data.markers ?? []).map((m) => m.stickerPath).filter(Boolean))
  return [
    ...removedOverlays.map((overlay) => overlay.path),
    ...removedMarkers
      .map((m) => m.stickerPath)
      .filter((p): p is string => !!p && !stillUsed.has(p)),
  ]
}

/** Whether a copied image is one of the vault paths removed from the map. */
function isRemovedImage(image: MapImage, removedPaths: string[]) {
  const normalize = (p: string) => p.replace(/^\.?\//, "")
  return removedPaths.some((removed) => {
    const wanted = normalize(removed)
    return image.destRel === wanted || image.destRel.endsWith(`/${wanted}`)
  })
}

function mapPins(ctx: BuildCtx) {
  const contentDir = path.resolve(ctx.argv.directory)
  let notes: NoteFinder | undefined

  return (tree: Root, file: { data: Record<string, unknown> }) => {
    const maps = file.data.ttrpgMaps as ResolvedMap[] | undefined
    if (!maps?.length) return
    notes ??= new NoteFinder(contentDir, ctx.allFiles)
    const pageAddress = file.data.slug as FullSlug

    for (const map of maps) {
      const removedImages = isPlayerBuild ? removeSecrets(map) : []
      map.resolvedImageUrls = map.resolvedImageUrls.filter(
        (image) => !isRemovedImage(image, removedImages),
      )

      for (const marker of map.data.markers ?? []) {
        if (!marker.link) continue
        const { target, heading } = parseLink(marker.link)
        const note = notes.find(target)
        const hiddenFromPlayers = isPlayerBuild && (!note || !notes.isPublished(note))
        if (!note || hiddenFromPlayers) {
          delete marker.link
          delete marker.resolvedHref
          continue
        }
        const noteAddress = slugifyFilePath(note)
        const anchor = heading ? `#${slugHeading(heading)}` : ""
        marker.resolvedHref = resolveRelative(pageAddress, noteAddress) + anchor
      }

      if (isPlayerBuild) {
        const visibleText = [
          ...(map.data.layers ?? []).map((layer) => layer.name),
          ...(map.data.markers ?? []).map((m) => m.tooltip),
          ...(map.data.overlays ?? []).map((overlay) => overlay.name),
        ].join(" ")
        warnIfSpoilers(contentDir, `map on "${file.data.relativePath}"`, visibleText)
      }
    }

    // The plugin already wrote each map into its <div> as JSON; write the filtered version.
    visit(tree, "element", (node: Element) => {
      const index = node.properties?.dataQzTtrpgMapIndex
      if (index === undefined) return
      const map = maps.find((m) => String(m.index) === String(index))
      if (!map) return
      if (node.properties.dataQzTtrpgMapData !== undefined) {
        node.properties.dataQzTtrpgMapData = JSON.stringify(map.data)
      }
      const settings = JSON.parse(String(node.properties.dataQzTtrpgMapCfg ?? "{}"))
      settings.yaml = map.yaml
      settings.resolvedImageUrls = map.resolvedImageUrls.map(({ destRel, url }) => ({
        destRel,
        url,
      }))
      node.properties.dataQzTtrpgMapCfg = JSON.stringify(settings)
    })
  }
}

export const MapPins: QuartzTransformerPluginInstance = {
  name: "CryptMapPins",
  htmlPlugins: (ctx) => [() => mapPins(ctx)],
}
