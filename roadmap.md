# PROJECT 365: current work

Upgrade requested 30 Dec 2026 (keep the look, existing data and features):
- [ ] 1. Interactive dollhouse: movable doll, activities, reactions, clickable rewards with story and next steps
- [ ] 2. Smart journal: templates, several photos, voice, correction, page from the day
- [ ] 3. Growth: main skills and subskills, milestones, certificates and projects, graphs
- [ ] 4. Monthly planner, nothing preselected
- [ ] 5. Mystery monthly scrapbook, meaning revealed after 365 days
- [ ] 6. Monthly reports and weekly reminders at a chosen time
- [ ] 7. Reliability: check sign-in, saving, photos, rewards, phone sizes and privacy live

Paused 30 Dec 2026 when credits ran out. Groundwork only, no visible part of 1-6 is built yet:
- Done: database migration 0002_world_upgrade, PDF uploads allowed in world-photos, PUSH_SIGNING_SECRET, AI gateway package and types.
- Done but not used by any page or tested: src/lib/{action-helpers,skill-tracks,journal-templates,rewards,months}.ts.
- Next: screens and saving for each part, hourly reminder job, burgundy main colour (still green), live checks while signed in.
