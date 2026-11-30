import type { AssetType } from '@/types';

export type HeatmapMarketKey =
  | 'sp500'
  | 'nasdaq100'
  | 'argentina'
  | 'cripto'
  | 'etfs'
  | 'commodities';

export interface HeatmapUniverseItem {
  symbol: string;
  name: string;
  sector: string;
  type: AssetType;
  /** Peso aproximado en miles de millones para fallback cuando la API no devuelve marketCap */
  fallbackCapB: number;
}

export interface HeatmapMarketDef {
  key: HeatmapMarketKey;
  label: string;
  description: string;
  items: HeatmapUniverseItem[];
}

export const HEATMAP_MARKETS: HeatmapMarketDef[] = [
  {
    key: 'sp500',
    label: 'S&P 500',
    description: 'Líderes corporativos de Wall Street agrupados por sector económico',
    items: [
      { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Tecnología', type: 'stock', fallbackCapB: 3400 },
      { symbol: 'MSFT', name: 'Microsoft Corp.', sector: 'Tecnología', type: 'stock', fallbackCapB: 3150 },
      { symbol: 'NVDA', name: 'NVIDIA Corp.', sector: 'Tecnología', type: 'stock', fallbackCapB: 3350 },
      { symbol: 'AVGO', name: 'Broadcom Inc.', sector: 'Tecnología', type: 'stock', fallbackCapB: 820 },
      { symbol: 'ORCL', name: 'Oracle Corp.', sector: 'Tecnología', type: 'stock', fallbackCapB: 480 },
      { symbol: 'CRM', name: 'Salesforce Inc.', sector: 'Tecnología', type: 'stock', fallbackCapB: 310 },
      { symbol: 'AMD', name: 'Advanced Micro Devices', sector: 'Tecnología', type: 'stock', fallbackCapB: 240 },
      { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Comunicaciones', type: 'stock', fallbackCapB: 2150 },
      { symbol: 'META', name: 'Meta Platforms', sector: 'Comunicaciones', type: 'stock', fallbackCapB: 1480 },
      { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Comunicaciones', type: 'stock', fallbackCapB: 340 },
      { symbol: 'DIS', name: 'Walt Disney Co.', sector: 'Comunicaciones', type: 'stock', fallbackCapB: 195 },
      { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumo Discrecional', type: 'stock', fallbackCapB: 2100 },
      { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Consumo Discrecional', type: 'stock', fallbackCapB: 1050 },
      { symbol: 'HD', name: 'Home Depot', sector: 'Consumo Discrecional', type: 'stock', fallbackCapB: 400 },
      { symbol: 'MCD', name: "McDonald's Corp.", sector: 'Consumo Discrecional', type: 'stock', fallbackCapB: 215 },
      { symbol: 'WMT', name: 'Walmart Inc.', sector: 'Consumo Básico', type: 'stock', fallbackCapB: 690 },
      { symbol: 'COST', name: 'Costco Wholesale', sector: 'Consumo Básico', type: 'stock', fallbackCapB: 410 },
      { symbol: 'PG', name: 'Procter & Gamble', sector: 'Consumo Básico', type: 'stock', fallbackCapB: 395 },
      { symbol: 'KO', name: 'Coca-Cola Co.', sector: 'Consumo Básico', type: 'stock', fallbackCapB: 280 },
      { symbol: 'BRK-B', name: 'Berkshire Hathaway', sector: 'Finanzas', type: 'stock', fallbackCapB: 990 },
      { symbol: 'JPM', name: 'JPMorgan Chase', sector: 'Finanzas', type: 'stock', fallbackCapB: 660 },
      { symbol: 'V', name: 'Visa Inc.', sector: 'Finanzas', type: 'stock', fallbackCapB: 580 },
      { symbol: 'MA', name: 'Mastercard Inc.', sector: 'Finanzas', type: 'stock', fallbackCapB: 480 },
      { symbol: 'GS', name: 'Goldman Sachs', sector: 'Finanzas', type: 'stock', fallbackCapB: 185 },
      { symbol: 'LLY', name: 'Eli Lilly & Co.', sector: 'Salud', type: 'stock', fallbackCapB: 780 },
      { symbol: 'UNH', name: 'UnitedHealth Group', sector: 'Salud', type: 'stock', fallbackCapB: 540 },
      { symbol: 'JNJ', name: 'Johnson & Johnson', sector: 'Salud', type: 'stock', fallbackCapB: 380 },
      { symbol: 'MRK', name: 'Merck & Co.', sector: 'Salud', type: 'stock', fallbackCapB: 260 },
      { symbol: 'XOM', name: 'Exxon Mobil', sector: 'Energía', type: 'stock', fallbackCapB: 520 },
      { symbol: 'CVX', name: 'Chevron Corp.', sector: 'Energía', type: 'stock', fallbackCapB: 290 },
      { symbol: 'CAT', name: 'Caterpillar Inc.', sector: 'Industria', type: 'stock', fallbackCapB: 190 },
      { symbol: 'GE', name: 'GE Aerospace', sector: 'Industria', type: 'stock', fallbackCapB: 195 },
    ],
  },
  {
    key: 'nasdaq100',
    label: 'Nasdaq 100',
    description: 'Gigantes tecnológicos, semiconductores, software e IA',
    items: [
      { symbol: 'NVDA', name: 'NVIDIA Corp.', sector: 'Semiconductores', type: 'stock', fallbackCapB: 3350 },
      { symbol: 'AVGO', name: 'Broadcom Inc.', sector: 'Semiconductores', type: 'stock', fallbackCapB: 820 },
      { symbol: 'AMD', name: 'AMD', sector: 'Semiconductores', type: 'stock', fallbackCapB: 240 },
      { symbol: 'ASML', name: 'ASML Holding', sector: 'Semiconductores', type: 'stock', fallbackCapB: 280 },
      { symbol: 'QCOM', name: 'Qualcomm', sector: 'Semiconductores', type: 'stock', fallbackCapB: 185 },
      { symbol: 'INTC', name: 'Intel Corp.', sector: 'Semiconductores', type: 'stock', fallbackCapB: 105 },
      { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Hardware & Consumo', type: 'stock', fallbackCapB: 3400 },
      { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Comercio & Cloud', type: 'stock', fallbackCapB: 2100 },
      { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Movilidad & Energía', type: 'stock', fallbackCapB: 1050 },
      { symbol: 'COST', name: 'Costco Wholesale', sector: 'Comercio & Cloud', type: 'stock', fallbackCapB: 410 },
      { symbol: 'MSFT', name: 'Microsoft Corp.', sector: 'Software & IA', type: 'stock', fallbackCapB: 3150 },
      { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Software & IA', type: 'stock', fallbackCapB: 2150 },
      { symbol: 'META', name: 'Meta Platforms', sector: 'Software & IA', type: 'stock', fallbackCapB: 1480 },
      { symbol: 'PLTR', name: 'Palantir Technologies', sector: 'Software & IA', type: 'stock', fallbackCapB: 140 },
      { symbol: 'ADBE', name: 'Adobe Inc.', sector: 'Software & IA', type: 'stock', fallbackCapB: 225 },
      { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Media Digital', type: 'stock', fallbackCapB: 340 },
      { symbol: 'MELI', name: 'MercadoLibre', sector: 'Comercio & Cloud', type: 'stock', fallbackCapB: 105 },
      { symbol: 'ISRG', name: 'Intuitive Surgical', sector: 'Salud & Biotech', type: 'stock', fallbackCapB: 185 },
      { symbol: 'AMGN', name: 'Amgen Inc.', sector: 'Salud & Biotech', type: 'stock', fallbackCapB: 165 },
    ],
  },
  {
    key: 'argentina',
    label: 'Argentina (ADRs & Merval)',
    description: 'ADRs argentinos en NYSE/NASDAQ y referencia del S&P Merval',
    items: [
      { symbol: 'MELI', name: 'MercadoLibre', sector: 'E-Commerce & Fintech', type: 'stock', fallbackCapB: 105 },
      { symbol: 'GLOB', name: 'Globant S.A.', sector: 'E-Commerce & Fintech', type: 'stock', fallbackCapB: 9.5 },
      { symbol: 'DESP', name: 'Despegar.com', sector: 'E-Commerce & Fintech', type: 'stock', fallbackCapB: 1.4 },
      { symbol: 'YPF', name: 'YPF S.A.', sector: 'Energía & Vaca Muerta', type: 'stock', fallbackCapB: 14.5 },
      { symbol: 'VIST', name: 'Vista Energy', sector: 'Energía & Vaca Muerta', type: 'stock', fallbackCapB: 5.2 },
      { symbol: 'PAM', name: 'Pampa Energía', sector: 'Energía & Vaca Muerta', type: 'stock', fallbackCapB: 4.5 },
      { symbol: 'TGS', name: 'Transp. Gas del Sur', sector: 'Energía & Vaca Muerta', type: 'stock', fallbackCapB: 3.8 },
      { symbol: 'CEPU', name: 'Central Puerto', sector: 'Servicios Públicos', type: 'stock', fallbackCapB: 1.9 },
      { symbol: 'EDN', name: 'Edenor', sector: 'Servicios Públicos', type: 'stock', fallbackCapB: 1.5 },
      { symbol: 'GGAL', name: 'Grupo Fin. Galicia', sector: 'Bancos & Finanzas', type: 'stock', fallbackCapB: 8.2 },
      { symbol: 'BMA', name: 'Banco Macro', sector: 'Bancos & Finanzas', type: 'stock', fallbackCapB: 5.4 },
      { symbol: 'BBAR', name: 'BBVA Argentina', sector: 'Bancos & Finanzas', type: 'stock', fallbackCapB: 3.4 },
      { symbol: 'SUPV', name: 'Grupo Supervielle', sector: 'Bancos & Finanzas', type: 'stock', fallbackCapB: 1.3 },
      { symbol: 'LOMA', name: 'Loma Negra', sector: 'Industria & Agro', type: 'stock', fallbackCapB: 1.3 },
      { symbol: 'CRESY', name: 'Cresud', sector: 'Industria & Agro', type: 'stock', fallbackCapB: 0.8 },
      { symbol: 'IRS', name: 'IRSA', sector: 'Industria & Agro', type: 'stock', fallbackCapB: 1.1 },
      { symbol: 'TEO', name: 'Telecom Argentina', sector: 'Telecomunicaciones', type: 'stock', fallbackCapB: 4.6 },
    ],
  },
  {
    key: 'cripto',
    label: 'Cripto',
    description: 'Ecosistema de activos digitales por segmento de red',
    items: [
      { symbol: 'BTC-USD', name: 'Bitcoin', sector: 'Reserva & Capa 1', type: 'crypto', fallbackCapB: 1850 },
      { symbol: 'ETH-USD', name: 'Ethereum', sector: 'Reserva & Capa 1', type: 'crypto', fallbackCapB: 390 },
      { symbol: 'SOL-USD', name: 'Solana', sector: 'Reserva & Capa 1', type: 'crypto', fallbackCapB: 110 },
      { symbol: 'BNB-USD', name: 'BNB Chain', sector: 'Reserva & Capa 1', type: 'crypto', fallbackCapB: 92 },
      { symbol: 'ADA-USD', name: 'Cardano', sector: 'Reserva & Capa 1', type: 'crypto', fallbackCapB: 32 },
      { symbol: 'AVAX-USD', name: 'Avalanche', sector: 'Reserva & Capa 1', type: 'crypto', fallbackCapB: 18 },
      { symbol: 'SUI20947-USD', name: 'Sui Network', sector: 'Reserva & Capa 1', type: 'crypto', fallbackCapB: 10 },
      { symbol: 'XRP-USD', name: 'XRP Ledger', sector: 'Pagos & Infraestructura', type: 'crypto', fallbackCapB: 85 },
      { symbol: 'LINK-USD', name: 'Chainlink', sector: 'Pagos & Infraestructura', type: 'crypto', fallbackCapB: 12 },
      { symbol: 'DOT-USD', name: 'Polkadot', sector: 'Pagos & Infraestructura', type: 'crypto', fallbackCapB: 9 },
      { symbol: 'NEAR-USD', name: 'NEAR Protocol', sector: 'IA & DeFi', type: 'crypto', fallbackCapB: 8 },
      { symbol: 'UNI7083-USD', name: 'Uniswap', sector: 'IA & DeFi', type: 'crypto', fallbackCapB: 7 },
      { symbol: 'AAVE-USD', name: 'Aave', sector: 'IA & DeFi', type: 'crypto', fallbackCapB: 3.5 },
      { symbol: 'DOGE-USD', name: 'Dogecoin', sector: 'Memecoins', type: 'crypto', fallbackCapB: 52 },
      { symbol: 'SHIB-USD', name: 'Shiba Inu', sector: 'Memecoins', type: 'crypto', fallbackCapB: 15 },
      { symbol: 'PEPE24478-USD', name: 'Pepe', sector: 'Memecoins', type: 'crypto', fallbackCapB: 8 },
    ],
  },
  {
    key: 'etfs',
    label: 'ETFs',
    description: 'Fondos cotizados de índices, sectores, bonos y países',
    items: [
      { symbol: 'SPY', name: 'SPDR S&P 500', sector: 'Índices USA', type: 'stock', fallbackCapB: 610 },
      { symbol: 'QQQ', name: 'Invesco Nasdaq 100', sector: 'Índices USA', type: 'stock', fallbackCapB: 310 },
      { symbol: 'DIA', name: 'SPDR Dow Jones', sector: 'Índices USA', type: 'stock', fallbackCapB: 38 },
      { symbol: 'IWM', name: 'iShares Russell 2000', sector: 'Índices USA', type: 'stock', fallbackCapB: 74 },
      { symbol: 'XLK', name: 'Tech Select Sector', sector: 'Sectores Wall St', type: 'stock', fallbackCapB: 72 },
      { symbol: 'XLF', name: 'Financial Select', sector: 'Sectores Wall St', type: 'stock', fallbackCapB: 48 },
      { symbol: 'XLE', name: 'Energy Select', sector: 'Sectores Wall St', type: 'stock', fallbackCapB: 38 },
      { symbol: 'XLV', name: 'Health Care Select', sector: 'Sectores Wall St', type: 'stock', fallbackCapB: 41 },
      { symbol: 'TLT', name: 'iShares 20+ Year Treasury', sector: 'Bonos & Tasas', type: 'stock', fallbackCapB: 62 },
      { symbol: 'SHY', name: 'iShares 1-3 Year Treasury', sector: 'Bonos & Tasas', type: 'stock', fallbackCapB: 25 },
      { symbol: 'GLD', name: 'SPDR Gold Shares', sector: 'Materias Primas', type: 'stock', fallbackCapB: 75 },
      { symbol: 'SLV', name: 'iShares Silver Trust', sector: 'Materias Primas', type: 'stock', fallbackCapB: 15 },
      { symbol: 'EWZ', name: 'iShares MSCI Brasil', sector: 'Internacional & Latam', type: 'stock', fallbackCapB: 5.4 },
      { symbol: 'ARGT', name: 'Global X MSCI Argentina', sector: 'Internacional & Latam', type: 'stock', fallbackCapB: 0.9 },
      { symbol: 'FXI', name: 'iShares China Large-Cap', sector: 'Internacional & Latam', type: 'stock', fallbackCapB: 8.5 },
      { symbol: 'EEM', name: 'iShares Emerging Markets', sector: 'Internacional & Latam', type: 'stock', fallbackCapB: 19 },
    ],
  },
  {
    key: 'commodities',
    label: 'Commodities',
    description: 'Futuros globales de metales, energía y granos',
    items: [
      { symbol: 'GC=F', name: 'Oro (Gold)', sector: 'Metales Preciosos', type: 'stock', fallbackCapB: 100 },
      { symbol: 'SI=F', name: 'Plata (Silver)', sector: 'Metales Preciosos', type: 'stock', fallbackCapB: 45 },
      { symbol: 'PL=F', name: 'Platino', sector: 'Metales Preciosos', type: 'stock', fallbackCapB: 20 },
      { symbol: 'CL=F', name: 'Petróleo WTI', sector: 'Energía', type: 'stock', fallbackCapB: 95 },
      { symbol: 'BZ=F', name: 'Petróleo Brent', sector: 'Energía', type: 'stock', fallbackCapB: 90 },
      { symbol: 'NG=F', name: 'Gas Natural', sector: 'Energía', type: 'stock', fallbackCapB: 45 },
      { symbol: 'HG=F', name: 'Cobre (Copper)', sector: 'Metales Industriales', type: 'stock', fallbackCapB: 55 },
      { symbol: 'ZS=F', name: 'Soja (Chicago)', sector: 'Agrícolas', type: 'stock', fallbackCapB: 50 },
      { symbol: 'ZW=F', name: 'Trigo (Wheat)', sector: 'Agrícolas', type: 'stock', fallbackCapB: 32 },
      { symbol: 'ZC=F', name: 'Maíz (Corn)', sector: 'Agrícolas', type: 'stock', fallbackCapB: 38 },
    ],
  },
];
