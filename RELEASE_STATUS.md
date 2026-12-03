# TournaStudio release handoff

## Current remaining-language review

The December 2, 2026 follow-up reviews the other 16 language packs and corrects
2,536 existing messages. The changes focus on tournament terminology, organizer
commands, qualification instructions, theme controls and privacy notices.

| Language | Corrected messages |
| --- | ---: |
| French | 159 |
| German | 162 |
| Brazilian Portuguese | 141 |
| Dutch | 152 |
| Turkish | 150 |
| Polish | 182 |
| Ukrainian | 180 |
| Russian | 184 |
| Arabic | 180 |
| Hindi | 172 |
| Bengali | 221 |
| Indonesian | 160 |
| Vietnamese | 136 |
| Simplified Chinese | 183 |
| Japanese | 77 |
| Korean | 97 |

The review found legal courts in playing-resource labels, musical scores,
business meetings, botanical seeds, body-part translations of aggregate legs,
and theater terms in stage configuration. Recovery text also needed care: a
Korean draft notice incorrectly described deleting the tournament, and a Chinese
notice confused an open tournament with a public one. Both now describe the
actual local draft behavior. Catalogs and override files contain the corrections.

Long participant names exposed a 24-pixel alignment difference between score
cards. Cards now stretch within each row and allow the name area to grow, keeping
score inputs aligned for two-entrant and multi-entrant matches. Hindi and Bengali
workspace headings use normal tracking and more line spacing. Stage cards label
their match count without requiring a fixed plural form. These changes do not
alter scoring logic, saved document formats or dependencies.

The sharing regression now covers all 20 languages. It checks localized counts,
selected-option text width at four screen widths, accessible scope descriptions,
text-alignment labels and unchanged persisted results after switching language.
It also verifies translated scored/conceded standings columns and their saved
numeric totals. The second visual pass corrected literal prepositions in these
columns and longer help that still used unrelated meanings of sports terms.
The new score-layout regression checks two and five entrants in seven scripts
at mobile, tablet and desktop widths. Both layout cases failed against the
previous build before the fix.

Local `npm run check` passed TypeScript, ESLint, 1,630 unit/integration tests,
12 catalog-tool tests and the production build. Four release-packaging tests
passed. All 18 added catalogs retain their 3,607 source keys. The existing
large-bundle warning remains; the app still bundles its catalogs for offline use.

All 102 focused language/score-layout cases passed across Chromium, Firefox and
WebKit. After the final wording edits, all 153 cases in the language, scoring,
stage-editing, display and accessibility run passed without retries. These runs
cover 195 distinct browser cases. The final run includes the translated standings
totals and all 20 language packs on the exact publication build.

The baseline and rebuilt visual sweeps each covered 528 views across 11 scenes,
16 languages and widths of 320, 768 and 1440 pixels. Each sweep passed 176
automated accessibility scans. After the last wording corrections, 336 further
views of rules, standings, schedules, sharing, structure, themes and help passed
112 scans. Independent reviewers inspected representative screenshots for every
reviewed language and confirmed the final bounded corrections in the built app.

Publication includes 112 files and 101 precache entries. Local file hashes match
the publication manifest; the secret and authored-text scan found no issues.

This is a targeted contextual review by agents. Native-speaking human
proofreading and physical-device font checks remain unverified. Browser-native
file, number and date controls can use the device language. CI remains disabled;
publication uses the locally prepared files in `main/docs`.

## Previous translation refinement

The December 2, 2026 follow-up corrects 407 existing Italian messages and 404
Spanish messages. The Persian pass clarifies participant counts, final resets,
ranking criteria, penalties, backups and recovery instructions. Sports terms now
distinguish competition brackets, courts, draw pots, recorded scores and multi-leg
ties from unrelated meanings.

Sharing uses compact option names with wrapping, accessible descriptions. Narrow
panels stack their controls. Text alignment and schedule labels have explicit
context, and the generic sport label no longer shares an action-button message.
Stage counts use a label followed by the number, avoiding incorrect singular
phrasing. No competition algorithms, stored schemas or dependencies changed.

The local `npm run check` passed TypeScript, ESLint, 1,630 unit/integration tests,
12 catalog-tool tests and the production build. Four packaging tests passed.
The identity-label follow-up also passed its six focused unit tests. Every added
catalog covers 3,607 messages. The existing large-bundle warning remains.

