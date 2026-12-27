# Research: writing code a person can read, when an agent writes it

December 2026. Question: how should an AI agent write and refactor this site's code so that Blake, not just another agent, can find his way around it and change it? Sources are linked inline; the full list is at the bottom.

## What the research says

### Agents make code harder to read in ways their own checks miss

- **A study of 403 agent commits labelled "readability"** (Horikawa et al., MSR 2026) found agents mostly restructured logic (42.4%) and added documentation (24.2%). They rarely touched names or formatting. Human readability fixes were spread across documentation (22.3%), **bad names (20.3%)** and complex logic (18.2%). Worse, the agents' "readability" commits _lowered_ the Maintainability Index in 56.1% of cases and _raised_ cyclomatic complexity in 42.7%. Agents reorganize; people rename.
- **People read AI code less carefully.** In an eye-tracking study (Al Madi, ASE 2022), Copilot's code scored about the same as human code on readability metrics, but programmers looked at it significantly less. Code that only _seems_ tidy hides what it does from the reader most likely to need it.
- **Practitioners list the same tells** (Casanova's "AI code slop" review prompt): comments that explain the obvious, defensive checks where inputs are already trusted, type workarounds, naming and structure that don't match the rest of the codebase, and over-engineering.

### What makes code readable to a person

- **Names matter more than almost anything else.** In a review of 35 studies (Herka, 2024):
  - Professional developers found bugs **19% faster** with full-word names than with letters or abbreviations (Hofmeister et al., 72 developers).
  - Developers found a meaning-level bug **14% faster** with descriptive names (Schankin et al., 88 developers). The effect vanished for syntax errors, which don't need understanding.
  - Longer isn't always better: names with more syllables are harder to hold in memory (Binkley, Lawrie et al., 158 programmers). One-letter names did no harm only where the letter has a conventional meaning in a tiny scope, like `i` in a loop (Beniamini et al.).
  - Google's code review guide puts it as: a name should be "long enough to fully communicate what the item is or does, without being so long that it becomes hard to read."
- **Readers work from memory.** Felienne Hermans (_The Programmer's Brain_) separates the difficulty of the problem itself from the difficulty the code adds on top: unfamiliar constructs, inconsistent names, things you have to keep in your head. Consistent names across a codebase let a reader recognize patterns ("chunking") instead of decoding each line. "Readable is in the eye of the beholder": what's normal to an expert is extra load for someone who doesn't write TypeScript every day.
- **Comments explain why, not what.** Ousterhout (_A Philosophy of Software Design_): "Comments should describe things that are not obvious from the code," and "Software should be designed for ease of reading, not ease of writing." Google's guide agrees: "If the code isn't clear enough to explain itself, then the code should be made simpler."
- **Don't build for problems you don't have.** Google's reviewers watch especially for over-engineering, "code more generic than it needs to be."

### CSS specifically

- **Organize by part of the page, and make sections findable** (MDN, _Organizing your CSS_):
  - general styles first, then site-wide layout, then each component or page
  - section header comments you can search for
  - one property per line
  - comments for the _decisions_ ("fallback for older browsers"), not for everything
  - consistency over any particular rule
  - break a large stylesheet into smaller files
- **Avoid long, specific selectors.** `article.main p.box` is hard to reuse and hard to override; a single class is easier on both counts (MDN).
- **Avoid deep nesting.** Sass Guidelines: nesting "makes code more difficult to read. One has to mentally compute the resulting selector out of the indentation levels." No more than three levels ("the Inception rule"). Nesting `&:hover` and `&::before` is fine, since it keeps one thing's styles together.
- **Class names that say what they belong to** (BEM, via MDN): a _block_ is a standalone thing (`card`), an _element_ is part of it (`card__title`), a _modifier_ is a variant (`card--dark`).

### Instructions for the agent

- **Agents follow written rules, but overviews don't help.** Agents do follow instructions in `AGENTS.md`, but repository overviews didn't improve their results and cost 20% more to process (Gloaguen et al., 2026). Specific conventions are what's worth writing down.
- Most context files cover tests and architecture, and almost none cover quality goals like readability (Chatlatanagulchai et al., 2025, 2,303 files). So the readability rules have to be stated explicitly.

## Rules for this repo

These go into `AGENTS.md` so any agent working here follows them.

1. **The reader is Blake, not another agent.** He knows the campaign and the site, and edits TypeScript and SCSS occasionally. Write for that person.
2. **Name things after what you see on the page.** The info box's portrait is `portrait`, not `img` or `p`; the note's properties are `properties`, not `fm`. Full words; one-letter names only for `i` in a loop.
3. **One component per file, named after what it is on the page:** `InfoBox.tsx`, `PageHeading.tsx`, `PlayerHomePage.tsx`. The stylesheet for it has the same name.
4. **Split long logic into named steps.** A variable named `sessionsMentioned` explains more than a comment above a chained expression.
5. **Comments say why.** Write one where the reason isn't visible in the code (a workaround, a gotcha, a decision). Don't narrate what the next line does.
6. **No speculative flexibility.** Solve the current problem; don't add options or layers in case they're needed later.
7. **CSS:**
   - one file per part of the page, in the order they appear
   - a short header in each file naming the component it styles
   - nest no more than three levels
   - prefer a class over a long selector
   - keep each theme's overrides next to the base rule they change
8. **After a refactor, prove nothing changed:** build both sites before and after and compare the output.
9. **Keep `EDITING.md` true.** If a file moves or a name changes, the guide changes in the same commit.

## Sources

- Horikawa et al., "Do AI Agents Really Improve Code Readability?", MSR 2026. https://arxiv.org/html/2603.13723v1
- Al Madi, "How Readable is Model-generated Code? Examining Readability and Visual Inspection of GitHub Copilot", ASE 2022. https://arxiv.org/pdf/2208.14613
- Herka, "Identifier Names, Comprehension and Code Metrics: Literature Review", Advances in Cognitive Psychology, 2024. https://doi.org/10.5709/acp-0479-3 (summarizes Hofmeister et al., Schankin et al., Lawrie et al., Binkley et al., Beniamini et al., Cates et al.)
- Hermans, _The Programmer's Brain_ (Manning, 2021); reading notes by Maëlle Salmon, 2026. https://www.r-bloggers.com/2026/08/reading-notes-on-the-programmers-brain-by-felienne-hermans/
- Ousterhout, _A Philosophy of Software Design_ (2018, 2nd ed. 2021). Quotes via https://www.goodreads.com/work/quotes/61938796-a-philosophy-of-software-design
- Google Engineering Practices, "What to look for in a code review". https://google.github.io/eng-practices/review/reviewer/looking-for.html
- MDN, "Organizing your CSS". https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics/Organizing
- Giraudel, _Sass Guidelines_, "Selector nesting". https://sass-guidelin.es/
- Casanova, "AI Code Slop Reviewer" prompt. https://www.josecasanova.com/prompts/ai-code-slop-reviewer
- Gloaguen et al., "Evaluating AGENTS.md: Are Repository-Level Context Files Helpful for Coding Agents?", 2026. https://arxiv.org/abs/2602.11988
- Chatlatanagulchai et al., "Agent READMEs: An Empirical Study of Context Files for Agentic Coding", 2025. https://arxiv.org/abs/2511.12884
