# PLAN.md — what is next for Actual Egg Timer

Three lists: the next work, the owner's open decisions, and what nobody has
checked. The session that merges brings it up to date (`DECISIONS.md` 104).
It carries no dates and no version numbers (130). History is `git log`; the rules
and the map of the documents are `CLAUDE.md`.

## Next work

1. **The first real population fit**, once shared eggs arrive:
   `fit/README.md` has the loop, and publishing writes
   `fixtures/population.json` in a release. The owner's trusted ids count in
   full and lift the open tier's cap (`DECISIONS.md` 82). Expect to run longer
   chains than the recovery check's: publishing refuses a fit whose R-hat is
   1.01 or more (133). CI's `fit` job is off until then (`if: false` in
   `.github/workflows/verify.yml`): turn it back on with the first fit.
2. **German**: a machine draft is on the branch `german-draft` (draft PR 4),
   reviewed like the Czech on its deploy preview, opened with `?lang=de`;
   who reviews it is the owner's. The reviewer's questions are
   `.claude/reports/german-review.md`. Japanese follows it, once the
   length budgets measure width (`DECISIONS.md` 161). Czech still needs
   its App Store description and screenshots (`ios/RELEASING.md`).
3. **Fold iOS's `PhaseActions` into the readout.** It keeps a layout per
   phase, though its words are already the readout's; the rest of `Cook` is
   core's `CookState`, stepped.
4. **Generate the Swift data layer only if the drift recurs** (the owner).
   Measured on 18 October: quicktype from the TypeScript's JSON Schema
   replaces only the plain declarations, never the null and presence rules,
   `CookEntry`'s cases or `parseRecord`'s checks, and its records are refused
   by `parseRecord`; it would have saved about 5% of the bowl's Swift. If
   drift recurs, a generator of the house's own beside `swiftConstants.ts`,
   written to the house's Codable rules. Never generate the whole core:
   TypeScript under JavaScriptCore loses the JIT, and a surface would take
   seconds.
5. **Read the time range against real eggs.** The range under the certainty
   word, `predictCookTime` at 5% and 95%, stays as built until then
   (`DECISIONS.md` 97; `INFERENCE.md` §8 has the alternatives).
6. **Learn the heat-off pan's per-cook scale** once enough heat-off cooks
   tell it from `alpha`; `TAU_STANDING_SCALE` is a global 1.0
   (`DECISIONS.md` 11).
7. **Decide the colder coolings' surface from the owner's probe readings**:
   whether ice and running water take free convection in place of a held
   surface (`DECISIONS.md` 115).
8. **Cook real eggs**, and take the measurements in README §11.3.
9. **Move the web e2e to Playwright Test** if `tools/chrome.ts` and
   `tools/harness.ts` keep drawing fixes of their own: its sharding,
   waiting, retries, traces and `page.clock` replace the DevTools client and
   most of the harness; the app's hooks (`__snap`, the oscillator capture)
   move across. `git log` on the two files says when.

10. **The fit's recovery check is sensitive to its sample.** Adding the
    egg cup's kitchens took three draws of the simulated sample before
    `test_recovery` mixed under its R-hat limit; the check should pass on
    any honest sample, so it wants longer chains or a sample it was not
    tuned on.
11. **A probe reading at the egg cup's opening**, the one measurement that
    would settle `EGG_CUP_OPENED_S`. Not asked for yet: at the opening the
    yolk's centre is still climbing and the coldest point, so a reading off
    centre or late reads hot, where `probeLikelihood` and the fit's
    `probe_density` take every handling error as reading cold, which holds
    only at the peak. It needs a likelihood whose handling errors can read
    hot (`infer.ts`, its twin, the fit), and then `probeMomentFor` true for
    the egg cup.
12. **INFERENCE.md §8's certainty table as `npm run decide -- certainty`
    prints it today**: its fresh-install rows and simulated-cook figures
    have drifted from the study (Fudgy is now a wild guess, its
    neighbours 0.89).
13. **The altitude from where the cook is**, offered in Settings beside the
    number, so a new install at height needn't know its altitude (unset,
    a cook at 1500 m starting at once is 39 s out). The phone's or
    browser's position may carry an altitude (iOS's `CLLocation.altitude`;
    the web's `coords.altitude`, often null off a phone); failing that, an
    elevation lookup sends the position to a service. Asked once, on a
    tap, never at launch; the number stays the cook's to change. The
    privacy page says neither app asks for your location, so it changes
    with this, and any lookup's service is named there.
