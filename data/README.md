# Input examples — not actual exam-cell data

All student records, classroom layouts and baseline plans in this directory are synthetic. The rule values are provisional, not confirmed college policy.

- Roster CSV: rollNo, subject, needsGroundFloor, needsAisle, needsExtraSpace. Accommodation values accept true/false, yes/no or 1/0.
- Room JSON: array of rooms; room id, name, floor (0 = ground), rows, cols, aisleAfter (zero-based column indices after which a horizontal gap exists), seats. Each supplied seat has zero-based row and col, status (usable/broken/pillar/missing/accessible), aisle and extra booleans. Omitted cells become missing. Seat IDs are derived as ROOM-S01, ROOM-S02, etc. in row-major order.
- Rules JSON: same (0–100), roll (0–100), gap (1–20). All are integers.
- Baseline CSV: a generated initial assignment for the 120 synthetic students and synthetic layouts. This is an algorithmic comparison baseline, **not a historical manual plan**. Past-plan imports require seat and rollNo columns (room and subject are optional and ignored; authoritative data come from the active inputs).

Do not publish student identifiers or accommodation data from real examinations in the public repository. Use authorized anonymized inputs locally.
