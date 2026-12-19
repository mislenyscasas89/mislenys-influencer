#!/usr/bin/env node
// Driver para el equipo de agentes de Misle.
// Uso (desde la raíz del repo):
//   node .claude/skills/run-mislenys-influencer/smoke.mjs check
//   node .claude/skills/run-mislenys-influencer/smoke.mjs discover
//   node .claude/skills/run-mislenys-influencer/smoke.mjs run <agente> "<pedido>" [--model haiku] [--save]
//   node .claude/skills/run-mislenys-influencer/smoke.mjs all
// Códigos de salida: 0 ok, 1 fallo, 2 uso incorrecto, 3 claude no tiene sesión iniciada.

import { readFileSync, readdirSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, basename } from "node:path";

const ROOT = process.cwd();
const AGENTS_DIR = join(ROOT, ".claude/agents");
const TEAM = ["investigadora", "guionista", "copywriter", "revisora", "estratega"];
const KNOWN_TOOLS = new Set([
  "Read", "Write", "Edit", "Glob", "Grep", "Bash", "WebSearch", "WebFetch",
  "NotebookEdit", "TodoWrite", "Agent", "Task",
]);
// MCP sin servidores: evita que el claude anidado intente conectar los conectores
// de la cuenta (lento y ruidoso en contenedores con red limitada).
const NO_MCP = ["--strict-mcp-config", "--mcp-config", '{"mcpServers":{}}'];

const ok = (m) => console.log(`OK   ${m}`);
const bad = (m) => { console.log(`FAIL ${m}`); failures++; };
let failures = 0;

function parseFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { fm, body: m[2] };
}

function check() {
  if (!existsSync(AGENTS_DIR)) { bad(`no existe ${AGENTS_DIR} (¿estás en la raíz del repo?)`); return; }
  const files = readdirSync(AGENTS_DIR).filter((f) => f.endsWith(".md"));
  const names = [];
  for (const f of files) {
    const p = parseFrontmatter(readFileSync(join(AGENTS_DIR, f), "utf8"));
    if (!p) { bad(`${f}: sin frontmatter --- ... ---`); continue; }
    const { fm, body } = p;
    const stem = basename(f, ".md");
    if (fm.name !== stem) bad(`${f}: name "${fm.name}" no coincide con el archivo`);
    if (!fm.description) bad(`${f}: falta description (sin ella la Directora no sabe cuándo usarla)`);
    const tools = (fm.tools || "").split(",").map((t) => t.trim()).filter(Boolean);
    const unknown = tools.filter((t) => !KNOWN_TOOLS.has(t) && !t.startsWith("mcp__"));
    if (unknown.length) bad(`${f}: herramientas desconocidas: ${unknown.join(", ")}`);
    if (body.trim().length < 50) bad(`${f}: instrucciones vacías o muy cortas`);
    names.push(fm.name);
    ok(`${f}: name=${fm.name} tools=[${tools.join(", ")}]`);
  }
  for (const t of TEAM) if (!names.includes(t)) bad(`falta la agente ${t}`);
  const claudeMd = existsSync(join(ROOT, "CLAUDE.md")) ? readFileSync(join(ROOT, "CLAUDE.md"), "utf8") : "";
  if (!claudeMd) bad("falta CLAUDE.md (instrucciones de la Directora)");
  for (const n of names) if (claudeMd && !claudeMd.includes(`**${n}**`)) bad(`CLAUDE.md no menciona a **${n}**`);
  if (!existsSync(join(ROOT, "contenido"))) bad("falta la carpeta contenido/");
  else ok("contenido/ existe");
}

function claude(args, timeoutMs = 300000) {
  const r = spawnSync("claude", args, { cwd: ROOT, encoding: "utf8", timeout: timeoutMs, maxBuffer: 64 << 20 });
  if (r.error) { bad(`no se pudo ejecutar claude: ${r.error.message}`); return null; }
  return r;
}

function discover() {
  // El mensaje "init" de stream-json lista las agentes cargadas. Sale antes de
  // llamar a la API, así que funciona aunque claude no tenga sesión iniciada.
  const r = claude(["-p", "--verbose", "--no-session-persistence", "--output-format", "stream-json",
    "--model", "haiku", ...NO_MCP, "--", "di solo: listo"], 120000);
  if (!r) return;
  const init = r.stdout.split("\n").filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } })
    .find((j) => j.type === "system" && j.subtype === "init");
  if (!init) { bad("claude no emitió el mensaje init"); console.log(r.stderr.slice(-800)); return; }
  const loaded = TEAM.filter((t) => init.agents.includes(t));
  const missing = TEAM.filter((t) => !init.agents.includes(t));
  if (missing.length) bad(`claude no cargó: ${missing.join(", ")}`);
  else ok(`claude ${init.claude_code_version ?? ""} cargó las 5 agentes: ${loaded.join(", ")}`);
}

function run(agent, prompt, { model = "haiku", save = false } = {}) {
  if (!agent || !prompt) { console.error('uso: run <agente> "<pedido>" [--model haiku] [--save]'); process.exit(2); }
  const r = claude(["-p", "--agent", agent, "--no-session-persistence", "--output-format", "json",
    "--model", model, ...NO_MCP, "--", prompt]);
  if (!r) return;
  let j;
  try { j = JSON.parse(r.stdout); } catch { bad(`salida no es JSON:\n${r.stdout.slice(0, 500)}\n${r.stderr.slice(-500)}`); return; }
  if (j.is_error && /Authentication error|not signed in|Not logged in|login/i.test(j.result || "")) {
    console.log(`AUTH claude no tiene sesión iniciada aquí: ${j.result}`);
    console.log("     En una sesión en la nube usa la herramienta Agent con subagent_type=" + agent + " (ver SKILL.md).");
    process.exit(3);
  }
  if (j.is_error) { bad(`${agent}: ${j.result}`); return; }
  console.log(`----- respuesta de ${agent} -----\n${j.result}\n-----`);
  ok(`${agent} respondió (${j.num_turns} turnos, $${(j.total_cost_usd ?? 0).toFixed(4)})`);
  if (save) {
    mkdirSync(join(ROOT, "contenido"), { recursive: true });
    const d = new Date().toISOString().slice(0, 10);
    const f = join(ROOT, "contenido", `${d}-smoke-${agent}.md`);
    writeFileSync(f, `# Prueba ${agent}\n\n**Pedido:** ${prompt}\n\n${j.result}\n`);
    ok(`guardado en ${f}`);
  }
}

const [cmd, ...rest] = process.argv.slice(2);
const opts = { model: "haiku", save: false };
const pos = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === "--model") opts.model = rest[++i];
  else if (rest[i] === "--save") opts.save = true;
  else pos.push(rest[i]);
}
switch (cmd) {
  case "check": check(); break;
  case "discover": discover(); break;
  case "run": run(pos[0], pos.slice(1).join(" "), opts); break;
  case "all": check(); discover(); break;
  default:
    console.error("comandos: check | discover | run <agente> \"<pedido>\" [--model m] [--save] | all");
    process.exit(2);
}
console.log(failures ? `\n${failures} fallo(s)` : "\nTodo bien");
process.exit(failures ? 1 : 0);
