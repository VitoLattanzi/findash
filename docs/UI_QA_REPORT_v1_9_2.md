# FinDash `v1.9.2` — Reporte UI/UX & Inspector Visual QA

**Rama:** `v1.9.2` (base `v1.9.1` / `2ce255c`)  
**Alcance visual auditado:** `1440×900` (Desktop), `1280×720` (Laptop), `768×1024` (Tablet) y `390×844` (Mobile)  
**Temas verificados:** `FinDash Classic`, `OLED Pitch Black`, `Terminal Amber`, `Slate Midnight` y `Light Pro`  
**Regla aplicada:** Cero cambios de lógica de negocio, cálculos financieros, hooks de red, endpoints API o SQL (solo estilos, tokens CSS, layouts responsivos, semántica accesible y corrección de hidratación SSR/URLs rotas de assets visuales).

---

## Resumen Ejecutivo Final (Pasada Fase 3)

| Criterio Global | Resultado |
| :--- | :--- |
| Overflow horizontal mobile (`390×844`, `scrollWidth <= innerWidth`) | **0 overflows** (`htmlW = bodyW = mainW = 380px` en las 11 vistas en `Classic` y 7 vistas clave en `Light Pro`) |
| Imágenes rotas visibles (`naturalWidth === 0`) | **0 imágenes rotas** (`imgFailures: []`) |
| Errores de consola JS / hidratación React | **0 errores nuevos** en la pasada final |
| Áreas táctiles mobile (`< 640px`) | **>= 40px** en controles y modales auditados |
| Validación técnica (`tsc`, `eslint src`, `npm run build`) | Verificada con código de salida `0` (`0` errores, `0` warnings) |

---

## Hallazgos y Resoluciones por Bloque

### 1. Shell Global, Navegación, Ticker y Modales (`f74d207`)
- **Detectado (`[SHELL-1]`..`[SHELL-13]`):**
  - Warning de React en consola (`Cannot update AuthProvider while rendering ThemeProvider`) al invocar `updateProfile` dentro de un updater de `setConfig`.
  - `PriceChart.tsx` usaba fondo y grilla oscuros fijos sin adaptarse a `Light Pro`.
  - En mobile (`390×844`), `DetailPanel` cortaba pestañas y acercaba el link `TV` al título; `Ticker` y `GlobalSearchModal` truncaban placeholders y tenían áreas táctiles `< 40px`; `Sidebar` desktop podía recortar el footer de mercados en `768px` height y `"Cer"` aparecía abreviado; faltaba `Escape` y `aria-label` en algunos modales (`DetailPanel`, `AuthModal`, `UpdatesModal`, `Ticker`, `MarketStatusWidget`); `ProfileView` comprimía el avatar sin `flex-shrink-0`.
- **Resuelto:**
  - Estabilizado `ThemeContext` con `configRef` eliminando el update cruzado en render (`0` errores de consola).
  - Adaptado `PriceChart` vía `useTheme()` y tokens `--card`, `--dim` y `--line` para renderizado claro en `Light Pro`.
  - Añadido `Escape`, `aria-label` y objetivos `>= 40px` en mobile en `DetailPanel`, `Ticker`, `MarketStatusWidget`, `GlobalSearchModal`, `AuthModal`, `UpdatesModal`; máscara de desvanecimiento en marquee, `overflow-y-auto` en `<aside>` de `Sidebar`, etiqueta `"Cerr."` y `"Arg/CED"` en mobile, y `flex-shrink-0` en avatar de `ProfileView`.

### 2. Dashboard Principal `/` (`8e96b24`)
- **Detectado (`[DASH-1]`..`[DASH-10]`):**
  - Bug en algoritmo `squarify` de `MarketHeatmap.tsx` (`let x = free.y;` en filas horizontales) generaba celdas apiladas/solapadas en `Mapa de Calor · Activos Fijados`.
  - Cambios de plantilla sin `Restaurar plantilla` en `ModularGrid.tsx` (`Macro Koyfin` ↔ `General FinDash`) conservaban posiciones previas provocando colisión o hueco vacío superior; `RESUMEN DEL DÍA` y la fila superior de cards cortaban el cierre o truncaban etiquetas como `Ethereum` en `1280×720`.
  - En `Light Pro`, los acentos `--gold` (`#d8ad3f`) sobre blanco presentaban bajo contraste (~2:1) y los skeletons `bg-white/10` eran invisibles.
  - Botones de toolbar, filtros y `TimeframeHeader` por debajo de `40px` en `390×844`; faltaba `Escape`/`role="dialog"` en catálogo de widgets.
- **Resuelto:**
  - Corregido `let x = free.x;` en `MarketHeatmap.tsx` (`0` solapamientos confirmados en los 3 modos de tamaño).
  - Añadido `layoutsEqual` y `gridResetKey` en `ModularGrid.tsx` y ajustada altura `h: 11` en fila superior (`DashboardView.tsx`, `layoutPresets.ts`).
  - Añadido mapa `LIGHT_ACCENT_HEX` en `ThemeContext.tsx` (`#8a5a00` dorado, `#047857` esmeralda, `#1d4ed8` azul, `#6d28d9` violeta, `#b45309` ámbar) y skeletons `bg-line/40`.
  - Añadidos `flex-wrap`, `hidden xl:block` en sparkline de `AssetList`, `Escape` + `role="dialog"` en el catálogo y objetivos `>= 40px` en mobile.

