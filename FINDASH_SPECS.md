# FinDash — Master Specification & Roadmap (v1.9.5)

## 1. Identidad Visual y UI/UX (Estricto)
- **Regla de Oro:** Respetar la paleta oscura: `--bg: #0c0f14`, `--bg2: #12161e`, `--card: #161b25`, `--line: #262d3b`, `--gold: #d8ad3f`, `--teal: #4fc7bd`, `--red: #d9685f`.
- **Tipografía:** `Fraunces` para números/precios grandes y títulos. `IBM Plex Mono` para datos, tablas y UI general.
- **Estructura Base:** Ticker superior animado (loop) + Sidebar izquierdo fijo (220px) + Área central de Vistas + Detail Panel derecho deslizable (420px).

## 2. Roadmap de Desarrollo (El Agente DEBE marcar con [x] lo completado)

### Epic 1: Estructura Base y Conectividad (Data Core)
- [x] Configurar Next.js + Tailwind + TypeScript.
- [x] Implementar Ticker superior consumiendo `useBinanceWebSocket`.
- [x] Implementar Sidebar de navegación.
- [x] Implementar Dashboard base con componente `<AssetList />` y `<Sparkline />` SVG.
- [x] Crear Route Handler `/api/market` con `yahoo-finance2` (evita CORS).

### Epic 2: Panel de Detalle (DetailPanel) y Gráficos Avanzados
- [x] Construir `<DetailPanel />` deslizable (Drawer) al clickear activos.
- [x] Integrar `lightweight-charts` con tabs para alternar entre "Área" y "Velas", y selectores temporales (1D a 2A / ALL).
- [x] **Crosshair Tooltip:** Implementar `chart.subscribeCrosshairMove` para mostrar O, H, L, C, Vol y Fecha exactos al pasar el cursor sobre el gráfico.
- [x] **Pre/Post Market:** Modificar la cabecera del panel para mostrar el precio de pre-market o after-market en gris (`text-dim`) si el mercado está cerrado.
- [x] **Widget de Mercados Globales Dinámico (Tira Fija 4 Mercados):** Tira inferior fija en Sidebar con los 4 mercados clave simultáneos (`🇺🇸 NYSE / NASDAQ`, `🇦🇷 BYMA`, `🇬🇧 LSE`, `🇯🇵 TSE`) consumiendo `marketState` real de Yahoo Finance (`REGULAR`, `PRE`, `POST`, `CLOSED`) y hora local.
- [x] **Menú Desplegable de Sentimiento Mundial:** Popover/modal interactivo al clickear el widget de mercados, mostrando si cada plaza cotiza **Alcista** (`TrendingUp`) o **Bajista** (`TrendingDown`) según su índice representativo (S&P 500, Merval, FTSE 100, Nikkei 225, Hang Seng, y el **Índice Top 10 Altcoins líderes por capitalización**: ETH, SOL, BNB, XRP, ADA, DOGE, AVAX, LINK, DOT, NEAR) con barra de balance diario.

### Epic 3: Análisis Fundamental (Requerimientos de Pepo)
- [x] **Detail Modal Card:** Modal central espacioso tipo Popup en Desktop (`max-w-4xl`, backdrop blur) y pantalla completa dedicada en Mobile con botón "Volver" y gesto swipe.
- [x] **Sistema de Pestañas en DetailPanel:** Dividir la información en tres tabs: `[ Gráfico ]`, `[ Fundamentales ]`, `[ Perfil ]`.
- [x] **Gesto Mobile Swipe-to-Close:** Deslizar con el dedo desde la izquierda hacia la derecha para volver atrás y cerrar el panel de forma nativa en celulares.
- [x] **Tab 'Perfil':** Mostrar descripción de la empresa, nombre del CEO, sector, industria, empleados y sitio web oficial (extraído de `yahoo-finance2` vía `/api/fundamentals`).
- [x] **Tab 'Fundamentales':** Diseñar una grilla de métricas contables:
  - Beneficio por Acción (BPA / Trailing EPS) y PER (Trailing y Forward).
  - Capitalización de Mercado y Rendimiento del Dividendo (Dividend Yield).
  - Fecha del próximo Balance (Earnings Date) y Consenso de analistas de Wall Street.
  - Expectativas del Mercado: Precio Objetivo (Target Mean Price) con porcentaje de upside/downside proyectado.