The new browser regression checks selected-option text width, accessible scope
descriptions, context-specific labels and unchanged saved results after language
switches. Its missing-description assertion failed on the previous release as
expected. Visual captures cover creation, match filters, set entry, backups,
rules, standings, scheduling, sharing, structure, themes and help in Persian,
Italian and Spanish. Independent reviewers inspected the rendered pages and
corrected further context errors. Browser-native controls can follow the device
language; these checks do not claim complete native-speaking human proofreading.

The first browser run passed 199 of 201 cases. Two Italian checks read the final
catalog while the preview still served the earlier build; both passed after the
rebuild. The final translation, structure and display run passed 41 of 42 cases.
The remaining Firefox case failed while closing its browser context, then passed
in a fresh single-worker run without a code change. Across these runs, 216 distinct
cases passed in Chromium, Firefox and WebKit. Final visual checks captured 99
views at 320, 768 and 1440 pixels and passed 33 automated accessibility scans.
Sharing controls were also tested at 390 pixels. A suspected blank disabled
backup button proved to be a full-page capture artifact; fresh viewport checks
at 320 and 1440 pixels showed its label, icon and focus correctly.

The publication contains 112 static files and 101 precache entries. Local
manifest verification passed for every file.

GitHub Actions remains disabled. Publication uses locally prepared `main/docs`
files. See [LOCALIZATION.md](LOCALIZATION.md) for message-editing instructions.

## Previous organizer workflow release

The December 2, 2026 release adds optional creation recovery, protected in-memory
match drafts, confirmed Save and next, labeled set-score rows, grouped workspace
navigation, remembered standard-mode views, court/referee/time filters and direct
backup downloads. Creation includes format suggestions; draw controls are grouped
by purpose. Update preparation can verify the recipient's previous file and keep
its revision hash pinned across later local saves. Short recovery help is
translated, and interval/size labels use locale-aware unit formatting.

The local `npm run check` passed TypeScript, ESLint, 1,630 unit/integration tests
across 131 files, 12 catalog-tool tests and the production build. Four
release-packaging tests passed. Each added language catalog covers 3,606 messages;
selected new and reused sports terms were corrected after screenshot review.
The prepared bundle contains 112 files and 101 precache entries. The build still
reports its existing large-chunk warning; no new dependencies were added.

The full Chromium run exercised 423 cases. Eight older expectations needed
updates for deliberate draft warnings, revised labels, expanded help and trusted
keyboard activity. All eight passed in the follow-up run, which passed 213 cases
across Chromium, Firefox and WebKit without retries. Three added backup/update
cases bring verified Chromium coverage to 426 distinct scenarios across these
runs; the Firefox and WebKit runs each cover 71 selected scenarios.

The visual review captured 76 views of creation, workspace filters, set entry
and backups. English, Persian, Spanish and Italian were checked at 320, 390, 768
and 1440 pixels, with Arabic, Hindi and Japanese samples at 320 pixels. Twenty-eight
focused automated accessibility scans found no violations. Independent screenshot
inspection found misleading translated sports terms and uneven advisor input
baselines, which were corrected. These checks do not certify every device or
every possible organizer-written string.

The publication build also passed all 21 backup/update cases across the three
engines. Final Spanish/Italian captures at 320 and 1440 pixels passed four more
accessibility scans and confirmed the advisor input baselines align within one
pixel. Recipient JSON containing a snapshot link in a text field has a separate
passing import regression.

The behavior and remaining human review tasks are recorded in
[UX_WORKFLOW_REVIEW.md](UX_WORKFLOW_REVIEW.md). Native-speaking proofreading,
observed organizer sessions, human screen-reader speech review and physical-device
font checks are not claimed as completed by automated tests.

GitHub Actions remains disabled. Publication uses locally prepared `main/docs`
files; hosted verification is recorded with the GitHub release after publishing.

## Previous language release

The November 8, 2026 release replaces the English/Persian toggle with a
20-language menu, including Italian and Spanish. The 18 added catalogs each
contain 3,517 interface messages. Switching loads the selected pack before
updating text, direction and formatting; it preserves entered forms and saved
tournament data. Failed downloads can be retried. All packs are bundled and
available offline after the application cache completes.

The local `npm run check` passed TypeScript, ESLint, 1,523 unit/integration tests
across 122 files, 12 catalog-tool tests and the production build. All four
release-packaging tests passed. The refined build contains 100 precache entries
and 111 publication files. Catalog and build checks were repeated after the
last terminology corrections.

