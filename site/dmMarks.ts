import type { Element, ElementContent, Root, RootContent } from "hast"
import type { QuartzTransformerPluginInstance } from "../quartz/plugins/types"
import { DM_HEADING } from "./players"

type Node = Root | RootContent | ElementContent

const textOf = (node: Node): string =>
  node.type === "text"
    ? node.value
    : "children" in node
      ? (node.children as Node[]).map(textOf).join("")
      : ""

const isEl = (node: Node, tag?: RegExp): node is Element =>
  node.type === "element" && (!tag || tag.test(node.tagName))

/** Heading level of a block (a bare <hN>, or Obsidian's <div class="el-hN"><hN>…). */
function headingLevel(node: Node): { level: number; text: string } | undefined {
  if (!isEl(node)) return undefined
  const el: Element = node
  const h = /^h[1-6]$/.test(el.tagName)
    ? el
    : (el.children.find((c: ElementContent) => isEl(c, /^h[1-6]$/)) as Element | undefined)
  if (!h || (h !== el && el.tagName !== "div")) return undefined
  return { level: Number(h.tagName[1]), text: textOf(h).trim() }
}

const addClass = (el: Element, cls: string) => {
  const current = el.properties.className
  el.properties.className = [
    ...(Array.isArray(current) ? current : current ? [String(current)] : []),
    cls,
  ]
}

/**
 * DM site only: wraps DM heading sections in <div class="crypt-dm-section"> and tags "DM:"
 * lines and bullets with .crypt-dm-line, so you can see at a glance what the player site drops.
 */
function markDm() {
  return (tree: Root) => {
    const out: RootContent[] = []
    let section: Element | undefined
    let sectionLevel = 0
    for (const child of tree.children) {
      const h = headingLevel(child)
      if (section && h && h.level <= sectionLevel) section = undefined
      if (!section && h && DM_HEADING.test(h.text)) {
        section = {
          type: "element",
          tagName: "div",
          properties: { className: ["crypt-dm-section"] },
          children: [],
        }
        sectionLevel = h.level
        out.push(section)
      }
      if (section) section.children.push(child as ElementContent)
      else out.push(child)
    }
    tree.children = out

    const visit = (node: Node) => {
      if (isEl(node, /^(li|p)$/) && /^dm:/i.test(textOf(node).trim()))
        addClass(node, "crypt-dm-line")
      if ("children" in node) (node.children as Node[]).forEach(visit)
    }
    visit(tree)
  }
}

export const MarkDm: QuartzTransformerPluginInstance = {
  name: "CryptMarkDm",
  htmlPlugins: () => [markDm],
}
