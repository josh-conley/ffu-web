---
name: partners
description: Run the "agent partners" brainstorm — the product-owner, ux-partner and commissioner agents pitch independently, then read and react to each other's ideas, then converge on a joint recommendation for what to do next. Use when Josh mentions the agent partners / the partners / the team, or asks them to brainstorm, or asks broadly "what should we do next with the site?".
---

# Agent partners brainstorm

The partners are three read-only roles in `.agents/roles/`: **product-owner** (features, stats),
**ux-partner** (design, usability, a11y, mobile) and **commissioner** (a stand-in for the league's
commissioner and FFUN author: stats, UI, what goes in the newsletter). Each role file is the
partner's full instructions. They don't share a context, so you moderate: you carry each one's
words to the other, verbatim, and keep the rounds honest. They talk to each other through you; you
don't put words in their mouths.

## 0. The brief
Take Josh's focus if he gave one ("the Cup page", "things for playoff time", "quick wins only").
With no focus, the brief is "what should we do next with the site?". Don't ask him to clarify a
broad request: broad is a valid brief.

## 1. Round 1: independent pitches (parallel if possible)
Run the three roles independently, giving each:
- its role file (`.agents/roles/<role>.md`) as its instructions,
- the brief, and
- the line: "This is round 1 of a partners brainstorm; the others will read your list and respond."

If your environment supports subagents or parallel contexts, start all three **at the same time**
in one step (e.g. one subagent per role, ideally in a single tool call or batch) and keep a handle
to each so rounds 2–3 can continue the same context. If it doesn't, run them one after another in
separate fresh contexts or sessions, keeping each output separate and never showing it to the next
role before all three are done.

Josh can follow along in the cmux sidebar log if `cmux` is available: the agents post live notes
there (see their "Live notes" section). Post your own round markers too, e.g.
`cmux log --source moderator "Round 2: cross-talk started"`.

## 2. Round 2: cross-talk (parallel if possible)
Send each partner the others' round-1 lists **verbatim** (write them to scratch files and point
at them, so each reads the same text), continuing the same role context where possible so it
keeps its own list; otherwise start the role fresh with its role file, its own list, and the other
lists. Ask:

> Here are <the other partners>' lists. Respond as their partner, not their reviewer:
> - **Back:** which of theirs you'd champion, and what your angle adds to it.
> - **Push back:** which you'd cut or change, and why. Disagree plainly when you disagree.
> - **Combine:** where one of theirs and one of yours are better as one idea.
> - **Revised top 3:** your top three across ALL the lists now.
> Under ~400 words.

## 3. Round 3: only if they genuinely disagree
If their revised top 3s conflict on something that matters (one's top pick is the other's cut),
send each the other's round-2 reply once and ask for a final position in under ~150 words. Stop
there: two exchanges is the cap. Unresolved disagreement goes to Josh as a disagreement.

## 4. Converge and report to Josh
Write the joint recommendation yourself, from what they said (quote or attribute, don't invent):

- **Do next:** the one thing both partners would do first, or your pick between their two with
  the reason. Size it (S/M/L).
- **Shortlist (3–5):** each idea with a one-line pitch, who backed it (PO / UX / both), size, and
  any combined form that came out of round 2.
- **Where they disagreed:** each split in one or two lines, both sides, and what Josh would need
  to decide. Don't average it away.
- **Dropped:** a one-line list of what was cut in discussion and why, so it isn't re-pitched.

**Tone:** the partners are tools, not colleagues or stakeholders. Report what they found and
proposed ("the UX pass measured…", "PO suggests…"), never what they "want", "need" or "insist on",
and never turn a timing observation into a deadline for Josh ("both want it by Sunday"). Timing
context is fine as a plain fact ("week 3 kicks off Sunday").

Keep it under ~500 words. Offer to start the "do next" item on a `preview/` branch; don't start
it until Josh picks.

## 5. Record the outcome
After Josh reacts, add one line per idea he ruled on to `ai-docs/IDEAS.md`
(agent = `partners` for joint ideas), and put accepted ones into `ai-docs/TODO.md`. Commit to
`main` as docs.
