export interface UpdateItem {
  type: 'nuevo' | 'mejora' | 'fix';
  title: string;
  description: string;
}

export interface ReleaseUpdate {
  version: string;
  date: string;
  title: string;
  isLatest?: boolean;
  highlight: string;
  items: UpdateItem[];
}

export const PLATFORM_UPDATES: ReleaseUpdate[] = [
  {
    version: 'v1.9.5',
    date: 'Diciembre 2026',
    title: 'Widgets Modulares, Calendario Dinámico en Vivo, Preview Social OG & Fix TradingView',
    isLatest: true,
    highlight:
      'Calendario auto-actualizable /api/calendar (Nasdaq Earnings + fallback Yahoo Finance + hitos macro FOMC/IPC/OpEx), nuevo widget modular CalendarWidget en el Dashboard, tarjetas Open Graph/Twitter 1200×630 con metadata social y solución definitiva OOPIF de iframes TradingView sobre DetailPanel y modales.',
    items: [
      {
        type: 'nuevo',
        title: 'Endpoint /api/calendar & Widget Modular CalendarWidget',
        description:
          'Balances reales próximos de Wall Street y ADRs argentinos (Nasdaq Earnings API + respaldo Yahoo Finance) combinados con hitos macro dinámicos (FOMC, IPC EE.UU./INDEC, NFP, OpEx/Triple Witching, PCE) y radar tech, conectados al Dashboard y a BolsaNewsCard.',
      },
      {
        type: 'nuevo',
        title: 'Tarjeta Social Open Graph (1200×630) & Twitter Card',
        description:
          'Generación nativa vía next/og en src/app/opengraph-image.tsx y twitter-image.tsx con estética terminal oscura, pills de mercados y sparkline SVG, integrada a metadataBase en layout.tsx.',
      },
      {
        type: 'fix',
        title: 'Fix OOPIF TradingView sobre DetailPanel & Portal de Catálogo de Widgets',
        description:
          'Hook useOverlayLock / useIsOverlayOpen + regla display:none para evitar que iframes de TradingView tapen DetailPanel y modales sin recargar los mapas, y renderizado en Portal del drawer de widgets en mobile.',
      },
    ],
  },
  {
    version: 'v1.9.4',
    date: 'Diciembre 2026',
    title: 'Diario Financiero FinDash, Ranking Multi-Medio & Suplemento Bancos, Fondos & M&A',
    isLatest: false,
    highlight:
      'Rediseño completo de Noticias en formato Diario Financiero con tipografía editorial Newsreader, Primera Plana asimétrica gobernada por importancia y consenso multi-medio, suplemento dedicado de Grandes Movimientos (Bancos, Fondos, ETFs & M&A) y enriquecimiento de fotos og:image con clic directo.',
    items: [
      {
        type: 'nuevo',
        title: 'Edición Financiera en Noticias (NewsFeed Editorial)',
        description:
          'Cabecera con doble filete, Pulso de Portada, grilla 12 cols con Último Momento, Tapa Central (o Edición Especial automática sin foto), En Segunda Línea, Destacadas y Crónica del Día en 2 columnas con enlace directo al medio original.',
      },
      {
        type: 'nuevo',
        title: 'Motor de Relevancia Multi-Medio & Suplemento Bancos, Fondos & M&A',
        description:
          'Nuevo scoring en src/lib/newsEdition.ts por consenso entre medios (clusterCount), impacto macro/geopolítico Tier-1 y categoría movimientos con etiquetas COMPRA, VENTA, M&A, BANCO CENTRAL, FLUJO ETF y RECOMPRA + montos extraídos.',
      },
      {
        type: 'mejora',
        title: 'Resolución de Imágenes, Bajadas Limpias & QA Multi-Tema',
        description:
          'Extracción mejorada de medios y og:image en paralelo (timeout 2.5s + caché TTL 30m) con next/image unoptimized y fallback limpio sin cajas vacías en Desktop 1440px y Mobile 390px (Classic y Light Pro).',
      },
    ],
  },
  {
    version: 'v1.9.3',
    date: 'Diciembre 2026',
    title: 'Reconstrucción Integral de Noticias, Parser RSS/Atom & Sentimiento Financiero ES/EN',
    isLatest: false,
    highlight:
      'Fix completo de la tubería de noticias: desacoplado el motor de sentimiento del cliente, nuevo parser XML/RSS 2.0/Atom robusto en src/lib/rss.ts, feeds verificados con Google News ES/EN y last-good-cache, frases compuestas ES/EN y botones Reintentar con AbortController.',
    items: [
      {
        type: 'fix',
        title: 'Parser RSS/Atom Propio & Feeds Resilientes (/api/news y /api/country-news)',
        description:
          'Desacoplamiento de SentimentChip (use client) hacia src/lib/sentiment.ts, soporte CDATA multilínea, entidades HTML/numéricas y Atom, respaldo Google News ES/EN, Infobae Economía, iProUP /rss/home y last-good-cache sin cachear respuestas vacías.',
      },
      {
        type: 'mejora',
        title: 'Motor de Sentimiento Financiero Bilingüe (ES/EN)',
        description:
          'Reglas compuestas de inversión semántica (inflación, riesgo país, déficit, cepo, reservas), supresión de falsos positivos ante amenazas/rechazos y límites estrictos de palabra validados en 20 titulares reales.',
      },
      {
        type: 'mejora',
        title: 'Sincronización UI con AbortController, Reintentar y Frescura Real',
        description:
          'Actualización de NewsFeed, BolsaNewsCard, CryptoNewsCard, CountryView/CountryNewsCard y DashboardView con AbortController, lectura de X-News-Updated-At, botones Reintentar táctiles y calendario Quartr vigente.',
      },
    ],
  },
  {
    version: 'v1.9.2',
    date: 'Diciembre 2026',
    title: 'Pulido Visual, Responsive Mobile-First & Contraste Multi-Tema',
    isLatest: false,
    highlight:
      'Auditoría visual completa en vivo sobre todas las vistas, temas y resoluciones (Desktop, Laptop, Tablet y Mobile 390px): 0 overflows horizontales, objetivos táctiles >= 40px y contraste WCAG AA calibrado.',
    items: [
      {
        type: 'mejora',
        title: 'Motor de Temas, Accesibilidad WCAG AA & Paleta Treemap',
        description:
          'Token --on-accent y recalibración luminosa de acentos en modos oscuro y Light Pro, soporte Azul/Naranja en MarketHeatmap, cambio de tema síncrono sin flash y densidades Compacta / Normal / Espaciosa calibradas.',
      },
      {
        type: 'fix',
        title: 'Grilla Modular, Squarify Treemap & Hidratación SSR',
        description:
          'Corrección del algoritmo squarify (free.x), aislamiento de cambio de plantilla y colisiones en ModularGrid (3x2 en 1280px), sincronización de theme en TradingView Heatmaps, Ticker z-40 + DetailPanel en Portal y 0 errores de hidratación en Dashboard y Cartera.',
      },
      {
        type: 'mejora',
        title: 'Responsividad Mobile-First & Accesibilidad en Vistas',
        description:
          'Tablas con tabular-nums y whitespace-nowrap sin desbordes, objetivos táctiles >= 40px en mobile en las 11 vistas, atajos Escape y roles dialog en modales, y eliminación de errores 404/ORB en logos.',
      },
    ],
  },
  {
    version: 'v1.9.1',
    date: 'Diciembre 2026',
    title: 'Auditoría Técnica, Tipado Estricto & ESLint en Cero',
    isLatest: false,
    highlight:
      'Saneamiento integral previo a v2.0: 0 errores y 0 warnings en ESLint sin usar eslint-disable ni as any, estabilización de React Hooks y mejoras de seguridad y contraste Light Pro.',
    items: [
      {
        type: 'fix',
        title: 'Tipado Estricto en Route Handlers y Gráficos',
        description:
          'Reemplazo completo de 33 usos de any en 9 endpoints de /api/* y PriceChart.tsx por interfaces explícitas para Yahoo Finance, DolarAPI, ArgentinaDatos, Binance y RSS.',
      },
      {
        type: 'mejora',
        title: 'Estabilidad de Hooks y Cancelación con AbortController',
        description:
          'Refactor de useSeriesData.ts (estado derivado sin set-state-in-effect), estabilización de claves primitivas en CountryView.tsx y polling estable en useQuotes.ts.',
      },
      {
        type: 'mejora',
        title: 'Optimización de Imágenes, Seguridad y Contraste Light Pro',
        description:
          'Migración a next/image en íconos/banderas/avatares, eliminación de mensajes crudos de error en APIs y reemplazo de colores oscuros fijos por tokens CSS.',
      },
    ],
  },
  {
    version: 'v1.9',
    date: 'Noviembre 2026',
    title: 'Perfiles Supabase SSR, Motor de Temas, Cartera Multi-Moneda, Koyfin & Heatmaps D3',
    highlight:
      'FinDash v1.9 incorpora autenticación y sincronización Supabase con Modo Invitado, 5 temas visuales personalizables, plantillas y catálogo de widgets en el Dashboard, Cartera con PPC en USD/MEP/CCL, Alertas en vivo, Ticker editable, Modo Privacidad y sección dedicada /heatmaps nativa con d3-hierarchy.',
    items: [
      {
        type: 'nuevo',
        title: 'Heatmaps Nativos D3 por Sector (/heatmaps)',
        description:
          'Motor squarified con d3-hierarchy y vistas Map + Matrix para S&P 500, Nasdaq 100, Argentina ADRs, Cripto, ETFs y Commodities con tooltip enriquecido y colores por tema.',
      },
      {
        type: 'nuevo',
        title: 'Módulo Completo Mi Cartera (/cartera) + Widget Dashboard',
        description:
          'Seguimiento de tenencias y operaciones Compra/Venta con cálculo automático de PPC, P&L acumulado/diario en USD, ARS MEP o ARS CCL y gráfico de distribución.',
      },
      {
        type: 'nuevo',
        title: 'Cuentas Supabase SSR, Perfiles (/perfil) y Modo Invitado',
        description:
          'Migración SQL 001 con 7 tablas y RLS seguro, proxy Next.js 16 y migración automática de preferencias y layouts locales al iniciar sesión.',
      },
      {
        type: 'nuevo',
        title: 'Motor de Temas, Plantillas de Grid y Catálogo Estilo Koyfin',
        description:
          '5 temas (Classic, OLED, Amber, Slate, Light Pro), 5 acentos, 3 densidades, paleta accesible azul/naranja, 5 plantillas del sistema, plantillas propias y drawer + Agregar Widgets.',
      },
      {
        type: 'mejora',
        title: 'Modo Privacidad, Ticker Configurable y Alertas en Vivo',
        description:
          'Botón de ocultamiento de montos ($ •••••), personalización de símbolos del Ticker superior y alertas en tiempo real de precios y brecha MEP con toasts.',
      },
    ],
  },
  {
    version: 'v1.8',
    date: 'Noviembre 2026',
    title: 'Entorno 100% Modular Redimensionable, Refactorización ARG/Países & Pulido UI',
    highlight:
      'Tableros 100% modulares y redimensionables desde las esquinas con react-grid-layout y persistencia por vista en localStorage, refactorización estructural de Argentina y Países, indicador dinámico de mercados en el Sidebar y parser de noticias endurecido.',
    items: [
      {
        type: 'nuevo',
        title: 'Grilla Universal Modular y Redimensionable (<ModularGrid />)',
        description:
          'Todas las vistas principales (Dashboard, Cripto, Bolsa y Argentina) ahora permiten arrastrar tarjetas desde su cabecera y redimensionarlas libremente desde la esquina inferior derecha con guardado automático en localStorage y botón "Restablecer diseño".',
      },
      {
        type: 'mejora',
        title: 'Refactorización Estructural de ARG/CEDEARs y Sección Países',
        description:
          'Consolidación de cálculos de conversión, ratios y nulabilidad segura en src/lib/argentina.ts junto al nuevo componente dedicado CountryNewsCard para noticias por país.',
      },
      {
        type: 'mejora',
        title: 'Heatmaps y Tablas Adaptables sin Desbordes',
        description:
          'Los mapas de calor de TradingView y las tablas de cotizaciones se ajustan dinámicamente al tamaño de cada widget con scroll interno limpio y bloqueo de captura de mouse sobre iframes al redimensionar.',
      },
      {
        type: 'fix',
        title: 'Estado Dinámico de Mercados en Sidebar y Noticias Confiables',
        description:
          'Restauración del widget rotativo único en la parte inferior del Sidebar para seguir NYSE, BYMA, LSE y TSE en vivo, y endurecimiento del parser RSS en /api/news.',
      },
    ],
  },
  {
    version: 'v1.7',
    date: 'Noviembre 2026',
    title: 'Bolsa & Materias Primas 2.0: Precisión en Vivo, Calendario Quartr y Layout en 4 Bloques',
    highlight: 'Rediseño integral en 4 bloques sin pestañas ocultas: Mapa S&P 500 (640px) con modo Tamaño Igual (Mono), filtros de Top Ganadoras/Perdedoras/Favoritas, Panel Triple con Header Macro Argentino, Calendario de Balances estilo Quartr y Tira Fija de 4 Mercados en el Sidebar.',
    items: [
      {
        type: 'nuevo',
        title: 'Heatmap S&P 500 Ampliado (640px) con Toggle "Tamaño Igual (Mono)"',
        description:
          'Bloque superior izquierdo con el mapa del S&P 500 agrupado por sectores, modo Pantalla Completa y nuevo botón [ ⊞ Tamaño igual (Mono) ] para inspeccionar sectores chicos con igual área por celda.',
      },
      {
        type: 'nuevo',
        title: 'Principales Acciones con Filtros de Rendimiento y Favoritas',
        description:
          'Orden por defecto por Variación del Día (Var. día ▲/▼), píldoras de conjuntos sectoriales y sub-tabs rápidos para 🔥 Top Ganadoras, 🩸 Top Perdedoras, ⚡ Más Activas y ⭐ Mis Favoritas.',
      },
      {
        type: 'nuevo',
        title: 'Panel Triple sin Scroll Anidado + Header Macro en Argentina (ADRs)',
        description:
          'Columnas simultáneas de Oro & Materias Primas, Mercado Global y Argentina ADRs con Sparklines integrados, botón desplegable "Ver todos (X)" y tira macro en vivo (Riesgo País, Dólar MEP, CCL y Brecha %).',
      },
      {
        type: 'nuevo',
        title: 'Calendario de Balances Estilo Quartr y Clasificador de Sentimiento Confiable',
        description:
          'El tab "Balances & Lanzamientos" incorpora Próximos Eventos (Premarket / After-hours y BPA estimado) y Eventos Recientes (BEAT / MISS con guidance), junto a un clasificador que detecta declaraciones ("Habló Powell / Fed") sin etiquetas neutrales redundantes.',
      },
      {
        type: 'mejora',
        title: 'Tira Fija de 4 Mercados en Sidebar, Formateo es-AR y Endpoint /api/quotes',
        description:
          'Visualización simultánea de NYSE/NASDAQ, BYMA, LSE y TSE con estado real (marketState), endpoint por lote con caché CDN, polling inteligente (60s abierto / 10m cerrado) y separador de miles garantizado ($2.119,12).',
      },
    ],
  },
  {
    version: 'v1.6',
    date: 'Noviembre 2026',
    title: 'Mapas de Calor, Temporalidades Dinámicas & Cripto 2.5',
    highlight: 'Nuevo layout con Mapas de Calor (TradingView + Treemap táctil mobile), menú de 5 temporalidades (12h a 3 meses) con actualización real de %, ordenamiento universal y radar de ballenas con pulso de derivados.',
    items: [
      {
        type: 'nuevo',
        title: 'Layout Cripto: Mapa de Calor + Listas Scrolleables',
        description:
          'Integración dual con Mapa oficial de TradingView y modo Táctil FinDash (zoom con 2 dedos, doble toque y apertura de detalle), acompañado a la derecha por listas compactas con scroll interno para Altcoins y Memecoins.',
      },
      {
        type: 'nuevo',
        title: 'Popover de Temporalidades Dinámicas (12h a 3 meses)',
        description:
          'Menú desplegable flotante al tocar el encabezado de % en todas las tablas (Cripto, Dashboard, Bolsa, CEDEARs y Países) que recalcula en tiempo real la variación y actualiza las curvas Sparkline.',
      },
      {
        type: 'nuevo',
        title: 'Ordenamiento por Columnas en Todas las Tablas',
        description:
          'Cabeceras interactivas para ordenar alfabéticamente por Activo (A-Z / Z-A) o numéricamente por Precio, Variación % (con botón rápido ▲/▼) y Volumen.',
      },
      {
        type: 'nuevo',
        title: 'Treemap Squarified Nativo con Modo Pantalla Completa',
        description:
          'Algoritmo matemático propio sin librerías pesadas con escala térmica (--teal y --red), 3 modos de ponderación (Cap. Mercado, Igualitario, Volatilidad) y botón de pantalla completa.',
      },
      {
        type: 'nuevo',
        title: 'Pulso General de Ballenas (Derivados + Fondeo + F&G)',
        description:
          'El Radar de Ballenas ahora suma 3 KPIs institucionales: Posicionamiento Top Traders Long/Short (BTC/ETH/SOL), Presión Taker 1h, Funding Rate + Fear & Greed con diagnóstico automático y umbrales hasta $500k.',
      },
    ],
  },
  {
    version: 'v1.5',
    date: 'Octubre 2026',
    title: 'Criptomercado 2.0: Altcoins, Memecoins y Radar de Ballenas',
    highlight: 'Tablero dual en 2 columnas, análisis fundamental y perfil de red para cripto, noticias dedicadas y radar de ballenas en tiempo real vía WebSocket.',
    items: [
      {
        type: 'nuevo',
        title: 'Monitor Dual Cripto (2 Columnas: Altcoins & Memecoins)',
        description:
          'Estructura organizada en dos columnas paralelas para seguir simultáneamente las mayores Altcoins de capa 1 y las principales Memecoins del mercado con precios y variación en tiempo real.',
      },
      {
        type: 'nuevo',
        title: 'Modal de Detalle Completo, Fundamentales y Perfil Cripto',
        description:
          'Al tocar cualquier moneda se abre el panel interactivo con gráfico de velas/área, métricas de red (ATH, Supply circulante/total, Capitalización, Rango 24h) y ficha técnica (red base, consenso, creador y descripción en criollo).',
      },
      {
        type: 'nuevo',
        title: 'Radar de Ballenas en Vivo (Whale Tracker)',
        description:
          'Detector de transacciones masivas conectado al stream @aggTrade de Binance, identificando en tiempo real compras y ventas superiores a $50k/$100k USD con medidor de presión de mercado.',
      },
      {
        type: 'nuevo',
        title: 'Noticias Criptomercado con Análisis de Sentimiento',
        description:
          'Card integrada con los últimos artículos de Cointelegraph y medios económicos especializados, clasificados con etiquetas de sentimiento alcista, bajista o neutral.',
      },
      {
        type: 'mejora',
        title: 'Buscador Integrado y Personalización de Listas',
        description:
          'Filtro en vivo por ticker o red blockchain, con opción de agregar nuevos pares de Binance o quitar activos según tus preferencias, guardándose en tu navegador de forma persistente.',
      },
    ],
  },
  {
    version: 'v1.4',
    date: 'Octubre 2026',
    title: 'FinDash Academy, Buscador Global y Top 10 Altcoins',
    highlight: 'Búsqueda ilimitada en todo el mercado global, educación financiera en 0ms y medición cripto por las 10 altcoins líderes.',
    items: [
      {
        type: 'nuevo',
        title: 'Buscador Global Universal (Ctrl + K)',
        description:
          'Command Palette flotante estilo Spotlight para buscar y abrir cualquier acción, bono, ETF o criptomoneda del mundo al instante con precios en vivo.',
      },
      {
        type: 'nuevo',
        title: 'Búsqueda Ilimitada en Bolsa (vía /api/search)',
        description:
          'Se superó la limitación de los 100 activos fijos: ahora puedes buscar y operar con cualquier ticker internacional (TSM, BABA, ARM, SMCI, etc.) en tiempo real.',
      },
      {
        type: 'nuevo',
        title: 'FinDash Academy (Sección Aprender)',
        description:
          'Guías financieras en criollo con analogías de la vida real (Acciones vs Bonos, CEDEARs, FCF, CAPEX, PER) con carga local instantánea en 0 milisegundos.',
      },
      {
        type: 'nuevo',
        title: 'Test Interactivo de Perfil de Riesgo',
        description:
          'Cuestionario de 3 preguntas que diagnostica si tu perfil es Conservador, Moderado o Agresivo, recomendando instrumentos específicos para tu seguimiento analítico.',
      },
      {
        type: 'nuevo',
        title: 'Índice Top 10 Altcoins Líderes',
        description:
          'El mercado cripto ahora se mide a través del promedio ponderado en tiempo real de las 10 altcoins con mayor capitalización (ETH, SOL, BNB, XRP, ADA, DOGE, AVAX, LINK, DOT, NEAR).',
      },
    ],
  },
  {
    version: 'v1.3',
    date: 'Octubre 2026',
    title: 'Análisis Fundamental Corporativo y UX Mobile Nativa',
    highlight: 'Métricas de balance (PER, BPA, Deuda vs Caja) y navegación táctil en celulares.',
    items: [
      {
        type: 'nuevo',
        title: 'Pestañas de Balance y Perfil Corporativo',
        description:
          'Información contable completa en el modal de detalle: PER, BPA/EPS, Market Cap, Próxima fecha de balance, Deuda Total vs Liquidez y Flujo de Caja Libre.',
      },
      {
        type: 'mejora',
        title: 'Dividendos Inteligentes',
        description:
          'Detección automática de la frecuencia de pago (Trimestral, Mensual, Semestral) o etiqueta explicativa "No distribuye / Reinvierte ganancias" para empresas que no pagan dividendos.',
      },
      {
        type: 'nuevo',
        title: 'Gesto Táctil Swipe-to-Back en Celulares',
        description:
          'En dispositivos móviles ahora puedes deslizar desde el borde izquierdo hacia la derecha para volver atrás al dashboard de forma natural.',
      },
      {
        type: 'nuevo',
        title: 'Precio Objetivo de Wall Street (Upside Potencial)',
        description:
          'Cálculo en porcentaje del potencial alcista proyectado por analistas e instituciones de Wall Street frente a la cotización actual.',
      },
    ],
  },
  {
    version: 'v1.2',
    date: 'Octubre 2026',
    title: 'Modal Central Cinemático y Rotador de Mercados Mundiales',
    highlight: 'Visualización ampliada de gráficos y estado en vivo de las principales bolsas del mundo.',
    items: [
      {
        type: 'mejora',
        title: 'Card Modal Central en Pantalla',
        description:
          'El panel de detalle se transformó en un modal central amplio tipo popup en desktop (mayor altura y resolución para velas y volumen) y pantalla completa en mobile.',
      },
      {
        type: 'nuevo',
        title: 'Rotador de Mercados Globales con Horarios en Vivo',
        description:
          'Widget inferior en el Sidebar con cálculo horario de Wall St, BCBA/BYMA, Londres, Tokio, Hong Kong y Cripto 24/7 con código de colores (Abierto, Cierra pronto, Abre pronto, Cerrado).',
      },
      {
        type: 'nuevo',
        title: 'Menú Desplegable de Sentimiento Diario (Alcista / Bajista)',
        description:
          'Diagnóstico del pulso del mercado mundial por índice representativo (S&P 500, Merval, FTSE, Nikkei, Hang Seng, Altcoins) con barra de balance global.',
      },
      {
        type: 'nuevo',
        title: 'Pre-Market y After-Hours en Tiempo Real',
        description:
          'Visualización de cotizaciones en sesiones extendidas en gris atenuado si la sesión regular de la bolsa está cerrada.',
      },
    ],
  },
  {
    version: 'v1.1',
    date: 'Octubre 2026',
    title: 'Identidad Visual, Micro-Precios y Enlaces a TradingView',
    highlight: 'Logos oficiales de activos, formato de fracciones microscópicas y navegación fluida.',
    items: [
      {
        type: 'nuevo',
        title: 'Logos y Banderas en Formato [Logo] - Nombre',
        description:
          'Integración de logos corporativos, cripto y banderas circulares SVG para más de 100 activos del S&P 500, CEDEARs y divisas.',
      },
      {
        type: 'mejora',
        title: 'Formato Dinámico en Crosshair para Tokens Pequeños',
        description:
          'Corte automático en el tercer dígito no cero para valores menores a 1 dólar (ej: $0,0000123), evitando que queden en cero o truncados.',
      },
      {
        type: 'mejora',
        title: 'Redirección Oficial a TradingView',
        description:
          'Botón directo que abre el gráfico interactivo completo en TradingView resolviendo automáticamente el ticker y exchange exacto.',
      },
      {
        type: 'mejora',
        title: 'Barra Superior Ticker y Sidebar Sticky',
        description:
          'La barra de cotizaciones y el panel lateral se mantienen siempre a la vista al hacer scroll en cualquier pantalla.',
      },
    ],
  },
  {
    version: 'v1.0b',
    date: 'Octubre 2026',
    title: 'Lanzamiento Inicial FinDash Beta',
    highlight: 'Dashboard financiero integral con datos en tiempo real de cripto, bolsa argentina e internacional y divisas.',
    items: [
      {
        type: 'nuevo',
        title: 'Dashboard Cripto 24/7 en Vivo',
        description:
          'Cotizaciones y libros de órdenes conectadas a Binance vía WebSocket nativo con latencia ultrabaja.',
      },
      {
        type: 'nuevo',
        title: 'Catálogo de Bolsa & CEDEARs',
        description:
          'Monitor de acciones del S&P 500, CEDEARs de empresas globales y bonos soberanos con cotizaciones de Yahoo Finance.',
      },
      {
        type: 'nuevo',
        title: 'Monitoreo Cambiario Argentino',
        description:
          'Seguimiento en vivo del Dólar Blue, MEP, Contado con Liquidación (CCL), Oficial y Cripto con cálculo de brecha cambiaria.',
      },
      {
        type: 'nuevo',
        title: 'Gráficos Interactivos Profesionales',
        description:
          'Motor financiero de Lightweight Charts v5 con series de velas y áreas, rangos temporales (1D a 5A) y selector de escala.',
      },
      {
        type: 'nuevo',
        title: 'Agregador de Noticias Financieras',
        description:
          'Feeds RSS de portales líderes económicos y cripto con análisis de sentimiento en tiempo real.',
      },
    ],
  },
];
