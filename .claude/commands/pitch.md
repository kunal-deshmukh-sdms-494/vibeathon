---
description: Vibe-a-thon pitch. Build the business PPT, a 2-minute speaking script, and judge Q&A prep.
argument-hint: "[optional notes, e.g. 'deck only' or 'focus on cost savings']"
---

Prepare the Vibe-a-thon presentation for the project in this repo. Presentation is worth 4 marks, but the speaking script and Q&A also help the user defend **Thinking and approach (12 marks)** and **Problem understanding (8)** live in front of judges.

Extra notes from the user: $ARGUMENTS

## Inputs
Read PROBLEM_STATEMENT.md, PROBLEM.md, DECISIONS.md, README.md, `git log --oneline`, and any screenshots in `docs/screenshots/`. If there are no screenshots and the app is running, take 3-4 clean ones of the main flow with the Playwright MCP first.

## 1. Business PPT → `presentation/<ProjectName>-Pitch.pptx`
Use the product-pitch-builder skill with the Stark Digital theme. Run pptxgenjs scripts with `NODE_PATH=/home/stark/ppt-tools/node_modules`. Make **8-10 slides**, not the skill's default 12-14. **Non-technical, business-oriented.** No code, no architecture diagrams, no tech jargon.
1. Title: project name and a one-line value proposition.
2. The problem: told through the person who suffers it.
3. Why it matters: impact and cost in numbers (label estimates as estimates).
4. Our solution: what it does, in plain words.
5. Meet the AI agent: what it now does on its own (before vs after: manual steps removed), where humans stay in control (approvals), and the impact counters. Business language, no tech jargon.
6. Demo: screenshots of the key screens.
7. Benefits and value: for users and for the business.
8. Why this approach: the 2-3 key decisions and what we cut on purpose (from DECISIONS.md).
9. How we used AI: Claude Code, MCPs, the rubric judge, the build check, the prompt log. Keep it short and business-framed: "faster, verified, higher quality".
10. What's next: future scope and a closing line.
Keep slides clean: few words, big numbers, visuals. Add speaker notes to every slide. Check that no text overflows the slide.

## 2. Speaking script → `presentation/PITCH.md`
- **2-minute script:** hook, problem, impact, solution, live demo cues, value, close. Simple, confident spoken English. Mark `[DEMO: ...]` cues where the user should click.
- **30-second version**, in case time is cut.
- **Demo click-path:** the exact steps to show, and the order that never fails.

## 3. Judge Q&A → also in `presentation/PITCH.md`
The 6 questions judges are most likely to ask, each with a 2-3 sentence answer in the user's voice:
- Why this approach over others?
- What did you cut and why?
- How did you use AI tools, beyond just generating code?
- How would this scale or work in the real world?
- What was the hardest part, and how did you solve it?
- One question specific to this problem's weak spot.

## 4. Backup PPT prompt
At the end of PITCH.md, add a ready-to-paste prompt for an external slides tool (such as Gamma), in case the .pptx has issues. Same storyline, business tone.

## Finish
Commit (`Add business pitch deck and speaking script`). Reply to the user with the file paths, the 30-second version, and the top 3 Q&A answers to memorise.
