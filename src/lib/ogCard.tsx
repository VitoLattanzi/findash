import { ImageResponse } from 'next/og';

export const OG_ALT = 'FinDash — Terminal Financiera en Tiempo Real';
export const OG_SIZE = {
  width: 1200,
  height: 630,
};

const MARKET_PILLS = [
  { label: 'S&P 500', accent: '#4fc7bd' },
  { label: 'BTC / ETH', accent: '#d8ad3f' },
  { label: 'Dólar MEP / CCL', accent: '#4fc7bd' },
  { label: 'Diario Financiero', accent: '#d8ad3f' },
];

export function renderFinDashOgImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#0b0f14',
          backgroundImage:
            'radial-gradient(circle at 14% 16%, rgba(216, 173, 63, 0.16), transparent 44%), radial-gradient(circle at 86% 84%, rgba(79, 199, 189, 0.16), transparent 48%), linear-gradient(135deg, #0b0f14 0%, #101620 55%, #0c1118 100%)',
          padding: '54px 62px',
          color: '#e9e7df',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          position: 'relative',
          border: '1px solid #262d3b',
        }}
      >
        {/* Cabecera superior */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 18px',
              borderRadius: '999px',
              backgroundColor: 'rgba(22, 27, 37, 0.92)',
              border: '1px solid #2a3444',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '999px',
                backgroundColor: '#4fc7bd',
              }}
            />
            <span
              style={{
                fontSize: '15px',
                fontWeight: 700,
                letterSpacing: '0.16em',
                color: '#4fc7bd',
              }}
            >
              TERMINAL FINANCIERA EN VIVO
            </span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '10px 18px',
              borderRadius: '10px',
              backgroundColor: 'rgba(22, 27, 37, 0.85)',
              border: '1px solid rgba(216, 173, 63, 0.35)',
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24">
              <polygon points="12,2 22,12 12,22 2,12" fill="#d8ad3f" />
            </svg>
            <span
              style={{
                fontSize: '16px',
                fontWeight: 700,
                color: '#d8ad3f',
                letterSpacing: '0.08em',
              }}
            >
              FINDASH v1.9
            </span>
          </div>
        </div>

        {/* Cuerpo principal */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '40px',
            width: '100%',
          }}
        >
          {/* Columna izquierda: Identidad */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
              maxWidth: '640px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '16px',
              }}
            >
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '12px',
                  backgroundColor: 'rgba(216, 173, 63, 0.14)',
                  border: '1.5px solid rgba(216, 173, 63, 0.55)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="26" height="26" viewBox="0 0 24 24">
                  <polygon points="12,2 22,12 12,22 2,12" fill="#d8ad3f" />
                </svg>
              </div>
              <span
                style={{
                  fontSize: '74px',
                  fontWeight: 800,
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                  color: '#f5f3ec',
                }}
              >
                FinDash
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                fontSize: '26px',
                lineHeight: 1.38,
                color: '#b4bfd0',
                fontWeight: 500,
              }}
            >
              Wall Street · Argentina &amp; CEDEARs · Cripto · Diario Financiero · Mi Cartera
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                flexWrap: 'wrap',
                marginTop: '6px',
              }}
            >
              {MARKET_PILLS.map((pill) => (
                <div
                  key={pill.label}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '9px 15px',
                    borderRadius: '8px',
                    backgroundColor: '#141a24',
                    border: '1px solid #262f3f',
                    fontSize: '16px',
                    fontWeight: 600,
                    color: '#e9e7df',
                  }}
                >
                  <div
                    style={{
                      width: '7px',
                      height: '7px',
                      borderRadius: '999px',
                      backgroundColor: pill.accent,
                    }}
                  />
                  <span>{pill.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Columna derecha: Tarjeta Sparkline Terminal */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              width: '410px',
              height: '280px',
              borderRadius: '16px',
              backgroundColor: 'rgba(18, 23, 32, 0.96)',
              border: '1px solid #293344',
              padding: '22px 24px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontSize: '13px', color: '#8d99ae', letterSpacing: '0.1em' }}>
                  MERCADO GLOBAL &amp; BYMA
                </span>
                <span style={{ fontSize: '24px', fontWeight: 700, color: '#e9e7df' }}>
                  +2.48% SESIÓN
                </span>
              </div>
              <span
                style={{
                  fontSize: '14px',
                  fontWeight: 700,
                  color: '#4fc7bd',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  backgroundColor: 'rgba(79, 199, 189, 0.14)',
                  border: '1px solid rgba(79, 199, 189, 0.35)',
                }}
              >
                LIVE 24/7
              </span>
            </div>

            <svg width="360" height="125" viewBox="0 0 360 125">
              <defs>
                <linearGradient id="ogTealArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4fc7bd" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#4fc7bd" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <line x1="0" y1="30" x2="360" y2="30" stroke="#222a38" strokeWidth="1" />
              <line x1="0" y1="65" x2="360" y2="65" stroke="#222a38" strokeWidth="1" />
              <line x1="0" y1="100" x2="360" y2="100" stroke="#222a38" strokeWidth="1" />
              <path
                d="M 4 98 L 42 89 L 76 93 L 114 72 L 152 77 L 190 52 L 228 58 L 266 35 L 308 26 L 354 12 L 354 122 L 4 122 Z"
                fill="url(#ogTealArea)"
              />
              <path
                d="M 4 98 L 42 89 L 76 93 L 114 72 L 152 77 L 190 52 L 228 58 L 266 35 L 308 26 L 354 12"
                fill="none"
                stroke="#4fc7bd"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 4 108 L 58 102 L 106 105 L 156 88 L 204 82 L 254 68 L 306 54 L 354 44"
                fill="none"
                stroke="#d8ad3f"
                strokeWidth="2"
                strokeDasharray="6 5"
                strokeLinecap="round"
              />
              <circle cx="354" cy="12" r="5" fill="#4fc7bd" />
            </svg>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                borderTop: '1px solid #242d3d',
                paddingTop: '12px',
                fontSize: '13px',
                color: '#9ba6b8',
              }}
            >
              <span>Heatmaps · Balances · Riesgo País</span>
              <span style={{ color: '#d8ad3f', fontWeight: 700 }}>findash-ecru-one.vercel.app</span>
            </div>
          </div>
        </div>

        {/* Pie */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            borderTop: '1px solid #222a38',
            paddingTop: '18px',
            fontSize: '16px',
            color: '#8f9aad',
          }}
        >
          <span>Monitoreo multi-mercado en tiempo real sin ruido</span>
          <span style={{ color: '#d8ad3f', fontWeight: 600 }}>
            NYSE · NASDAQ · BYMA · BINANCE
          </span>
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
    }
  );
}
