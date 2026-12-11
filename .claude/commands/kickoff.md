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
- **Who is affected:** 1-3 user types, and what a bad day looks like for each. Always include the **buyer or decision-maker** (who pays or approves the solution).
- **The real need:** the underlying need, not just the literal ask. What would make a user say "finally!"?
- **Impact and cost:** convert **every** pain into hours or ₹ (not just the biggest one), plus errors and frustration. Use realistic, clearly-labelled estimates with the maths shown in brief (for example 120 flats × 10 min × 2.5 chases ≈ 50 h/month).
- **What success looks like:** 3 measurable outcomes. Each one is written as **before → after** (for example gate pre-clear 0% → 70%, overdue 30% → 15%), so the seed data shows the *before* state and the demo moves it toward *after*. Each maps to a **named in-app counter** that proves it in the demo, and the wording must match what the agent actually does (for example, "auto-handled **or queued for approval**").
- **Assumptions:** what we are assuming because the statement is silent. Cover **how each kind of data enters the system** (channel, who records what, for example how a payment gets marked) and **adoption** (why users will actually use it).
- **Edge cases a judge might ask about:** 3-5, including one on **privacy and compliance** (personal data, India's DPDP Act 2023) and one on **what happens when the AI is wrong**.
Keep it under 350 words. Use tables and bullets and avoid jargon. Judges skim.

## Step 3: Approach → write `DECISIONS.md`
- **Options:** 3-4 genuinely different approaches, always including **"adopt an existing product"** (name the real market players) and a simple non-AI app. Write the cons as **what users lose**, never "scores low". Score each option on **impact / build risk / demo risk** in one table.
- **Chosen approach and why.** Tie it to the user need and to the time limit, and explain the **priority order** (why this feature first, even if another pain is bigger).
- **Trade-offs accepted:** a table of decision | what we gave up | why that's OK. Cover storage, model choice (why Opus 5.5 at low effort is worth it), simulation vs real integrations, and no logins.
- **Must-have features (3):** the core flow that must work end to end in the demo. At least one must be agent-driven.
- **Agent design (REQUIRED, the heart of the solution):** the solution MUST be agentic: an AI agent that does the work and makes humans less necessary. Define:
  - the agent's **goal** and the human work it removes (say which steps go from manual to automatic),
  - **triggers** (events, timer, user goal),
  - **tools** (4-6 app actions it can take, each marked auto or needs-approval),
  - the **human-in-the-loop** points (only high-risk actions),
  - the **Agent Activity Feed** and **impact counters** shown in the UI,
  - **guardrails and fallback**, including **rate and cadence limits** (the agent must never spam: for example at most 1 reminder per person per N days, and the timer skips recently handled items), idempotency, and **data minimisation** (send IDs, not names or phone numbers, to the API).
  Make it clear why this is better than a plain CRUD app or a chatbot.
- **The "wow" moment (1):** the agent visibly handling a real situation on its own during the demo (for example, "Simulate event" → the agent triages, acts and logs it, and only asks the human for the risky step).
- **Deliberately out of scope:** what we are cutting and why. This shows judgment.
- **Stack:** follow CLAUDE.md defaults and the `agentic-builder` skill layout unless the problem demands otherwise, and say why.
- **Build phases with time boxes:** use clock times computed from T0. The core flow works by T0+50, feature freeze is at T0+70, and T0+70 to T0+90 goes to judge fixes, PPT, README and push.
- **Demo data:** what realistic made-up data we will seed, with counts that **match the numbers used in PROBLEM.md** (every record the agent touches has the fields it needs). No client data.
- **Risks and cut order:** the top 3 risks with mitigations. Always include "the wow event is mis-handled live", mitigated by pinning that scenario in the rules fallback. Give the order to drop features if we fall behind, **never cutting anything the wow moment depends on**, plus one whole-lane cut with a clock time ("if the core isn't done by HH:MM, drop X").
- **Demo reachability:** if the demo needs a phone or a second device, plan how it reaches the app (LAN IP, not localhost).
- **Decision log:** timestamped one-liners (plan written, judge fixes applied, user approvals). Keep it accurate.
Keep DECISIONS.md under 800 words. Use tables and bullets, not prose.

## Step 3b: Self-consistency check (silent, before committing)
Re-read both docs and fix any contradiction:
- every success metric has a counter listed in the agent design,
- the wow moment uses only features that are not in the cut order,
- the seed data counts match the numbers in PROBLEM.md,
- every data flow the agent relies on has an assumption explaining where the data comes from,
- the success wording matches the autonomy levels,
- the decision log is accurate.
Judges and the rubric-judge dock most points for internal contradictions.

## Step 4: Checkpoint
Commit both docs (`Add problem analysis and approach`). Then run the `rubric-judge` agent on PROBLEM.md and DECISIONS.md for the Problem understanding and Thinking and approach areas only, and **wait for it** (about a minute). Apply the fixes that take under 2 minutes, staying within the word limits (trim elsewhere if needed), and commit (`Apply plan judge fixes`). Only then write the reply below, so the build prompt matches the final docs. Don't chase a perfect score: the judge is strict by design and always finds something.

## Step 5: Reply to the user (short, scannable)
1. **The problem in one line**, and who it is for.
2. **Recommended approach**, plus the 3 must-haves and the wow feature, as bullets.
3. **What we are cutting**, in one line.
4. **Open questions**: only those that would change the plan. If none, say "none, sensible defaults assumed".
   Add one line: the judge's score and the fixes applied.
5. **The build prompt**: a polished, ready-to-send prompt the user can copy as their next message to approve the plan and start the build. Put it in a code block. It must **refer to PROBLEM.md and DECISIONS.md for specifics** (seed counts, names, thresholds, times) rather than repeating them, so it never goes stale. It should read as the user's own clear, purposeful instruction (goal, users, the agent and its tools and autonomy levels, must-haves, the wow moment, quality bar, "follow the agentic-builder skill's build order, commit after each working feature, run /checkpoint after each phase"), because judges read PROMPTS.md.

Then stop and wait for approval. Do not start building.
