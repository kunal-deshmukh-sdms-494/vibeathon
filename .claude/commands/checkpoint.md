---
description: Vibe-a-thon checkpoint. Verify the app works end to end, capture screenshots, judge it against the rubric, commit, and report time left.
argument-hint: "[optional: what was just finished]"
---

Run a checkpoint. Be quick (under 4 minutes of your work). Just finished: $ARGUMENTS

1. **Time:** read T0 from the "Add problem statement" commit time (`git log --format='%ad %s' --date=format:'%H:%M'`) and compute the minutes used and left of 90. Say which phase we should be in.
2. **Build:** run the build in each app folder (the quality gate does this too). Fix any error first.
3. **Live click-through:** make sure the dev servers are running (start them in the background if not). Use the Playwright MCP to walk the main demo flow like a judge would: reset, simulate an event, watch the agent act, approve one item, check the counters. Note every broken or ugly step.
4. **Screenshots:** save 3-4 clean ones to `docs/screenshots/` (command center, activity feed, approvals, domain screen).
5. **Judge:** launch the `rubric-judge` agent in the background. Keep going without waiting.
6. **Fix:** fix broken steps from step 3 right away if each takes under 3 minutes. Otherwise list them.
7. **Commit:** `Checkpoint: <what works now>`.
8. **Report (short):** time left, what works, what's broken, the next 1-3 actions. When the judge reports, add its top gaps ranked by marks per minute.
If time used is past T0+70: no new features. Only fix, polish and finish.
