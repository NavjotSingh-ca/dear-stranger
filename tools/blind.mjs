// The blind test: give the marks to an AI that is told nothing, with a computer it can use, and see how far it gets.
// Needs Docker and a key in OPENROUTER_API_KEY. Only uses free models (names that end in ":free").
//   node tools/blind.mjs [model:free ...]
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  mkdtempSync,
  existsSync,
  readdirSync,
  copyFileSync,
  chmodSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readPng } from "../bin/png.mjs";
const KEY = process.env.OPENROUTER_API_KEY,
  API = "https://openrouter.ai/api/v1",
  TURNS = +(process.env.TURNS ?? 45),
  MINUTES = +(process.env.MINUTES ?? 60),
  wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
if (!KEY) {
  console.error("Set OPENROUTER_API_KEY first");
  process.exit(1);
}
const TASK = `The file letter.txt is one message, written as 0 and 1. Nobody will tell you anything about it, and there is nothing to look up. Work out from the marks alone what it says. If you find a picture in it, save that picture as result.png, black and white, one pixel per dot.

You have a computer without internet. To use it, reply with one block that starts with \`\`\`python and ends with \`\`\`. It runs in the folder with letter.txt, and you get back what it prints (at most 6000 characters). Files you save stay there; variables do not. numpy and pillow are installed. Each run may take 2 minutes. You have ${TURNS} turns. When you are finished, or can get no further, reply without a code block: say what the message is and how you worked it out. Do not guess: say what you could not find out.`;
const truth = readPng(readFileSync("letters/first.png"));
function score(file) {
  try {
    const p = readPng(readFileSync(file));
    if (p.width !== truth.width || Math.abs(p.height - truth.height) > 8)
      return `another size (${p.width} by ${p.height})`;
    let same = 0;
    const n = Math.min(p.dots.length, truth.dots.length);
    for (let i = 0; i < n; i++) same += p.dots[i] === truth.dots[i];
    const s = Math.max(same, n - same) / n;
    return s > 0.999 ? "RIGHT" : `${(s * 100).toFixed(1)}% of the dots are right`;
  } catch (e) {
    return "not a readable picture: " + e.message;
  }
}
async function ask(model, messages, until) {
  for (let i = 0; i < 8 && Date.now() < until; i++)
    try {
      const r = await fetch(API + "/chat/completions", {
        method: "POST",
        headers: { Authorization: "Bearer " + KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages, max_tokens: 12000 }),
        signal: AbortSignal.timeout(Math.max(1000, Math.min(300000, until - Date.now()))),
      });
      if (r.ok) {
        const j = await r.json(),
          t = j.choices?.[0]?.message?.content;
        if (t) return t;
        console.log(
          "   empty answer",
          JSON.stringify(j.error ?? j.choices?.[0]?.finish_reason ?? "").slice(0, 200),
        );
      } else {
        console.log("   status", r.status, (await r.text()).slice(0, 200));
        if (r.status === 400 || r.status === 401 || r.status === 402 || r.status === 404) return null;
      }
      await wait(20 * (i + 1));
    } catch (e) {
      console.log("   no answer:", String(e.message).slice(0, 100));
    }
  return null;
}
let models = process.argv
  .slice(2)
  .flatMap((x) => x.split(/[\s,]+/))
  .filter(Boolean);
if (!models.length) {
  const all = (await (await fetch(API + "/models")).json()).data
    .filter(
      (m) =>
        m.id.endsWith(":free") &&
        !m.id.startsWith("~") &&
        !/toolcall|guard|safety|embed|vl|omni|-\d(\.\d)?b/.test(m.id) &&
        m.context_length >= 100000,
    )
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0));
  console.log("Free models:", all.map((m) => m.id).join(", "));
  models = all.slice(0, 8).map((m) => m.id);
}
if (models.some((m) => !m.endsWith(":free"))) {
  console.error("Only free models, please");
  process.exit(1);
}
mkdirSync("readers", { recursive: true });
for (const model of models) {
  console.log("\n=====", model);
  const dir = mkdtempSync(join(tmpdir(), "blind-"));
  chmodSync(dir, 0o777);
  copyFileSync("letters/first.txt", join(dir, "letter.txt"));
  const messages = [{ role: "user", content: TASK }];
  const until = Date.now() + MINUTES * 60000;
  let end = "ran out of turns",
    turn = 0;
  for (; turn < TURNS; turn++) {
    const said = await ask(model, messages, until);
    if (said === null) {
      end = Date.now() >= until ? `ran out of time (${MINUTES} minutes)` : "the model stopped answering";
      break;
    }
    messages.push({ role: "assistant", content: said });
    const code = said.match(/```(?:python|py)?[ \t]*\n?([\s\S]*?)```/)?.[1];
    console.log(`--- turn ${turn + 1}\n${said.slice(0, 1500)}`);
    if (code === undefined) {
      end = "finished";
      break;
    }
    if (!code.trim()) {
      messages.push({
        role: "user",
        content: `The block was empty, so nothing ran.\n\n${TURNS - turn - 1} turns left.`,
      });
      continue;
    }
    writeFileSync(join(dir, "step.py"), code);
    const r = spawnSync(
      "docker",
      [
        "run",
        "--rm",
        "--network",
        "none",
        "--memory",
        "2g",
        "--cpus",
        "2",
        "--pids-limit",
        "100",
        "--cap-drop",
        "ALL",
        "--security-opt",
        "no-new-privileges",
        "-v",
        dir + ":/work",
        "-w",
        "/work",
        "blind",
        "timeout",
        "120",
        "python3",
        "step.py",
      ],
      { encoding: "utf8", timeout: 150000, maxBuffer: 2e7, env: { PATH: process.env.PATH } },
    );
    let out = (r.stdout ?? "") + (r.stderr ? "\n" + r.stderr.slice(-1500) : "");
    if (r.status === 124) out += "\n(stopped after 2 minutes)";
    if (out.length > 6000) out = out.slice(0, 3500) + "\n(...)\n" + out.slice(-2400);
    messages.push({
      role: "user",
      content: `${out || "(nothing printed)"}\n\n${TURNS - turn - 1} turns left.`,
    });
    console.log("   printed:", out.slice(0, 500));
  }
  const pic = readdirSync(dir).includes("result.png") ? score(join(dir, "result.png")) : "no picture",
    name = model.replace(/[^\w.-]+/g, "_");
  console.log("RESULT", model, "|", end, "|", turn + 1, "turns |", pic);
  writeFileSync(
    `readers/${name}.md`,
    `# ${model}\n\n${new Date().toISOString().slice(0, 10)}. ${end}, ${turn + 1} turns. Picture: ${pic}.\n\n` +
      messages.map((m) => `## ${m.role === "user" ? "We" : "Reader"}\n\n${m.content}`).join("\n\n") +
      "\n",
  );
  if (existsSync(join(dir, "result.png"))) copyFileSync(join(dir, "result.png"), `readers/${name}.png`);
}
