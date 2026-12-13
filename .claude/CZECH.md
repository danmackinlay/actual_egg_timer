# Czech (F5): notes for the work across sessions

## Where this is heading

The owner's words, 30 November 2026:

- "Let's start the czech localization"
- On the first step: "Menu, then draft, but also we should be able to pick up
  the user's preferred localisation from their browser/ios settings"
- On the app's "I" in the Czech past tense: "Avoid the past"
- On how the reviewer (the owner's friend) reads it: "Web, hosted test env"

- 3 December 2026: "wanna roll on to german?" German follows Czech
  (`DECISIONS.md` 161, with its Loriot nod).
- 3 December 2026, on the slider's 5-letter tick budget that forced both
  drafts into stand-ins: "seems important"; then "Two rows when needed".
  So the ticks take two rows when one would collide, in both apps, on
  `main` before either language merges (`tick-rows`, brief
  `.claude/HANDOFF-26-tick-rows.md`), and the reviewers may give the
  words a cook really uses (*na hniličku*, *Wachsweich*).
- 6 December 2026: "Vojtěch Kovařík has verified the Čeština translation
  as "I think it is correct" which is good enough for our low, low
  standards. We should credit him in our acknowledgements"; where: "Help
  and README"; then "acually I don't mind if we have a global
  "acknowledgements" section in the help which acknowledges help, physicis
  who models we used, software libs etc". So Czech merged, and an
  Acknowledgements section is being built (`acknowledgements`, brief
  `.claude/HANDOFF-27-acknowledgements.md`).

## Where it stands (6 December 2026)

- Local `main`, not pushed: `tick-rows` (decision 164), then `czech-draft`
  (decision 15 updated, PLAN item 2 now German). Verify passes.
- `german-draft` has that `main` merged in (language rows resolved: cs then
  de, each catalogue naming the other), its gate green, pushed. Still
  waits for a German reviewer.
- `acknowledgements`: merged to local `main` 12 December 2026, after the
  owner's README/references.bib edits were committed at his word ("Commit
  them, then merge"). The Denys line was reworded to what the app takes
  from them. Its 20 English keys wait for the owner's approval in
  `copy:review`.
- `german-draft` has it too, with German for the 20 keys, pushed. A German
  reviewer is credited by one line of `help-acknowledgements.json`.

Next to be built (the agent's reading of those words):

1. **`language-menu`**: the picker becomes a menu in both apps ("System
   (…)" first, then each language in its own name, 1750 under English), and
   a cook who never chose follows the browser's or iOS's language, the first
   one the apps offer, else English. Lands on `main` with English and 1750
   only. Brief: `.claude/HANDOFF-23-language-menu.md`.
2. **`czech-draft`**: a machine draft of `copy/cs.json`, the `cs` row, `cs`
   in `CFBundleLocalizations`. Not merged until the friend has read it on
   screen, on a hosted test deploy of the branch. Brief:
   `.claude/HANDOFF-24-czech-draft.md`.

## Where it stands (30 November 2026)

- `language-menu` merged to local `main` (cfa1a125), not pushed.
- `czech-draft` has `language-menu` merged in, verifies, and is pushed for
  CI. The reviewer's sheet: `.claude/reports/czech-review.md`.
- Draft PR https://github.com/danmackinlay/actual_egg_timer/pull/3, opened
  for its deploy preview: https://deploy-preview-3--actualeggtimer.netlify.app
  (the friend's link; send `/?lang=cs`, which opens it in Czech on an
  English browser). Never merge it before the review.
- `language-link` (`?lang=` picks the language) merged to local `main`,
  not pushed.
- Locally: the browser pane's `egg-timer-czech` serves the branch's build
  on port 8744.

- `german-draft`: a machine draft of `copy/de.json`, German's plural rule
  and number format in core, the `de` row. Brief:
  `.claude/HANDOFF-25-german-draft.md`. Reviewed like the Czech, on a
  deploy preview opened with `?lang=de`; who reviews it is the owner's.
  Done 3 December 2026: draft PR 4, preview
  https://deploy-preview-4--actualeggtimer.netlify.app/?lang=de, sheet
  `.claude/reports/german-review.md`. It conflicts with `czech-draft` on
  the language rows; whichever merges second resolves them.

## Pieces still open

Of the review:
- How the friend gets the hosted test deploy: a Netlify deploy preview of
  the branch (needs a PR or branch deploys switched on: the owner's call).
  A preview's `/api/eggs` may write the production Blobs store; sharing is
  opt-in and the data low-sensitivity, but say so to the owner.
- The reviewer's calls: the doneness words (na měkko, na hniličku, natvrdo
  and where they sit), anything the draft flags.

Of the doneness words:
- `tick-rows` merged to local `main` 3 December 2026 (decision 164, tick
  budget 11), not pushed. Each language branch merges `main` before its
  reviewer's longer words go in. Screenshots: `.claude/reports/tick-rows/`.
- The yolk answer after a cook (`.pair--five` on the web, FeedbackPanel on
  iOS) uses the same keys, five across. An 11-letter word (Na hniličku,
  about 78px) likely does not fit a 62px column at 360px; the web's grid
  wraps to two rows, iOS unchecked. Look when the reviewers' words land.

Of shipping Czech:
- The App Store description and screenshots in Czech (`ios/RELEASING.md`).
- `PLAN.md` item 2 and `DECISIONS.md` 15 updated when it merges.
