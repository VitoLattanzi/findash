# FinDash — Master Plan & Protocolo Autónomo Orchestrator (Rama `v1.9`)

> **Propósito de este documento:** Consolidar todo el backlog pendiente de FinDash en la nueva rama `v1.9`, integrando conexión directa al proyecto de Supabase (`yjovyolqnuwviwlwepil`) mediante MCP + Agent Skills, política estricta de commits atómicos (título + descripción por cada tarea) y ejecución continua sin detenciones en **Antigravity Orchestrator**.

---

## 1. PROMPT MAESTRO DE ARRANQUE (Copiar y pegar en Antigravity Orchestrator)

```text
Activa el modo Orchestrator autónomo para este repositorio (`FinDash`).

1. Lee completos `FINDASH_ORCHESTRATOR_MASTER.md`, `AGENTS.md` y `FINDASH_SPECS.md`.
2. PREPARACIÓN INICIAL OBLIGATORIA (T0.0):
   - Crea y cámbiate a la nueva rama `v1.9` (`git checkout -b v1.9` desde la rama estable actual; si ya existe, haz `git checkout v1.9`).
   - Actualiza `AGENTS.md` incorporando textualmente la "Sección 3: Protocolo de Trabajo Autónomo" de `FINDASH_ORCHESTRATOR_MASTER.md`.
   - Instala las Agent Skills de Supabase ejecutando `npx skills add supabase/agent-skills` (si requiere confirmación interactiva, usa `--yes` / `-y` o la bandera no interactiva correspondiente; si ya está instalado, continúa).
   - Verifica la conexión con el MCP server `supabase` (`project_ref=yjovyolqnuwviwlwepil`) listando las tablas actuales y obteniendo las credenciales públicas del proyecto para `.env.local` (verificando antes que `.env.local` esté en `.gitignore`).
   - Haz el primer commit con título y descripción detallada.
3. EJECUCIÓN CONTINUA (EPIC 0 → EPIC 7):
   - Trabaja de forma CONTINUA e ININTERRUMPIDA ejecutando cada tarea (`T0.0` hasta `T7.3`) en orden estricto.
   - NO te detengas entre tareas ni entre Epics.
   - NO preguntes "¿querés que siga?" ni pidas confirmación. Si terminas una tarea, pasa inmediatamente a la siguiente `[ ]`.
4. REGLA OBLIGATORIA DE COMMITS POR TAREA:
   - CADA tarea (`TX.Y`) debe quedar en su propio `git commit` atómico en la rama `v1.9`.
   - TODOS los commits deben llevar **título** (Conventional Commits) y **descripción/cuerpo detallado** usando dos flags `-m`:
     `git commit -m "<tipo>(<scope>): <nombre claro de la tarea>" -m "<descripción detallada de qué se implementó, archivos clave, migraciones aplicadas en Supabase y validaciones pasadas>"`
   - Antes de cada commit: corre `npx tsc --noEmit` (código 0) y marca `[x]` en `FINDASH_ORCHESTRATOR_MASTER.md` y `FINDASH_SPECS.md`.
   - Al cerrar cada EPIC completo: corre `npm run build` (código 0) antes de empezar el siguiente EPIC.
   - PROHIBIDO correr `git push` durante la corrida autónoma (para evitar bloqueos de Git Credential Manager).
5. INTEGRACIÓN REAL CON SUPABASE VÍA MCP:
   - En el EPIC 4, usa directamente el MCP de Supabase (`project_ref=yjovyolqnuwviwlwepil`) para aplicar la migración SQL (`001_findash_v1_9.sql`), crear todas las tablas, triggers y políticas RLS reales en la base de datos, validar con security advisors que no haya errores ni recursión en RLS, y dejar `.env.local` configurado con la URL y anon key del proyecto.
   - Mantén siempre el fallback automático a `localStorage` para el modo invitado sin sesión.
6. CONDICIÓN DE FINALIZACIÓN:
   - No puedes terminar ni frenar hasta que el 100% de las tareas (`T0.0` a `T7.3`) estén en `[x]`, `npx tsc --noEmit` y `npm run build` pasen con código 0, las tablas/RLS estén verificadas en Supabase vía MCP, y entregues el resumen final con el `git log` de todos los commits generados en `v1.9`.
```

---

## 2. CONFIGURACIÓN DE SUPABASE MCP & AGENT SKILLS

