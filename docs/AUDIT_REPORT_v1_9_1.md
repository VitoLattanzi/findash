# FinDash v1.9.1 — Reporte de Auditoría Técnica (Agente Auditor)

- **Rama:** `v1.9.1` (desde `main` `884db59`)
- **Fecha:** 2026-12-10
- **Alcance:** Tipado estricto TypeScript, ESLint (`src/`), estabilidad de React Hooks, seguridad en Route Handlers, contraste multi-tema (`Light Pro`), limpieza de código muerto y validación de build de producción.
- **Reglas cumplidas:** `0` usos de `eslint-disable`, `@ts-ignore`, `@ts-expect-error` ni `as any`. Sin cambios en contratos JSON ni políticas RLS.

---

## 1. Resumen Comparativo (`npx eslint src` y `tsc`)

| Métrica | Antes (`main` `884db59`) | Después (`v1.9.1`) | Delta |
| --- | ---: | ---: | ---: |
| `npx tsc --noEmit` (errores) | 0 | 0 | 0 |
| `npx eslint src` — **Errores** | **35** | **0** | **-35** |
| `npx eslint src` — **Warnings** | **22** | **0** | **-22** |
| `console.log` / `console.debug` | 0 | 0 | 0 |
| Secretos hardcodeados en `src/` | 0 | 0 | 0 |
| `npm run build` | OK | OK (`exit 0`) | Limpio |

---

## 2. Hallazgos Resueltos por Categoría

### A. `@typescript-eslint/no-explicit-any` — 33 errores → 0
- **API Routes (`31` errores en 9 archivos):**
  - `src/app/api/ar-indicators/route.ts` (`1`): interfaces `DolarApiItem`, `ArgentinaDatosItem` y `getJson<T>`.
  - `src/app/api/crypto-pulse/route.ts` (`1`): `BinanceTopTraderRow`, `BinanceTakerRatioRow`, `BinancePremiumIndex`, `AlternativeFngResponse` y `fetchJsonWithTimeout<T>`.
  - `src/app/api/fng/route.ts` (`1`): `FngApiResponse`.
  - `src/app/api/fundamentals/route.ts` (`3`): `YahooOfficer`, `YahooQuoteSummary` y `catch` seguro.
  - `src/app/api/fx/route.ts` (`3`): `ErApiResponse`, `FrankfurterResponse`, `DolarApiBlueResponse`.
  - `src/app/api/history/route.ts` (`3`): `YahooChartQuote`, `YahooChartResult`.
  - `src/app/api/market/route.ts` (`8`): `YahooChartQuote`, `YahooChartResult`, `YahooQuoteItem` (además dejó en evidencia y corrigió el estrechamiento `number | undefined` en `validPrice`).
  - `src/app/api/news/route.ts` (`6`): `NewsItem`, `BinanceCmsArticle`, `BinanceCmsResponse`, `RssItemWithSource`.
  - `src/app/api/search/route.ts` (`5`): `YahooSearchQuote`, `YahooSearchResponse`, `YahooQuickQuote` y `catch` seguro.
- **Componentes (`2` errores):**
  - `src/components/common/PriceChart.tsx` (`2`): `fmtTime(t: Time)` y narrowing tipado con type guards sobre `param.seriesData?.get(series)`.

### B. React Hooks (`set-state-in-effect` & `exhaustive-deps`) — 2 errores, 4 warnings → 0
- `src/hooks/useSeriesData.ts` (`1` error `set-state-in-effect`): refactorizado usando `requestKey` para derivar `loading` sin `setState` síncrono dentro de `useEffect`, más `AbortController` para cancelar fetches obsoletos al cambiar símbolo/temporalidad.
- `src/components/dashboard/CountryView.tsx` (`1` error `set-state-in-effect` + `4` warnings `exhaustive-deps`): extracción de claves primitivas memorizadas `tickersKey` y `namesKey` (`useMemo`), `AbortController` en ambos efectos y actualización segura vía `queueMicrotask` con guarda `!cancelled`, evitando loops de render/fetch.
- `src/hooks/useQuotes.ts` (auditoría preventiva): se extrajo `anyRegularOpen` fuera del `useEffect` de polling y se memoizó `refetch` con `useCallback` para no reiniciar el `setInterval` en cada actualización de `quotesMap`.

### C. `@next/next/no-img-element` — 9 warnings → 0
- Migración de etiquetas `<img>` a `next/image` (`<Image unoptimized ... />`) con dimensiones explícitas y validación de URLs (`http(s):` / `/` / `data:image/`):
  - `src/components/common/AssetIcon.tsx` (`5`)
  - `src/components/common/AssetLogo.tsx` (`1`)
  - `src/components/common/CountryFlag.tsx` (`1`)
  - `src/components/common/CryptoIcon.tsx` (`1`)
  - `src/components/dashboard/ProfileView.tsx` (`1`, con estado `avatarError` reseteado al editar el input y fallback a iniciales)

### D. Código Muerto (`@typescript-eslint/no-unused-vars`) — 9 warnings → 0
- `src/components/dashboard/AcademyView.tsx` (`9`): eliminación de 7 imports sin usar (`CheckCircle2`, `TrendingUp`, `Flame`, `Layers`, `ChevronDown`, `ChevronUp`, `AcademyModule`) y variables/estado huérfano (`expandedCards`, `toggleCard`, `isExpanded`).

### E. Seguridad y Contraste `Light Pro`
- **Seguridad en APIs:** `/api/fundamentals` y `/api/search` dejaron de devolver `err?.message` crudo de librerías externas; `/api/news` mueve `clearTimeout(timeout)` al bloque `finally`.
- **Contraste multi-tema (`Light Pro`):** reemplazo de clases oscuras hardcodeadas (`bg-[#12161e]`, `border-[#262d3b]`, `bg-[#161b25]`, `hover:bg-[#1a2030]`, `text-[#d8ad3f]`) por tokens CSS (`bg-bg2`, `bg-card`, `border-line`, `text-gold`) en `TimeframeHeader.tsx`, `ArgentinaView.tsx`, `AssetList.tsx`, `CountryView.tsx` y `Sidebar.tsx`.

---

## 3. Riesgos Residuales / Notas
- Las imágenes externas usan `unoptimized` en `next/image` para mantener compatibilidad directa con múltiples dominios dinámicos (CDNs de cripto, banderas y favicons) sin bloquear cargas ni exponer proxies adicionales.
- Se recomienda validar visualmente en `npm run dev` las vistas **Países (`/paises` → `CountryView.tsx`)** y el cambio de temporalidades en gráficos (`useSeriesData.ts`).
