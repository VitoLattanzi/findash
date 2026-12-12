import type { Layout, LayoutItem, ResponsiveLayouts } from 'react-grid-layout';
import type { ModularBreakpoint, ModularLayoutItem } from '@/components/common/ModularGrid';
import { createClient } from '@/lib/supabase/client';

export interface GridPreset {
  id: string;
  name: string;
  description?: string;
  isSystem?: boolean;
  layout: ModularLayoutItem[];
}

export const DASHBOARD_SYSTEM_PRESETS: GridPreset[] = [
  {
    id: 'general',
    name: 'General FinDash',
    description: 'Distribución equilibrada estándar',
    isSystem: true,
    layout: [
      { i: 'pinned-assets', x: 0, y: 0, w: 4, h: 11, minW: 3, minH: 6 },
      { i: 'heatmap', x: 4, y: 0, w: 4, h: 11, minW: 4, minH: 7 },
      { i: 'arg-indicators', x: 8, y: 0, w: 4, h: 11, minW: 3, minH: 6 },
      { i: 'fear-greed', x: 0, y: 11, w: 4, h: 8, minW: 3, minH: 5 },
      { i: 'news', x: 4, y: 11, w: 4, h: 8, minW: 3, minH: 6 },
      { i: 'add-catalog', x: 8, y: 11, w: 4, h: 8, minW: 3, minH: 6 },
      { i: 'portfolio-summary', x: 0, y: 19, w: 4, h: 7, minW: 3, minH: 5 },
    ],
  },
  {
    id: 'inversor-argentino',
    name: 'Inversor Argentino',
    description: 'Prioriza dólar MEP/CCL/Riesgo País y seguimiento local',
    isSystem: true,
    layout: [
      { i: 'arg-indicators', x: 0, y: 0, w: 5, h: 10, minW: 3, minH: 6 },
      { i: 'pinned-assets', x: 5, y: 0, w: 7, h: 10, minW: 3, minH: 6 },
      { i: 'news', x: 0, y: 10, w: 4, h: 9, minW: 3, minH: 6 },
      { i: 'heatmap', x: 4, y: 10, w: 4, h: 9, minW: 4, minH: 7 },
      { i: 'add-catalog', x: 8, y: 10, w: 4, h: 9, minW: 3, minH: 6 },
      { i: 'fear-greed', x: 0, y: 19, w: 4, h: 7, minW: 3, minH: 5 },
    ],
  },
  {
    id: 'trader-cripto',
    name: 'Trader Cripto',
    description: 'Foco en mapa de volatilidad, sentimiento y mercado 24/7',
    isSystem: true,
    layout: [
      { i: 'heatmap', x: 0, y: 0, w: 7, h: 11, minW: 4, minH: 7 },
      { i: 'fear-greed', x: 7, y: 0, w: 5, h: 5, minW: 3, minH: 5 },
      { i: 'pinned-assets', x: 7, y: 5, w: 5, h: 9, minW: 3, minH: 6 },
      { i: 'news', x: 0, y: 11, w: 4, h: 8, minW: 3, minH: 6 },
      { i: 'arg-indicators', x: 4, y: 11, w: 3, h: 8, minW: 3, minH: 6 },
      { i: 'add-catalog', x: 7, y: 14, w: 5, h: 7, minW: 3, minH: 6 },
    ],
  },
  {
    id: 'macro-koyfin',
    name: 'Macro Koyfin',
    description: 'Alta densidad institucional: macro, tasas, índices y cartera',
    isSystem: true,
    layout: [
      { i: 'macro-pulse', x: 0, y: 0, w: 4, h: 11, minW: 3, minH: 7 },
      { i: 'pinned-assets', x: 4, y: 0, w: 4, h: 11, minW: 3, minH: 6 },
      { i: 'arg-indicators', x: 8, y: 0, w: 4, h: 11, minW: 3, minH: 6 },
      { i: 'portfolio-summary', x: 0, y: 11, w: 4, h: 8, minW: 3, minH: 5 },
      { i: 'quartr-calendar', x: 4, y: 11, w: 4, h: 10, minW: 4, minH: 7 },
      { i: 'heatmap', x: 8, y: 11, w: 4, h: 10, minW: 4, minH: 7 },
      { i: 'calendar-widget', x: 0, y: 21, w: 4, h: 10, minW: 3, minH: 6 },
    ],
  },
  {
    id: 'minimalista',
    name: 'Minimalista',
    description: 'Panel limpio con foco en watchlist e indicadores clave',
    isSystem: true,
    layout: [
      { i: 'pinned-assets', x: 0, y: 0, w: 8, h: 11, minW: 3, minH: 6 },
      { i: 'arg-indicators', x: 8, y: 0, w: 4, h: 11, minW: 3, minH: 6 },
      { i: 'heatmap', x: 0, y: 11, w: 6, h: 9, minW: 4, minH: 7 },
      { i: 'news', x: 6, y: 11, w: 6, h: 9, minW: 3, minH: 6 },
      { i: 'fear-greed', x: 0, y: 20, w: 4, h: 6, minW: 3, minH: 5 },
      { i: 'add-catalog', x: 4, y: 20, w: 8, h: 6, minW: 3, minH: 6 },
    ],
  },
];