- [x] **Deuda y Liquidez (FCF y CAPEX):** Métricas de Free Cash Flow (FCE), Cash Flow Operativo (FCC) y barra visual comparativa de Deuda Total vs. Liquidez (Total Cash). Rango de 52 semanas relativo.

### Epic 4: Instrumentos Adicionales y Educación (FinDash Academy)
- [x] **Ampliación de Activos:** Asegurar soporte en `/api/market` para Bonos (ej. US10Y `^TNX`, AL30, GD30) y CEDEARs con ratios de conversión oficiales BYMA.
- [x] **Sección 'Aprender' (FinDash Academy):** Crear una nueva vista en el Sidebar con tecla rápida '8'.
- [x] **Diseñar grilla de tarjetas educativas** (explicadas de forma simple, para principiantes con datos locales en 0ms):
  - ¿Qué es una Acción y un Bono? (Diferencia entre dueño y prestamista).
  - ¿Qué son los CEDEARs? (Comprar acciones de Wall St en pesos con cobertura CCL).
  - ¿Qué es el CAPEX y el FCF (Flujo de Caja Libre)? (Inversión en fierros vs caja libre).
  - PER y BPA / EPS (¿Cómo saber si una acción está cara o barata?).
  - Horizonte temporal y volatilidad.
- [x] **Test Interactivo de Perfil de Riesgo (`<RiskProfiler />`):** Cuestionario interactivo secuencial de 3 preguntas que calcula el puntaje y categoriza al inversor en Conservador, Moderado o Agresivo, recomendando instrumentos específicos de FinDash.
- [x] **Aviso Legal, Exactitud y Reserva de Derechos (Disclaimer):** Bloque legal formal en FinDash Academy, footer permanente en el DetailPanel y documentación en README deslindando responsabilidad por demoras o inexactitudes de fuentes públicas de terceros, aclarando el propósito puramente educativo y la reserva de derechos de software.
- [x] **Centro de Novedades & Actualizaciones (Changelog / Release Notes):** Modal interactivo (`UpdatesModal`) y botón en Sidebar/Academy con el historial cronológico de versiones estructurado desde la versión inicial `v1.0b` (Beta) hasta `v1.9` (máximo 5 mejoras por versión), destacando nuevas funciones, mejoras y correcciones.
- [x] **Buscador Global Universal & Búsqueda Híbrida en Bolsa:** Endpoint `/api/search` para buscar cualquier acción, ETF, bono o cripto mundial en tiempo real (más allá del catálogo base de 100). Command Palette flotante accesible globalmente con `Ctrl + K` / `Cmd + K` o botón en Ticker, y buscador enriquecido en `BolsaView` con resultados de mercado en vivo.

### Epic 5: Noticias, Multigráficos y Cartera
- [x] **Noticias:** Completar `/api/news` y `<NewsFeed />` categorizado (Macro, Política, Fintech, Cripto, IA) conectando a RSS reales con análisis de sentimiento.
- [x] **Multigráficos:** Vista con grilla 2x2 y 4x4 para ver hasta 4 instancias de `lightweight-charts` en simultáneo.
- [x] **Mi Cartera:** CRUD híbrido (Supabase `portfolios`/`portfolio_holdings`/`portfolio_transactions` + fallback `findash:portfolio:v1` con migración desde `findash_cartera`) en `/cartera` (`PortfolioView`) y `<PortfolioSummaryWidget />`, con cálculo de PPC, valuación multi-moneda (USD / ARS MEP / ARS CCL), gráfico SVG de distribución y respeto del Modo Privacidad.

