# Architecture

One shared app, and a folder per exam holding that exam's settings and questions. No framework, no build step, no server: the files in the repo are the files that ship.

## Files

| File | What it holds |
|---|---|
| index.html | The splash page at /ham-drills/: a link to each exam's app and to the Technician demo, two facts in the footer (no account, works offline) and links to Resources, HamTube and About |
| about.html | Who built the site and why, what it is and is not, where progress lives, where to report a problem; off the splash, no script, not cached |
| resources.html | A page of outward links off the splash: the ARRL, Bay Area clubs, NERT and CERT, the FEMA courses; no script, not cached |
| sitemap.xml | The seven pages, with absolute addresses, for Google Search Console; nothing links to it |
| app/app.js, app/app.css | The whole app: script and styles, shared by every exam; names no exam |
| app/sw-core.js | The service worker every exam shares |
| technician/index.html | The Technician page: preloads the fonts, then loads version.js, its exam.js and data.js, then app.js, all deferred |
| technician/exam.js | `window.EXAM_CONFIG`: Technician's names, pool years, question count and pass mark, storage namespace, figures, demo plan |
| technician/data.js | `window.DECKS` (the twelve sections) |
| technician/explain.js | `window.EXPLAIN` (the longer explanation for each question); app.js fetches it after the first screen, so a first visit has less to download before home |
| technician/sw.js, technician/manifest.webmanifest | Technician's cache name, then the shared worker; its home-screen install |
| general/ | The same files for General: its own exam.js (storage `hamgeneral:`, cache `hamdrills-general-v`, figure G7-1, the band chart, no demo) and data.js (G1 to G0, Math, Bands, Edges and Facts, 423 pool questions) |
| extra/ | The same files for Amateur Extra: its own exam.js (storage `hamextra:`, cache `hamdrills-extra-v`, 50 questions with 37 to pass, no demo), data.js (E1 to E0 and Math, 599 pool questions) and figures.js, the ten pool figures as `window.EXAM_FIGS`, loaded before exam.js and precached through `self.EXAM_FILES` |
| forward/ | The content of the daseme/ham-technicians-drills repository: the old address forwards here, and its last service worker retires the old offline copy |
| general/ohms-law-drill.html | A standalone Ohm's law and power drill: generated problems, worked solutions, its own tallies in `hamgeneral:ohms`; linked from the Math deck through `EXAM_CONFIG.extras` and precached through `self.EXAM_FILES` in general/sw.js |
| wrangler.jsonc, .assetsignore | Cloudflare's settings for serving the repository at hamlearn.org, and the list of what it leaves out (tests, tools, docs); GitHub Pages ignores both |
| version.js | `APP_VERSION`, the one version number for the repo; read by the footers and the service workers |
| icons/, fonts/ | Shared icons and bundled typefaces; icons/og.png is the 1200 by 630 share image every page's Open Graph tags name, not precached |
| pools/ | A snapshot of each exam's official pool, parsed from the NCVEC .docx with its source recorded (file, SHA-256, link, the page's file list); one question per line |
| tools/pool-check.js | Checks an exam's data.js (`technician`, `general` or `extra`) against its snapshot, every question; given the .docx, also checks the snapshot is that file's |
| tools/pool-snapshot.js, tools/pool-fetch.js | Write a snapshot from a .docx; download the pools from the NCVEC and compare them with the snapshots (by hand: the NCVEC's Cloudflare refuses GitHub's runners, so the pool-watch workflow is manual) |
| tools/data-format.js | Writes data.js and explain.js in their fixed layout, one question or explanation per line; `--check` is what CI runs |
| tools/pool-parse.js, tools/pool-import.js | Read an NCVEC pool .docx; print one section as a data.js deck skeleton, stems and options verbatim |
| tools/figure-svg.js | Writes an exam's figures.js from the NCVEC's own SVG drawings of the pool figures: classes and ids made each figure's own, black to currentColor, label clip boxes dropped |
| tools/docx-text.js | Reads a .docx's paragraphs with no dependencies (a .docx is a zip) |
| tools/og-image.mjs | Draws icons/og.png in headless Chrome from the bundled fonts; run by hand when its wording changes |
| test/ | Node tests; test/harness.js loads app/app.js with an exam's files into a stub page |
| tools/screens.mjs, tools/compare-screens.mjs | Screenshots of every screen in headless Chrome, compared pixel for pixel; the clock stands still and the version is masked, so a screen changes only when the app does |
| test/screens/ | The screenshot baselines, made only by the CI runner's Chrome: run the workflow by hand with rebaseline on |
| .github/workflows/check.yml | Runs the pool check, the layout check and the tests on every push and pull request, and shoots the screens and compares them with the baselines |