### 2.1 Archivo de configuración de MCP (`~/.gemini/antigravity/mcp_config.json`)

> **Nota operativa:** Esta configuración debe estar guardada y autenticada por OAuth en Antigravity (`··· > MCP Servers > Manage MCP Servers > View raw config` y luego `Ctrl+, > Customizations > Authenticate`) antes de disparar la corrida del Orchestrator.

```json
{
  "mcpServers": {
    "supabase": {
      "serverUrl": "https://mcp.supabase.com/mcp?project_ref=yjovyolqnuwviwlwepil&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks%2Cstorage"
    }
  }
}
```

### 2.2 Instalación de Supabase Agent Skills

```bash
npx skills add supabase/agent-skills
```

### 2.3 Uso obligatorio del MCP de Supabase durante la corrida

1. **Inspección inicial:** Verificar conexión con `project_ref=yjovyolqnuwviwlwepil` listando tablas existentes en `public`.
2. **Credenciales locales seguras:** Recuperar `project_url` y `anon_key` desde el MCP de Supabase para escribir `.env.local` (confirmando previamente que `.env.local` figure en `.gitignore`) y actualizar `.env.example` sin valores secretos.
3. **Despliegue real de esquema:** Aplicar las migraciones SQL de FinDash directamente en el proyecto remoto mediante las herramientas de migración/SQL del MCP (`apply_migration` / `execute_sql`).
4. **Auditoría de seguridad:** Ejecutar el advisor de seguridad del MCP sobre las tablas creadas para validar que RLS esté habilitado en todas las tablas de usuario y sin recursión infinita.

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

## 4. BACKLOG MAESTRO SECUENCIAL — RAMA `v1.9` (`EPIC 0` → `EPIC 7`)

### EPIC 0: Setup de Rama `v1.9`, MCP Supabase y Estabilización `v1.8`

* [x] **T0.0 — Crear rama `v1.9`, actualizar `AGENTS.md`, instalar Skills y verificar MCP Supabase:**
  * Crear/cambiar a la rama `v1.9`.
  * Volcar la Sección 3 en `AGENTS.md`.
  * Ejecutar `npx skills add supabase/agent-skills`.
  * Comprobar acceso al MCP de Supabase (`yjovyolqnuwviwlwepil`) y confirmar `.env.local` en `.gitignore`.
  * *Commit:* `chore(setup): crear rama v1.9, protocolo orchestrator y setup supabase mcp` + descripción detallada.

* [x] **T0.1 — Limpieza de ESLint y corrección de fallos de `v1.8`:**
  * Corregir `@next/next/no-html-link-for-pages` y el import sin usar (`Briefcase`) en `src/components/layout/Sidebar.tsx`.
  * Limpiar imports sin usar en `src/components/common/UpdatesModal.tsx` y resolver cualquier error de build/runtime pendiente de `v1.8`.
  * *Commit:* `fix(lint): corregir errores de eslint en Sidebar, UpdatesModal y estabilizar base v1.8` + descripción detallada.

* [x] **T0.2 — Fix de Drag & Resize sobre iframes en `<ModularGrid />`:**
  * En `src/components/common/ModularGrid.tsx`, detectar estados `onDragStart`/`onDragStop` y `onResizeStart`/`onResizeStop` para aplicar `pointer-events-none` a iframes hijos (widgets de TradingView) durante la interacción.
  * Verificar colapso responsive limpio en mobile (`sm`/`xs`) sin superposición de tarjetas.
  * *Commit:* `fix(grid): evitar bloqueo de puntero en iframes durante drag y resize` + descripción detallada.

---

### EPIC 1: Precisión de Datos, Formateo Unificado y Performance

* [x] **T1.1 — Formateador Numérico Único (`src/lib/format.ts`):**
  * Crear `src/lib/format.ts` con `fmtPrice`, `fmtPct(n, withArrow)` y `fmtCompact` usando `Intl.NumberFormat('es-AR', { useGrouping: 'always' })` (corrige `ETH $2119,12` → `$2.119,12` y normaliza decimales en FX: `<1` 4 dec, `<10` 3 dec, `>=10` 2 dec).
  * Reemplazar todos los formateadores duplicados en Ticker superior, Tablas, Tarjetas y `<DetailPanel />`.
  * *Commit:* `refactor(format): unificar formateo de precios, porcentajes y divisas en lib/format.ts` + descripción detallada.