The browser review covered all 20 languages on the welcome page and all three
creation steps at 320, 768 and 1280 pixels. The 36 multilingual cases across
Chromium, Firefox and WebKit cover persisted selection, offline packs, saved
scores, RTL, locale-aware search, notices, delayed downloads and retry behavior.
One WebKit storage-permission test needed a prototype-level mock; its corrected
case passed. The 87 existing regression cases across the three engines also
passed, including Pétanque, groups, exports, presentation and accessibility.

Independent screenshot reviews covered the main European languages, Persian,
Arabic, Hindi, Bengali, Chinese, Japanese and Korean. The review found and fixed
Russian creation-step overflow, Dutch/Indonesian demo-header overflow and header
collisions. Focused final captures verified the fixes in the actual built app.
Translation coverage does not certify natural phrasing: the new catalogs began
as automated drafts and still need full native-speaking human proofreading.
See [LOCALIZATION.md](LOCALIZATION.md) for the language list, font behavior and
contribution instructions.

GitHub Actions remains disabled. Publication uses locally prepared `main/docs`
files; hosted verification is recorded with the GitHub release after publishing.

## Previous Pétanque release

The November 7, 2026 Pétanque release adds the club ranking preset, clearer Rules
controls, on-screen ranking explanations and the actual ranking totals in
exported graphics. The existing standings algorithm and data schema remain
unchanged. Normal tied scores remain invalid when draws are disabled; equal
standings totals retain shared ranks. See [PETANQUE_REVIEW.md](PETANQUE_REVIEW.md)
for the reproduced example, test coverage and compatibility boundaries.

The final `npm run check` passed TypeScript, ESLint, 1,389 unit/integration tests
across 115 files and the production build. All four release-packaging tests
passed. The prepared bundle contains 93 files and 82 precache entries.

Production-bundle browser runs passed 99 cases with no retries: four new
Pétanque workflows in each of Chromium, Firefox and WebKit, plus 87 broader
Chromium regressions. English/Persian standings, Rules and result dialogs were
checked at 320, 390, 768 and 1280 pixels. Eighteen automated accessibility scans
found no AA violations. Narrow tables retain their own horizontal scrolling.

GitHub Actions remains disabled. Publication uses locally prepared `main/docs`
files; hosted verification is recorded with the GitHub release after publishing.

## Previous grouping release

The November 6, 2026 grouping release fixes home/away balance in newly generated
round robins and round ordering in the match desk. Sorting happens before
pagination, so early fixtures from other groups stay ahead of later rounds.
Saved draws, results, qualification references and the data schema are unchanged.
The audit and its boundaries are recorded in [GROUPING_REVIEW.md](GROUPING_REVIEW.md).

The final `npm run check` passed TypeScript, ESLint, 1,344 unit/integration tests
across 112 files and the production build. Four release-packaging tests passed.
The new suites add 105 unit tests and seven browser workflows. The build contains
81 precache entries and 92 prepared publication files.

The final production-bundle browser runs passed 135 cases: 55 in Chromium,
40 in Firefox and 40 in WebKit, with no retries. They cover group creation,
participant limits, manual and pot draws, restrictions, standings, playoff and
wildcard qualification, result isolation, reload and ordered pagination.
The broader Chromium run also passed sharing, vault, offline and presentation
checks. A separate visual capture check passed for all 16 viewport/language views.

Independent visual checks covered English and Persian standings and fixtures at
320, 390, 768 and 1440 pixels. The review found the round-order defect, then
verified its correction in a second pass. No additional text overlap, clipping
or page overflow was found. Narrow tables retain horizontal scrolling.