Every page's head carries a description, a canonical address and Open Graph tags. Those tags and sitemap.xml name the site's host, https://hamlearn.org/, on both addresses, so search engines treat the GitHub copy as a duplicate of the new one. A page other than a folder's index is named without .html (`/about`), which is where Cloudflare serves it; test/front.test.js keeps each canonical's path matching its page. The picture in icons/og.png still shows the old address; tools/og-image.mjs draws it.

## Data

Each deck in `DECKS` has an `id` (`t1` … `t0`, `g1` … `g0` or `e1` … `e0`, `math`, and `symbols` for Technician), a display `code`, a `name`, and `exam`, the number of the exam questions it supplies (35 in all, 50 for Extra) (0 for Math and Symbols, whose questions already sit in the pool sections). Question decks hold:

- `Q`: questions as `[id, stem, [four options], answer index, short note, figure?]`. Text is HTML. The figure is the key of a drawing in `EXAM_CONFIG.figures.FIGS`. The pool parser finds it from "Figure E7-1" in the stem; three Extra stems hide it (E7G02 "the circuit in E7-3", E7G07 "Figure E73", E9B04 "Figure E92") and carry the field by hand.
- `G`: group names, keyed by the three-character group (`T1A`).
- `P` and `CON`: the primers ("basics") as `[title, html]`, and which primer each question belongs to.
- Math adds `F` (worked formulas) and `cheat` (a formula sheet). An `F` entry is `[formula, legend, steps?, mistakes?]`: a step is `[rule in words, calculation]` or a heading string, and the mistakes map a wrong option's index (in the pool's order) to a note naming the slip that produces it. The box shows wherever the question is drilled, its pool section included (`mathF`). Symbols has `S` instead of `Q`: `{n, def, f, d, t}` per symbol. A flash-card deck has `flash` instead: `{n, a, t, k?, p?, q?}` per card (name, the back's text, a hook, a short key, the card's own prompt line, source question ids); the key, or the name when there is none, is the card's review-record key, so `srs:edges` reads `{"40-range":{...}}` and `srs:facts` reads `{"faa":{...}}`, where the `n` inside is the answer count as on every record. Give a card a key when its name might be reworded, since a renamed key resets the card. A flash deck may set `prompt`, the line above every card's name, which a card's `p` overrides. A deck rebuilt from different cards sets `gen` (Edges is 2): badges carry the deck's generation, and one from another generation is dropped at startup and ignored on import, since "every card seen" meant other cards. `EXAM_CONFIG.art[deck id]` may map a card to a drawing: General's Edges deck gets the bar of the band a card names or answers with.
- A deck with no exam count may set `intro` (its study-page line) and `cheatName` (the label on its cheat sheet). A cheat sheet can also come from exam.js, under `EXAM_CONFIG.cheats[deck id]`: General's Bands deck gets its band chart that way, drawn by `bandChart()` from the `BANDS` table (Part 97 §97.301(d), §97.305(c), §97.313, Region 2), which the config also exposes as `bands` for the tests.