### Epic 6: Criptomercado 2.0 (v1.5)
- [x] **Monitor Dual en 2 Columnas (Altcoins vs Meme Coins):** Layout paralelo con tablas en tiempo real conectadas a Binance WebSocket (`MiniTicker`) con sparklines de 48h, variación 24h y volumen.
- [x] **Modal de Detalle Completo para Cripto:** Gráficos interactivos de Lightweight Charts, métricas fundamentales de red (ATH, Supply circulante/total, Market Cap, Rango 24h) y perfil de red (Ethereum, Solana, Base, etc. con creador y descripción en criollo).
- [x] **Radar de Ballenas en Tiempo Real (Whale Tracker):** Stream WebSocket `@aggTrade` de Binance para capturar transacciones masivas $\ge \$50.000$ USD en vivo con indicador de balance de presión compradora vs vendedora.
- [x] **Noticias Cripto Dedicadas:** Card inferior con feed RSS de Cointelegraph y medios económicos con análisis de sentimiento.
- [x] **Buscador y Personalización de Listas:** Búsqueda en vivo por ticker/red y selector para sumar o quitar monedas con persistencia en `localStorage`.

### Epic 7: Mapa de Calor Financiero, Temporalidades & Ordenamiento (v1.6)
- [x] **Datos de Market Cap y Volumen:** Asegurar que `/api/market` devuelva `marketCap` y `volume` desde `yahoo-finance2` y que el estado de Cripto calcule o reciba la capitalización aproximada (`estimateCryptoMarketCap`) para ponderar el tamaño de los bloques.
- [x] **Componente `<MarketHeatmap />` (`src/components/common/MarketHeatmap.tsx`):**
  - Implementar algoritmo *Squarified Treemap* ligero en TypeScript sin librerías externas pesadas.
  - Soportar 3 modos de dimensionamiento (`sizeBy`): `'marketCap'` (por capitalización), `'equal'` (peso igualitario) y `'volatility'` (por magnitud de variación diaria para vistas mixtas con commodities/ETFs en el Dashboard).
  - Escala de color dinámica: interpolar tonos de `--teal` (`#2b9e93`) para subas y `--red` (`#c94a42`) para bajas según la magnitud del porcentaje (`change`), con `#161b25` para neutros.
  - Cada celda muestra centrados: Logo (`<CryptoIcon />` o `<AssetIcon />`), Ticker en bold, y porcentaje de cambio (`+X.XX%`), adaptando tipografía e ícono según el tamaño del bloque.
  - Al hacer clic en un bloque, disparar `onItemClick(asset)` para abrir el `<DetailPanel />`.
- [x] **Nuevo Layout en la Sección Cripto (Mapa de Calor TradingView + Listas Scrolleables):**
  - Columna izquierda (50%-55% en desktop): Widget oficial de Mapa de Calor de Criptomonedas de TradingView (`embed-widget-crypto-coins-heatmap.js`) en contenedor `bg-card border border-line rounded-[6px] h-[580px] overflow-hidden`, con opción de **Pantalla Completa / Pop-up** (`fixed inset-2 sm:inset-5 z-[90]`) que preserva la instancia activa y botón `X` arriba a la derecha para salir.
  - Columna derecha (45%-50% en desktop): 2 paneles apilados verticalmente (**Altcoins & Capa 1** ampliada + **Meme Coins Líderes**) con scroll interno (`max-h-[265px] overflow-y-auto`) y cabecera `sticky top-0 bg-card z-20`.
- [x] **Menú Desplegable (Popover) de Temporalidades (`12h`, `24h`, `1sem`, `1 mes`, `3meses`) y Ordenamiento por Columnas:**
  - En todas las tablas y listas de activos (Cripto, Dashboard, Bolsa, Arg/CEDEARs y Países), mostrar el rango activo con `ChevronDown` en el encabezado de `%` y abrir un popover flotante con las 5 temporalidades resaltando la activa en `--gold`, más botón de ordenamiento adyacente (`▲`/`▼`) y ordenamiento en `ACTIVO`, `PRECIO` y `VOLUMEN`.
  - Actualización real de `%` y `<Sparkline />` según el rango elegido tanto en Cripto (`/api/klines` -> Binance `/api/v3/klines`) como en Bolsa, CEDEARs y Países (`/api/market?timeframe=...` con `yahoo-finance2`).
