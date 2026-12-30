# SeatCraft — Exam Seating Optimizer
## Project release — functional demonstration

**Student:** Arsalan Soparkar  
**Programme:** TY BSc Data Science, Viva College, Virar  
**OJT:** EdQuest, 160 hours  
**Mentor:** Hanish Patil  
**Project period:** 15 December 2026 – 31 March 2027

SeatCraft is a browser-only examination seating optimizer. This release connects validated roster, room and rule inputs to feasible assignment, penalty scoring, improving swaps, repair, comparison, charts and lookup. No backend or database is needed.

**Data status:** All bundled rosters, room layouts and the generated comparison baseline are synthetic. The rules are provisional. No verified classroom measurements, interview findings or anonymized historical plan have been supplied. Real input support is implemented; actual field validation remains required.

## Run the project

Download or clone this repository, or extract the Stage 4 ZIP for the earlier snapshot. Open `index.html` in a modern browser. No installation or server is required for the application. The JavaScript runs locally; local files are processed in memory and not uploaded. Refreshing the page resets its state, so export approved plans and edited layouts before closing it.

### Demonstration journey

1. Open **Student roster**. Import `data/SYNTHETIC_roster_120.csv` or choose the 120-student preset.
2. Open **Room editor**. Import `data/SYNTHETIC_rooms.json`. Inspect blockers, aisle boundaries, usable capacity and accommodation flags.
3. Open **Exam rules**. Import `data/PROVISIONAL_rules.json` or adjust penalty weights.
4. Open **Seating & optimization**. Generate an initial feasible plan and click **Improve penalty** until satisfied or no improving swap remains.
5. Select two usable seats in the same room. Inspect the proposed penalty change. Apply only an eligible swap; reapproval is required.
6. Open **Plan comparison**. Import `data/SYNTHETIC_algorithmic_baseline_120.csv` before changing roster or room inputs, or use a generated baseline. Both are algorithmic examples, not historical manual seating plans.
7. Open **Late changes**. Add SC999 with subject Data Science and no accommodation needs. Disable an occupied usable seat. Review retained and moved placement counts and repair time.
8. Return to the seating page. Review hard violations and the updated penalty, then approve. Print the selected room, export all seating as CSV, and use the roll-number lookup to find SC999.

### Core features

- Validated CSV roster import and 115/120 one-click presets.
- JSON room import/export for up to 20 rooms and 600 grid cells. Each room can have different dimensions, floor, aisle boundaries, missing cells, blockers and individually specified aisle/extra-space flags.
- Editable seat statuses and accessibility flags; explicit geometry determines adjacency. A desk with multiple seats is represented by multiple cells; mark every affected cell if a whole desk breaks.
- Rule weight and roll-gap settings with JSON import/export.
- Eligibility-first assignment with augmenting paths, ensuring each student is uniquely allocated to a usable compatible seat if feasible.
- Weighted penalty totals and breakdown, including example conflicting seat pairs.
- Bounded best-improvement swap search, including moves into vacant seats, with live manual-swap penalty preview and hard-constraint protection.
- Late addition/removal and occupied-seat repair. Preserve compatible assignments; use augmenting paths if direct empty-seat placement is impossible. Failed changes are rolled back.
- Past-plan comparison using the active roster, room geometry and identical penalty configuration. Invalid or incomplete baselines are identified and not compared as valid plans.
- Room-wise print, approved plan CSV export, and roll-number lookup.

## Input schemas

See `data/README.md` for full schemas, examples and seat-ID conventions. Core limits are 500 students, 600 grid cells, 2 MB per file, 20 rooms, 20 rows and 16 columns per room.

Roster required columns: `rollNo,subject`. Optional columns: `needsGroundFloor,needsAisle,needsExtraSpace`. Missing accommodations default to false; confirm these flags before using actual data. Use consistent subject names and roll-number prefixes. No real student data should be included in the public repository.

## Scoring and optimization

Hard constraints: valid and unique assignments, room capacity, no unavailable cells, and ground-floor/aisle/extra-space requirements.

Provisional soft score: **10 × same-subject adjacent pairs + 5 × near-roll adjacent pairs**. A near-roll pair has the same textual prefix and a numeric suffix gap below the configured minimum (default 2). Side-to-side and front/back neighbors are counted once; no diagonals or cross-aisle edges. Rule weights are configurable from 0–100 and roll-gap minimum from 1–20.

