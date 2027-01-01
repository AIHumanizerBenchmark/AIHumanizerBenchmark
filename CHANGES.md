# Cycle changelog

One entry per published cycle, recording which version stamps moved and why.
Fixes to the verifier are recorded here as well.

Three version stamps travel with every cycle in `leaderboard.json`:

- **`methodology_version`** — how tools are selected, run, and measured
- **`scoring_version`** — the formula that turns per-test rows into a composite
- **`prompt_set_version`** — the templates and value banks prompts are drawn from

The point of recording these is to show what a change in score is made of. If
a tool's composite moves between two cycles with
identical stamps, the tool changed. If the stamps moved too, some of the
difference is us, and this file says how much.

Changing the scoring formula does not retroactively change old cycles. Each
cycle carries the `scoring.js` that produced it, and `npm run verify` checks
every cycle against its own scorer. An old cycle continues to verify under the
rules it was scored under.

Cycles are never edited after publication. If a published result turns out to
be wrong, the correction is a new entry here and a note on the affected cycle —
never a quiet edit.

---

## February 2027 (upcoming)

Announced on 1 January 2027, before the cycle's commitment.

- `methodology_version` **1.3.0 → 1.4.0**
- `scoring_version` **1.1.0 → 1.2.0**
- `prompt_set_version` **1.1.0** (unchanged)