const CUSTOM_PRESETS_KEY = (viewName: string) => `findash:custom_presets:${viewName}:v1`;

export interface SavedCustomPreset {
  id: string;
  name: string;
  layouts: Partial<Record<ModularBreakpoint, Layout>>;
}

export function loadLocalCustomPresets(viewName: string): SavedCustomPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_PRESETS_KEY(viewName));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalCustomPreset(viewName: string, preset: SavedCustomPreset): SavedCustomPreset[] {
  const existing = loadLocalCustomPresets(viewName).filter((p) => p.id !== preset.id && p.name !== preset.name);
  const next = [...existing, preset];
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CUSTOM_PRESETS_KEY(viewName), JSON.stringify(next));
    } catch {
      // ignore
    }
  }
  return next;
}

export async function loadUserLayoutsFromSupabase(
  userId: string,
  viewName: string
): Promise<{
  activeLayouts: Partial<Record<ModularBreakpoint, LayoutItem[]>> | null;
  customPresets: SavedCustomPreset[];
}> {
  const supabase = createClient();
  if (!supabase) return { activeLayouts: null, customPresets: [] };

  try {
    const { data, error } = await supabase
      .from('user_layouts')
      .select('preset_name, is_active, layout_json')
      .eq('user_id', userId)
      .eq('view_name', viewName);

    if (error || !data) return { activeLayouts: null, customPresets: [] };

    let activeLayouts: Partial<Record<ModularBreakpoint, LayoutItem[]>> | null = null;
    const customPresets: SavedCustomPreset[] = [];

    for (const row of data) {
      const json = row.layout_json as Partial<Record<ModularBreakpoint, LayoutItem[]>> | null;
      if (!json || typeof json !== 'object') continue;
      if (row.preset_name === 'default' || row.is_active) {
        activeLayouts = json;
      }
      if (row.preset_name !== 'default') {
        customPresets.push({
          id: `custom:${row.preset_name}`,
          name: row.preset_name,
          layouts: json,
        });
      }
    }

    return { activeLayouts, customPresets };
  } catch {
    return { activeLayouts: null, customPresets: [] };
  }
}

export async function upsertUserLayoutToSupabase(
  userId: string,
  viewName: string,
  presetName: string,
  layouts: ResponsiveLayouts<ModularBreakpoint>,
  isActive = true
): Promise<void> {
  const supabase = createClient();
  if (!supabase) return;
  try {
    await supabase.from('user_layouts').upsert(
      {
        user_id: userId,
        view_name: viewName,
        preset_name: presetName,
        is_active: isActive,
        layout_json: layouts,
      },
      { onConflict: 'user_id,view_name,preset_name' }
    );
  } catch {
    // ignore remote errors silently
  }
}