### 3. Bolsa & Materias Primas y Cripto (`fb0ed87`)
- **Detectado (`[MKT-1]`..`[MKT-10]`):**
  - Scripts embebidos de TradingView disparaban `Cannot read properties of null (reading 'querySelector')` bajo React Strict Mode, ignoraban `Light Pro` (`colorTheme: "dark"`), ocultaban `Pantalla completa` sobre la barra inferior del iframe y carecían de `Mono` en Cripto; además el iframe pintaba sobre `Ticker` y `DetailPanel`.
  - Faltaba `tabular-nums` y `whitespace-nowrap` en encabezados/celdas de tablas; en `390×844` las tablas principales (`min-w-[340px]`/`330px`) recortaban `Var. día`/`24h %`; badges de conteo y `Q4 2026` en Quartr se partían en 2 líneas; `Ver todos (13)` en `Argentina (ADRs)` y el bloque `Riesgo País` sufrían recortes; `WhaleTracker` redondeaba `63% + 38% = 101%`, truncaba subtítulos y cortaba el banner inferior en mobile; `CryptoNewsCard` decía `"articulos"` sin tilde y usaba amarillo `#F0B90B` ilegible sobre `Light Pro`.
  - Fallos de red en íconos: `BABA` (`alibabagroup.com` 404), `BRK-B` (`berkshirehathaway.com` 404), `POPCAT`/`BOME` (`assets.coincap.io` `ERR_BLOCKED_BY_ORB`) y bajo contraste en `NKE` sobre fondo oscuro.
- **Resuelto:**
  - Diferida un tick la inyección de TradingView (`0` errores `querySelector`), conectado `colorTheme` dinámico (`light`/`dark`), trasladados `Tamaño igual (Mono)` y `Pantalla completa` a la barra superior en Bolsa y Cripto, elevado `Ticker` (`z-40` + `translateZ(0)`) y portalado `DetailPanel` a `document.body` (`z-[110]/[111]` + `translateZ(0)`).
  - Aplicados `tabular-nums`, `whitespace-nowrap`, `min-w-0 w-full sm:min-w-*`, altura `h: 15`/`h: 16` en layouts por defecto, layout apilado para `Riesgo País`/MEP/CCL/Brecha y fondo blanco `bg-white/95` en favicons de empresas.
  - Garantizada suma `100%` en `WhaleTracker`, corregida tilde `"artículos"`, botones táctiles `>= 40px` en mobile y corregidos íconos (`BABA` → `alibaba.com`, exclusión de CDN sin soporte para `BRK-B`, `POPCAT` y `BOME` con monogramas estilizados).

### 4. Arg / CEDEARs y Países (`c636910`)
- **Detectado (`[REG-1]`..`[REG-6]`):**
  - Barra de 3 pestañas de `Arg / CEDEARs` desbordaba en `390×844` (`430px > 390px`); `Calculadoras MEP & CEDEAR` recortaba inputs en altura fija móvil; las 6 tarjetas macro caían desbalanceadas en `1280×720` (`3` en fila 1 + `3` apiladas en columna 1) por colisión de `ModularGrid` al pasar al breakpoint `sm` (`6` cols); `Brecha Cambiaria` se partía en 2 líneas y faltaba `tabular-nums` en tablas de CEDEARs/Curva Soberana.
  - En `Países`, la barra de ordenamiento se duplicaba sobre `Lista` y `Mapa`, se partía en `390×844`, varios controles medían `< 40px` y el mapa D3 mostraba íconos genéricos `(i)` de iShares en lugar de banderas.
- **Resuelto:**
  - Contenedor de pestañas `overflow-x-auto whitespace-nowrap`, `AR_MACRO_DEFAULT_LAYOUTS` (`2×3` en mobile) y `AR_CALC_DEFAULT_LAYOUTS` (`h: 16` en `xs`/`xxs`), escaneo horizontal de colisiones en `buildBreakpointLayout` de `ModularGrid.tsx` (`3×2` automático en `1280×720`), `tabular-nums` y `whitespace-nowrap` en todas las tablas.
  - Barra de ordenamiento en `CountryView` restringida a vista `Cards`, soporte `country` en `MarketHeatmap` para mostrar `CountryFlag` SVG en `Países → Mapa`, placeholders acortados y controles/enlaces `>= 40px` en mobile.

