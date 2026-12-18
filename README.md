# Mi equipo de agentes de Claude 🤖✨

Un equipo de 5 "empleadas" de IA que trabajan juntas para crear tu contenido.
Tú le hablas a **una sola** (la Directora) y ella reparte el trabajo.

| Agente | Qué hace |
|---|---|
| 🔎 Investigadora | Busca tendencias y te da 5 ideas |
| ✍️ Guionista | Escribe el guion del Reel/TikTok |
| 💬 Copywriter | Caption, hashtags y texto de portada |
| 📅 Estratega | Calendario de la semana y revisa tus números |
| ✅ Revisora | Revisa todo antes de que te llegue |

---

## Paso a paso (10 minutos)

### Paso 1. Ten Claude Code
Lo más fácil: abre la app de **Claude** en tu Mac → pestaña **Code**.
(O en el navegador: claude.ai/code)

### Paso 2. Abre esta carpeta
En Claude Code elige este proyecto (`mislenys-influencer`) como carpeta de trabajo.
Ahí ya están tus agentes, no tienes que crear nada.

### Paso 3. Comprueba que están
Escribe:
```
/agents
```
Tienes que ver las 5: investigadora, guionista, copywriter, estratega y revisora.

### Paso 4. Pídele trabajo al equipo
Escribe algo normal, por ejemplo:
```
Hazme un Reel completo sobre mi rutina de mañana
```
La Directora llama a la investigadora, luego a la guionista, luego a la copywriter
y al final a la revisora. Te devuelve todo listo para grabar.

También puedes llamar a una sola:
```
Usa a la copywriter para hacerme el caption de este video: ...
Usa a la estratega para armar mi calendario de la semana
```

### Paso 5. Encuentra tus entregas
Todo se guarda en la carpeta `contenido/`, con la fecha y el tema.

---

## ¿Quieres otra agente? (2 minutos)
Escribe `/agents` → **Create new agent** → descríbele en español qué quieres
(ej: "una agente que responde comentarios con mi tono"). Claude la crea por ti.

O copia cualquier archivo de `.claude/agents/`, cámbiale el nombre y las instrucciones.

## Bonus: tu profe de Claude (ai-mentor) 🎓
**ai-mentor** es un "profe" que mira cómo usas Claude Code y te enseña
**un truco nuevo cada vez** (sin repetirse). Lo instalas tú, una sola vez,
escribiendo estas 3 líneas en Claude Code:
```
/plugin marketplace add gwenneg/claude-ichiba
/plugin install ai-mentor@claude-ichiba
/reload-plugins
```
Luego, cuando quieras aprender algo, escribe:
```
/ai-mentor:mentor
```
Ojo: está pensado sobre todo para programadores, así que algunos consejos serán
técnicos. No escribe contenido ni es parte del equipo: es para que tú aprendas.
Si algún día no lo quieres: `/plugin` → desactiva **ai-mentor**.

## ¿Cómo está hecho? (por si tienes curiosidad)
- `CLAUDE.md` = las instrucciones de la **Directora** (la jefa del equipo).
- `.claude/agents/*.md` = una hoja por cada agente: arriba su nombre y cuándo
  usarla, abajo cómo trabaja. Es solo texto, lo puedes editar cuando quieras.