* [x] **T1.2 — Eliminar ceros falsos (`$0,00` / `+0,0%`) y crear `<PriceCell />` con Skeletons:**
  * Cambiar todos los estados iniciales y fallbacks `|| 0` en precios y variaciones (incluyendo `S&P Merval` y `DEFAULT_PINNED`) a `null`.
  * Crear `<PriceCell />` que renderice un skeleton (`animate-pulse`) durante la carga y `—` si falta el dato. Unificar los 5 mensajes dispersos de carga.
  * *Commit:* `fix(ui): eliminar fallbacks en cero con estado null, guiones y PriceCell skeleton` + descripción detallada.

* [x] **T1.3 — Capa de Datos Desacoplada (`/api/quotes` por lote + `useQuotes`):**
  * Crear `src/lib/quotes.ts` (`getQuotes(symbols)`) desacoplando `yahoo-finance2` de los componentes.
  * Implementar/refinar `src/app/api/quotes/route.ts` con lote (`MAX = 120`), validación regex de símbolos, `Cache-Control: public, s-maxage=60, stale-while-revalidate=300` y `regularMarketChangePercent` directo de `quote()` (resuelve el desfasaje entre índices y heatmap, y los saltos falsos en futuros `NG=F`/`CL=F`).
  * Crear `src/hooks/useQuotes.ts` con polling inteligente (`60s` si `marketState === 'REGULAR'`, `10 min` cerrado, `keepPreviousData: true`). Verificar cero API keys hardcodeadas en `.tsx`.
  * *Commit:* `feat(api): endpoint /api/quotes por lote con cache cdn y polling segun marketState` + descripción detallada.

* [x] **T1.4 — Componente Universal `<AssetLogo />` con Fallback:**
  * Crear `src/components/common/AssetLogo.tsx` envolviendo favicons/logos externos (`t2.gstatic.com`, `coincap`, `hatscripts`) con `onError` que muestre un badge circular con iniciales del ticker.
  * Aplicarlo en Cripto, Bolsa, ADRs, Países y Ticker superior.
  * *Commit:* `feat(ui): agregar AssetLogo universal con fallback por iniciales` + descripción detallada.

---

### EPIC 2: Sección Bolsa, Materias Primas e Indicadores Argentinos Reales

* [x] **T2.1 — Heatmap de Bolsa mejorado (`StockHeatmap.tsx`):**
  * Ajustar altura del heatmap a `640px` con `locale: 'es'` para evitar recorte de nombres de sectores chicos.
  * Sumar botón toggle **`Tamaño igual (Mono)`** alternando `isMonoSize: true | false`.
  * *Commit:* `feat(bolsa): ampliar altura de StockHeatmap y sumar toggle isMonoSize` + descripción detallada.

* [x] **T2.2 — Tabla "Principales Acciones" (Orden, Filtros, Favoritas y Accesibilidad):**
  * Renombrar `"24h %"` en acciones/bonos a **`Var. día`** (rango 1D).
  * Ordenar por defecto por **Variación % (`changePct` desc)** en vez de Volumen nominal.
  * Agregar sub-tabs: **`Top Ganadoras`**, **`Top Perdedoras`**, **`Más Activas`** y **`Mis Favoritas`** (`findash:fav_stocks:v1`).
  * Incluir `▲` / `▼` junto al `%` y asegurar apertura de `<DetailPanel />` al clickear cualquier fila.
  * *Commit:* `feat(bolsa): orden por variacion, filtros rapidos, favoritas y accesibilidad visual` + descripción detallada.

* [x] **T2.3 — Unificación de Tarjetas Inferiores + Termómetro VIX (`^VIX`):**
  * Agregar `<Sparkline />` en las filas de **Oro & Materias Primas**, **Mercado Global** y **Argentina (ADRs)**.
  * Eliminar los scrolls anidados: mostrar 6–8 filas y botón **`Ver todos (X)`** expandible o modal.
  * Integrar `^VIX` y mostrar tarjeta/chip de **Volatilidad Wall St (VIX)** (`<16` Calma, `16–24` Normal, `>=25` Miedo).
  * *Commit:* `feat(bolsa): sparklines sin scroll anidado en tarjetas y termometro VIX` + descripción detallada.