**Scoring 1.2.0.** Meaning preservation will be measured by checking each rewrite against a checklist of what its source text says, in place of embedding similarity. Claude Sonnet 5.5 writes the checklist and marks each rewrite against it; the score is computed from those marks by a formula in `scoring.js`. The formula and the item weights are on the [methodology page](https://aihumanizerbenchmark.com/methodology).

- The marks the score is computed from are published for every test, so every score recomputes from the data without a model.
- The meaning-drift penalty is renamed source drift (`source_drift`). Its rule is unchanged: embedding similarity between source and rewrite under 0.85, −1.0 per test, up to −10.0.
- It applies from February onward. Cycles through January 2027 keep the scorer they were published with, and `npm run verify` checks each cycle against its own `scoring.js`.

## January 2027

- `methodology_version` **1.3.0** (unchanged)
- `scoring_version` **1.1.0** (unchanged)
- `prompt_set_version` **1.1.0** (unchanged)

**Roster.** Four humanizers joined, and the roster is fourteen tools:

- Grammarly AI Humanizer (`grammarly-humanizer`)
- QuillBot AI Humanizer (`quillbot-humanizer`)
- HumanizeAI (`humanizeai`, humanizeai.pro)
- Humanize.ai (`humanize-ai`, humanize.ai, a different site from the one above)

Each runs on its default settings. The Grammarly and QuillBot humanizers
carry `-humanizer` in their ids because `grammarly` and `quillbot` are already
the ids of those companies' detectors on the panel. WriteHuman and AIHumanize
are not in the cycle.

**Commitment.** This is the first cycle whose `commit.json` fixes the whole
run before it starts: the detectors, the humanizers, the number of samples,
and hashes of the templates, the value banks, the selection algorithm and the
scorer. The verifier checks the published run against each one.

The source models, the detector panel, the readability and embedding models
and the prompt set are the same as December.

## Verifier fix, 29 December 2026

`scripts/verify-cycle.js` did not check that the meaning and readability scores
in `tests.json` were numbers before scoring them. A cycle holding a value that
was not a number could pass verification with a leaderboard that did not follow
from its data.

- Every field the scorer reads is now checked before the leaderboard is
  recomputed: meaning and readability must be numbers on their scales, the
  status a known one, and the texts and ids text.
- A recomputed value that is not a finite number no longer matches a published
  one.
- The published scores must sit on their own scales, listed from the highest
  composite down.
- From the January 2027 cycle, `commit.json` fixes the whole run before it
  starts: the detectors, the humanizers, the number of samples, and hashes of
  the templates, the value banks, the selection algorithm and the scorer. The
  verifier requires the published run to match each one.
- `npm run test:tamper` makes invalid copies of the latest cycle and requires
  the verifier to reject each one. It runs in CI beside `npm run verify`.

No published cycle was affected by this bug. All four were verified again with
the stricter checks: each one passes, and no published score changed.

Reported by kta1kri.

## December 2026

Announced on 1 December 2026, before the cycle's commitment.

- `methodology_version` **1.2.0 → 1.3.0**
- `scoring_version` **1.0.1 → 1.1.0**
- `prompt_set_version` **1.0.0 → 1.1.0**

**Scoring 1.1.0.** A test's bypass is the mean of its detector scores instead
of the median. The rest of the formula is unchanged: weights, meaning rescale,
consistency and penalties. A detector with no verdict or an error is still left
out of the test.

- Why: with seven detectors the median is set by the middle four. Two or three
  detectors could flag a text and its score barely moved. Under the mean every
  detector counts for one seventh of each test.
- It applies from December onward. September, October and November keep the
  scorer they were published with, and `npm run verify` checks each cycle
  against its own `scoring.js`.

**Methodology 1.3.0.**

- The source texts are written by eleven models instead of six, across each
  provider's light, mid and top tiers: `claude-haiku-5-5`, `claude-sonnet-5-5`,
  `claude-opus-5-5`, `claude-fable-5-2`, `gpt-6-luna`, `gpt-6.1-terra`,
  `gpt-6.2-sol`, `gpt-6.2-astra`, `gemini-3.5-flash-lite`, `gemini-3.8-flash`
  and `gemini-4-carbon`. Each writes three of the 33 texts. The roster is
  published in `commit.json` before the run, as before. Reasoning is off
  where a model allows it and at the model's lowest setting where it does not.
  The readability and embedding models are unchanged.
- The roster is the same ten tools as November. WriteHuman and AIHumanize
  are not in the cycle.

**Prompt set 1.1.0.**

- Every value bank grows to 40 entries, from 10 to 12. The entries used
  through November stay in the banks.
- The argumentative essay and the landing page each get a bank of their own
  (`CLAIM` and `PRODUCT`). They drew from `TOPIC` and `THING` before, whose
  entries did not complete those two sentences.
- Prompts ask for at most 300 words. Before, they asked for around 300 and
  texts ran to about 350. The 250-word and 200-word prompts are unchanged.
- The eleven templates keep their types and categories, and a cycle is still
  33 texts.

## November 2026

- `methodology_version` **1.1.0 → 1.2.0**
- `scoring_version` **1.0.1** (unchanged)
- `prompt_set_version` **1.0.0** (unchanged)

**Methodology 1.2.0.**

- The detector panel changed: Pangram joined and Winston AI left. The panel
  is GPTZero, Originality.ai, Copyleaks, Pangram, ZeroGPT, QuillBot and
  Grammarly. Earlier cycles keep the panel they were scored with.
- Originality.ai verdicts come from its 5.0 model.
- Detector verdicts are recorded to the nearest percent, except ZeroGPT's.
- Rephrasy joined the humanizer roster. WriteHuman and AIHumanize could not
  be exercised this cycle and are not in it. The roster is ten tools.

**Data.** The grouped files stand on their own: each `data/<tool>.jsonl` row
carries `cycle_id`, `settings_used`, `plan_tier_used` and `detectors`, and
each `data/<detector>.jsonl` row carries `cycle_id` and `detector`.
`leaderboard.json` names the readability and embedding models as
`readability_model` and `embedding_model`. GPTinf's `settings_used` no longer
includes the vendor's model preset name.

## October 2026

- `methodology_version` **1.0.0 → 1.1.0**
- `scoring_version` **1.0.0 → 1.0.1**
- `prompt_set_version` **1.0.0** (unchanged)

**Methodology 1.1.0.**

- Source texts are now written by six models from three providers instead of
  one. The roster is published in `commit.json` before the run and as
  `source-models.json` in the bundle. The cycle nonce decides which model
  writes which prompt, and every sample and test row records it as
  `source_model`.
- The 33 prompts are drawn as before: same templates, same value banks, three
  texts per template. Each provider writes 11 of them.
- Every tool is recorded as `plan_tier_used: "default"`: each is run on its
  default settings.

Scores remain broadly comparable with September. Part of any difference comes
from the change in source texts, and the detectors themselves change over time.

**Scoring 1.0.1.** The composite is published to two decimals
instead of one. The formula is unchanged.

## September 2026

The first published cycle. All three stamps start here:

- `methodology_version` **1.0.0**
- `scoring_version` **1.0.0**
- `prompt_set_version` **1.0.0**

Nothing moved, because there is no earlier cycle to move from. This cycle is
the baseline later ones are compared against; when a stamp changes, the entry
above this one will say which, and what it means for comparability.
