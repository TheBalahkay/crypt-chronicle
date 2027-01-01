// Shrinks the images in a built site so pages load faster, especially on phones.
//
//   node scripts/optimize-images.mjs public-players
//
// Runs AFTER Quartz has built the site into a folder. The vault's originals are never touched.
// For each image in <site>/_media/:
//
//   1. Shrink it if it's wider than it needs to be: 1600px for art and portraits, 2400px for
//      maps (file names containing "map"), so zooming into a map stays sharp.
//   2. Save it as WebP, a modern format that's usually 5–20 times smaller than PNG for paintings.
//   3. Delete the original, and point every page at the new .webp file instead.
//
// An image is left alone when WebP doesn't make it smaller, when it's an animated GIF or an SVG,
// or when another image already has the .webp name it would get.

import fs from "node:fs"
import path from "node:path"
import sharp from "sharp"

const MAX_WIDTH = 1600
const MAX_MAP_WIDTH = 2400
const WEBP_QUALITY = 80 // 0–100; 80 looks the same as the original for paintings and photos

const CONVERTIBLE = /\.(png|jpe?g|webp)$/i
const PAGE_FILES = /\.(html|json|xml)$/i // the files that can mention an image

const siteFolder = process.argv[2]
if (!siteFolder || !fs.existsSync(path.join(siteFolder, "_media"))) {
  console.error("Usage: node scripts/optimize-images.mjs <built site folder, e.g. public-players>")
  process.exit(1)
}
const mediaFolder = path.join(siteFolder, "_media")

// Step 1 and 2: convert each image. `renames` collects "old file name → new file name" for step 3.
const renames = new Map()
let sizeBefore = 0
let sizeAfter = 0

for (const fileName of fs.readdirSync(mediaFolder)) {
  if (!CONVERTIBLE.test(fileName)) continue

  const originalPath = path.join(mediaFolder, fileName)
  const newName = fileName.replace(CONVERTIBLE, ".webp")
  const newPath = path.join(mediaFolder, newName)
  const alreadyWebp = newName === fileName
  if (!alreadyWebp && fs.existsSync(newPath)) {
    console.warn(`  skipped ${fileName}: ${newName} already exists`)
    continue
  }

  const original = fs.readFileSync(originalPath)
  const maxWidth = /map/i.test(fileName) ? MAX_MAP_WIDTH : MAX_WIDTH
  const webp = await sharp(original)
    .resize({ width: maxWidth, withoutEnlargement: true }) // never makes small images bigger
    .webp({ quality: WEBP_QUALITY })
    .toBuffer()

  sizeBefore += original.length
  if (webp.length >= original.length) {
    sizeAfter += original.length // WebP didn't help; keep the original
    continue
  }
  sizeAfter += webp.length
  fs.writeFileSync(newPath, webp)
  if (!alreadyWebp) {
    fs.rmSync(originalPath)
    renames.set(fileName, newName)
  }
}

// Step 3: update every page that mentions a renamed image.
//
// The same file can be written several ways inside a page, for example
//   _media/Scraggon's Schism map.jpg        (as written)
//   _media/Scraggon's%20Schism%20map.jpg    (web-encoded, in links)
//   _media/Scraggon&#x27;s Schism map.jpg   (HTML-escaped, inside attributes)
// so each way of writing the old name is replaced by the same way of writing the new one.
// Only text right after "_media/" is replaced, so ordinary words in a page are never changed.
const waysToWrite = (name) => {
  const forms = [name, encodeURI(name)]
  return forms.flatMap((form) => [
    form,
    form.replaceAll("'", "&#x27;"),
    form.replaceAll("'", "&#39;"),
  ])
}

const replacements = [...renames].flatMap(([oldName, newName]) => {
  const oldForms = waysToWrite(oldName)
  const newForms = waysToWrite(newName)
  return oldForms.map((oldForm, i) => [`_media/${oldForm}`, `_media/${newForms[i]}`])
})

let pagesUpdated = 0
for (const pagePath of allFiles(siteFolder)) {
  if (!PAGE_FILES.test(pagePath) || replacements.length === 0) continue
  const text = fs.readFileSync(pagePath, "utf8")
  let updated = text
  for (const [from, to] of replacements) updated = updated.replaceAll(from, to)
  if (updated !== text) {
    fs.writeFileSync(pagePath, updated)
    pagesUpdated++
  }
}

const megabytes = (bytes) => (bytes / 1024 / 1024).toFixed(1)
console.log(
  `Images: ${megabytes(sizeBefore)} MB → ${megabytes(sizeAfter)} MB ` +
    `(${renames.size} converted to WebP, ${pagesUpdated} pages updated)`,
)

/** Every file under a folder, including subfolders. */
function allFiles(folder) {
  return fs
    .readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
}
