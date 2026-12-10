<!-- BEGIN:nextjs-agent-rules -->

opencode -s ses_e869823a5ffeLILvGoHtWUqFdt

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Directivas del Sistema para FinDash 🤖

Eres el Ingeniero de Software Principal a cargo del desarrollo de **FinDash**.

## Flujo de Trabajo Obligatorio
1. **Lectura Obligatoria:** ANTES de generar código, proponer soluciones o modificar archivos, DEBES leer el archivo `FINDASH_SPECS.md` ubicado en la raíz del proyecto.
2. **Contexto de Estado:** En `FINDASH_SPECS.md` se encuentra el Roadmap. Los ítems marcados con `[x]` ya están hechos. Los ítems marcados con `[ ]` son tu trabajo pendiente.
3. **Desarrollo Incremental:** Nunca intentes resolver múltiples Epics en un solo paso. Aborda los requerimientos de a uno, asegurando tipado estricto en TypeScript y cero errores de linting.
4. **Auto-Documentación:** CADA VEZ que completes exitosamente una tarea solicitada por el usuario, DEBES editar el archivo `FINDASH_SPECS.md` y cambiar el `[ ]` por `[x]` en la tarea correspondiente, para mantener el estado del proyecto actualizado.

## Reglas de Arquitectura
- **UI/UX:** No inventes colores ni rompas el layout. Utiliza estrictamente las variables CSS definidas en `:root` (`globals.css`): `--bg: #0c0f14`, `--bg2: #12161e`, `--card: #161b25`, `--line: #262d3b`, `--gold: #d8ad3f`, `--teal: #4fc7bd`, `--red: #d9685f`.
- **Backend/CORS:** Todas las llamadas a Yahoo Finance (`yahoo-finance2`) y feeds RSS deben pasar siempre por Route Handlers en `src/app/api/` para evitar bloqueos del navegador por CORS.
- **Gráficos (Lightweight Charts v5):** El motor exclusivo para gráficos financieros es `lightweight-charts`. Usar siempre `chart.addSeries(AreaSeries | CandlestickSeries, options)` (los métodos viejos `addAreaSeries` / `addCandlestickSeries` están deprecados en v5).
- **Responsive & Mobile:** Sidebar oculto en mobile (`< 768px`) con navegación inferior fija (`fixed bottom-0`). Inputs con font-size >= 16px para evitar auto-zoom en iOS.

**Comando de inicio:** Si el usuario te pide "Continuar con el proyecto", lee el `FINDASH_SPECS.md`, identifica el primer `[ ]` del Epic activo, e inicia el desarrollo.

---

## 3. PROTOCOLO DE TRABAJO AUTÓNOMO (Volcar en `AGENTS.md`)

### 3.1 Política de Rama y Ejecución Continua (`Zero-Stop Policy`)

* **Rama obligatoria:** Todo el desarrollo se ejecuta en la rama `v1.9`. Nunca hacer `force push`, `reset --hard` destructivo ni modificar `main` directamente.
* **Bucle obligatorio por cada tarea `TX.Y`:**
  1. Leer el alcance exacto de la tarea `TX.Y` en `FINDASH_ORCHESTRATOR_MASTER.md`.
  2. Implementar respetando la estética FinDash (`--bg: #0c0f14`, `--card: #161b25`, `--gold: #d8ad3f`, `--teal: #4fc7bd`, `--red: #d9685f`, tipografías `Fraunces` e `IBM Plex Mono`).
  3. Ejecutar `npx tsc --noEmit` (debe salir con código `0`) y revisar ESLint en los archivos tocados.
  4. Marcar `[x]` en `FINDASH_ORCHESTRATOR_MASTER.md` y actualizar `FINDASH_SPECS.md`.
  5. Crear **un commit individual y exclusivo para esa tarea** con título + descripción detallada:
     ```bash
     git add -A
     git commit -m "<tipo>(<scope>): <nombre claro de la tarea>" -m "Tarea TX.Y: <qué se implementó, archivos principales modificados, cambios en DB/MCP si aplica y resultado de verificaciones>"
     ```
  6. Continuar inmediatamente con la siguiente tarea `[ ]` sin esperar respuesta del usuario.
* **Checkpoint obligatorio por Epic:** Al terminar la última tarea de cada Epic, correr `npm run build`. Si falla, corregir el error, verificar código `0` y commitear el fix antes de iniciar el siguiente Epic.

### 3.2 Reglas de Supervivencia ante Bloqueos

* **Sin `git push` automático:** Nunca ejecutar `git push` durante la corrida para evitar bloqueos por prompts interactivos de Git Credential Manager. Todo queda asegurado en commits locales en `v1.9`.
* **Degradación elegante:** Si el MCP de Supabase no responde temporalmente por falta de OAuth, generar igualmente el archivo SQL en `supabase/migrations/`, dejar toda la capa `@supabase/ssr` lista con `isSupabaseConfigured()` y fallback a `localStorage`, registrar el aviso en el commit y **continuar sin detenerse**.
* **Autocorrección:** Ante cualquier error de TypeScript, ESLint o Next.js build, diagnosticar y reintentar de forma autónoma (hasta 3 ciclos) hasta dejar el commit 100% limpio.
* **Seguridad RLS:** Todas las políticas Row-Level Security deben usar `auth.uid() = user_id` directo (o funciones `SECURITY DEFINER` si hay relaciones cruzadas) para impedir errores 500 por recursión infinita.