The hill-climbing search uses local score deltas; it accepts strictly reducing valid moves. Each run is limited to 30 accepted swaps for small layouts, 10 for layouts over 250 usable seats, and 5 over 400. Stop at zero, a local minimum, or the iteration budget; repeat if needed. No global optimum or minimum-movement guarantee is claimed. If either confirmed adjacency rule is mandatory rather than soft, extend hard-constraint handling before official use.

## Tests and evidence

Run these optional automated tests with Node.js:

```sh
node tests/engine.test.js
node tests/core.test.js
node tests/workflow.test.js
```

| Synthetic test | Result |
| --- | --- |
| 115 students | 115 assigned; 1605 → 0; 29 accepted swaps; 0 hard violations |
| 120 students | 120 assigned; 1715 → 0; 29 accepted swaps; 0 hard violations |
| Import actual sample CSV/JSON files | 120 students, 132 usable seats; valid baseline and optimized scores |
| Unrestricted late addition | 121 assigned; 120 existing placements retained; 0 existing moves |
| Restricted late addition | 119 retained; 1 existing move; 1 added; valid plan |
| Occupied seat disabled after unrestricted addition | 121 assigned; 120 retained; 1 existing move; valid plan |
| Invalid data / insufficient capacity | Rejected; previous valid plan unchanged during repair |

See `TEST_RESULTS.txt` for captured output, including test-environment timings and local browser visual checks. These are synthetic technical results, not evidence of college fieldwork. The browser preview verified generation, optimization, comparison, late repairs, approval and lookup. Browser file-picker import, print dialog, mobile layout and actual user usability need complete verification.

## Limitations and outstanding field validation

- Obtain the exam-cell rules and interview two invigilators, including whether subject/roll adjacency is hard or soft.
- Measure at least three actual classrooms; map all seats, blocked benches, pillars, aisles and accessibility flags.
- Obtain an authorized anonymized roster (115+ students) and a past manual plan using matching seat IDs. Compare on the same data and rules.
- Test with users and document real generation and repair timings, feedback and limitations. Validate browser import, print layouts and mobile behavior.
- Refine geometry/rules if real classroom constraints exceed the current grid model.
- Verify the hosted release, document the live demonstration and collect feedback.

See `FIELDWORK_CHECKLIST.md` for the evidence to collect. Do not invent missing results.

## Hosted deployment

The repository is ready for GitHub Pages because the entry point and static assets are in its root. A repository administrator must select **Settings → Pages → Deploy from a branch → main → / (root)** and save. Use the verified published URL shown by GitHub; the expected URL is `https://arsalaannn01.github.io/stage-4/` but deployment must be checked before submission.

## Architecture

```mermaid
flowchart TD
  A[Exam cell / invigilator] --> B[Browser interface]
  C[Local roster CSV] --> D[Input validation]
  E[Room and rules JSON] --> D
  D --> F[Room adjacency graph and eligibility]
  B --> F
  F --> G[Feasible matching]
  G --> H[Penalty scorer and improving swaps]
  B --> H
  H --> I[Review, repair and approve]
  I --> J[Room print, CSV export and lookup]
```

The browser holds data in memory. Only explicit exports write files. No database or server is used.

## Demo recording

Use [DEMO_GUIDE.md](DEMO_GUIDE.md) for the walkthrough. A personal recorded explanation is separate from the source code and should be shared through an unlisted YouTube link or a viewable Google Drive link.

## File structure

- `index.html`, `styles.css` — interface and print styling
- `engine.js` — assignment, adjacency graph, penalty, swaps, repair and export
- `inputs.js` — CSV/JSON parsing, schemas, input validation and historical-plan mapping
- `app.js` — interactive workflow
- `data/` — explicitly synthetic sample inputs and provisional rules
- `tests/` — automated tests
- `TEST_RESULTS.txt` — captured automated results and browser QA notes
- `FIELDWORK_CHECKLIST.md` — outstanding real-world evidence
- `STAGE4_STATUS.md` and `PROGRESS_NOTES.md` — earlier milestone status
- `DEMO_GUIDE.md` — recording script and demonstration sequence