14. **Forget this cook**, for one set up wrong (a wrong water volume, egg
    temperature or start): offered at Done, or on Start again, it drops the
    egg from the log and from what is sent, and keeps its time to boil out
    of the pan's memory. Today an unanswered egg teaches the posterior
    nothing (`updatePosterior` returns on no answer), but it is still
    logged and sent, and a cold start's tapped boil is remembered on any
    end, Cancel included (`boilToRemember`), so a wrong volume files a
    wrong time to boil under it.
15. **The iPhone Duo's inner screen.** On the outer screen the app lays
    out as on any iPhone (seen on a Duo simulator, closed). Open, the
    screen is wider and the page's one column would stretch: it has no
    widest width (`ContentView.swift`), where the web caps its column at
    32rem and centres it (`styles.css`). Look at the open and half-open
    poses on a Duo simulator (the simulator panel needs access to the
    device), then cap the column at 512 pt (`.frame(maxWidth: 512)`), and
    see whether Settings' and Help's forms need it. Portrait and
    iPhone-only stay; one layout (UI.md).
16. **Report a problem** (`DECISIONS.md` 162), in both apps: a `mailto:`
    link at the end of Help, and "Report a translation problem" under the
    language menu while a language other than English is chosen. The draft
    names the app's version, its language and the platform, and the
    language menu's names the language. Its words are keys; the privacy
    page says what the draft carries. Waits for the address.

Not until the owner asks: the words in place from `copy:edit`, each key linked
to the web screens that show it and a draft previewed there (a preview build
the editor serves); dimming the time slightly while a newer answer is on its
way, never delaying the number instead; the egg lab (`tools/egg-section.html`)
as an About page; an iPad layout (`DECISIONS.md` 50); other birds' eggs, emu
first, with their own shape, composition and shell (34).

## The owner's open decisions

1. **The words not yet approved**: `npm run copy:review` lays them out, and `npm run copy:edit` edits them.
2. **The English of 1750, in both apps** (`DECISIONS.md` 17). `LANGUAGE.md`
   §6 lists the names to strike and where it departs from the guide.
3. **A public TestFlight link** (`ios/RELEASING.md`, once, step 6). The
   privacy page is live at <https://actualeggtimer.netlify.app/privacy>, and
   both apps link it. Step 6 lists App Privacy's answers (`DECISIONS.md`
   72-76).
4. **The Netlify plan and its limits.** Exhausting either free tier pauses
   the whole site: the credit-based Free plan gives 300 credits a month, the
   legacy tier 125,000 function invocations per site a month. Say whether
   the endpoint's limits suit a public link: 16 KB a body, 5,000 eggs an id
   (`MAX_SEQ`), 120 requests a minute an address (`eggs.mts`). Check what
   Netlify's request logs link to `/api/eggs/<uid>`. Delete the deploys built
   between `00186b1` and `2850f40`, which ran on the live store
   (`DECISIONS.md` 89).
5. **The open tier's weight in the population fit.** Open results get none
   for now (`DECISIONS.md` 85), and with no attested eggs 2's cap is zero
   anyway (`--open-cap`, `INFERENCE.md` §9). Every open result is kept, so a
   weight can come later, screened per id; giving it one turns the web's
   nudge back on (`DECISIONS.md` 157).


6. **The App Store's captions** (`ios/appstore/captions.en-AU.json`); then,
   with the words approved, `npm run ios:shots` again and both sizes uploaded in App Store
   Connect. A Lock Screen shot of the Live Activity can only be taken by
   hand (Simulator, Device > Lock).

7. **The address problem reports go to** (`DECISIONS.md` 162).
   `forgetmyeggs@` is for deleting shared eggs.

Waiting on someone else: a reviewer for the German.

## QA: what nobody has checked

What the e2e harnesses cannot reach: a real device, a real ear, a real egg.
Start the QA pass here.

