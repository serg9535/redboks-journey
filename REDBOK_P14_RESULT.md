# P14 — eight more 2.5D guardians (2026-12-31)

Original clay-style directional sheets for colors, food, home, transport, toys, clothes, actions and family. Reproducible CPU source: `scripts/guardian_models_p14.py`. Original sprite IDs, pixel fallback, battle plans, save schema and rewards unchanged. Contact sheet: `docs/2.5d/guardians-p14/contact.webp`.

Independent review: initial interrupted render produced an empty actions sheet; regenerated the entire set successfully. All 173 Node tests and Vite production build passed. Eight actual 844×390 headless Chrome map and battle scenarios passed, including original sprites, 2.5D toggles, question, HP, choices, position/scale invariants, and no resource/page errors. Three actual combat screenshots and contact sheet inspected. No physical phone test. Seven remaining pixel-only guardians: feelings, body, numbers, weather, bugs, time, shapes. No release or GitHub push yet; prepare combined release after remaining guardians if time permits.
