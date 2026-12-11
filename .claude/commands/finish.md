---
description: Vibe-a-thon finish. Final README, prompt log notes, last judge pass, demo safety check, and push to GitHub.
---

Finish the submission. Follow these steps in order and keep it under 10 minutes.

1. **Final checks:** the build passes, `npm run dev` starts cleanly from a fresh terminal, `npm run seed` resets the data, no Fable model IDs (`grep -rn "fable" --include=*.js --include=*.jsx --include=*.json . | grep -v node_modules`), no API key in client code or committed files (`git grep -nE "sk-ant-[a-z]+[0-9]*-" -- . ':!.claude'` must be empty), and `.env` is not tracked.
2. **README.md** (judges read it in 2 minutes):
   - title and one-line value proposition, plus a screenshot,
   - **Problem** (from PROBLEM.md, 3-4 lines) and **Solution**,
   - **How the AI agent works:** triggers → tools → approvals → activity feed, with a small diagram, what is automatic vs human-approved, and the guardrails and fallback,
   - key features, **Run it** (copy-paste commands, the `.env` line with a placeholder, the LAN URL tip),
   - the demo walkthrough (numbered clicks),
   - **Approach and decisions** (link DECISIONS.md, top 3 trade-offs and what we cut),
   - **How AI was used to build it:** Claude Code (Opus), the /kickoff and /pitch commands, the shadcn, Context7 and Playwright MCPs, the frontend-design skill, the rubric-judge agent, the quality-gate and prompt-logger hooks, and PROMPTS.md,
   - what's next.
3. **PROMPTS.md:** under the key prompts (kickoff, build approval, major pivots), add a one-line `> What it did:` note. Don't change the logged prompt text.
4. **Judge:** run `rubric-judge` (and wait for it this time). Apply fixes that take under 3 minutes.
5. **Push:** commit `Final submission: <project name>` on `kunal-deshmukh`, push, and confirm with `git status -sb` that it is in sync with origin. Show the GitHub URL. Ask the user before any merge to main.
6. **Report:** the GitHub link, the final judge score, the exact commands to start the demo, and the 30-second pitch from presentation/PITCH.md if it exists.
