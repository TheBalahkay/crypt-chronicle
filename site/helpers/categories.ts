// What kind of page each vault folder holds: the small label above the title ("Villain"),
// the icon shown when there's no portrait, and whether the page gets an info box.
// To add a folder, add a line. More specific folders go first, because the first match wins.

export type IconName =
  "shield" | "skull" | "crown" | "flame" | "leaf" | "gem" | "banner" | "scroll" | "egg" | "tower"

export type Category = {
  label: string
  icon: IconName
  hasInfoBox: boolean
}

// players used to be riders of the spark. but holding off on that till after skyreach
const CATEGORIES: [folder: string, category: Category][] = [
  ["characters/players/departed/", { label: "Departed Rider", icon: "egg", hasInfoBox: true }],
  ["characters/players/", { label: "A force of change", icon: "egg", hasInfoBox: true }],
  [
    "characters/villains/dwarven-forces/",
    { label: "Kor'ak'Zhal Forces", icon: "tower", hasInfoBox: true },
  ],
  ["characters/villains/", { label: "Villain", icon: "skull", hasInfoBox: true }],
  ["characters/npcs/", { label: "Character", icon: "shield", hasInfoBox: true }],
  ["characters/", { label: "Character", icon: "shield", hasInfoBox: true }],
  ["lore/gods/", { label: "Deity", icon: "crown", hasInfoBox: true }],
  ["lore/primordials/", { label: "Primordial", icon: "flame", hasInfoBox: true }],
  ["lore/fey/", { label: "The Fey", icon: "leaf", hasInfoBox: true }],
  ["lore/items/", { label: "Artifact", icon: "gem", hasInfoBox: true }],
  ["lore/organizations/", { label: "Faction", icon: "banner", hasInfoBox: true }],
  ["lore/events/", { label: "Event", icon: "scroll", hasInfoBox: true }],
  ["lore/places/", { label: "Place", icon: "tower", hasInfoBox: true }],
  ["lore/", { label: "Lore", icon: "scroll", hasInfoBox: true }],
  ["sessions/", { label: "Chronicle", icon: "scroll", hasInfoBox: false }],
  ["handouts/", { label: "Handout", icon: "scroll", hasInfoBox: false }],
  ["threads/", { label: "Open question", icon: "scroll", hasInfoBox: false }],
  ["chronicle/", { label: "Chronicle", icon: "scroll", hasInfoBox: false }],
  ["planning/", { label: "DM Planning", icon: "scroll", hasInfoBox: false }],
  ["resources/", { label: "Resource", icon: "scroll", hasInfoBox: false }],
]

/** The category of a page, from its address ("characters/villains/malthus"). */
export function categoryOf(pageAddress: string): Category | undefined {
  return CATEGORIES.find(([folder]) => pageAddress.startsWith(folder))?.[1]
}

/** "Alive", "Deceased" and so on: the `status` property, or worked out from the folder. */
export function statusOf(
  pageAddress: string,
  properties: Record<string, unknown>,
): string | undefined {
  if (typeof properties.status === "string") return properties.status
  if (/deceased|\/dead\//.test(pageAddress)) return "Deceased"
  if (pageAddress.startsWith("characters/players/departed/")) return "Departed"
  if (pageAddress.startsWith("characters/villains/alive/")) return "At large"
  return undefined
}

/** A CSS class name for a status: "At large" becomes "crypt-status-at-large". */
export function statusClass(status: string): string {
  return `crypt-status-${status.toLowerCase().replace(/\s+/g, "-")}`
}
