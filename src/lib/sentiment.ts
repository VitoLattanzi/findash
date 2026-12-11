export type Sentiment = 'pos' | 'neg' | 'neu';
export type FinancialSentiment = 'positivo' | 'negativo' | 'neutral';

interface CompoundRule {
  pattern: RegExp;
  delta: number;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s%$-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Reglas compuestas con prioridad (inversión semántica macro y negaciones)
const COMPOUND_RULES: CompoundRule[] = [
  // Contexto macro negativo donde BAJAR es POSITIVO (inflación, riesgo país, déficit, desempleo, brecha, pobreza)
  {
    pattern:
      /\b(?:baja|bajo|cae|cayo|desacelera|desacelero|cede|cedio|perfora|desciende|descendio|frena|freno|recorta|reduce|alivio|cools|cooling|eases|easing|slows|falls|drops|declines)\b[^.]{0,45}\b(?:inflacion|riesgo pais|deficit|desempleo|pobreza|brecha|inflation|unemployment)\b/,
    delta: 2,
  },
  {
    pattern:
      /\b(?:inflacion|riesgo pais|deficit|desempleo|pobreza|brecha|inflation|unemployment)\b[^.]{0,45}\b(?:baja|bajo|cae|cayo|desacelera|desacelero|cede|cedio|perfora|desciende|descendio|frena|retrocede|minimo|cools|eases|slows|falls|drops|declines)\b/,
    delta: 2,
  },
  // Contexto macro negativo donde SUBIR es NEGATIVO
  {
    pattern:
      /\b(?:sube|subio|salta|salto|trepa|trepo|dispara|disparo|acelera|acelero|escala|escalo|eleva|elevo|repunta|recrudece|jumps|surges|spikes|accelerates|soars|rises|jumps to)\b[^.]{0,45}\b(?:inflacion|riesgo pais|deficit|desempleo|pobreza|brecha|dolar blue|dolar paralelo|inflation|unemployment)\b/,
    delta: -2,
  },
  {
    pattern:
      /\b(?:inflacion|riesgo pais|deficit|desempleo|pobreza|brecha|dolar blue|inflation|unemployment)\b[^.]{0,45}\b(?:sube|subio|salta|salto|trepa|trepo|dispara|disparo|acelera|escala|eleva|record|maximo|jumps|surges|spikes|accelerates|soars|rises)\b/,
    delta: -2,
  },
  // Frases de reversión / estabilización positivas
  {
    pattern: /\b(?:frena|freno|detiene|corta)\s+la\s+caida\b/,
    delta: 2,
  },
  {
    pattern: /\b(?:salida|fin|levantamiento|levanta)\s+del\s+cepo\b/,
    delta: 2,
  },
  {
    pattern: /\b(?:superavit\s+(?:fiscal|financiero|comercial|gemelo)|acumula\s+reservas|compra\s+(?:de\s+)?reservas|licitacion\s+exitosa)\b/,
    delta: 2,
  },
  // Amenazas, rechazos o colapsos explícitos que invalidan palabras positivas cercanas ("amenaza la recuperación", "rechace acuerdo")
  {
    pattern:
      /\b(?:amenaza|amenazan|amenazo|rechace|rechaza|rechazo|bloquea|boicotea|fracasa|fracaso|sin\s+acuerdo)\b[^.]{0,50}\b(?:recuperacion|crecimiento|acuerdo|economia|mercados?|capacidad|estabilidad|inversion|reforma)\b/,
    delta: -2,
  },
  {
    pattern: /\b(?:inestabilidad\s+economica|dispara\s+el\s+dolar|fuga\s+de\s+capitales|corrida\s+cambiaria|riesgo\s+de\s+default|guerra\s+comercial)\b/,
    delta: -2,
  },
];

const STRONG_POSITIVE_PATTERNS: RegExp[] = [
  // Español financiero
  /\bcrecimiento\b/,
  /\bcrece(?:n)?\b/,
  /\bsuperavit\b/,
  /\bmejora(?:n)?\b/,
  /\brecuperacion\b/,
  /\bse\s+recupera(?:n)?\b/,
  /\brepunta(?:n)?\b/,
  /\brebota(?:n)?\b/,
  /\balcista(?:s)?\b/,
  /\ben\s+verde\b/,
  /\bsube\s+la\s+bolsa\b/,
  /\bsupera\s+(?:estimaciones|expectativas|previsiones|consenso)\b/,
  /\bbate\s+record\b/,
  /\brecord\s+de\s+(?:ganancias|ingresos|exportaciones|produccion)\b/,
  /\bmaximo\s+historico\b/,
  /\bsolidos\s+resultados\b/,
  /\bfuerte\s+demanda\b/,
  /\brecorte\s+de\s+tasas\b/,
  /\breduccion\s+de\s+tasas\b/,
  /\bgrado\s+de\s+inversion\b/,
  /\bacuerdo\s+con\s+el\s+fmi\b/,
  /\bdesregulacion\b/,
  /\baprobacion\b/,
  /\bestabilidad\b/,
  /\bconfianza\b/,
  /\bganancias\s+record\b/,
  /\bimpulsa(?:n)?\b/,
  /\bsube(?:n|io)?\b/,
  /\bgana(?:n|o)?\b/,
  // Inglés financiero
  /\bbeats?\s+(?:estimates|expectations|consensus)\b/,
  /\btops?\s+(?:estimates|expectations)\b/,
  /\brate\s+cuts?\b/,
  /\brallies\b/,
  /\brally\b/,
  /\bsurges?\b/,
  /\bsoars?\b/,
  /\bjumps?\b/,
  /\brebounds?\b/,
  /\bbullish\b/,
  /\bupgraded?\b/,
  /\brecord\s+(?:revenue|profit|profits|earnings|high)\b/,
  /\bstrong\s+demand\b/,
  /\bsoft\s+landing\b/,
  /\beasing\s+inflation\b/,
  /\bbreakout\b/,
  /\bath\b/,
];

const STRONG_NEGATIVE_PATTERNS: RegExp[] = [
  // Español financiero y macro
  /\brecesion\b/,
  /\bdefault\b/,
  /\bdevaluacion\b/,
  /\bdeficit\b/,
  /\bdesempleo\b/,
  /\bpobreza\b/,
  /\bcepo\b/,
  /\bcrisis\b/,
  /\bquiebra(?:s)?\b/,
  /\bcolapso\b/,
  /\bdesplom[ae]\b/,
  /\bderrumb[ae]\b/,
  /\bse\s+hunde(?:n)?\b/,
  /\bhunde\b/,
  /\bbajista(?:s)?\b/,
  /\ben\s+rojo\b/,
  /\bretrocede(?:n)?\b/,
  /\bcaida(?:s)?\b/,
  /\bcae(?:n|yo)?\b/,
  /\bdespidos\b/,
  /\bcontraccion\b/,
  /\bestafa(?:s)?\b/,
  /\bfraude\b/,
  /\bcorrupcion\b/,
  /\bsancion(?:es)?\b/,
  /\bmulta(?:s)?\b/,
  /\bhuelga(?:s)?\b/,
  /\bprotesta(?:s)?\b/,
  /\bguerra\b/,
  /\bamenaza(?:n|o)?\b/,
  /\binestabilidad\b/,
  /\brechace\b/,
  /\brechaza(?:n|o)?\b/,
  /\btemor(?:es)?\b/,
  /\bincertidumbre\b/,
  /\bliquidacion(?:es)?\b/,
  /\brecorta\s+proyecciones\b/,
  /\bno\s+alcanza\s+estimaciones\b/,
  /\bdebajo\s+de\s+lo\s+esperado\b/,
  /\bsuba\s+de\s+impuestos\b/,
  /\bperdida(?:s)?\b/,
  /\btension(?:es)?\b/,
  /\bimpago\b/,
  /\bcierre\s+de\s+empresas\b/,
  // Inglés financiero
  /\bplunges?\b/,
  /\bsell[\s-]?off\b/,
  /\bmisses?\s+(?:estimates|expectations|consensus)\b/,
  /\bmissed\s+(?:estimates|expectations)\b/,
  /\blayoffs?\b/,
  /\bdowngraded?\b/,
  /\bslumps?\b/,
  /\btumbles?\b/,
  /\bcrashes?\b/,
  /\bwarns?\b/,
  /\bwarning\b/,
  /\brecession\b/,
  /\bbankruptcy\b/,
  /\bfraud\b/,
  /\blawsuit\b/,
  /\bbearish\b/,
  /\brate\s+hikes?\b/,
  /\bstagflation\b/,
  /\btariffs?\b/,
];

// Contextos que neutralizan falsos positivos aislados ("sube la inflación", "amenaza la recuperación", "rechace acuerdo")
const NEGATE_POS_CONTEXT = [
  /\b(?:amenaza|inestabilidad|rechac[ea]|bloquea|fracasa|sin\s+acuerdo|temor|crisis|warns?|threatens?|rejects?)\b/,
  /\b(?:inflacion|riesgo pais|desempleo|deficit|pobreza|brecha|dolar blue)\b/,
];

export function scoreText(text: string): number {
  const norm = normalizeText(text);
  if (!norm) return 0;

  let score = 0;

  for (const rule of COMPOUND_RULES) {
    if (rule.pattern.test(norm)) {
      score += rule.delta;
    }
  }

  const suppressBarePositive = NEGATE_POS_CONTEXT.some((re) => re.test(norm));

  if (!suppressBarePositive) {
    for (const re of STRONG_POSITIVE_PATTERNS) {
      if (re.test(norm)) score += 1;
    }
  }

  for (const re of STRONG_NEGATIVE_PATTERNS) {
    if (re.test(norm)) score -= 1;
  }

  return score;
}

export function classify(text: string): Sentiment {
  const s = scoreText(text);
  if (s > 0) return 'pos';
  if (s < 0) return 'neg';
  return 'neu';
}

export function classifyFinancialSentiment(title: string): FinancialSentiment {
  const s = classify(title);
  if (s === 'pos') return 'positivo';
  if (s === 'neg') return 'negativo';
  return 'neutral';
}
