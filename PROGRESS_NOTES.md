# SeatCraft — Stage 4 Progress Notes

**Student:** Arsalan Soparkar  
**Programme:** TY BSc Data Science, Viva College, Virar  
**Provider:** EdQuest 160-hour OJT  
**Mentor:** Hanish Patil  
**Date:** 30 December 2026

## What is done

The core build of the Exam Seating Optimizer accepts local CSV and JSON inputs and connects the following features:

- Roster presets and validated CSV import; room and rule JSON import/export.
- Editable irregular classroom grids, including broken benches, pillars and accessible seats.
- Accessibility-aware automatic assignment, weighted penalty breakdown and swap-and-improve optimization.
- Live seat-swap previews and localized repairs for late additions and broken seats.
- Past-plan scoring and like-for-like comparison; room-specific printable charts, CSV export and roll-number lookup.

## Testing and input status

Automated tests used synthetic inputs and provisional rules. The 120-student sample assigned all 120 students to 132 usable seats and reduced the penalty from 1,715 to 0 without hard-constraint violations. Adding an unrestricted student retained all 120 prior placements; blocking an occupied seat moved one student. The main workflow was verified in a browser. These are sample-data results, not field evidence.

## What is left before final submission

- Confirm actual rules and penalty weights with the exam cell and two invigilators; measure at least three actual classrooms.
- Obtain an authorized anonymized roster and historical plan, run a real comparison, collect user feedback and verify actual repair times.
- Complete file-picker, print and mobile-browser checks and address any findings.
- Host the working application on GitHub Pages, finalize the report and README, and prepare the demonstration and viva.

**Data limitation:** No real college records or fieldwork findings have been supplied. The application supports real inputs, but the bundled rosters, layouts and baseline are synthetic; penalty rules remain provisional.

## Working build

Download and extract [SeatCraft_Stage4_Core_Build.zip](./SeatCraft_Stage4_Core_Build.zip), then open `index.html` in a modern browser. No server or database is required.