- [x] **Pulso General de Ballenas en Cripto (`/api/crypto-pulse` + `<WhaleTracker />`):**
  - Endpoint serverless con caché de 60s que consulta en paralelo Binance Futures (`topLongShortPositionRatio` para BTC/ETH/SOL, `takerlongshortRatio` 1h y `premiumIndex` para Funding Rate) y `api.alternative.me/fng/`.
  - Bloque superior "Pulso General de Ballenas" integrado en la card del Radar de Ballenas con 3 KPIs rápidos (Posicionamiento Top Traders Long/Short, Presión Taker 1h, Sentimiento & Fondeo), Lectura Crítica automática, filtro de umbral ampliado (`$50k | $100k | $250k | $500k`) y badge dinámico de flujo en vivo por activo.
- [x] **Integración en Vistas:**
  - En **Dashboard**, **Cripto**, **Bolsa** y **Países**, actualizar el toggle de visualización a `[ Lista | Cards | Mapa ]`.

### Epic 8: Refactorización de Bolsa & Materias Primas, Precisión de Datos y Calendario Quartr (v1.7)
- [x] **Fase 1 — Precisión de Datos & Formateo Unificado (`src/lib/format.ts`):**
  - Formateadores unificados `fmtPrice`, `fmtPct` (con flechas `▲`/`▼` de accesibilidad) y `fmtCompact` con `useGrouping: 'always'` en `es-AR` (ej. `$2.119,12`).
  - Eliminación total de fallbacks falsos `0,0%` (`—` cuando falta cotización real).
  - Variación diaria (`Var. día` / `1D`) tomada directamente de `regularMarketChangePercent` de `yahooFinance.quote(symbols)` para eliminar desfasajes en índices y futuros.
- [x] **Fase 2 — Endpoint por Lote (`/api/quotes`), Caché CDN y Polling Inteligente (`useQuotes.ts`):**
  - Route Handler `/api/quotes` por lote con `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`.
  - Hook `useQuotes` con polling dinámico según `marketState` (`60s` en `REGULAR`, `10m` en `CLOSED`) y `keepPreviousData: true`.
- [x] **Fase 3 — Heatmap S&P 500 Ampliado (`640px`) + Toggle Mono y Filtros de Rendimiento:**
  - Contenedor de `640px` de alto con botón superior **`[ ⊞ Tamaño igual (Mono) ]`** (`isMonoSize`) para inspeccionar sectores pequeños.
  - Tabla "Principales Acciones & Conjuntos" ordenada por defecto por `change` descendente, con filtros rápidos `🔥 Top Ganadoras`, `🩸 Top Perdedoras`, `⚡ Más Activas` y `⭐ Mis Favoritas` (`findash:fav_stocks:v1` en `localStorage`).
- [x] **Fase 4 — Rediseño de las 3 Tarjetas Inferiores (Sin Scroll Anidado + Header Macro Argentina):**
  - Incorporación de `<Sparkline />` en cada fila de **Oro & Materias Primas**, **Mercado Global** y **Argentina (ADRs)**.
  - Eliminación de los scrolls internos anidados mostrando los 7 activos principales con botón `Ver todos (X) ▾`.
  - Tira superior de 4 chips macro en tiempo real en **Argentina (ADRs)**: `Riesgo País`, `Dólar MEP`, `Dólar CCL` y `Brecha %`.