* [x] **T2.4 — API Real Argentina (`dolarapi` + `argentinadatos`) y Tira Fija de 4 Mercados:**
  * Crear/consolidar `src/app/api/ar-indicators/route.ts` con `dolarapi.com/v1/dolares` y `api.argentinadatos.com/v1/finanzas/indices/riesgo-pais/ultimo` (+ inflación, `revalidate: 300`), exponiendo Oficial, Blue, MEP, CCL, Brecha MEP % y Riesgo País.
  * Renderizar tira de 4 chips macro (`Riesgo País`, `MEP`, `CCL`, `Brecha %`) en **Argentina (ADRs)** y `ArgentinaView.tsx`.
  * Reemplazar el carrusel del Sidebar inferior izquierdo por una **tira fija de 4 mercados** (`NYSE`, `BYMA`, `LSE`, `TSE`) con estado real desde `marketState`.
  * *Commit:* `feat(ar-markets): conectar dolarapi y argentinadatos mas tira fija de 4 mercados` + descripción detallada.

---

### EPIC 3: Refactor de Noticias, Calendario Estilo Quartr y Pulido de Producción

* [x] **T3.1 — Sentimiento Confiable, Limpieza y Deduplicación del Feed:**
  * Crear `src/components/common/SentimentChip.tsx` (devuelve `null` si no hay clasificación confiable).
  * Corregir heurística financiera (*"riesgo país récord"*, *"recorta proyecciones"*, *"inflación al alza"*, *"caída"* → Bajista).
  * Filtrar relleno diario (*"Dólar hoy minuto a minuto"*, *"Finanzas al día..."*), deduplicar títulos, quitar `"Finanzas · Finanzas"` duplicado y mostrar **`Actualizado hace X min`** real (sin badge falso `"Wall St Live"`).
  * *Commit:* `fix(news): sentimiento confiable, deduplicacion y frescura real en noticias` + descripción detallada.

* [x] **T3.2 — Tab `"Balances & Lanzamientos"` (Inspiración Quartr):**
  * Reemplazar el contador `0` vacío por un **Calendario de Eventos Financieros estilo Quartr** dividido en:
    * **`Upcoming Events`:** `<AssetLogo />`, empresa, trimestre (`Q4 2026`), fecha, badge (`Premarket` / `After-hours`) y `EPS Est.`.
    * **`Latest Events`:** `EPS Real vs. Est.` (`Beat` / `Miss`) y resumen de 1 línea.
  * Alimentar con datos de earnings + fallback curado para que siempre aporte valor.
  * *Commit:* `feat(news): modulo de balances y calendario financiero estilo Quartr` + descripción detallada.

* [x] **T3.3 — Semáforo Global de Frescura, Disclaimer, Contraste y Open Graph:**
  * Agregar indicador en Header (`🟢 En vivo`, `🟡 Demorado`, `🔴 Sin conexión` + `"act. hace X min"`).
  * Agregar footer disclaimer financiero discreto.
  * Mejorar contraste de textos `--dim` (`>= 4.5:1`), versionar keys de `localStorage` (`findash:*:v1`) con `try/catch` y añadir Exportar/Importar JSON.
  * Configurar `metadata` completa (Open Graph + `viewport.themeColor`) en `src/app/layout.tsx`.
  * *Commit:* `feat(prod): semaforo de frescura, disclaimer, contraste y metadata opengraph` + descripción detallada.

---

### EPIC 4: Base de Datos Real en Supabase (MCP), Autenticación y Perfiles