- **On a phone, in both apps**: the − and + beside every number, repeating
  while held; the version at the foot of Settings; back to metric leaving
  1750 alone (`DECISIONS.md` 77); "boil" never a noun but for the water's
  "a full rolling boil" (111); the feedback's target, the probe's − and +
  and the room (79); "Export my results" (107); a soft yolk chosen again (83)
  and the time never falling as the doneness rises (84); the certainty word
  and its range (93, 97); the one screen from setup to Done (96-99, 108); the
  alarm sounds (101); the
  action's row (125), the bracket's band (114), the bowl (115); the web's
  setup sentence while a cook runs; on iOS, the start's, the cooling's and
  the egg's-origin panels with their moved rows (143) scrolled to and
  corrected by hand mid-cook, and at the default text size nothing under
  the action moving from idle to Done (`ios:e2e` holds the layout at the
  largest only).
- **Sharing, live.** A record posted and deleted through the deployed
  endpoint; App Attest's attested path on a phone (only the simulator's open
  tier has run); the web in Safari; an iPhone on a flaky network; Netlify's
  rate limit at work; a deletion asked offline and confirmed later.
- **The Lock Screen and the Dynamic Island**: the card ending as the cooling
  does, the 1750 alarms' titles on a real alert, the Live Activity in 1750,
  and "my guess until Rolling boil" against the island's width.
- **The alarms, on a phone** (AlarmKit's since 0.6; a debug build's
  `-alarmTest` and `-alarmSound` bring them in seconds, `ios/README.md`;
  a simulator cannot sound one): the system's question and the line under
  it; each alarm through silent mode and through a Focus, full-screen on
  the Lock Screen, as a banner over another app and over this one, with the
  chosen sound, looping, and how long it sounds if nobody stops it; one
  sound only with the app on screen, the app's ring not as well; Stop;
  taking the eggs out in the app stopping the pull's alarm; a force-quit
  and a relaunch mid-cook keeping both; the alert on a paired watch; a
  restored cook's alarms and card. With the alarms refused (Settings >
  Actual Egg Timer): the line above Cancel, and the app's ring at the pull
  and the cooling's end through silent mode and at zero media volume;
  touch to stop. And the slider's haptic tick, and whether the owner
  wants it.
- **Screen readers.** VoiceOver: the sentence and its clauses, read on iOS as links where they are drawn and again as buttons (152), the (i)'s
  Expanded and Collapsed, the slider's and the steppers' adjustable swipes,
  the bracket's words, and focus after a press. Both apps' names were read
  from the accessibility tree, not heard.
- **The 0.5.1 upgrade, on a phone**: sharing on and an egg sent under
  `v0.5.1-alpha.1`, then this build: sharing still on under the same ID,
  and "Delete shared results" reaching the eggs sent before (only the fake
  store has run it). And VoiceOver's swipe at a stepper's bound after the
  pull, which must not write a level only previewed.
- **The egg's two pictures**: its name, hint and activation heard with
  VoiceOver on a device; and, for the owner's eye, the heat map at idle,
  which shows the aimed egg as eaten, cold after ice, where the egg at the
  pull would say more.
- **The web on a phone, and Safari.** The web's checks run an emulated
  viewport in desktop Chromium: no real thumb, no Safari (locales with non-ASCII
  digits), no alarm heard, no Home Screen opening
  offline, no new build taken after a deploy.
- **The egg cup's countdown on a device**: the alarm at the opening, and the Lock Screen and Dynamic Island card counting down under
  "Eat them in".
- **The egg cup's opening** (`EGG_CUP_OPENED_S`, 120 s) is the model's
  guess: a probe in the yolk's centre as the egg is topped, with the
  seconds since the pull, says when cooks open it and whether a cup keeps
  more heat than still air. Each 30 s it is off moves soft's time by
  about 30 s.
- **Real eggs.** None cooked at a chosen time (the odds are calibrated
  against the model's own idea of cooks); none probed (the 1.0 C instrument
  sd and 0.4 C handling mean are the model's); no hot-start heat-off cook,
  which would say whether `TAU_STANDING_SCALE` 1.0 is pessimistic. Only a
  thermometer can split an egg's scatter from the cook's judging.
- **For the owner's eye**: the light scheme's mustard end, and iOS's accent
  wash on an open clause.
- **Locales measured but not pinned**: en-CA, en-IN/NZ/SG/HK/MY/PK, en-001,
  en-MX and en-BR print a time of day (en-BR also a number) differently in
  Node's `Intl` than in Apple's formatters. Safari and Foundation agree, so on
  an iPhone the two apps match; only the web in another browser may differ. A
  Czech UI's 24-hour clock abroad on iOS rests on a Foundation quirk
  (`LANGUAGE.md` §2).
