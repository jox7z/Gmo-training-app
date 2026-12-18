# Guía: cómo usar los archivos `.md` para trabajar mejor con la IA

La IA no recuerda nada entre una sesión y otra. Lo que sabe de GMO al empezar sale de
los archivos `.md` que lee. Si esos archivos son buenos, no tienes que repetir las
mismas explicaciones en cada sesión, la IA comete menos errores y respeta tus reglas.

Hay cinco tipos de archivo. Cada uno sirve para algo distinto.

| Archivo | Quién lo lee | Cuándo | Para qué |
|---|---|---|---|
| `CLAUDE.md` | Claude Code | **Siempre**, al empezar cada sesión | Reglas del proyecto que no se pueden romper |
| `.claude/agents/*.md` | Claude, al elegir ayudante | Cuando la tarea encaja con su `description` | Definir un especialista (rol, herramientas, límites) |
| `.claude/skills/<nombre>/SKILL.md` | Claude | Cuando la tarea encaja con su `description` | Un procedimiento reutilizable ("cómo hacemos X") |
| `.claude/commands/*.md` | Tú, escribiendo `/nombre` | Cuando tú lo llamas | Un atajo para un encargo que repites |
| `docs/**/*.md` | Quien se lo indique | Solo si alguien lo pide o lo referencia | Memoria larga: arquitectura, tareas, tablero |

---

## 1. `CLAUDE.md`: las reglas de la casa

Se carga **entero, en cada sesión, antes de tu primer mensaje**. Es lo más potente que
tienes, y también lo más caro: cada línea ocupa espacio en la memoria de la IA
durante toda la conversación.

**Qué poner**
- Comandos para probar el proyecto (`npm test`, `npm run typecheck`…).
- Reglas que, si se rompen, causan un fallo real. Ejemplo de GMO: *"la base de datos
  siempre guarda kg"*.
- Qué está prohibido y por qué. Ejemplo: *"nunca restaurar las fotos de
  free-exercise-db: se copiaron sin derechos"*.
- Dónde vive cada cosa (`src/lib/repos/*` habla con Supabase, etc.).

**Qué no poner**
- Historia ("en julio cambiamos…"). Eso va en `docs/memory/checklist.md`.
- Detalles que solo importan a una pantalla. Eso va en un skill o en `docs/`.
- Secretos o claves. Nunca, en ningún `.md`.

**Cómo escribir cada regla**
- **Concreta y verificable.** "Usa `formatWeight` de `src/lib/units.ts` para pesos de
  series", no "formatea bien los pesos".
- **Con el porqué**, en una frase. La IA aplica mejor una regla cuando entiende su
  motivo, y así puede manejar casos que la regla no previó.
- **Sin contradicciones.** Si dos reglas chocan, la IA elige una al azar. Al cambiar
  algo, borra la regla vieja.

**Estado de GMO:** `CLAUDE.md` tiene 490 líneas (unas 4.600 palabras). Funciona, pero
es largo. Muchas secciones (logros, mapa muscular, selector de progreso…) solo
importan cuando se toca esa parte. Puedes moverlas a `docs/` y dejar en
`CLAUDE.md` una línea que diga dónde están. Claude Code también permite importar otro
archivo escribiendo `@docs/archivo.md` dentro de `CLAUDE.md`, pero lo importado se
carga igual en cada sesión. Solo sirve para ordenar, no para ahorrar espacio.

**`AGENTS.md`** es el mismo tipo de archivo para otras herramientas de IA (Codex,
Cursor, etc.). En GMO es casi una copia de `CLAUDE.md`, y dos copias acaban
desincronizadas. Si solo usas Claude, puedes dejar `AGENTS.md` como una línea que
apunte a `CLAUDE.md`.

---

## 2. Agentes: `.claude/agents/*.md`

Cada archivo crea un especialista. Al leer la `description`, Claude decide cuándo
pasarle un trabajo. Ejemplo real, `.claude/agents/test-engineer.md`:

```markdown
---
name: test-engineer
description: "Use to write GMO Jest tests: a failing test that reproduces a bug
  before it is fixed, contract tests for pure logic in src/lib..."
tools: "Glob, Grep, Read, Edit, Write, Bash"
model: sonnet
---

# Test Engineer
(instrucciones: qué le pertenece, reglas, qué entrega)
```

- **`description`** es lo más importante: decide **cuándo** se usa el agente. Escríbela
  como "Úsalo para…" y nombra las tareas y archivos concretos.
- **`tools`** limita lo que puede hacer. Un revisor solo necesita leer (`Glob, Grep,
  Read`); así no puede romper nada. Si falta una herramienta, el agente no la tiene: por
  eso el agente de Supabase no podía tocar la base de datos hasta que añadimos sus
  herramientas `mcp__Supabase__*`.