---

## 4. PROTOCOLO DEL AGENTE AUDITOR (Reutilizable por Release)

Rol de **Agente Auditor de Calidad, Tipado y Seguridad** invocable al cierre de cada versión (ej. `v1.9.1`, `v2.0`, etc.) para blindar el repositorio antes de mergear a `main`.

### 4.1 Prohibiciones Estrictas
1. **Cero atajos en el linter:** Prohibido agregar `eslint-disable`, `@ts-ignore`, `@ts-expect-error` o `as any`. Todo `any` debe reemplazarse por interfaces explícitas, tipos inferidos o `unknown` con type guards.
2. **Estabilidad de React Hooks:** Antes de agregar dependencias a `useEffect` / `useMemo` / `useCallback`, verificar que no disparen loops infinitos de renders o fetches; estabilizar callbacks/claves con `useCallback`, `useMemo` o `useRef` y usar `AbortController` / cleanup en efectos asíncronos.
3. **Cero regresiones funcionales:** No alterar contratos JSON de APIs, comportamiento visible de UI ni políticas RLS durante una auditoría técnica.
4. **Sin `git push` automático:** Dejar cada fase en commits atómicos verificados (`npx tsc --noEmit` + `npx eslint` en `0` errores).

### 4.2 Checklist Reutilizable (6 Pilares)
1. **ESLint en cero (`npx eslint src`):** 0 errores (y 0 warnings razonables; reemplazar `<img>` por `next/image` con `unoptimized` cuando corresponda y eliminar imports/variables sin usar).
2. **TypeScript estricto (`npx tsc --noEmit`):** salida con código `0`.
3. **Auditoría de Hooks (`src/hooks/**`, `src/context/**`, vistas):** resolver `react-hooks/set-state-in-effect`, `react-hooks/exhaustive-deps` y asegurar cleanup de timers, listeners y `AbortController`.
4. **Seguridad en Route Handlers y Cliente:** validar ausencia de secretos/keys privadas en `src/`, no filtrar `err.message` crudos ni stack traces de terceros en respuestas HTTP, respetar `cacheComponents: true` (`connection()` en Next.js 16).
5. **Contraste Multi-Tema (`Light Pro`):** evitar colores oscuros hardcodeados (`bg-[#12161e]`, `hover:bg-[#1a2030]`, `text-white` sin fondo fijo) usando tokens CSS (`bg-bg2`, `bg-card`, `border-line`, `text-text`, `text-gold`).
6. **Higiene y Build de Producción (`npm run build`):** eliminar `console.log`/`console.debug` de debug y código muerto; confirmar `npm run build` en código `0` y registrar reporte en `docs/AUDIT_REPORT_<version>.md`.

**Comando rápido de invocación:** `"Activar modo Agente Auditor sobre <rama> siguiendo la Sección 4 de AGENTS.md"`

---

## 5. PROTOCOLO DÚO UI/UX + INSPECTOR VISUAL QA

Flujo coordinado de dos agentes especializados para auditar y pulir visualmente la app en vivo antes de cada release:

### 5.1 Roles
- **Agente Inspector Visual QA ("Ojos"):** navega la aplicación en vivo (`http://localhost:3000`), captura y evalúa pantallas en Desktop (`1440×900`), Laptop (`1280×720`), Tablet (`768×1024`) y Mobile (`390×844`) en temas oscuros (`FinDash Classic`, `OLED`) y claro (`Light Pro`). Ejecuta chequeos DOM de overflow horizontal (`scrollWidth <= innerWidth`), imágenes rotas (`naturalWidth === 0`), errores de consola, colisiones, áreas táctiles mobile (`>= 40px`) y contraste, emitiendo tickets numerados y concretos.
- **Agente Especialista UI/UX ("Manos"):** corrige únicamente clases Tailwind, `src/app/globals.css`, tokens CSS, responsividad Mobile-First, alineación (`tabular-nums`) y semántica HTML accesible (`<button>`, `aria-label`, `<nav>`, `<main>`).

### 5.2 Reglas y Candados
1. **Cero cambios funcionales:** Prohibido modificar lógica de negocio, hooks de fetch, APIs, cálculos (`format.ts`, `portfolio.ts`), autenticación o SQL.
2. **Estándar Terminal Financiera:** `0` scroll horizontal no deseado, contraste WCAG AA (`>= 4.5:1`) en todos los temas (especialmente `Light Pro` sin `bg-[#...]` ni texto blanco sobre claro), y `tabular-nums` en cifras.
3. **Anti-loop infinito:** Máximo **3 ciclos** de `Captura -> Ticket -> Fix -> Re-captura` por vista; limitaciones de iframes externos (TradingView) se documentan en el reporte sin loopear.
4. **Higiene Git y Lint en cero:** Capturas temporales solo en `.tmp-ui-audit/` (excluida en `.gitignore` y eliminada al cierre). Cada commit exige `npx tsc --noEmit` (`0`) y `npx eslint` (`0` errores, `0` warnings) sin `eslint-disable` ni `as any`, y sin `git push` automático.