- [x] **Fase 5 — Noticias Confiables (`<SentimentChip />`) y Calendario de Balances Estilo Quartr:**
  - Clasificador financiero contextual (reconoce que subas en Riesgo País/Inflación son bajistas) y `<SentimentChip />` que omite etiquetas neutrales redundantes.
  - Deduplicación de titulares, filtrado de notas de relleno diario, limpieza de subtítulos (`"Ámbito"` en vez de `"Finanzas · Finanzas"`) e indicador real `Actualizado hace X min`.
  - Tab **`Balances & Lanzamientos`** con vista **Calendario Estilo Quartr**: **Próximos Eventos (`Upcoming Earnings`)** con fecha, horario (`Premarket` / `After-hours`) y BPA estimado, más **Eventos Recientes (`Latest Earnings`)** con comparativa `BPA Real vs. Estimado` (`BEAT` / `MISS`) y resumen de guidance.
- [x] **Fase 6 — Tira Fija de 4 Mercados en Sidebar y Contraste UI:**
  - Lista compacta fija con los 4 mercados clave en simultáneo (`🇺🇸 NYSE / NASDAQ`, `🇦🇷 BYMA`, `🇬🇧 LSE`, `🇯🇵 TSE`) usando `marketState` en vivo.
  - Mejora de contraste en `--dim` (`>= 4.5:1`) y *skeleton loaders* (`animate-pulse`) durante la carga.
- [x] **Fase 7 — Datos Reales de Argentina (`/api/ar-indicators`), Cero `"$0,00"` Inicial (`<PriceCell />`), VIX (`^VIX`), `<AssetLogo />` y Metadata Open Graph:**
  - Endpoint `/api/ar-indicators` conectando `dolarapi.com` y `argentinadatos.com` (Riesgo País EMBI+ e Inflación INDEC) con caché de 300s y cálculo de `brechaMep`.
  - Inicialización de precios en `null` + componentes `<PriceCell />` y `<ChangeCell />` (`src/components/common/PriceCell.tsx`) con skeleton inline para eliminar cualquier flash de `"$0,00 (+0,00%)"`.
  - Termómetro de Volatilidad VIX (`^VIX`) en la cabecera de Bolsa (`🟢 Calma / Complacencia`, `🟡 Volatilidad Normal`, `🔴 Miedo / Tensión en el Mercado`).
  - Componente universal `<AssetLogo />` (`src/components/common/AssetLogo.tsx`) con fallback `onError` a círculo de iniciales para acciones, cripto y banderas.
  - Semáforo de frescura global en el Ticker (`🟢 En vivo · act. hace Xm` / `🟡 Demorado` / `🔴 Sin conexión`), claves versionadas en `localStorage` (`:v1`) con exportar/importar JSON, pie de página con disclaimer financiero y metadata Open Graph completa (`es_AR`).

### Epic 9: Refactorización Estructural (ARG/CEDEARs + Países) (v1.8)
- [x] **1.8.1 — Refactorización de ARG y CEDEARs:**
  - Consolidar lógica de conversión, ratios y visualización.
- [x] **1.8.2 — Refactorización de Sección Países:**
  - Mejorar estructura, datos y visualización de índices globales.

### Epic 10: Módulos Futuros
- [x] **Entorno 100% Modular y Redimensionable (`react-grid-layout` + `react-resizable`):** Componente universal `<ModularGrid />` (`src/components/common/ModularGrid.tsx`) con arrastre desde cabecera (`.draggable-handle`), redimensionado desde esquina inferior derecha (`.react-resizable-handle`), plantillas del sistema/propias (`src/lib/layoutPresets.ts`), bloqueo de edición y persistencia híbrida (`localStorage` + `user_layouts`).
- [x] **Heatmap Nativo D3 por Sectores (estilo Finviz):** Sección dedicada `/heatmaps` (`HeatmapsView.tsx` + `src/data/heatmapCatalog.ts`) con motor `d3-hierarchy` (`treemapSquarify`), agrupación sectorial en español para S&P 500, Nasdaq 100, Argentina ADRs, Cripto, ETFs y Commodities, vista Matrix, tooltips enriquecidos y apertura de `<DetailPanel />`.

