# AI Humanizer Benchmark: AI humanizer rankings and public audit record

[![verify](https://github.com/AIHumanizerBenchmark/AIHumanizerBenchmark/actions/workflows/verify.yml/badge.svg)](https://github.com/AIHumanizerBenchmark/AIHumanizerBenchmark/actions/workflows/verify.yml)
[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.22966275.svg)](https://doi.org/10.5281/zenodo.22966275)

**AI humanizers, ranked by a monthly benchmark.** Every tool is run
automatically on its default settings over an identical set of AI-written
texts, and every output is scored by seven commercial AI detectors alongside
meaning preservation, readability, and consistency.

Every score at **[aihumanizerbenchmark.com](https://aihumanizerbenchmark.com)** comes from
this repository. It holds the raw data behind each monthly cycle, plus the exact
scoring code that produced the published leaderboard, so anyone can recompute
the rankings without trusting us. The badge above is this repository verifying
its own published data on every push. The same data ships as a
`load_dataset`-ready [Hugging Face dataset](https://huggingface.co/datasets/ai-humanizer-benchmark/ai-humanizer-benchmark)
under the [AI Humanizer Benchmark organization](https://huggingface.co/ai-humanizer-benchmark).

<!-- RANKINGS:START -->
## AI humanizer rankings: January 2027

| # | AI humanizer | Score / 100 | Bypass | Meaning | Readability | Consistency | Penalty |
|--:|--------------|:-----------:|:------:|:-------:|:-----------:|:-----------:|:-------:|
| 1 | [UndetectedGPT](https://aihumanizerbenchmark.com/humanizers/undetectedgpt) | 73.44 | 78% | 65% | 81% | 91% | -2.0 |
| 2 | [SuperHumanizer](https://aihumanizerbenchmark.com/humanizers/superhumanizer) | 69.16 | 64% | 69% | 83% | 90% | -2.0 |
| 3 | [Rephrasy](https://aihumanizerbenchmark.com/humanizers/rephrasy) | 68.50 | 84% | 54% | 83% | 88% | -6.0 |
| 4 | [SmartHumanizer](https://aihumanizerbenchmark.com/humanizers/smarthumanizer) | 67.70 | 47% | 80% | 85% | 88% | 0 |
| 5 | [Grammarly AI Humanizer](https://aihumanizerbenchmark.com/humanizers/grammarly-humanizer) | 66.25 | 39% | 84% | 83% | 96% | 0 |
| 6 | [GPTinf](https://aihumanizerbenchmark.com/humanizers/gptinf) | 66.04 | 46% | 76% | 81% | 94% | 0 |
| 7 | [HumanizeAI](https://aihumanizerbenchmark.com/humanizers/humanizeai) | 66.04 | 44% | 78% | 82% | 95% | 0 |
| 8 | [StealthGPT](https://aihumanizerbenchmark.com/humanizers/stealthgpt) | 65.46 | 82% | 57% | 83% | 93% | -10.0 |
| 9 | [Undetectable AI](https://aihumanizerbenchmark.com/humanizers/undetectable-ai) | 64.22 | 44% | 80% | 83% | 89% | -2.0 |
| 10 | [QuillBot AI Humanizer](https://aihumanizerbenchmark.com/humanizers/quillbot-humanizer) | 62.84 | 29% | 88% | 81% | 94% | 0 |
| 11 | [Clever AI Humanizer](https://aihumanizerbenchmark.com/humanizers/cleverhumanizer) | 59.47 | 74% | 51% | 80% | 90% | -10.0 |
| 12 | [HIX Bypass](https://aihumanizerbenchmark.com/humanizers/hix-bypass) | 51.90 | 38% | 77% | 82% | 92% | -11.0 |
| 13 | [ReHumanize](https://aihumanizerbenchmark.com/humanizers/rehumanize) | 46.94 | 11% | 70% | 84% | 92% | -3.0 |
| 14 | [Humanize.ai](https://aihumanizerbenchmark.com/humanizers/humanize-ai) | 29.26 | 16% | 38% | 74% | 98% | -11.0 |

_Composite out of 100, weighting detector bypass 42%, meaning preservation 32%, readability 16%, and consistency across writing categories 10%; the four columns after the score are those sub-scores. Penalty is the total deducted for quality failures, already reflected in the score. Every tool ran automatically on its default settings over the same 33 texts, each scored by 7 AI detectors. Every number here is reproducible from the data in this repository — run `npm run verify`. Full per-detector breakdowns at [aihumanizerbenchmark.com/leaderboard](https://aihumanizerbenchmark.com/leaderboard)._
<!-- RANKINGS:END -->

## How a cycle is produced

1. **Commit.** A random 32-byte nonce is generated and only its SHA-256 is
   published, as `commit.json`, before anything runs, together with the list
   of models that will write the source texts. The nonce itself stays private
   until the cycle closes.
2. **Select.** That nonce seeds which values fill the prompt templates and
   which model writes each one, so the prompt set is fixed before any tool
   sees it.
3. **Write the corpus.** One AI-written text per prompt, from the model
   assigned to it. Every humanizer gets the identical set.
4. **Run.** Each tool is exercised automatically on its default settings.
5. **Score.** Every output goes to all seven detectors, alongside meaning
   preservation and readability.
6. **Publish.** The nonce is revealed, the full bundle is written, and
   `manifest.json` pins every file under one root hash.

The ordering is the point: the commitment is public before the run, so the
prompt set cannot be reselected after seeing which tools it favours.

## How to verify

```bash
git clone https://github.com/AIHumanizerBenchmark/AIHumanizerBenchmark.git
cd AIHumanizerBenchmark
npm run verify
```

No install step, no API keys, no network access. The verifier uses nothing but
Node's standard library — a verification tool whose dependencies you have to
trust doesn't verify much.

```
November 2026  ·  data/cycles/2026-11

  ✓ nonce matches the commitment published at cycle start (f64c21fd75aa4623…)
  ✓ source-model roster matches the one committed at cycle start (6 models)
  ✓ all 33 prompts and their model assignments re-derive from the nonce
  ✓ every sample traces to a committed prompt, and every test to a published sample
  ✓ all 330 test rows and 330 score rows are well-formed, every scored field a real measurement
  ✓ leaderboard recomputes for all 10 tools, every field and the ranking order (tolerance 0.0001)
  ✓ 0 tool(s) excluded for unavailability, none double-counted
  ✓ every humanizer faced every sample (10 × 33 = 330 tests)
  ✓ all 330 test ids are unique
  ✓ every test scored by all 7 detectors
  ✓ results.jsonl and 17 per-tool files match the scored data
  ✓ all 30 files match manifest.json, and its root hash recomputes (bf4427121902b52a…)

History  ·  data/humanizers

  ✓ 12 humanizer histories re-derive from 3 cycle(s)

README  ·  rankings table

  ✓ rankings table matches November 2026

Schema  ·  across cycles

  ✓ no file or field dropped across 3 cycle(s)
```

Verify a single cycle with `npm run verify -- "September 2026"` (or
`-- 2026-09`). Any failed check exits non-zero.

A verifier has to do two things: pass a valid cycle and reject an invalid one.
`npm run test:tamper` covers the second. It copies the latest cycle to a
temporary directory, makes each copy invalid in a different way, with the
derived files and manifest rebuilt to match, and requires every copy to be
rejected by the check meant to catch it. It runs in CI beside `npm run verify`.

## What gets checked

Seven checks per cycle, tracing one chain — **nonce → prompts → samples → tests →
scores → leaderboard** — with each check tying one link to the next. Three more
run across the whole repository, covering the files derived from those cycles
and the schema they share.

| Check | Question it answers |
| --- | --- |
| **Commitment** | Were the prompts fixed before the run? `sha256(nonce.txt)` must equal the `nonce_sha256` we published at cycle start, before any tool was called. Where a cycle rotates the model that writes its source texts, the roster in `source-models.json` must be the one published with that commitment. From January 2027 the commitment covers the whole run: the detectors, the humanizers, the number of samples, and hashes of the templates, the value banks, the selection algorithm and the scorer. The published run must match each one. |
| **Selection** | Do those prompts follow from that nonce? Re-running the frozen selection algorithm must reproduce `prompts.json` exactly: each prompt, its category and template, and the model assigned to write it. |
| **Provenance** | Were those prompts the ones actually used? There must be exactly one sample per committed prompt, written from that prompt by the model assigned to it, and every test must have fed a tool the published sample verbatim under the sample's own category. |
| **Scoring** | Do the published numbers follow from the published data? Every field the scorer reads must first be a real measurement of the right type: meaning and readability as numbers on their scales, a known status, text where text belongs. Re-running the frozen scorer over `tests.json` and `detector-scores.json` must then reproduce every field of `leaderboard.json` within 1e-4 — breakdowns and penalties included, not just the headline scores — along with the ranking order and the list of excluded tools. A recomputed value that is not a finite number matches nothing, and the published scores must sit on their own scales in descending order. |
| **Completeness** | Is anything missing? Every humanizer must have faced every sample, every test id must be unique, and every test must carry an outcome from every detector: a score, `null` where the detector has no verdict for that text, or `"error"` where no verdict could be obtained. Errors are counted in the output, and a test with no humanizer output may only carry errors. |
| **Derived files** | Do the files people download say the same thing? `results.jsonl` and the per-tool files under `data/` must match `tests.json` and `detector-scores.json` row for row. |
| **Integrity** | Has anything changed since publication? Every file must match its SHA-256 in `manifest.json`, and the manifest's single root hash must recompute from those entries. A published cycle without a manifest fails. |
| **History** | Do the cross-cycle trends follow from the cycles? Regenerating `data/humanizers/` from every published leaderboard must reproduce the committed files byte for byte. |
| **README** | Does the table above match the data? Regenerating it from the latest cycle must reproduce what is committed here. |
| **Schema** | Has anything been dropped? Every file, and every field on every row, that one cycle published must still be published by each later cycle. The schema only grows. No two cycles may share a commitment. |

Provenance, completeness and the every-field scoring comparison exist because a
file can be internally consistent while the chain around it is broken:

- Commit the nonce honestly, publish correct prompts, then write the corpus
  from *different, easier* prompts. Commitment and selection both pass, and the
  leaderboard recomputes perfectly. Only **provenance** catches it.
- Drop the rows where a tool did badly and rescore. The scorer just averages
  what's left, so the leaderboard recomputes exactly. Only **completeness**
  catches it — which is why it derives the expected grid from the data instead
  of trusting a stated count.
- Publish a real composite beside a fabricated per-detector breakdown. Only
  comparing **every** scorer-derived field catches it.

The commitment check is the one that matters most. Prompt selection is seeded by
a random nonce whose hash we publish *before* the cycle runs and whose value we
publish *after*. That ordering is what stops us from generating prompts,
noticing they flatter a particular tool, and quietly reselecting.

Note that verification runs against the `scoring.js` and `select-placeholders.js`
shipped **inside each cycle directory**, not a shared copy at the repo root. Each
cycle carries the code that actually scored it, so a cycle from a year ago still
verifies under the rules it was scored under, and changing today's scoring cannot
retroactively validate old data.

## Layout

```
data/cycles/<cycle>/
  commit.json              nonce hash and source-model roster, published at cycle start
  nonce.txt                the nonce, published at cycle close
  templates.json           prompt templates, frozen
  banks.json               placeholder value banks, frozen
  source-models.json       the models that write the source texts (from 2026-10)
  prompts.json             the resolved prompts the nonce selected
  samples.json             the AI-written source texts fed to every humanizer
  tests.json               one row per test: input, output, meaning, readability
  detector-scores.json     per-test, per-detector scores
  leaderboard.json         the published rankings
  results.jsonl            all of the above joined, one line per test
  data/<tool>.jsonl        the same rows grouped by humanizer; from 2026-11 each
                           row also carries its cycle, settings and detector verdicts
  data/<detector>.jsonl    the same rows grouped by detector; from 2026-11 each
                           row also names its cycle and detector
  scoring.js               the scorer that produced leaderboard.json
  select-placeholders.js   the selection algorithm that produced prompts.json
  manifest.json            SHA-256 of every file above, under one root hash

data/humanizers/
  <tool>.json              one file per humanizer: rank, composite, sub-scores
                           and breakdowns for every cycle it appeared in
```

Two things here are derived rather than written: `data/humanizers/` and the
rankings table at the top of this README. Both regenerate from the cycles, and
`npm run verify` fails if either disagrees with a fresh regeneration — so a
stale trend or an out-of-date table is caught rather than left standing. The
table is the most-read thing in the repository, which is exactly why it is
generated instead of maintained by hand.

```bash
npm run build-history   # rebuild data/humanizers/ from every cycle
npm run build-readme    # rebuild the rankings table from the latest cycle
```

Run both after adding a cycle, in that order — the README caption reports
counts the history build does not touch, but the site imports history, so
building it first keeps every downstream copy consistent.

Every humanizer sees the identical set of source texts, so the comparison is
like-for-like. `results.jsonl` is the convenient single file for analysis; the
grouped files under `data/` are the same rows sliced by tool or by detector.

### Scoring in brief

The composite weights bypass rate 42%, meaning preservation 32%, readability
16%, and consistency 10%, then applies penalties. A tool that fails to return
output on at least half its attempts is marked unavailable and excluded from the
ranking rather than scored — a service being down is not evidence about its
quality. Full detail, including the penalty table, is on the
[methodology page](https://aihumanizerbenchmark.com/methodology), and the
authoritative version is always the `scoring.js` in the cycle you are looking at.

## What we publish, and what we don't

The benchmark runs from a separate private repository — corpus generation,
detector integrations, humanizer adapters, credentials. This repository is what
that produces: every prompt, every source text, every humanizer output, every
detector verdict, and a frozen copy of the scoring code, for each cycle.

That split is worth being plain about, because it sets what this repository can
and cannot prove. It cannot prove a number was never touched between a vendor's
API and the bundle. What it does prove is that everything downstream of the
bundle holds together: the prompts were fixed before the run, the corpus came
from those prompts, the tools saw those texts, and the rankings follow from the
scores — enough to re-derive the leaderboard from scratch rather than
spot-check it. The detectors are also publicly available, so any individual
verdict can be checked by pasting a published output into one.

Recomputation runs entirely off the published files, which is the practical
proof they're sufficient — the verifier has no access to anything else.

We don't publish the transport details of how the tools were called: no
request or response envelopes, no credentials, no per-tool timings or call
counts. Those say nothing about how a tool performed and publishing them mainly
helps vendors detect and special-case benchmark traffic, which would make the
next cycle less honest, not more. Every tool is exercised on its **default
settings**, unmodified.

## Corrections

If you believe a result is wrong, open an issue or use the
[dispute form](https://aihumanizerbenchmark.com/dispute). Point at the
`test_id`. Because every row ships with its input and output, disagreements can
usually be settled by looking at the data rather than by arguing about it.

Cycles are never edited after publication. Corrections land as a new cycle with
a note explaining what changed, recorded in [CHANGES.md](CHANGES.md) along with
any movement in the methodology, scoring, or prompt-set version stamps.

To report a verifier bug or evidence of tampering, see
[SECURITY.md](SECURITY.md).

## License

Code — `scripts/`, and the `scoring.js` / `select-placeholders.js` in each
cycle — is MIT ([LICENSE](LICENSE)). Cycle data under `data/` is CC BY 4.0
([LICENSE-DATA](LICENSE-DATA)): use it freely, including commercially, with
attribution.

Scores describe how specific tools behaved against specific detectors on
specific dates. Both sides of this contest change constantly; an old cycle is a
historical record, not a claim about today.