Explanations and notes follow plain-language limits (ISO 24495-1, with ASD-STE100's countable rules as house limits): no sentence over 25 words, no paragraph over 6 sentences, the active voice where it names who does what; test/plain-language.test.js checks every piece of learner-facing text: explanations, notes, primers, cards, symbols, math steps, intros and cheat sheets. The pool's own question text is exempt.

data.js and explain.js were produced once from the NCVEC pool and are maintained by hand, one question or explanation per line so a fix diffs as the lines it touched; `tools/data-format.js` rewrites the layout and CI refuses a file that strays from it. `tools/pool-check.js` is what keeps the content honest: every push compares every question with the committed snapshot of the official pool, and all three exams match their current release exactly. `tools/pool-fetch.js`, run by hand, re-downloads the pools from the NCVEC and fails when a file or the NCVEC's file list changes.

## Storage

Progress lives in `localStorage` on the device and nowhere else. Every read and write goes through `get` and `put`, which add the namespace: `hamdrill:`, or `hamdemo:` in demo mode.

| Key | Value |
|---|---|
| `srs:<deck id>` | One record per card: `{lv, due, last, fail, n, w, ts}` |
| `badges` | `{<deck id>: {1: day, 2: day, 3: day}}`, the day each rung was first earned |
| `examDay` | The exam date, or absent |
| `passed` | `{day}`, the exam's day once the learner says they passed, or absent |
| `prefs` | `showEst`, `showDate`, `haveFRN` |
| `exams` | The last ten practice exams: `{day, right, missed:[[deck, id, answer given]], secs, est}` |
| `days` | `{<day>: {d, n, x}}`: for each day touched, the pool reviews due at its first touch, the distinct items answered (never lowered), and whether a practice exam was finished |
| `hooks` | `{<question id>: text}`, the learner's own memory hooks, at most 280 characters each |
| `seeded` | Demo mode only: the sample has been created |

A practice exam in progress sits in `sessionStorage` under `<namespace>exam` (ids, answer orders, picks, start time), so a reload comes back to it; Finish and Back clear it.

Records are checked by `validRecord` on import and the first time a deck is read: `lv` and `due` must be whole numbers in range, the other fields the right kind when present, and only those seven fields are kept; `due` is clamped to today plus the longest interval and `last` and `fail` to today. A damaged record, or one for an id no longer in the deck, is dropped.

Days are whole numbers, local days since 1970 (`dayNum`), so "due today" never depends on the hour.

Export writes the same records to a JSON file, with the badges, the exam date, the pass, the practice exams and the hooks; import merges records card by card, keeping whichever was answered more recently (`mergeSrs`), and takes the exams only when there are none yet, the pass only when none is recorded, and a hook only for a question with none. The file also carries the settings (`prefs`, `set`, and General's `ohms`), which `mergeSettings` gives only to a device that has stored none of its own. `importData` does all of this, for a file and for a move link alike.

### Two addresses

The same files are served at https://daseme.github.io/ham-drills/ (GitHub Pages) and https://hamlearn.org/ (Cloudflare, from wrangler.jsonc), and a push to main updates both. A browser keeps each address's `localStorage` apart, so progress does not follow by itself. Never set a custom domain in the repository's GitHub Pages settings: the old address would redirect, and the progress stored under it could no longer be reached.

At the old address (`MOVE.from`) home offers the move while `MOVE.open` is true (it has been since version 85); with it false, `?move` in the address still shows it. `moveUrl` puts the export, as base64url, after `#move=` in a link to the same exam at `MOVE.to`; a fragment is never sent to a server. The old address records the day in `moved` and from then on shows a line pointing to the new one. On arrival the app takes the fragment out of the address, checks it is this exam's backup and holds it in `ARRIVING`; home asks, and only "Bring it over" calls `importData`. Since an import merges, a second move or a move onto newer progress loses nothing.

One move carries every exam. Each exam.js lists the other exams in `others` (id, namespace, backup name, short name; test/move.test.js keeps them matching). `alsoMoving` packs another exam's stored values as they are, in the shape of a backup, under `also`, and the old address marks that exam `moved` too. On arrival, "Bring it over" stores each such backup under `hammove:<exam id>`, outside any exam's namespace; that exam's own app, which has the decks to check the records against, imports it at its next start (`takeWaiting`) and removes it. An iPhone home-screen icon keeps its own storage apart from Safari's, so a learner there moves by Export progress and Import progress instead.

## Scheduler

`IV = [0, 1, 3, 7, 16, 35]` is the interval table in days, and level 3 (`MASTER`) is mastered. `step(record, ok, day)` is the whole scheduler, a pure function; `record` applies it and saves.

- Right on a new day: up one level, due in `IV[level]` days.
- Right again the same day: no change, so mastery takes right answers on three separate days.
- Wrong: level 0, due today.
- Right later the same day as a miss: still level 0, due tomorrow.

`capInterval` applies the exam date: nothing is scheduled on or past the exam, and inside the last week each interval is at most half the days left, so every card comes back at least once more.

## Quick set

`QUICK` is 20, one sitting. When more is due than the set holds, `withOldest` gives the last quarter of it (`oldShare`: 5 of 20, 3 of 10) to the due cards with the oldest `last`, whatever their level, so a backlog served weakest first cannot starve the well-known cards; `warmUp` does the same. `quickSet` picks it: pool reviews due today ordered by last answer a miss (`lastMissed`), then level, then due day, cut at 20; with fewer, questions not yet met from the first pool section that has any, in teaching order (`freshIn`: by the order of the section's primers); with every question met and still fewer than 20, cards not due yet (`extra`), lowest level first, those answered today last, so the set is never empty while any question has been met. `#quick` runs it as a list drill, reviews shuffled and new questions after with their basics. The screen carries one counter, "11/20", and nothing else: no subtitle, review line or score, and a miss is recorded but not repeated, so the set is exactly its size. `record` takes the miss with `rest`: level 0, due tomorrow, so a finished set adds nothing to today's due count. Its end screen says Done, with Done for today, and Another set while `quickSet` has more.

Home's one button is always the set ("Quick 20"), on day one and with nothing due alike. Beside it, whenever the set holds more than 10, is "Quick 10" (`SHORT`, `#quick10`): the same pick cut at 10, with the same screen and end, and Another set there is another 10. The set taken last is kept (`set` in storage, read by `lead()`): its button comes first and solid, the other second and outlined, and it sizes the headline, `badgeCount` and the exam pace line, so home fits a 10-a-day learner and a 20-a-day one without a setting. Once more is due than `lead()` the headline is that size, the count of everything due sits only in the link to `#due`, and the section rows show their due counts small and muted (`due quiet`). With nothing due, tomorrow's count is a small line under the buttons. The small line above them says "Today's in." whenever the day is met. The hardest-questions line sits below the week strip and the plan block. A section drill with Due today on takes all its due reviews and at most 20 new questions per run. The day's floor stays 10. With an exam date, the plan block adds a line when the questions still new exceed `lead()` times the days left.

## Week

`days` is the log the home strip reads. A day is met when `x`, or `n >= floor`, with `floor = d >= 1 ? min(10, d) : 10`; the week runs Monday to Sunday (`weekday = (day + 3) % 7`), five met days make it, and `weeksInARow` counts made weeks back from last week, plus this one once made. Days before the log's first entry are neither studied nor days off, but they use up the week's slack. `record`, `saveExam` and home's first visit of a day write the log; with no log at all, the last fourteen days are rebuilt from the records' `last`, at startup (just before the first screen, since a deck saved on the way updates the icon badge) and after an import, each with `d = n`: what was due is unknown, and a day the learner showed up keeps its credit. An entry dated after today is dropped on load.

## Exam day

`examToday` is true when the exam date is today or the pass was recorded today; `examEve` when the date is tomorrow; `noTom` is either. Under `noTom` nothing gives tomorrow's count: home's small line (the eve says "Your exam is tomorrow."), the drills' status lines (`tomTail`), end screens (`backLine`) and empty screens (`restTip`), and `badgeCount`, which is 0 all exam day and carries only today's reviews on the eve. Under `examToday` home leads with "Exam day. Good luck." while the date stands, and drops the due headline, "review all", the untouched-sections note and the week line (the dots stay); while the date stands `quickSet` returns `warmUp` marked `warm` (home's buttons and the drill's title then read "Warm-up 20" and "Warm-up 10"), the seen pool cards ordered by not answered today, last answer a miss, most missed among the unmastered, level, due day, with no new questions (with nothing seen it is the ordinary set); the warm-up drill retries a miss and records it without the rest to tomorrow. The plan block says what to bring and offers "Say how it went", which sets `askNow` (memory only) so `askBlock` shows the day-after card early; its third answer there only closes it. The estimate keeps its range without "Most to gain", a miss is always "Not quite.", and the line on what to bring is `EXAM_CONFIG.bring`. Saying how the exam went, either way, marks the exam's day met (`satDay` sets `x`). On the eve home leads with "Exam tomorrow" in place of the due count, links "review everything due" without the number, and leaves the pace line out. `tools/screens.mjs` shoots home on both days (`@0`, `@1`). The scheduler is unchanged: `capInterval` does not cap on or after the date.

## Passed

From the day after the exam date (`askPassed`), home shows a card asking whether the exam was passed, with three answers. Yes (`markPassed`) stores `passed` with the exam's day, clears the exam date and opens `#passed`. Not this time clears the date and sets `missedNote`, kept in memory only: home shows a kind word, the hardest-questions drill, the practice exam and the date picker until a date is set or the note is closed. I haven't taken it yet clears the date and opens the picker. With no date set, the plan block offers "I passed" once the estimate shows, so the celebration does not depend on a date.

`celebrate` draws the screen. A fixed layer that takes no taps holds 44 burst pieces thrown from the tower's tip, 90 falling pieces and 7 balloons, each with its own place, colour and timing. The badge tower pulses its three arcs and sends three rings outward. Under the heading come the app's line, `passTally` (answers given from the records' `n`, days studied from the day log, pool questions mastered; zeroes left out) and `EXAM_CONFIG.passed`: `steps`, each exam's next steps, and `links` as `[label, address]`. The steps were checked against 47 CFR 1.1102, 97.5, 97.9 and 97.119 and the ARRL's fee page in December 2026. With reduced motion nothing moves: no burst, no rings, and the pieces sit in a band behind the tower.

## Estimate

`estimate` returns a low and a high for the exam (35 questions, 50 for Extra). Each pool section contributes its exam count times a weighted share of its cards: mastered, answered right at least once, missed, or unseen. Two weightings (`EST_W`) give the range; unseen cards count as a guess (0.25) in both. It also names the two sections with the most to gain.

## Badges

`tierNow` judges a deck on every card: bronze when all are seen, silver when none sits at level 0, gold when all are mastered. `awardBadges` records each rung the first day it is reached, and a rung once earned is kept. The badge shows dimmed while `tierNow` is below the best rung earned.

## Screens

The page is a hash router (`route`): home, `#quick` (the quick set), a deck's drill (`#t1`), a primer drill (`#t1/p/<key>`), study pages (`#t1/study`, `#study`), `#due`, `#hard`, `#symbols`, a flash-card deck (`#edges`, `#facts`), `#about` (How it works), `#passed` (the celebration, only once `passed` is stored), and the practice exam (`#exam`, `#exam/result`, `#exam/missed`). Each screen function rebuilds `#app` from a template string. In-app moves push history entries carrying their depth, so the phone's Back button retraces them.

In a drill, reviews come first, shuffled; new cards follow grouped by topic in pool order, each topic's primer shown before its first new card. Answer order is shuffled except where an option reads "All these choices are correct". A list drill (`drill({cards})`, used by `#hard` and `#exam/missed`) runs the cards it is given in that order, due or not. A miss comes back four places on as a repeat (`re`), which counts for nothing on the first-try score. The three counter lines are shared (`sessionLine`, `posLine`, `scoreLine`): the session line counts the session's own start pool (`startPool`, set in `start`), so it reads "N due today, M still to get right" and M never exceeds N however the day rolls over; the position counts the list with its repeats; the score counts distinct items. Each group chip in a section drill counts the cards whose last answer was a miss (`lastMissed`: level 0 with `due` still equal to `fail`).

At two stopping points a section drill names where to go next (`moveOn`): the first other pool section with questions not yet met, or failing that the reviews due in other sections. One is the end screen or the empty screen once every card in the section is seen and none is due; the other is the end of a pass with Due today off. It is a line and a button, never a gate, and mixed, list and primer drills do not show it.

`hardCards` lists the pool and math cards missed at least twice (`w`) and not mastered, hardest first, one entry per question id.

## Practice exam

`examDraw` picks one random question from each group in pool order, which is how the real exam is built: 35 in all, 50 for Extra. Every pool has exactly as many groups as its exam has questions, and each section's group count equals its exam count. The screen is a continuous scroll of every card: the current one full size with an amber border and shadow, the rest at 70% opacity and 97% size, with `aria-current` on the current card and the keyboard-shortcut id `ans` on its answers alone. A tap or a keyboard focus makes a card current. `examScore` turns the picks into right, missed (with the answer given) and per-section counts; unanswered counts as wrong. Results never touch the review records; the misses are offered as a list drill, which does.

## App icon badge

`badgeCount` is the pool reviews due today, or the cards due tomorrow once today's are done, and never more than 20. `updateBadge` sets or clears the icon badge from `saveSrs`, `home` and the page going hidden; it does nothing in demo mode or where the Badging API is missing. iOS shows the badge only after notification permission, asked from a line on home that appears on an installed iOS copy; Chrome for Android has no Badging API.

## Demo mode

`?demo` switches the namespace to `hamdemo:` and seeds a learner three weeks in (`seedDemo`). The learner is simulated day by day through `step` from fixed per-deck seeds (`DEMO_PLAN`, `DEMO_SEED`), so every record is one the scheduler could have written and badge dates are the days they were earned. Dates are relative to the visit, so the demo looks the same any day. test/demo.test.js pins the result.

## Offline and releases

Each exam's sw.js sets its cache name (`hamdrills-technician-v`) and imports app/sw-core.js, which precaches the exam's files and the shared ones under `<name><APP_VERSION>` and answers every request from cache (`ignoreSearch`, so `?demo` works offline). On activation it deletes only its own older caches: every site on daseme.github.io shares one origin, and so one set of caches and one localStorage. The old address's `hamdrill-v*` caches are left to the old address. Cloudflare redirects an address ending in .html to the one without; a browser will not open a page from a stored redirect, so `precache` stores a redirected response as a plain copy under the name the app asks for.

To release, change files and raise `APP_VERSION` in version.js. The new service worker installs, takes over, and the page reloads at the next safe moment (on home, or when the app goes to the background), with a toast naming the version.

## Why no framework

The app is twelve decks and a few screens, read on phones, often offline. A single file with template strings loads instantly, needs nothing installed to run or change, and can be opened straight from disk. A framework would add a build step and dependencies to keep current without making any screen better. That would change if the app grew real shared state across many screens, accounts, or sync between devices.