### 5. Heatmaps D3, Mi Cartera, Multigráficos, Noticias y Aprender (`b078d8f`)
- **Detectado (`[VIEWS-1]`..`[VIEWS-8]`):**
  - En `HeatmapsView` (`Map (D3)` Cripto), los micro-sectores se comprimían en columnas de ~35px y celdas menores quedaban sin etiqueta; en `Matrix`, `GE` (`ge.com`) arrojaba `HTTP 404`.
  - En `Mi Cartera`, `"US$"` saltaba de línea antes del importe, encabezados se partían, faltaba `tabular-nums` en `PRECIO VIVO` y `P&L`, y el modal de operación carecía de `role="dialog"`, `aria-label` de cierre y cierre con `Escape`.
  - En `Noticias` decía `"POLITICA"` sin tilde; en `Aprender` había un `<main>` anidado, doble `<footer>`, badge desactualizado `"Novedades v1.6"` y placeholder recortado; en las 5 vistas había controles `< 40px` en `390×844`.
  - **Error de hidratación SSR (`[VIEWS-8]`):** Al recargar `/` con posiciones en cartera, `PortfolioSummaryWidget` y `PortfolioView` leían `localStorage` en la inicialización de `useState`, difiriendo del HTML SSR.
- **Resuelto:**
  - Escala suavizada (`cap^0.65`) y umbrales de etiquetas ajustados en `HeatmapsView.tsx` (`32/32` celdas etiquetadas en S&P 500 `1280×720`); reemplazo de `ge.com` por monograma `GE` en `AssetIcon.tsx`.
  - Estado inicial determinista `INITIAL_PORTFOLIO_STATE` en `PortfolioSummaryWidget.tsx` y `PortfolioView.tsx` (`0` errores de hidratación en recarga), `whitespace-nowrap`, `tabular-nums`, `Escape` y `role="dialog"` en Cartera.
  - Etiqueta `"POLÍTICA"`, reemplazo de `<main>`/`<footer>` duplicados en `AcademyView.tsx`, actualización de versión, placeholders limpios y `>= 40px` táctil en todas las vistas mobile.

### 6. Perfil y Motor de Temas (`6268387`)
- **Detectado (`[PROF-1]`..`[PROF-5]`):**
  - Contraste ajustado en botones primarios (`bg-gold text-bg`) sobre temas oscuros con acentos `Azul Eléctrico`, `Violeta` y `Esmeralda`; previews de tarjeta `Light Pro` invisibles (`border-white/15`); controles de `Perfil` y tabs de `AuthModal` `< 40px` en `390×844` (incluyendo densidad `Compacta`).
  - Paleta accesible `Azul / Naranja` no se reflejaba en el treemap `MarketHeatmap`; diferencia muy sutil entre densidades (`Compacta`/`Normal`/`Espaciosa`) y breve flash bicolor al alternar `Light Pro` ↔ oscuro por `transition-colors`.
- **Resuelto:**
  - Token `--on-accent` (`#0c0f14` en oscuro, `#ffffff` en claro) y recalibración luminosa de acentos oscuros (`#34d399`, `#60a5fa`, `#a78bfa`) en `ThemeContext.tsx` y `globals.css`.
  - Bordes `border-text/25` en swatches de tema, objetivos `>= 40px` garantizados en `ProfileView` y `AuthModal` incluso en `Compacta`.
  - Soporte `isAccessible` (`Azul / Naranja`) en `heatColor` y leyenda de `MarketHeatmap.tsx`; calibración perceptible de densidades y clase transitoria `html.theme-switching` (`0ms`) para cambios de tema síncronos sin flash.

---

## Limitaciones Externas / Fuera de Alcance Documentadas (Sin Loopear)
1. **Artefacto OOPIF de `iframe` TradingView sobre `DetailPanel` (Bolsa/Cripto):** Pese a portalar `DetailPanel` a `document.body` (`z-[110]/[111]` + `translateZ(0)`) y elevar `Ticker` (`z-40`, ahora 100% sobre el mapa), en el webview Chromium de pruebas el `<iframe>` cross-origin de TradingView puede seguir componiéndose sobre la mitad izquierda de `DetailPanel` o mostrar transitoriamente fondo oscuro mientras carga su script externo en `Light Pro`. Alcanzado el tope de 3 ciclos, queda documentado como limitación de compositor OOPIF externo.
2. **Clasificación de sentimiento en titulares de países (`[REG-7]`):** Algunos titulares en `CountryNewsCard` muestran falsos positivos bajo `BUENAS`; las reglas léxicas residen en `src/lib/sentiment.ts` (lógica de negocio/API) y no fueron alteradas bajo la regla de cero cambios funcionales.
3. **Feeds RSS externos vacíos (`[DASH-8]`, `[VIEWS-6]`):** Cuando `/api/news` recibe respuestas vacías o timeouts de feeds RSS externos, `RESUMEN DEL DÍA` y `Noticias` muestran su estado vacío correctamente sin errores JS.
4. **Detalle menor en `Arg / CEDEARs` a `1440×900` (`ModularGrid`):** En la pasada final se observó recorte sutil en el borde derecho de la 6.ª card macro (`Riesgo País`) / columna `GRÁFICO` dentro del contenedor sin generar scroll horizontal en `body`.