* [x] **T4.1 — Esquema SQL, Políticas RLS y Despliegue Real vía Supabase MCP:**
  * Crear `supabase/migrations/001_findash_v1_9.sql` con tablas:
    * `profiles` (`id uuid PK refs auth.users`, `username unique`, `display_name`, `avatar_url`, `theme_config jsonb`, `preferences jsonb`, `created_at`, `updated_at`)
    * `user_layouts` (`id uuid PK`, `user_id`, `view_name`, `preset_name`, `is_active`, `layout_json jsonb`, `updated_at`)
    * `portfolios` (`id uuid PK`, `user_id`, `name`, `base_currency`, `is_default`, `created_at`)
    * `portfolio_holdings` (`id uuid PK`, `portfolio_id`, `user_id`, `symbol`, `asset_type`, `quantity numeric`, `avg_buy_price numeric`, `buy_currency`, `notes`, `updated_at`)
    * `portfolio_transactions` (`id uuid PK`, `portfolio_id`, `user_id`, `symbol`, `side`, `quantity numeric`, `price numeric`, `fee numeric`, `executed_at`)
    * `watchlists` (`id uuid PK`, `user_id`, `name`, `symbols text[]`, `pinned_to_ticker bool`)
    * `price_alerts` (`id uuid PK`, `user_id`, `symbol`, `condition`, `target_value numeric`, `is_active bool`)
  * Incluir trigger `handle_new_user()` que cree el perfil y la cartera por defecto al registrarse, más políticas RLS estrictas (`auth.uid() = user_id`) sin recursión.
  * **Aplicar la migración directamente en el proyecto Supabase `yjovyolqnuwviwlwepil` usando el MCP**, verificar tablas creadas y correr security advisors.
  * Crear `.env.example` y configurar `.env.local` (ignorado por Git) con la URL y anon key del proyecto obtenidas vía MCP.
  * *Commit:* `feat(db): crear y aplicar migracion supabase con perfiles, layouts, carteras y RLS` + descripción detallada.

* [x] **T4.2 — Cliente Supabase SSR + `AuthContext` con Modo Invitado:**
  * Instalar `@supabase/supabase-js` y `@supabase/ssr`.
  * Crear `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`, `src/middleware.ts` (refresco de sesión sin bloquear rutas públicas) y `isSupabaseConfigured()`.
  * Crear `src/context/AuthContext.tsx` con modo invitado 100% funcional (`localStorage`) y migración automática de preferencias/layouts locales al iniciar sesión.
  * *Commit:* `feat(auth): integrar supabase ssr y AuthContext con modo invitado y migracion local` + descripción detallada.

* [x] **T4.3 — Pantallas de Login, Registro y Perfil (`/perfil`):**
  * Crear UI de autenticación (Login, Registro con toggle de ver contraseña, recuperación de contraseña vía `resetPasswordForEmail`) y vista `/perfil` para editar `display_name`, `@username` único, avatar, moneda base (`USD`, `ARS MEP`, `ARS CCL`, `ARS Blue`), vista de inicio y temporalidad por defecto.
  * Integrar estado de usuario y acceso al perfil en `Sidebar.tsx`.
  * *Commit:* `feat(profile): pantallas de login, registro, recuperacion y edicion de perfil` + descripción detallada.

---

### EPIC 5: Motor de Estilos Visuales, Plantillas de Grid y Personalización por Perfil

* [ ] **T5.1 — Motor de Temas por Usuario (`ThemeContext` + CSS Variables):**
  * Crear `src/context/ThemeContext.tsx` inyectando CSS Variables en `:root`, sincronizado con `profiles.theme_config` en Supabase (y `findash:theme:v1` en modo invitado).
  * Implementar **5 temas base**: `FinDash Classic`, `OLED Pitch Black`, `Terminal Amber`, `Slate Midnight` y `Light Pro`.
  * Incluir selector de **color de acento** (`Oro`, `Esmeralda`, `Azul Eléctrico`, `Violeta`, `Ámbar`), **densidad** (`Compacta`, `Normal`, `Espaciosa`) y **paleta accesible** (Verde/Rojo vs. Azul/Naranja).
  * *Commit:* `feat(theme): motor de estilos visuales por perfil con temas, acentos y densidad` + descripción detallada.

* [ ] **T5.2 — Plantillas de `<ModularGrid />` (Sistema + Propias + Persistencia en DB):**
  * Crear `src/lib/layoutPresets.ts` con plantillas prearmadas: `General FinDash`, `Inversor Argentino`, `Trader Cripto`, `Macro Koyfin` y `Minimalista`.
  * Sincronizar `<ModularGrid />` con `user_layouts` en Supabase (y `localStorage` en invitado).
  * Agregar toolbar compacta en las vistas modulares: selector de plantilla, **`Guardar plantilla propia`**, **`Bloquear/Editar grilla`** y **`Restaurar plantilla general`**.
  * *Commit:* `feat(grid): plantillas generales y personalizadas sincronizadas con supabase` + descripción detallada.

* [ ] **T5.3 — Personalización Avanzada (Modo Privacidad, Ticker Editable y Alertas):**
  * **Modo Privacidad (`👁️` en Header):** Oculta montos monetarios personales (`$ •••••`) dejando visibles solo los `%`.
  * **Ticker Superior Editable:** Configuración por usuario para elegir los símbolos fijos en la barra superior (`watchlists` / `localStorage`).
  * **Alertas de Precio y Brecha:** CRUD en `price_alerts` con evaluación en vivo y notificaciones toast dentro de la app.
  * *Commit:* `feat(personalization): modo privacidad, ticker editable por usuario y alertas en vivo` + descripción detallada.

