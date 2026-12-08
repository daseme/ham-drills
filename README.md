# Technician drills

[![check](https://github.com/daseme/ham-drills/actions/workflows/check.yml/badge.svg)](https://github.com/daseme/ham-drills/actions/workflows/check.yml)

<p>
<img src="docs/screenshots/home.png" width="300" alt="Home screen with sample progress: 54 questions due, an estimate of 25 to 29 of 35, an exam 16 days out">
<img src="docs/screenshots/drill.png" width="300" alt="A T6 drill card answered correctly, with the short explanation and Explain this more">
</p>

A study app for the US amateur radio license exams. The Technician drills hold all 409 questions of the 2026-2030 pool, worded exactly as on the exam, with a math deck and a schematic-symbol drill alongside; the General drills hold all 423 questions of the 2023-2027 pool (6th errata), with a math deck, a bands deck whose cheat sheet is a General band chart, and flash cards for the band edges and for the pool's scattered numbers; the Extra drills hold all 599 questions of the 2024-2028 pool (4th errata), with the ten pool figures and a math deck. All three use spaced review: a card comes back after one day, then three, then seven, and three right answers on separate days master it. Every question has a short note and a longer explanation, and every topic has a primer shown before its first new question.

Set an exam date and nothing is scheduled past it; in the last week every card comes back once more. The home screen estimates the exam score as a range and names the sections with the most to gain, and offers a practice exam drawn the way the real one is, one question per group, with the misses as a drill afterwards. Each section earns bronze, silver and gold badges, judged on every card.

It is one web page with no framework and no server. It installs to a phone's home screen, works with no signal, and keeps progress on the phone.

**Try it with sample progress:** https://hamlearn.org/technician/?demo

**Use it for real:** https://hamlearn.org/ (Technician, General and Extra). The earlier address, https://daseme.github.io/ham-drills/, still works and offers to move your progress across.

## Running it

Open technician/index.html in a browser. That runs everything except offline install, which needs the page served: run `python -m http.server 8000` in this folder and browse to http://localhost:8000/technician/.

To host it, put the files on any static host with HTTPS; GitHub Pages and Cloudflare both serve this repo. On Android, open the address in Chrome and choose Add to Home screen. On an iPhone, use Safari, Share, Add to Home Screen, and open it from that icon: Safari clears data for ordinary websites after a week without a visit.

## Releasing

Change files, then raise `APP_VERSION` in version.js. That one number is the footer's version and the service worker's cache name, so installed copies fetch the new files the next time they open online and switch at the next safe moment. CHANGELOG.md lists every version.

## Checking

    node tools/pool-check.js
    node --test "test/*.test.js"

The pool check compares every question with the official pool: the id, the stem, each option and the answer, against a committed snapshot of the NCVEC's own file (pools/technician.json, pools/general.json, pools/extra.json), each recording the file it was parsed from, its SHA-256 and the NCVEC link. All three exams match their current release exactly (Technician February 19, 2026; General 6th errata, February 4, 2026; Extra 4th errata, February 4, 2026). The check also confirms every question is well formed: four options, a valid answer, unique ids, exam counts summing to the exam's size (35, or 50 for Extra). `node tools/pool-fetch.js` downloads both pools from the NCVEC again and compares them with the snapshots, so an errata release shows up as a failure that says what changed; it runs by hand, since the NCVEC's site refuses GitHub's runners. `tools/pool-snapshot.js` then writes the new snapshot and the pool check says what to fix. The tests (Node 22 or later, no packages) cover the scheduler, the exam cap, the estimate, the badges, backups, the practice exam draw and scoring, the data layout and the demo. GitHub runs both on every push, keeps data.js and explain.js at one question or explanation per line (`node tools/data-format.js technician/data.js technician/explain.js` after editing), and shoots every screen in Chrome to compare with the baselines in test/screens; after a deliberate change to a screen, run the check workflow by hand with rebaseline on.

## Progress

Progress is stored on the phone and nowhere else. Export progress on the home screen makes a backup file; Import progress merges one back, keeping the newer record for each card.

## More

ARCHITECTURE.md explains how it works: the files, the data format, storage, the scheduler, the estimate, the badges, demo mode and the service worker. For practice exams under exam conditions, use HamStudy.org. Pool text is from the NCVEC and is public domain; the code is MIT licensed. Files in private/ are ignored by git.