- **`model`**: `opus` para decidir o diseñar, `sonnet` para implementar, `haiku`
  para tareas simples y rápidas, como ejecutar pruebas.
- **El cuerpo** dice qué le pertenece, qué no debe tocar nunca y qué entrega al
  terminar.

Los agentes se cargan **al empezar la sesión**. Si creas uno nuevo, estará disponible
en la siguiente sesión.

**Cómo usarlos:** pide la tarea con normalidad y Claude elige el agente. Si quieres uno
concreto, nómbralo: *"que el scrum-master me diga el siguiente paso"*.

---

## 3. Skills: procedimientos reutilizables

Un skill explica **cómo** se hace algo: tu guía de estilo, tus reglas de diseño, cómo
publicar una versión. El formato oficial es una **carpeta por skill**:

```text
.claude/skills/gmo-motion-language/SKILL.md
```

```markdown
---
name: gmo-motion-language
description: Reglas de animación de GMO. Úsalo antes de crear o cambiar cualquier
  animación, transición o feedback háptico.
---

# Lenguaje de movimiento
...
```

Con ese formato, Claude ve el nombre y la descripción de todos los skills y abre el que
haga falta **solo cuando lo necesita**, así que no ocupan espacio hasta entonces.

**Estado de GMO:** los skills están como archivos sueltos
(`.claude/skills/caveman.md`), no en carpetas con `SKILL.md`. Así **no se descubren
solos**: funcionan porque los agentes dicen "lee `.claude/skills/caveman.md`". Si los
pasas al formato de carpeta, Claude también podrá usarlos sin que nadie se lo diga.

---

## 4. Comandos: `.claude/commands/*.md`

Un comando es un encargo que repites a menudo. El archivo
`.claude/commands/siguiente.md` crea `/siguiente`:

```markdown
Pregunta al agente scrum-master cuál es el siguiente paso de GMO,
muéstrame su respuesta y espera a que yo apruebe antes de ejecutarlo.
```

Después escribes `/siguiente` en el chat y listo. GMO ya tiene `/siguiente`
(`.claude/commands/siguiente.md`). Lo que escribas detrás se le pasa como contexto, por
ejemplo `/siguiente prioriza Android`. Otros candidatos: `/verificar` (pruebas + tipos +
lint) y `/probar-movil` (los pasos de Expo Go).

---

## 5. `docs/`: la memoria larga

No se carga sola. La IA lo lee cuando una regla o un agente la manda a ese archivo.

En GMO:
- `docs/memory/sprint.md`: **el tablero**. Qué se hace ahora, qué sigue y qué depende
  de ti. Lo mantiene el `scrum-master`.
- `docs/memory/checklist.md`: el historial de lo hecho, con fechas y pruebas.
- `docs/store-release.md`: lo que falta para publicar en las tiendas.
- `docs/memory/architecture.md`, `docs/roadmap.md`: contexto amplio.

**Regla de oro:** si algo tiene fecha o cambia cada semana, va en `docs/`. Si es una
regla permanente, va en `CLAUDE.md`.

---

## 6. Cómo pedirle cosas a la IA usando estos archivos

| En vez de… | Mejor… |
|---|---|
| "arregla el login" | "el login falla con X al hacer Y; que el test-engineer escriba primero la prueba que falla" |
| "¿qué hago ahora?" | "pregúntale al scrum-master el siguiente paso" |
| Explicar otra vez la regla de los kg | Escribirla una vez en `CLAUDE.md` |
| "recuerda que…" (al terminar la sesión se olvida) | "añade a `CLAUDE.md` que…" |
| Pegar claves en el chat | Usar el formulario seguro que te muestra la IA |

**Señal de que falta una regla:** si corriges a la IA en lo mismo dos veces, esa
corrección debería estar en `CLAUDE.md` o en un skill. Pídele que la añada.

**Señal de que sobra una regla:** si una regla habla de algo que ya no existe, como
PagerView después de cambiar a la barra nativa, bórrala. Las reglas viejas confunden
más de lo que ayudan.

---

## 7. Práctica (5 minutos cada una)

1. **Abre `.claude/agents/scrum-master.md`** y lee su `description`. Pide en el chat
   "¿cuál es el siguiente paso?" y fíjate en si lo usa.
2. **Usa tu primer comando:** escribe `/siguiente` en una sesión nueva y mira cómo el
   scrum-master revisa el tablero.
3. **Añade una regla:** piensa en algo que hayas tenido que explicar dos veces y pide
   "añade a `CLAUDE.md` esta regla, con su porqué".
4. **Mira el tablero:** abre `docs/memory/sprint.md` y mueve algo a "Bloqueado por el
   usuario" si depende de ti.
