# SeatCraft — demo recording guide

Arsalan Soparkar · TY BSc Data Science · Viva College, Virar · EdQuest OJT

Target length: **4 minutes to 4 minutes 30 seconds**. Record your actual screen and explain in your own voice. Practise the steps first. Use the sample data only, and read actual values from the screen. Do not claim real classroom interviews, a real past-plan comparison or results that you did not obtain.

| Time | Screen / action | Suggested explanation (adapt to what you learned) |
|---|---|---|
| 0:00–0:30 | Open the live SeatCraft overview | “Hello, I'm Arsalan Soparkar, a TY BSc Data Science student at Viva College, Virar. My EdQuest OJT project is SeatCraft, an exam seating optimizer. It aims to reduce cheating opportunities and save time while respecting broken benches and accessibility needs. This demonstration uses synthetic data and provisional rules.” |
| 0:30–1:05 | Student roster → 120-student preset; Room editor → view three rooms | “The exam cell can load a CSV roster with roll numbers, subjects and accessibility requirements, or choose a sample roster. The room model represents an irregular grid and identifies unavailable seats, pillars and access requirements. Actual room JSON can be imported without needing a server.” |
| 1:05–1:35 | Exam rules | “Hard constraints prevent invalid placements, including blocked or incompatible seats. Soft penalties count neighbors with the same subject and nearby roll numbers. The provisional weights are adjustable. The score makes it possible to explain why a plan is better.” |
| 1:35–2:15 | Seating & optimization → Generate → Improve penalty | “First, an eligibility-aware matching algorithm allocates students. Then a local swap search tests feasible moves and accepts reductions in the penalty. Here is the initial score, and here is the improved score. This is a heuristic rather than proof of a global optimum.” Read the actual before/after values and show the breakdown. |
| 2:15–2:40 | Select two seats → preview a swap; Plan comparison | “A reviewer can preview a manual swap and see whether the score rises or falls. The comparison feature uses the same roster, geometry and rules for both plans. This example baseline is synthetic, not a past college seating plan.” |
| 2:40–3:15 | Late changes → add SC999; room editor → disable an occupied seat | “If a student arrives late or a seat becomes unavailable, the repair step tries to keep existing placements valid and minimizes disruption where possible. It shows how many students retained their seats and how many moved. These counts are from the current sample run.” |
| 3:15–3:45 | Approve → print & lookup; search SC999, export CSV | “After review, the exam cell can approve a plan, print a room seating chart and export the assignment CSV. Students or invigilators can find the seat using a roll number.” |
| 3:45–4:15 | GitHub README and project status | “The browser-only stack uses HTML, CSS and JavaScript. The project illustrates graph-based modeling, constraints, validation and optimization. [Describe one thing you personally learned while implementing or reviewing it.] Real classroom measurements, interviews and anonymized historical comparison still need confirmation. Thank you.” |

Before submitting:
1. Check video duration is at least 3 minutes, voice is audible and text is readable.
2. Upload as **Unlisted** on YouTube or upload to Google Drive and set **Anyone with the link — Viewer**.
3. Open the link in a signed-out browser to confirm it works. Submit the actual HTTPS URL to EdQuest.