### Epic 11: Cuentas Supabase SSR, Temas Visuales & Terminal Personalizable (v1.9)
- [x] **Esquema SQL, RLS y Supabase SSR:** Migración idempotente `supabase/migrations/001_findash_v1_9.sql` (7 tablas con índices FK, triggers `set_updated_at`/`handle_new_user` y políticas RLS sin recursión), helpers SSR + `src/proxy.ts` (Next.js 16), `AuthContext` con Modo Invitado y migración automática local, `AuthModal`, `ProfileView` y `/perfil`.
- [x] **Motor de Temas, Modo Privacidad, Ticker Editable & Alertas:** `ThemeContext` (5 temas, 5 acentos, 3 densidades, paleta accesible verde/rojo vs azul/naranja), `PersonalizationContext` (Modo Privacidad `$ •••••`, Ticker superior editable y alertas de precio/brecha en vivo) y catálogo `+ Agregar / Ocultar Widgets` con `MacroPulseWidget` estilo Koyfin en el Dashboard.
- [x] **Auditoría Técnica & Mantenimiento (`v1.9.1`):** Protocolo del Agente Auditor en `AGENTS.md`, `npx eslint src` en `0` errores y `0` warnings (sin `eslint-disable` ni `as any`), tipado estricto en `/api/*` y `PriceChart.tsx`, estabilización de hooks con `AbortController` (`useSeriesData.ts`, `useQuotes.ts`, `CountryView.tsx`), migración a `next/image` y contraste `Light Pro` unificado.
- [x] **Pulido Visual UI/UX & Inspector Visual QA (`v1.9.2`):** Protocolo Dúo UI/UX + Inspector Visual QA en `AGENTS.md`, auditoría en vivo (`1440×900`, `1280×720`, `768×1024`, `390×844` en `Classic`, `OLED`, `Amber`, `Slate` y `Light Pro`), `0` overflows horizontales en mobile, objetivos táctiles `>= 40px`, contraste WCAG AA con `--on-accent`, paleta accesible en treemaps, corrección `squarify` y SSR hydration en Cartera (`docs/UI_QA_REPORT_v1_9_2.md`).
- [x] **Reconstrucción Integral de Noticias & Sentimiento (`v1.9.3`):** Parser RSS 2.0/Atom propio en `src/lib/rss.ts`, desacoplamiento de `SentimentChip` (`'use client'`) hacia `src/lib/sentiment.ts`, agregador resiliente `/api/news` y `/api/country-news` con Google News ES/EN y `last-good-cache`, motor de sentimiento bilingüe con inversión semántica, y sincronización UI (`AbortController`, `Reintentar`, `X-News-Updated-At`).
- [x] **Diario Financiero en Noticias (`v1.9.4`):** Fuente editorial `Newsreader` (`.font-editorial`), motor `src/lib/newsEdition.ts` (ranking por consenso multi-medio e impacto Tier-1, categoría `movimientos` para Bancos Centrales/Fondos/ETFs/M&A con tags y montos, enriquecimiento `og:image`), y rediseño editorial completo de `NewsFeed.tsx` + `src/components/dashboard/news/*` verificado en vivo en Desktop (`1440×900`) y Mobile (`390×844`) para `FinDash Classic` y `Light Pro`.
- [x] **Widgets Modulares, Calendario Dinámico & Preview Social (`v1.9.5`):** Tarjeta Open Graph/Twitter `1200×630` (`next/og`), endpoint dinámico `/api/calendar` (`src/lib/calendar.ts`: Nasdaq Earnings + fallback Yahoo Finance + hitos macro FOMC/IPC/NFP/OpEx + señales tech), widget modular `CalendarWidget` + integración en `DashboardView`/`BolsaNewsCard`, y solución OOPIF (`useOverlayLock`/`useIsOverlayOpen` + Portal de drawer) verificada en vivo en Desktop y Mobile.