GitHub Actions remains disabled. Publication uses the locally prepared `main/docs`
bundle. Hosted verification is recorded with the
[GitHub releases](https://github.com/tournamentstudio/tournamentstudio.github.io/releases).

## Previous welcome-page release

The November 6, 2026 welcome-page release gives new visitors a working tournament
example before asking them to create their own. The design and independent
reviews are recorded in [LANDING_REVIEW.md](LANDING_REVIEW.md). Earlier workflow
and interface reviews remain in [UX_REVIEW.md](UX_REVIEW.md) and
[UI_REVIEW.md](UI_REVIEW.md).

## Publication

- App: [tournamentstudio.github.io](https://tournamentstudio.github.io/).
- Repository: [tournamentstudio/tournamentstudio.github.io](https://github.com/tournamentstudio/tournamentstudio.github.io).
- GitHub Pages serves prepared files from `main/docs`.
- GitHub Actions remains disabled; there are no repository CI workflows.
- The hosted app needs no development server running on my computer.

## What changed

First-time visitors see a full-width welcome page with a playable four-team
bracket. Choosing a result advances an actual winner through the existing
competition engine. A champion announcement and reset finish the example.
Nothing from the example is written to the local tournament library.

Football, Esports and Gol Ya Pooch programs use the existing original game
artwork at a larger scale. Each opens an editable creation setup. Phone layouts
use shorter landscape covers. The page explains local files and independent
shared copies without invented testimonials or activity counts.

Returning organizers keep their library, including protected and trashed
entries. The initial database read now finishes before choosing the page.
Commands wait for that decision before becoming interactive. Slow storage shows
loading, and failed storage offers retry. This avoids both a welcome-page flash
and controls moving during an early interaction.

English and Persian have separate headline treatment, with more room for
Persian glyphs. Score fractions keep their numeric direction. Keyboard focus
follows sample results and reset, and Try a match brings the control into view
on a short phone screen. The README image is an actual rendered screenshot.

No dependency, competition rule, cryptography or stored-data format changed.
The scoring engine remains lazy-loaded until the example is used.

## Verification

TypeScript, ESLint, the production build and 1,239 unit/integration tests across
108 files passed. Four release-packaging tests passed. The bundle has 81 precache
entries; all 92 prepared publication files are checked by SHA-256.

The final production-bundle runs passed 144 browser cases: 112 in Chromium,
16 in Firefox and 16 in WebKit. The Firefox and WebKit cases cover welcome,
the playable example and initial-library recovery. The broader Chromium run
also covers the existing organizer workflows listed below.

The welcome page was inspected in English and Persian at 320, 390, 768 and
1440 pixels, with keyboard, reduced-motion, overflow and automated WCAG A/AA
checks. Three independent reviewers covered visual direction, the creation path
and responsive accessibility. A second critique led to shorter phone covers,
contrast corrections and clearer focus behavior.

The browser checks cover the new page plus existing creation, match control,
group playoffs, Swiss, Gol Ya Pooch, sharing, encrypted backups, offline use,
local presentation updates, timezone review and saved-data recovery. Two new
fault-injection cases exercise delayed and failed IndexedDB reads. They check
that an existing library never briefly appears as a new visitor's empty browser.

Early runs found outdated import-command assertions and the initial library
interaction race. Those were corrected. One simultaneous test run also removed
another run's trace files; later runs use separate output directories. Concurrent
Firefox launches stalled, so final Firefox checks run serially. The first storage
failure fixture targeted a cursor API that the browser bypassed; it now intercepts
the actual native read transaction. No retries or timeouts were relaxed.

Repeat the checks locally:

```sh
npm run check
npm run test:release
npm run test:e2e
```

Before and after screenshots and logs are retained in the ignored local audit
folder. Hosted verification is recorded with the
[GitHub releases](https://github.com/tournamentstudio/tournamentstudio.github.io/releases).

## Review boundaries

Passing checks do not establish that every possible input is free of bugs.
Visual review used desktop engines with resized viewports. Physical phone
keyboards, spoken Persian with assistive technology and usability sessions with
organizers remain useful follow-up work. There is no independent accessibility
certification or measured claim about visitor conversion. The focused browser
runs are not every browser test in the repository.

## Returning to development

Use the existing `main` checkout and inspect it before changing anything:

```sh
git status
git pull --ff-only origin main
npm ci
npm run dev
```

Stop the development server when finished. Run local checks, prepare the static
bundle with `npm run pages:prepare`, commit source and prepared files together,
push `main`, then verify the actual Pages deployment and its assets. Do not
enable CI. Documentation-only updates need no new application build.

Tournament data belongs to its browser profile. A GitHub commit is not a backup
of that data. Export `.tourney` files and keep encrypted-backup secrets separately.
Shared snapshots are independent copies; live updates work only between tabs in
the same browser profile. Browser storage can be cleared or evicted. See
[PRIVACY_AND_SECURITY.md](PRIVACY_AND_SECURITY.md).