---

### EPIC 6: Módulo de Cartera Propia (Tracking Real sin Custodia)

* [ ] **T6.1 — Servicio de Cartera, PPC y Valuación Multi-Moneda (`src/lib/portfolio.ts`):**
  * Implementar CRUD sobre `portfolios`, `portfolio_holdings` y `portfolio_transactions` en Supabase (con fallback `findash:portfolio:v1` para invitado).
  * Calcular Precio Promedio de Compra (PPC), valuación en vivo cruzando `/api/quotes`, Binance y `/api/ar-indicators`, P&L diario/acumulado (`$` y `%`), y conversión en **USD**, **ARS (MEP)** y **ARS (CCL)**.
  * *Commit:* `feat(portfolio): servicio CRUD de cartera con calculo de PPC y valuacion USD/MEP/CCL` + descripción detallada.

* [ ] **T6.2 — Vista `/cartera` y Widget Modular `<PortfolioSummaryWidget />`:**
  * Crear vista `PortfolioView.tsx` accesible desde el Sidebar con KPIs (respetando Modo Privacidad), modal para alta rápida de tenencias o transacciones compra/venta, tabla con `<AssetLogo />` + `<Sparkline />` + peso `%` + P&L, y gráfico de distribución por clase de activo.
  * Crear `<PortfolioSummaryWidget />` integrable dentro de `<ModularGrid />` en el Dashboard.
  * *Commit:* `feat(portfolio): vista completa /cartera con graficos y widget modular para dashboard` + descripción detallada.

---

### EPIC 7: Dashboard Definitivo (Koyfin + Robinhood), Heatmaps D3 (Finviz) y Release `v1.9`

* [ ] **T7.1 — Catálogo de Widgets y Dashboard Macro Definitivo:**
  * Agregar drawer/modal **`+ Agregar / Ocultar Widgets`** en el Dashboard (estilo Robinhood Legend) para prender/apagar cualquier bloque (Índices, Bonos/Tasas, Commodities, Cartera, Indicadores AR, Cripto, VIX, Noticias/Quartr, Radar de Ballenas).
  * Implementar la vista macro `Macro Koyfin` como layout de referencia de alta densidad limpia.
  * *Commit:* `feat(dashboard): catalogo modular de widgets y vista macro estilo Koyfin` + descripción detallada.

* [ ] **T7.2 — Sección Dedicada `/heatmaps` con Treemap Nativo D3 (Estilo Finviz):**
  * Instalar `d3-hierarchy` y `@types/d3-hierarchy`.
  * Crear `HeatmapsView.tsx` accesible desde el Sidebar con panel lateral de filtros:
    * **Mercado:** `S&P 500`, `Nasdaq 100`, `Argentina (ADRs & Merval)`, `Cripto`, `ETFs`, `Commodities`.
    * **Vista:** `Map (Treemap D3)` | `Matrix (Grilla por Sector)`.
    * **Tamaño:** `Market Cap` | `Igualitario (Equal)`.
    * **Temporalidad:** `1D`, `1sem`, `1 mes`, `3meses`.
  * Usar la paleta activa del tema del usuario, sectores en español correcto, tooltip enriquecido y click directo a `<DetailPanel />`.
  * *Commit:* `feat(heatmaps): seccion dedicada de mapas de calor nativos con d3-hierarchy` + descripción detallada.

* [ ] **T7.3 — Cierre de Release `v1.9` y Verificación Integral:**
  * Actualizar `Sidebar.tsx` (badge `v1.9`), `UpdatesModal.tsx` (`v1.9 Live`), `updatesData.ts` (changelog `v1.9` con `isLatest: true`) y `FINDASH_SPECS.md`.
  * Ejecutar `npx tsc --noEmit`, ESLint global y `npm run build` confirmando salida con código `0`.
  * Verificar estado final de tablas y políticas RLS en Supabase vía MCP y entregar resumen final con el listado completo de commits en `v1.9`.
  * *Commit:* `chore(release): cerrar release v1.9 con changelog, specs y verificacion de build` + descripción detallada.