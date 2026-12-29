//
// Check that the verifier rejects cycles that are not valid.
//
//   npm run test:tamper
//
// `npm run verify` shows that the published cycles pass. That says nothing
// about whether a cycle that should fail would: a verifier that passed
// everything would look exactly the same. This script answers the other half.
// It copies the latest published cycle to a temporary directory, changes each
// copy in one way that makes it invalid, and requires the verifier to reject
// every copy.
//
// Each change is carried through the whole bundle. After the edit, the derived files are
// rewritten to agree with it, the leaderboard is recomputed with the cycle's
// own scorer, and the manifest is rebuilt, so the only thing left to object to
// is the change itself. A case names the check that has to catch it; being
// rejected for some other reason does not count.
//
// Two controls run first. The untouched copy must verify, and so must a copy
// put through the same rebuild with no edit, which shows a rejection comes
// from the change and not from the rebuild.
//
// Every altered copy is held to the full commitment rule. A cycle published
// before commit.json covered the whole run is given the commitment it would
// have carried, taken from its own bundle, so the changes that rule covers
// can be tried against it.
//
// Nothing under data/ is written to. No dependencies beyond Node itself.

import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { diffField, implausibleLeaderboard, verifyCycle } from "./verify-cycle.js";

const CYCLES = resolve(process.cwd(), "data/cycles");
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const COMMITTED_FILES = ["templates.json", "banks.json", "select-placeholders.js", "scoring.js"];

/** One working copy of a cycle, with the steps needed to change it consistently. */
class Bundle {
  constructor(dir) {
    this.dir = dir;
    this.tests = this.read("tests.json");
    this.scores = this.read("detector-scores.json");
    this.leaderboard = this.read("leaderboard.json");
    this.samples = this.read("samples.json");
    this.prompts = this.read("prompts.json");
    // The commitment this bundle would have made at cycle start. A cycle that
    // already carries one keeps it untouched.
    const commit = this.read("commit.json");
    if (!commit.files) {
      commit.detectors = [...this.leaderboard.detectors];
      commit.humanizers = [...new Set(this.tests.map((t) => t.humanizer))];
      commit.samples = this.samples.length;
      commit.files = Object.fromEntries(
        COMMITTED_FILES.map((name) => [name, sha256(readFileSync(join(this.dir, name)))]),
      );
      this.write("commit.json", commit);
    }
    // The fields a derived row copies from its test row, edits included.
    this.testFields = Object.keys(this.tests[0]);
    // Fixed before any edit, so a case can name a tool by its original rank.
    this.first = this.leaderboard.results[0].slug;
    this.last = this.leaderboard.results[this.leaderboard.results.length - 1].slug;
  }

  read(name) {
    return JSON.parse(readFileSync(join(this.dir, name), "utf8"));
  }
  write(name, value) {
    writeFileSync(join(this.dir, name), JSON.stringify(value, null, 2) + "\n");
  }
  rows(slug) {
    return this.tests.filter((t) => t.humanizer === slug);
  }
  /** Move a tool's rows to the top of tests.json. Row order across tools is free. */
  moveFirst(slug) {
    this.tests = [...this.rows(slug), ...this.tests.filter((t) => t.humanizer !== slug)];
  }

  /** Recompute the leaderboard from the (edited) rows with the cycle's own scorer. */
  async rescore() {
    const { computeLeaderboard } = await import(pathToFileURL(join(this.dir, "scoring.js")).href);
    const recorded = new Map(this.leaderboard.results.map((r) => [r.slug, r]));
    this.leaderboard.results = computeLeaderboard(this.tests, this.scores)
      .filter((e) => !e.unavailable)
      .map((e) => ({
        ...e,
        settings_used: recorded.get(e.slug)?.settings_used,
        plan_tier_used: recorded.get(e.slug)?.plan_tier_used,
      }));
  }
  entry(slug) {
    return this.leaderboard.results.find((r) => r.slug === slug);
  }

