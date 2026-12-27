// Scripts that run on every page before it's shown. This component draws nothing.
//
//   1. Loads the extra Google fonts the theme uses.
//   2. Makes dark mode the default for visitors who haven't picked a theme.
//   3. Marks the page as scrolled, so the mobile header can turn into frosted glass.
//   4. Notices when the site is shown inside Owlbear Rodeo.
//   5. Player site only: reloads a page that's older than the last deploy.
//   6. Lets map pins be clicked (works around a bug in the maps plugin).

import type { QuartzComponent } from "../../quartz/components/types"
import { isPlayerBuild } from "../players"

// quartz.config.yaml only takes one heading font and one body font, so the rest load here.
// IM Fell and Spectral are the light theme's; Literata is the dark theme's body text.
const GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=IM+Fell+English+SC&family=IM+Fell+English:ital@0;1&family=Spectral:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,600;1,7..72,400&display=swap"

const loadFonts = `
  if (!document.getElementById("crypt-fonts")) {
    const fontsLink = document.createElement("link");
    fontsLink.id = "crypt-fonts";
    fontsLink.rel = "stylesheet";
    fontsLink.href = ${JSON.stringify(GOOGLE_FONTS_URL)};
    document.head.appendChild(fontsLink);
  }`

// Quartz's theme toggle remembers the choice in localStorage. With nothing saved yet,
// save "dark" so the Silver Moon Tome is what a new visitor sees.
const darkByDefault = `
  if (!localStorage.getItem("theme")) {
    localStorage.setItem("theme", "dark");
    document.documentElement.setAttribute("saved-theme", "dark");
  }`

// Sets <html data-scrolled> once the page has scrolled at all; custom.scss uses it for the
// mobile header's frosted-glass background.
const markWhenScrolled = `
  const updateScrolled = () =>
    document.documentElement.toggleAttribute("data-scrolled", window.scrollY > 8);
  window.addEventListener("scroll", updateScrolled, { passive: true });
  updateScrolled();`

// Inside Owlbear Rodeo (the site opened in its extension popover), hide "Join the table".
const noticeOwlbear = `
  if (window.self !== window.top) document.documentElement.dataset.framed = "true";`

// Changes on every build, which changes the name of the script file this code ends up in
// (prescript-<hash>.js). That file name is how a page knows which build it came from.
const BUILD_ID = (process.env.GITHUB_SHA ?? String(Date.now())).slice(0, 12)

// GitHub Pages lets browsers reuse a page for 10 minutes, so a page opened from the cache, or a
// tab left open, can be older than the last deploy. On load (and on later clicks, at most
// once a minute) fetch this page fresh from the server; if it comes from a different build,
// or no longer exists, reload once. Clicking between pages already fetches fresh pages
// (the patch in quartz/components/scripts/util.ts).
const reloadIfOutOfDate = `
  window.cryptBuild = "${BUILD_ID}";
  const buildOf = (text) => text?.match(/prescript-[0-9a-f]+\\.js/)?.[0];
  const thisBuild = buildOf(document.currentScript?.src);
  let lastChecked = 0;
  document.addEventListener("nav", async () => {
    if (Date.now() - lastChecked < 60000) return;
    lastChecked = Date.now();
    try {
      const freshPage = await fetch(location.href.split("#")[0], { cache: "no-cache" });
      const liveBuild = buildOf(await freshPage.text());
      const alreadyReloaded = sessionStorage.getItem("cryptReloadedFor") === liveBuild;
      if (thisBuild && liveBuild && liveBuild !== thisBuild && !alreadyReloaded) {
        sessionStorage.setItem("cryptReloadedFor", liveBuild);
        location.reload();
      }
    } catch {}
  });`

// The maps plugin captures the pointer on press so the map can be dragged, which sends the click
// to the map instead of to a pin's link, so pins could never be clicked. A press that starts on
// a pin link never reaches the map, so the click goes to the link. (Plugin version 1.0.4.)
const letMapPinsBeClicked = `
  document.addEventListener("pointerdown", (event) => {
    if (event.target instanceof Element && event.target.closest(".zm-marker-link")) {
      event.stopPropagation();
    }
  }, true);`

// The player site's stylesheet rules check <html data-site="players">.
const markPlayerSite = `
  document.documentElement.dataset.site = "players";`

export const SiteScripts = () => {
  const NothingToDraw: QuartzComponent = () => null
  NothingToDraw.beforeDOMLoaded = [
    isPlayerBuild ? markPlayerSite + reloadIfOutOfDate : "",
    darkByDefault,
    markWhenScrolled,
    noticeOwlbear,
    loadFonts,
    letMapPinsBeClicked,
  ].join("\n")
  return NothingToDraw
}
