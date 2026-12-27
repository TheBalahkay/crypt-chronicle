// The line-drawn icons: one per category (see site/helpers/categories.ts), shown in the info
// box when a page has no portrait, and the spark on the DM home page.

import type { IconName } from "../helpers/categories"

const PATHS: Record<IconName, string[]> = {
  shield: ["M24 6 8 12v11c0 10 7 17 16 20 9-3 16-10 16-20V12L24 6Z", "M24 15v18M17 22h14"],
  skull: [
    "M24 7c-8.3 0-14 5.6-14 13.2 0 4.6 2.2 8 5.4 9.8V36h17.2v-6c3.2-1.8 5.4-5.2 5.4-9.8C38 12.6 32.3 7 24 7Z",
    "M18.5 24.5a2.5 2.5 0 1 0 0-.01M29.5 24.5a2.5 2.5 0 1 0 0-.01M24 28l-1.6 3h3.2L24 28M20 36v4M24 36v4M28 36v4",
  ],
  crown: ["M9 34 7 16l9 7 8-12 8 12 9-7-2 18H9Z", "M10 39h28M24 21v6"],
  flame: [
    "M24 42c-7.7 0-12-5-12-11 0-6.5 5-9.6 6.5-16 3.5 3 4.5 6.4 4.5 9 2.3-2.2 3.5-6.7 2.6-12C33 16 36 23.4 36 30.4 36 37 31.7 42 24 42Z",
    "M24 42c-3 0-5-2-5-5 0-3.4 2.6-5 3.5-8 2 1.6 3.3 3 3.3 5 1-.8 1.7-2 1.7-3.6 1.8 1.6 1.5 4 1.5 6.6 0 3-2 5-5 5Z",
  ],
  leaf: [
    "M38 8C20 8 10 17 10 28c0 6 4 11 10 12 13 0 18-14 18-32Z",
    "M14 40c4-10 10-18 18-24M20 30h7M17 34h6",
  ],
  gem: ["M14 10h20l7 10-17 20L7 20l7-10Z", "M7 20h34M18 10l-4 10 10 20 10-20-4-10M24 10v0"],
  banner: ["M14 6v38", "M14 8h24l-5 8 5 8H14", "M20 12v8"],
  scroll: [
    "M14 10h22a4 4 0 0 1 0 8H14",
    "M14 10a4 4 0 0 0 0 8v16a4 4 0 0 0 4 4h20a4 4 0 0 0 0-8V18",
    "M20 24h12M20 29h9",
  ],
  egg: [
    "M24 6c-7 0-12 10-12 20a12 12 0 0 0 24 0C36 16 31 6 24 6Z",
    "M14 24c3 2 6-2 10 0s7-2 10 0M19 33l3-2 3 2 3-2 3 2",
  ],
  tower: ["M14 42V18l-3-3V8h5v4h4V8h8v4h4V8h5v7l-3 3v24H14Z", "M21 42v-8a3 3 0 0 1 6 0v8M22 22h4"],
}

export function Emblem({ name, class: cls }: { name: IconName; class?: string }) {
  return (
    <svg
      class={cls ?? "emblem"}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path d={d} />
      ))}
    </svg>
  )
}

export function SparkMark({ class: cls }: { class?: string }) {
  return (
    <svg
      class={cls ?? "spark-mark"}
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      stroke-width="1.4"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <ellipse cx="24" cy="26" rx="12" ry="16" />
      <path d="M14 22c4 2 7-3 10 0s6-2 10 0" />
      <path d="M24 3v5M24 44v2M6 26H3M45 26h-3M10 10l2.5 2.5M38 10l-2.5 2.5" />
    </svg>
  )
}