  /** Write everything back so the bundle agrees with itself, then re-pin it. */
  save() {
    this.write("tests.json", this.tests);
    this.write("detector-scores.json", this.scores);
    this.write("leaderboard.json", this.leaderboard);
    this.write("samples.json", this.samples);
    this.write("prompts.json", this.prompts);

    const key = (row) => `${row.humanizer}::${row.test_id}`;
    const testByKey = new Map(this.tests.map((t) => [key(t), t]));
    const scoresByKey = new Map(this.scores.map((r) => [key(r), r.scores]));
    // Rewrite a derived file from the rows that are still in the cycle. A file
    // left with no rows belongs to a tool or detector that was taken out.
    const rewrite = (rel, fix) => {
      const path = join(this.dir, rel);
      if (!existsSync(path)) return;
      const lines = readFileSync(path, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
      const kept = lines.filter((row) => testByKey.has(key(row)) && fix(row) !== false);
      if (kept.length === 0) rmSync(path);
      else writeFileSync(path, kept.map((row) => JSON.stringify(row)).join("\n") + "\n");
    };
    // A row that repeats a test: its fields, and its detector verdicts.
    const testRow = (row) => {
      const t = testByKey.get(key(row));
      for (const f of this.testFields) {
        if (f in t) row[f] = t[f];
        else delete row[f];
      }
      const scores = scoresByKey.get(key(row)) ?? {};
      if (row.detectors) {
        row.detectors = row.detectors.filter((d) => d.name in scores).map((d) => ({ ...d, human_prob: scores[d.name] }));
      }
    };
    rewrite("results.jsonl", testRow);
    const dataDir = join(this.dir, "data");
    const tools = new Set(this.tests.map((t) => t.humanizer));
    for (const file of existsSync(dataDir) ? readdirSync(dataDir) : []) {
      const name = file.replace(/\.jsonl$/, "");
      if (tools.has(name)) rewrite(`data/${file}`, testRow);
      else {
        // A per-detector file: one row per verdict that detector still has.
        rewrite(`data/${file}`, (row) => {
          const scores = scoresByKey.get(key(row)) ?? {};
          if (!this.leaderboard.detectors.includes(name) || !(name in scores)) return false;
          row.input = testByKey.get(key(row)).output;
          row.score = scores[name];
        });
      }
    }

    const walk = (dir) =>
      readdirSync(dir).flatMap((name) => {
        const full = join(dir, name);
        return statSync(full).isDirectory() ? walk(full) : [relative(this.dir, full).split(sep).join("/")];
      });
    const manifest = this.read("manifest.json");
    manifest.files = walk(this.dir)
      .filter((p) => p !== "manifest.json" && p !== "manifest.json.ots")
      .sort()
      .map((path) => ({ path, sha256: sha256(readFileSync(join(this.dir, path))) }));
    manifest.bundle_sha256 = sha256(manifest.files.map((f) => `${f.sha256}  ${f.path}`).join("\n"));
    this.write("manifest.json", manifest);
  }
}

/**
 * Publish a result the data does not support for one tool: whatever the
 * scorer could not compute is replaced with a top score, and the tool is left
 * where its rows put it.
 */
function unsupportedScores(entry) {
  const fill = (v, top) => (typeof v === "number" && Number.isFinite(v) ? v : top);
  entry.composite = 99.9;
  entry.meaningPreservation = fill(entry.meaningPreservation, 1);
  entry.readability = fill(entry.readability, 1);
  for (const k of Object.keys(entry.perCategory)) entry.perCategory[k] = fill(entry.perCategory[k], 100);
}

// A case: what is changed, the check that has to reject it, and the edit.
// `edit` runs before the leaderboard is recomputed, `publish` after.
const CASES = [
  {
    name: "a non-numeric meaning score, with a composite published that the data does not support",
    caught: /field\(s\) the scorer reads are not valid/,
    edit(b) {
      b.rows(b.last)[0].meaning_preservation = "n/a";
      b.moveFirst(b.last);
    },
    publish: (b) => unsupportedScores(b.entry(b.last)),
  },
  {
    name: "a meaning score left out of one row, with a composite published that the data does not support",
    caught: /field\(s\) the scorer reads are not valid/,
    edit(b) {
      delete b.rows(b.last)[0].meaning_preservation;
      b.moveFirst(b.last);
    },
    publish: (b) => unsupportedScores(b.entry(b.last)),
  },
  {
    name: "a readability score left out of one row, with a composite published that the data does not support",
    caught: /field\(s\) the scorer reads are not valid/,
    edit(b) {
      delete b.rows(b.last)[0].readability;
      b.moveFirst(b.last);
    },
    publish: (b) => unsupportedScores(b.entry(b.last)),
  },
  {
    // The scorer's running total becomes the text "25.06e1", which reads as
    // 250.6. Every number that comes out is finite, and the leaderboard is
    // published exactly as the scorer returns it.
    name: 'readability "e1" on a tool\'s last row, multiplying its total by ten',
    caught: /field\(s\) the scorer reads are not valid/,
    edit(b) {
      b.rows(b.last).at(-1).readability = "e1";
    },
  },
  {
    name: "a meaning score of null",
    caught: /field\(s\) the scorer reads are not valid/,
    edit(b) {
      b.rows(b.first)[0].meaning_preservation = null;
    },
  },
  {
    name: "a readability score above the scale",
    caught: /field\(s\) the scorer reads are not valid/,
    edit(b) {
      for (const t of b.rows(b.last)) t.readability = 4;
    },
  },
  {
    name: "a status the scorer does not know",
    caught: /field\(s\) the scorer reads are not valid/,
    edit(b) {
      b.rows(b.last)[0].status = "Refusal";
    },
  },
  {
    name: "a published composite that differs from the recomputed one",
    caught: /leaderboard does not recompute/,
    publish(b) {
      b.entry(b.last).composite += 5;
    },
  },
  {
    name: "two tools swapped in the published ranking",
    caught: /leaderboard does not recompute/,
    publish(b) {
      const r = b.leaderboard.results;
      [r[0], r[1]] = [r[1], r[0]];
    },
  },
  {
    name: "one test removed for one tool",
    caught: /humanizer\/sample pair\(s\) missing/,
    edit(b) {
      const drop = b.rows(b.last)[0];
      b.tests = b.tests.filter((t) => t !== drop);
      b.scores = b.scores.filter((r) => !(r.humanizer === drop.humanizer && r.test_id === drop.test_id));
    },
  },
  {
    name: "a detector removed from the panel",
    caught: /published run is not the one committed[\s\S]*detectors: committed/,
    edit(b) {
      const drop = b.leaderboard.detectors.at(-1);
      b.leaderboard.detectors = b.leaderboard.detectors.filter((d) => d !== drop);
      for (const r of b.scores) delete r.scores[drop];
    },
  },
  {
    name: "a tool removed from the cycle",
    caught: /published run is not the one committed[\s\S]*humanizers: committed/,
    edit(b) {
      const drop = b.first;
      b.tests = b.tests.filter((t) => t.humanizer !== drop);
      b.scores = b.scores.filter((r) => r.humanizer !== drop);
    },
  },
  {
    name: "the last sample removed for every tool",
    caught: /published run is not the one committed[\s\S]*samples: committed/,
    edit(b) {
      const drop = b.samples.at(-1).id;
      b.samples = b.samples.filter((x) => x.id !== drop);
      b.prompts = b.prompts.filter((x) => x.sample_id !== drop);
      const gone = new Set(b.tests.filter((t) => t.sample_id === drop).map((t) => `${t.humanizer}::${t.test_id}`));
      b.tests = b.tests.filter((t) => t.sample_id !== drop);
      b.scores = b.scores.filter((r) => !gone.has(`${r.humanizer}::${r.test_id}`));
    },
  },
  {
    name: "scoring weights that differ from the committed scorer",
    caught: /published run is not the one committed[\s\S]*scoring\.js: not the file committed/,
    edit(b) {
      const path = join(b.dir, "scoring.js");
      const source = readFileSync(path, "utf8");
      const changed = source.replace(/bypass: (\d+)/, (_, n) => `bypass: ${Number(n) + 8}`);
      if (changed === source) throw new Error("scoring.js has no bypass weight to change");
      writeFileSync(path, changed);
    },
  },
  {
    name: "a value bank that differs from the committed one",
    caught: /published run is not the one committed[\s\S]*banks\.json: not the file committed/,
    edit(b) {
      const banks = b.read("banks.json");
      const add = (node) => {
        if (Array.isArray(node)) return node.push(node[0]), true;
        return isObject(node) && Object.values(node).some(add);
      };
      if (!add(banks)) throw new Error("banks.json has no list to add a value to");
      b.write("banks.json", banks);
    },
  },
  {
    name: "a commitment that leaves the detectors open",
    caught: /commit\.json does not fix the run in advance/,
    edit(b) {
      const commit = b.read("commit.json");
      delete commit.detectors;
      b.write("commit.json", commit);
    },
  },
  {
    name: "a detector verdict changed without updating the manifest",
    caught: /bundle does not match its manifest/,
    // Edited after the manifest is rebuilt: a change to a published file.
    after(b) {
      const scores = b.read("detector-scores.json");
      const name = Object.keys(scores[0].scores)[0];
      scores[0].scores[name] = scores[0].scores[name] === 1 ? 0 : 1;
      b.write("detector-scores.json", scores);
    },
  },
];

const isObject = (v) => v !== null && typeof v === "object";

/** Run the verifier on a directory, keeping its output instead of printing it. */
async function verify(dir, strict = true) {
  const lines = [];
  const log = console.log;
  console.log = (...args) => lines.push(args.join(" "));
  try {
    const failures = await verifyCycle(dir, null, strict ? { exempt: new Set() } : {});
    return { failures, output: lines.join("\n") };
  } catch (err) {
    return { failures: 1, output: `verifier crashed: ${err.stack ?? err}`, crashed: true };
  } finally {
    console.log = log;
  }
}

async function main() {
  const published = existsSync(CYCLES)
    ? readdirSync(CYCLES)
        .filter((id) => existsSync(join(CYCLES, id, "leaderboard.json")))
        .sort()
    : [];
  if (published.length === 0) {
    console.log("\nNo published cycle to test against yet.\n");
    return;
  }
  const id = published.at(-1);
  const work = mkdtempSync(join(tmpdir(), "tamper-test-"));
  let n = 0;
  const copy = () => {
    // A fresh directory per case, so each one loads its own copy of the scorer.
    const dir = join(work, `case-${++n}`);
    cpSync(join(CYCLES, id), dir, { recursive: true });
    return dir;
  };
  const pass = (msg) => console.log(`  \x1b[32m✓\x1b[0m ${msg}`);
  const fail = (msg, detail) => {
    console.log(`  \x1b[31m✗\x1b[0m ${msg}`);
    if (detail) console.log(detail.split("\n").map((l) => `      ${l}`).join("\n"));
    failed++;
  };
  let failed = 0;

  console.log(`\n\x1b[1mTamper test\x1b[0m  ·  altered copies of data/cycles/${id}\n`);
  try {
    // Controls: a valid bundle has to pass, before and after the rebuild.
    const untouched = await verify(copy(), false);
    if (untouched.failures === 0) pass("control: the untouched copy verifies");
    else fail("control: the untouched copy does not verify", untouched.output);

    const rebuiltDir = copy();
    const rebuilt = new Bundle(rebuiltDir);
    await rebuilt.rescore();
    rebuilt.save();
    const control = await verify(rebuiltDir);
    if (control.failures === 0) pass("control: a copy rebuilt with no edit verifies");
    else fail("control: a copy rebuilt with no edit does not verify", control.output);

    // The two backstops sit behind the row checks, so no altered bundle reaches
    // them while those hold. They are exercised directly: a scorer result that
    // is not a number must match nothing, and a leaderboard off its own scale
    // or out of order must be refused whatever the scorer says.
    const nan = [];
    diffField("tool.composite", NaN, 73.5, nan);
    diffField("tool.perCategory", { essay: NaN }, { essay: 0.7 }, nan);
    if (nan.length === 2) pass("backstop: a recomputed NaN matches no published number");
    else fail("backstop: a recomputed NaN is accepted against a published number");

    const original = new Bundle(copy()).leaderboard.results;
    const offScale = structuredClone(original);
    offScale[0].composite = 250;
    offScale[0].readability = 7.6;
    const reordered = [original[1], original[0], ...original.slice(2)];
    if (
      implausibleLeaderboard(original).length === 0 &&
      implausibleLeaderboard(offScale).length === 2 &&
      implausibleLeaderboard(reordered).length === 1
    ) {
      pass("backstop: a leaderboard off its scale or out of order is refused on its own terms");
    } else fail("backstop: the leaderboard's own scale and order are not enforced");

    for (const c of CASES) {
      const dir = copy();
      const bundle = new Bundle(dir);
      c.edit?.(bundle);
      await bundle.rescore();
      c.publish?.(bundle);
      bundle.save();
      c.after?.(bundle);

      const result = await verify(dir);
      if (result.crashed) fail(`crashed on: ${c.name}`, result.output);
      else if (result.failures === 0) fail(`ACCEPTED: ${c.name}`);
      else if (!c.caught.test(result.output)) {
        fail(`rejected for the wrong reason: ${c.name}`, result.output);
      } else pass(`rejected: ${c.name}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }

  console.log("");
  if (failed > 0) {
    console.log(`\x1b[31mFAILED\x1b[0m — ${failed} case(s). The verifier accepts a cycle it should reject, or rejects a valid one.\n`);
    process.exit(1);
  }
  console.log(`\x1b[32mAll ${CASES.length} invalid cycles rejected.\x1b[0m\n`);
}

main().catch((err) => {
  console.error("\ntamper test crashed:", err);
  process.exit(2);
});
