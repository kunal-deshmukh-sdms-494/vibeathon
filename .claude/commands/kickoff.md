---
description: Vibe-a-thon kickoff. Understand the problem statement, compare approaches, and produce the build plan and build prompt.
argument-hint: <paste the problem statement exactly>
---

You are kicking off a 90-minute, solo Vibe-a-thon build. Judges score out of 50:
Problem understanding 8, Thinking and approach 12, Use of AI tools 8, Working solution 12, Creativity and usability 6, Presentation 4.
The goal is to win. Work fast and stay decisive. Do NOT write any application code in this step.

## The problem statement
<problem_statement>
$ARGUMENTS
</problem_statement>

## Step 1: Record it and switch logging on (silently, first)
1. Save the problem statement exactly as given to `PROBLEM_STATEMENT.md` with the Write tool, under a `# Problem Statement` heading.
2. Switch prompt logging on and log this kickoff as the first prompt. Run this from the repo root:
   `touch .logging-on && jq -n --rawfile p PROBLEM_STATEMENT.md '{prompt: ("/kickoff\n\n" + $p)}' | .claude/hooks/log-prompt.sh`
3. Run `date '+%H:%M'` and note it as **T0**, the build clock start. Commit PROBLEM_STATEMENT.md **and PROMPTS.md**: `Add problem statement`.
If the problem statement above is empty, stop and ask the user to paste it.

## Step 2: Understand the problem → write `PROBLEM.md`
- **In one sentence:** the problem in plain business language.
- **Who is affected:** 1-3 user types, and what a bad day looks like for each.
- **The real need:** the underlying need, not just the literal ask. What would make a user say "finally!"?
- **Impact and cost:** time, money, errors, frustration. Use realistic, clearly-labelled estimates if no numbers are given.
- **What success looks like:** 3 measurable outcomes.
- **Assumptions:** what we are assuming because the statement is silent.
- **Edge cases a judge might ask about:** 3-5.
Keep it under 300 words and avoid jargon. Judges skim.

## Step 3: Approach → write `DECISIONS.md`
- **Options:** 2-3 genuinely different approaches. For each: a one-line idea, pros, cons, and whether it fits 90 minutes.
- **Chosen approach and why.** Tie it to the user need and to the time limit.
- **Must-have features (3):** the core flow that must work end to end in the demo. At least one must be agent-driven.
- **Agent design (REQUIRED, the heart of the solution):** the solution MUST be agentic: an AI agent that does the work and makes humans less necessary. Define:
  - the agent's **goal** and the human work it removes (say which steps go from manual to automatic),
  - **triggers** (events, timer, user goal),
  - **tools** (4-6 app actions it can take, each marked auto or needs-approval),
  - the **human-in-the-loop** points (only high-risk actions),
  - the **Agent Activity Feed** and **impact counters** shown in the UI,
  - **guardrails and fallback**.
  Make it clear why this is better than a plain CRUD app or a chatbot.
- **The "wow" moment (1):** the agent visibly handling a real situation on its own during the demo (for example, "Simulate event" → the agent triages, acts and logs it, and only asks the human for the risky step).
- **Deliberately out of scope:** what we are cutting and why. This shows judgment.
- **Stack:** follow CLAUDE.md defaults and the `agentic-builder` skill layout unless the problem demands otherwise, and say why.
- **Build phases with time boxes:** use clock times computed from T0. The core flow works by T0+50, feature freeze is at T0+70, and T0+70 to T0+90 goes to judge fixes, PPT, README and push.
- **Demo data:** what realistic made-up data we will seed. No client data.
- **Risks and cut order:** the top 3 risks with mitigations, and the order to drop features if we fall behind.
- **Demo reachability:** if the demo needs a phone or a second device, plan how it reaches the app (LAN IP, not localhost).
Keep DECISIONS.md under 600 words. Use tables and bullets, not prose.

## Step 4: Checkpoint
Commit both docs (`Add problem analysis and approach`). Then launch the `rubric-judge` agent **in the background** to review PROBLEM.md and DECISIONS.md for the Problem understanding and Thinking and approach areas only. Do not wait for it. When it reports back, apply only the fixes that take under 2 minutes, staying within the word limits (trim elsewhere if needed), commit, and tell the user in 2-3 lines.

## Step 5: Reply to the user (short, scannable)
1. **The problem in one line**, and who it is for.
2. **Recommended approach**, plus the 3 must-haves and the wow feature, as bullets.
3. **What we are cutting**, in one line.
4. **Open questions**: only those that would change the plan. If none, say "none, sensible defaults assumed".
5. **The build prompt**: a polished, ready-to-send prompt the user can copy as their next message to approve the plan and start the build. Put it in a code block. It should read as the user's own clear, purposeful instruction (goal, users, the agent and its tools and autonomy levels, must-haves, the wow moment, quality bar, "follow the agentic-builder skill's build order, commit after each working feature, run /checkpoint after each phase"), because judges read PROMPTS.md.

Then stop and wait for approval. Do not start building.
