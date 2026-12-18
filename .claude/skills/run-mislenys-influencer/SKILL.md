---
name: run-mislenys-influencer
description: Run, test, check or smoke-test Misle's Claude agent team (investigadora, guionista, copywriter, revisora, estratega). Use to verify the agents load, lint .claude/agents/*.md after an edit, or call one agent headless. Probar, correr o revisar las agentes.
---

# Correr y probar el equipo de agentes

Este repo no es una app: es un equipo de subagentes de Claude Code
(`.claude/agents/*.md`) más las instrucciones de la Directora (`CLAUDE.md`).
"Correrlo" = que Claude Code cargue las 5 agentes y que una responda a un pedido.
El driver es `.claude/skills/run-mislenys-influencer/smoke.mjs` (Node, sin dependencias).
Todas las rutas son relativas a la raíz del repo.

## Requisitos

- `node` y `claude` en el PATH (probado con Claude Code 2.1.352, Node 22). Nada que instalar.

## Uso (camino del agente) — primero esto

```bash
node .claude/skills/run-mislenys-influencer/smoke.mjs all
```

Hace `check` + `discover` en ~1,5 s y termina con `Todo bien` (exit 0):

- `check` — lee cada `.claude/agents/*.md`: frontmatter, `name` = nombre del archivo,
  `description`, herramientas válidas, instrucciones no vacías, que estén las 5,
  que `CLAUDE.md` mencione `**<nombre>**` y que exista `contenido/`. Sin red.
- `discover` — lanza `claude -p` y lee el mensaje `init` de stream-json, que lista
  las agentes que Claude Code cargó de verdad. **No necesita sesión iniciada**
  (el init sale antes de llamar a la API).

Llamar a una agente (necesita `claude` con sesión iniciada, p. ej. el Mac de Misle):

```bash
node .claude/skills/run-mislenys-influencer/smoke.mjs run copywriter "Caption para un Reel de mi rutina de mañana"
```

Opciones: `--model <m>` (por defecto `haiku`), `--save` (guarda en `contenido/AAAA-MM-DD-smoke-<agente>.md`).
Exit 3 = `claude` no tiene sesión aquí.

### En una sesión de Claude Code en la nube (exit 3)

El `claude` anidado no está autenticado en el contenedor, pero la sesión ya
carga las agentes como tipos de subagente. Llámala con la herramienta Agent,
igual que hace la Directora:

- `subagent_type: copywriter`, `model: haiku`, prompt: `Prueba rápida. Caption para un Reel de mi rutina de mañana (café y journaling). No escribas archivos, solo responde con tu entrega.`

Verificado: devuelve caption IG, caption TikTok, 7 hashtags y texto de portada (~7 s).
Pide "no escribas archivos" para no ensuciar `contenido/`.

## Camino humano

Abrir el repo en Claude Code, escribir `/agents` (deben salir las 5) y pedir
"Hazme un Reel completo sobre ...". Interactivo; no sirve sin terminal.

## Gotchas

- `claude agents` **no** lista subagentes: es para sesiones en segundo plano
  (`claude agents --json` devuelve `[]`). Usa `discover`.
- Tras `--mcp-config <json>` el prompt se lee como otro archivo de config
  (`MCP config file not found: .../<tu prompt>`). El driver pone `--` antes del prompt.
- Sin `--strict-mcp-config --mcp-config '{"mcpServers":{}}'`, el `claude` anidado
  intenta conectar todos los conectores de la cuenta: lento y llena stderr de
  `[agent-proxy] ... 403`. El driver ya los apaga.
- En la nube, `claude -p` sale con `is_error: true` y
  `Authentication error · Claude Code isn't signed in inside this container`;
  `subtype` sigue diciendo `success`, así que hay que mirar `is_error`.
- `tools:` con un nombre mal escrito (p. ej. `Escribir`) no rompe la carga: la
  agente simplemente no tiene esa herramienta. Por eso `check` lo marca.

## Problemas

| Síntoma | Arreglo |
|---|---|
| `no existe .../.claude/agents` | Ejecuta desde la raíz del repo. |
| `FAIL ...: name "x" no coincide con el archivo` | Iguala `name:` al nombre del `.md`. |
| `claude no cargó: <agente>` | Frontmatter roto en ese archivo; corre `check`. |
| `AUTH ...` exit 3 | Usa la herramienta Agent (arriba) o inicia sesión con `claude`. |
