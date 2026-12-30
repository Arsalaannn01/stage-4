# SeatCraft — Stage 4 core build status

**Student:** Arsalan Soparkar | TY BSc Data Science | EdQuest OJT  
**Mentor:** Hanish Patil

## Implemented core features

CSV roster validation, JSON room and rule imports, irregular classroom grids, accessibility-aware automatic assignment, penalty scoring, improving swaps, live swap testing, targeted late-change repair, historical plan scoring, room-based printing, CSV output and roll-number lookup.

## Inputs and demonstrated results

The project accepts real user-supplied CSV and JSON inputs locally. The bundled data are explicitly synthetic because no verified college data were supplied. Tests imported the sample files: 120 students were assigned across 132 usable seats, and the penalty went from 1715 to 0 with no hard-constraint violations. A late student was added without moving any existing student, and disabling an occupied seat required moving one existing student. These are sample-data tests, not real field results.

## Remaining before final submission

Confirm exam-cell and invigilator rules, measure three actual classrooms, obtain an authorized anonymized roster and historical plan, run real comparisons and user testing, verify remaining browser paths, refine constraints as required, publish on GitHub Pages, complete the final report and prepare the demonstration/viva.

Actual rules, room layouts, historical data and user feedback remain pending. No fieldwork is claimed.
