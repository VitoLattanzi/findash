'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Responsive, WidthProvider } from 'react-grid-layout/legacy';
import type { EventCallback, Layout, LayoutItem, ResponsiveLayouts } from 'react-grid-layout';
import { Lock, Unlock, RotateCcw, Save, Check, LayoutTemplate } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  GridPreset,
  SavedCustomPreset,
  loadLocalCustomPresets,
  loadUserLayoutsFromSupabase,
  saveLocalCustomPreset,
  upsertUserLayoutToSupabase,
} from '@/lib/layoutPresets';

const ResponsiveGridLayout = WidthProvider(Responsive);

export type ModularBreakpoint = 'lg' | 'md' | 'sm' | 'xs' | 'xxs';

export const MODULAR_BREAKPOINTS: Record<ModularBreakpoint, number> = {
  lg: 1200,
  md: 996,
  sm: 768,
  xs: 480,
  xxs: 0,
};

export const MODULAR_COLS: Record<ModularBreakpoint, number> = {
  lg: 12,
  md: 12,
  sm: 6,
  xs: 4,
  xxs: 2,
};

export type ModularLayoutItem = Pick<
  LayoutItem,
  'i' | 'x' | 'y' | 'w' | 'h' | 'minW' | 'minH' | 'maxW' | 'maxH' | 'isResizable' | 'isDraggable'
>;

export interface ModularGridProps {
  children: React.ReactNode;
  layoutId: string;
  defaultLayout: ModularLayoutItem[];
  defaultLayouts?: Partial<Record<ModularBreakpoint, ModularLayoutItem[]>>;
  rowHeight?: number;
  margin?: readonly [number, number];
  containerPadding?: readonly [number, number];
  className?: string;
  showResetButton?: boolean;
  showToolbar?: boolean;
  presets?: GridPreset[];
  onPresetApplied?: (presetId: string) => void;
}

const STORAGE_PREFIX = 'findash:layout:';
const LOCK_PREFIX = 'findash:layout_lock:';

function collides(a: LayoutItem, b: LayoutItem): boolean {
  if (a.x + a.w <= b.x || b.x + b.w <= a.x) return false;
  if (a.y + a.h <= b.y || b.y + b.h <= a.y) return false;
  return true;
}

const BREAKPOINT_ORDER: ModularBreakpoint[] = ['lg', 'md', 'sm', 'xs', 'xxs'];

export function getBreakpointFromWidth(width: number): ModularBreakpoint {
  for (const bp of BREAKPOINT_ORDER) {
    if (width >= MODULAR_BREAKPOINTS[bp]) return bp;
  }
  return 'xxs';
}

function layoutsEqual(
  a: ResponsiveLayouts<ModularBreakpoint>,
  b: ResponsiveLayouts<ModularBreakpoint>
): boolean {
  for (const bp of BREAKPOINT_ORDER) {
    const la = a[bp] ?? [];
    const lb = b[bp] ?? [];
    if (la.length !== lb.length) return false;
    const mapB = new Map(lb.map((item) => [item.i, item]));
    for (const ia of la) {
      const ib = mapB.get(ia.i);
      if (!ib || ia.x !== ib.x || ia.y !== ib.y || ia.w !== ib.w || ia.h !== ib.h) {
        return false;
      }
    }
  }
  return true;
}

export interface AdaptiveResizeSession {
  itemId: string;
  cols: number;
  startItem: LayoutItem;
  startLayout: LayoutItem[];
  adaptedIds: Set<string>;
  hasAdaptedHorizontally: boolean;
}

/**
 * Redimensionamiento adaptativo tipo splitter horizontal:
 * - Al agrandar (`deltaW > 0`), desplaza y achica vecinas a la derecha en la misma banda vertical
 *   conservando su `y` original y limitando `newItem.w` si alguna alcanza su `minW`.
 * - Al achicar (`deltaW < 0`), devuelve columnas a la vecina contigua de la derecha solo si
 *   comparte exactamente la misma banda vertical (`y` y `h` iguales al inicio del resize).
 */
export function applyAdaptiveHorizontalResize(
  layout: Layout,
  newItem: LayoutItem | null,
  placeholder: LayoutItem | null,
  session: AdaptiveResizeSession
): boolean {
  if (!newItem) return false;

  const { startItem, startLayout, cols } = session;
  const startRight = startItem.x + startItem.w;
  const maxItemW = Math.min(startItem.maxW ?? cols, cols - newItem.x);
  const minItemW = Math.min(startItem.minW ?? 1, cols);
  const requestedW = Math.max(minItemW, Math.min(newItem.w, maxItemW));
  const deltaW = requestedW - startItem.w;

  const origById = new Map(startLayout.map((item) => [item.i, item]));
  const overrides = new Map<string, Pick<LayoutItem, 'x' | 'y' | 'w'>>();
  const nextAdapted = new Set<string>();
  let finalW = requestedW;

  if (deltaW > 0) {
    const requestedRight = newItem.x + requestedW;
    const bandTop = newItem.y;
    const bandBottom = newItem.y + newItem.h;

    const candidates = startLayout.filter(
      (orig) =>
        orig.i !== newItem.i &&
        orig.y < bandBottom &&
        orig.y + orig.h > bandTop &&
        orig.x >= startRight &&
        orig.x < requestedRight
    );

    let clampedRight = requestedRight;
    for (const orig of candidates) {
      const canShrink = !orig.static && orig.isResizable !== false;
      const minNeighborW = Math.min(orig.minW ?? 2, cols);
      const shrinkRoom = canShrink ? Math.max(0, orig.w - minNeighborW) : 0;
      clampedRight = Math.min(clampedRight, orig.x + shrinkRoom);
    }
    clampedRight = Math.max(startRight, clampedRight);
    finalW = clampedRight - newItem.x;

    for (const orig of candidates) {
      if (orig.x < clampedRight) {
        const overlap = clampedRight - orig.x;
        overrides.set(orig.i, {
          x: clampedRight,
          y: orig.y,
          w: orig.w - overlap,
        });
        nextAdapted.add(orig.i);
      }
    }

    for (const prevId of session.adaptedIds) {
      if (!nextAdapted.has(prevId)) {
        const orig = origById.get(prevId);
        if (orig) overrides.set(prevId, { x: orig.x, y: orig.y, w: orig.w });
      }
    }

    if (nextAdapted.size > 0 || finalW !== requestedW) {
      session.hasAdaptedHorizontally = true;
    }
  } else if (deltaW < 0) {
    for (const prevId of session.adaptedIds) {
      const orig = origById.get(prevId);
      if (orig) overrides.set(prevId, { x: orig.x, y: orig.y, w: orig.w });
    }

    const newRight = newItem.x + requestedW;
    const contiguous = startLayout.find(
      (orig) =>
        orig.i !== newItem.i &&
        orig.x === startRight &&
        orig.y === startItem.y &&
        orig.h === startItem.h &&
        !orig.static &&
        orig.isResizable !== false
    );

    if (contiguous) {
      const freedCols = startRight - newRight;
      const maxNeighborW = contiguous.maxW != null ? Math.min(contiguous.maxW, cols) : cols;
      const nextW = Math.min(contiguous.w + freedCols, maxNeighborW);
      const gained = nextW - contiguous.w;
      const nextX = contiguous.x - gained;

      if (gained > 0) {
        const expandedBox: LayoutItem = { ...contiguous, x: nextX, y: contiguous.y, w: nextW };
        const hasOtherCollision = startLayout.some(
          (other) => other.i !== newItem.i && other.i !== contiguous.i && collides(other, expandedBox)
        );
        if (!hasOtherCollision) {
          overrides.set(contiguous.i, { x: nextX, y: contiguous.y, w: nextW });
          nextAdapted.add(contiguous.i);
          session.hasAdaptedHorizontally = true;
        }
      }
    }
  } else {
    if (!session.hasAdaptedHorizontally && session.adaptedIds.size === 0) {
      return false;
    }
    for (const prevId of session.adaptedIds) {
      const orig = origById.get(prevId);
      if (orig) overrides.set(prevId, { x: orig.x, y: orig.y, w: orig.w });
    }
  }

  newItem.w = finalW;
  if (placeholder) {
    placeholder.w = finalW;
  }

  const mutableLayout = layout as LayoutItem[];
  for (let idx = 0; idx < mutableLayout.length; idx++) {
    const cur = mutableLayout[idx];
    if (!cur) continue;
    if (cur.i === newItem.i) {
      if (cur !== newItem && cur.w !== finalW) {
        mutableLayout[idx] = { ...cur, w: finalW };
      }
      continue;
    }
    const patch = overrides.get(cur.i);
    if (patch && (cur.x !== patch.x || cur.y !== patch.y || cur.w !== patch.w)) {
      mutableLayout[idx] = { ...cur, ...patch };
    }
  }

  session.adaptedIds = nextAdapted;
  return overrides.size > 0 || finalW !== requestedW;
}

/**
 * Adapta un layout base de 12 columnas a cualquier breakpoint respetando minW/minH
 * sin desbordar las columnas disponibles del viewport ni provocar solapamientos.
 */
function buildBreakpointLayout(
  items: readonly ModularLayoutItem[],
  cols: number,
  stackVertical: boolean
): LayoutItem[] {
  const placed: LayoutItem[] = [];
  let cursorY = 0;

  const sorted = [...items].sort((a, b) => (a.y !== b.y ? a.y - b.y : a.x - b.x));

  for (const item of sorted) {
    const safeMinW = item.minW != null ? Math.min(item.minW, cols) : undefined;
    const safeW = stackVertical
      ? cols
      : Math.max(safeMinW ?? 1, Math.min(Math.round((item.w / 12) * cols) || 1, cols));
    let safeX = stackVertical ? 0 : Math.min(Math.round((item.x / 12) * cols), Math.max(0, cols - safeW));
    let safeY = stackVertical ? cursorY : item.y;

    if (!stackVertical) {
      let candidate: LayoutItem = { ...item, x: safeX, y: safeY, w: safeW };
      while (placed.some((p) => collides(p, candidate))) {
        safeX += 1;
        if (safeX + safeW > cols) {
          safeX = 0;
          safeY += 1;
        }
        candidate = { ...candidate, x: safeX, y: safeY };
      }
    }

    if (stackVertical) {
      cursorY += item.h;
    }

    placed.push({
      ...item,
      x: safeX,
      y: safeY,
      w: safeW,
      minW: safeMinW,
      maxW: item.maxW != null ? Math.min(item.maxW, cols) : undefined,
    });
  }

  return placed;
}

export function buildDefaultResponsiveLayouts(
  defaultLayout: ModularLayoutItem[],
  customDefaults?: Partial<Record<ModularBreakpoint, ModularLayoutItem[]>>
): ResponsiveLayouts<ModularBreakpoint> {
  const clampList = (list: ModularLayoutItem[], cols: number): LayoutItem[] =>
    list.map((item) => ({
      ...item,
      w: Math.min(item.w, cols),
      x: Math.min(item.x, Math.max(0, cols - Math.min(item.w, cols))),
      minW: item.minW != null ? Math.min(item.minW, cols) : undefined,
      maxW: item.maxW != null ? Math.min(item.maxW, cols) : undefined,
    }));

  return {
    lg: customDefaults?.lg
      ? clampList(customDefaults.lg, MODULAR_COLS.lg)
      : defaultLayout.map((i) => ({ ...i })),
    md: customDefaults?.md
      ? clampList(customDefaults.md, MODULAR_COLS.md)
      : defaultLayout.map((i) => ({ ...i })),
    sm: customDefaults?.sm
      ? clampList(customDefaults.sm, MODULAR_COLS.sm)
      : buildBreakpointLayout(defaultLayout, MODULAR_COLS.sm, false),
    xs: customDefaults?.xs
      ? clampList(customDefaults.xs, MODULAR_COLS.xs)
      : buildBreakpointLayout(defaultLayout, MODULAR_COLS.xs, true),
    xxs: customDefaults?.xxs
      ? clampList(customDefaults.xxs, MODULAR_COLS.xxs)
      : buildBreakpointLayout(defaultLayout, MODULAR_COLS.xxs, true),
  };
}

function mergeStoredLayouts(
  stored: Partial<Record<ModularBreakpoint, Layout>>,
  defaults: ResponsiveLayouts<ModularBreakpoint>
): ResponsiveLayouts<ModularBreakpoint> {
  const result: ResponsiveLayouts<ModularBreakpoint> = { ...defaults };

  (Object.keys(MODULAR_COLS) as ModularBreakpoint[]).forEach((bp) => {
    const defList = defaults[bp] ?? [];
    const savedList = stored[bp];
    if (!Array.isArray(savedList) || savedList.length === 0) return;

    const savedById = new Map(savedList.map((item) => [item.i, item]));
    const cols = MODULAR_COLS[bp];

    const merged: LayoutItem[] = defList.map((defItem) => {
      const saved = savedById.get(defItem.i);
      if (!saved || typeof saved.x !== 'number' || typeof saved.y !== 'number') {
        return defItem;
      }
      const w = Math.max(
        defItem.minW ?? 1,
        Math.min(typeof saved.w === 'number' ? saved.w : defItem.w, cols)
      );
      const h = Math.max(
        defItem.minH ?? 1,
        typeof saved.h === 'number' ? saved.h : defItem.h
      );
      const x = Math.max(0, Math.min(saved.x, Math.max(0, cols - w)));
      const y = Math.max(0, saved.y);

      return {
        ...defItem,
        x,
        y,
        w,
        h,
      };
    });

    result[bp] = merged;
  });

  return result;
}

export const ModularGrid: React.FC<ModularGridProps> = ({
  children,
  layoutId,
  defaultLayout,
  defaultLayouts,
  rowHeight = 32,
  margin = [14, 14],
  containerPadding = [0, 0],
  className = '',
  showResetButton = true,
  showToolbar = true,
  presets,
  onPresetApplied,
}) => {
  const { user } = useAuth();
  const storageKey = `${STORAGE_PREFIX}${layoutId}`;
  const lockStorageKey = `${LOCK_PREFIX}${layoutId}`;

  const baseLayouts = useMemo(
    () => buildDefaultResponsiveLayouts(defaultLayout, defaultLayouts),
    [defaultLayout, defaultLayouts]
  );

  const [layouts, setLayouts] = useState<ResponsiveLayouts<ModularBreakpoint>>(baseLayouts);
  const [hasCustomLayout, setHasCustomLayout] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [locked, setLocked] = useState(false);
  const [customPresets, setCustomPresets] = useState<SavedCustomPreset[]>([]);
  const [selectedPresetId, setSelectedPresetId] = useState<string>('custom');
  const [savingPresetMode, setSavingPresetMode] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [gridResetKey, setGridResetKey] = useState(0);
  const canPersistRef = useRef(false);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const layoutsRef = useRef<ResponsiveLayouts<ModularBreakpoint>>(baseLayouts);
  const baseLayoutsRef = useRef<ResponsiveLayouts<ModularBreakpoint>>(baseLayouts);
  const activeBreakpointRef = useRef<ModularBreakpoint>('lg');
  const activeColsRef = useRef<number>(MODULAR_COLS.lg);
  const resizeSessionRef = useRef<AdaptiveResizeSession | null>(null);

  useEffect(() => {
    layoutsRef.current = layouts;
  }, [layouts]);

  useEffect(() => {
    baseLayoutsRef.current = baseLayouts;
  }, [baseLayouts]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const bp = getBreakpointFromWidth(window.innerWidth);
      activeBreakpointRef.current = bp;
      activeColsRef.current = MODULAR_COLS[bp];
    }
  }, []);

  // Sincroniza widgets agregados o quitados sin re-hidratar todo desde localStorage
  useEffect(() => {
    setLayouts((prev) => {
      const next: ResponsiveLayouts<ModularBreakpoint> = { ...prev };
      let changed = false;
      for (const bp of BREAKPOINT_ORDER) {
        const baseList = baseLayouts[bp] ?? [];
        const prevList = prev[bp] ?? [];
        const prevById = new Map(prevList.map((item) => [item.i, item]));
        const merged = baseList.map((bItem) => prevById.get(bItem.i) ?? bItem);
        if (
          merged.length !== prevList.length ||
          merged.some((item, idx) => prevList[idx]?.i !== item.i)
        ) {
          changed = true;
        }
        next[bp] = merged;
      }
      if (!changed) return prev;
      layoutsRef.current = next;
      return next;
    });
  }, [baseLayouts]);

  // Hidrata layout, bloqueo y plantillas desde localStorage y Supabase
  useEffect(() => {
    canPersistRef.current = false;
    let cancelled = false;

    queueMicrotask(async () => {
      if (cancelled) return;
      const currentBase = baseLayoutsRef.current;
      try {
        const lockRaw = window.localStorage.getItem(lockStorageKey);
        setLocked(lockRaw === '1');
        setCustomPresets(loadLocalCustomPresets(layoutId));

        let restored: Partial<Record<ModularBreakpoint, LayoutItem[]>> | null = null;

        if (user) {
          const remote = await loadUserLayoutsFromSupabase(user.id, layoutId);
          if (cancelled) return;
          if (remote.customPresets.length > 0) {
            setCustomPresets((prev) => {
              const map = new Map(prev.map((p) => [p.name, p]));
              for (const rp of remote.customPresets) map.set(rp.name, rp);
              return Array.from(map.values());
            });
          }
          if (remote.activeLayouts) {
            restored = remote.activeLayouts;
          }
        }

        if (!restored) {
          const raw = window.localStorage.getItem(storageKey);
          if (raw) {
            const parsed = JSON.parse(raw) as Partial<Record<ModularBreakpoint, LayoutItem[]>>;
            if (parsed && typeof parsed === 'object') restored = parsed;
          }
        }

        if (restored) {
          const merged = mergeStoredLayouts(restored, currentBase);
          layoutsRef.current = merged;
          setLayouts(merged);
          setHasCustomLayout(true);
        } else {
          layoutsRef.current = currentBase;
          setLayouts(currentBase);
          setHasCustomLayout(false);
        }
      } catch {
        layoutsRef.current = currentBase;
        setLayouts(currentBase);
        setHasCustomLayout(false);
      } finally {
        window.requestAnimationFrame(() => {
          if (!cancelled) {
            canPersistRef.current = true;
          }
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [storageKey, lockStorageKey, layoutId, user]);

  const persistActiveLayout = useCallback(
    (nextLayouts: ResponsiveLayouts<ModularBreakpoint>) => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextLayouts));
      } catch {
        // ignore quota errors
      }
      if (user) {
        if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
        syncTimerRef.current = setTimeout(() => {
          void upsertUserLayoutToSupabase(user.id, layoutId, 'default', nextLayouts, true);
        }, 650);
      }
    },
    [storageKey, user, layoutId]
  );

  const handleLayoutChange = useCallback(
    (_currentLayout: Layout, allLayouts: ResponsiveLayouts<string>) => {
      if (!canPersistRef.current) return;
      const typedLayouts = allLayouts as ResponsiveLayouts<ModularBreakpoint>;
      if (layoutsEqual(layoutsRef.current, typedLayouts)) return;
      layoutsRef.current = typedLayouts;
      setLayouts(typedLayouts);
      setHasCustomLayout(true);
      persistActiveLayout(typedLayouts);
    },
    [persistActiveLayout]
  );

  const handleBreakpointChange = useCallback((newBp: string, newCols: number) => {
    activeBreakpointRef.current = newBp as ModularBreakpoint;
    activeColsRef.current = newCols;
  }, []);

  const handleWidthChange = useCallback(
    (containerWidth: number, _margin: readonly [number, number], newCols: number) => {
      activeBreakpointRef.current = getBreakpointFromWidth(containerWidth);
      activeColsRef.current = newCols;
    },
    []
  );

  const handleResizeStart = useCallback<EventCallback>((layout, oldItem, newItem) => {
    setIsInteracting(true);
    const target = oldItem ?? newItem;
    if (!target) {
      resizeSessionRef.current = null;
      return;
    }
    resizeSessionRef.current = {
      itemId: target.i,
      cols: activeColsRef.current,
      startItem: { ...target },
      startLayout: layout.map((item) => ({ ...item })),
      adaptedIds: new Set<string>(),
      hasAdaptedHorizontally: false,
    };
  }, []);

  const handleResize = useCallback<EventCallback>((layout, _oldItem, newItem, placeholder) => {
    const session = resizeSessionRef.current;
    if (!session || !newItem) return;
    applyAdaptiveHorizontalResize(layout, newItem, placeholder, session);
  }, []);

  const handleResizeStop = useCallback<EventCallback>(
    (layout, _oldItem, newItem) => {
      const session = resizeSessionRef.current;
      if (session && newItem) {
        applyAdaptiveHorizontalResize(layout, newItem, null, session);
        if (canPersistRef.current && session.hasAdaptedHorizontally) {
          const confirmed = layout.map((item) => ({ ...item }));
          const nextLayouts: ResponsiveLayouts<ModularBreakpoint> = {
            ...layoutsRef.current,
            [activeBreakpointRef.current]: confirmed,
          };
          layoutsRef.current = nextLayouts;
          setLayouts(nextLayouts);
          setHasCustomLayout(true);
          persistActiveLayout(nextLayouts);
        }
      }
      resizeSessionRef.current = null;
      setIsInteracting(false);
    },
    [persistActiveLayout]
  );

  const handleResetLayout = useCallback(() => {
    layoutsRef.current = baseLayouts;
    setLayouts(baseLayouts);
    setGridResetKey((k) => k + 1);
    setHasCustomLayout(false);
    setSelectedPresetId(presets?.[0]?.id ?? 'custom');
    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
    if (user) {
      void upsertUserLayoutToSupabase(user.id, layoutId, 'default', baseLayouts, true);
    }
    if (presets?.[0]?.id) {
      onPresetApplied?.(presets[0].id);
    }
  }, [baseLayouts, storageKey, user, layoutId, presets, onPresetApplied]);

  const toggleLocked = useCallback(() => {
    setLocked((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(lockStorageKey, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, [lockStorageKey]);

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      setSelectedPresetId(presetId);
      const sys = presets?.find((p) => p.id === presetId);
      if (sys) {
        const nextLayouts = buildDefaultResponsiveLayouts(sys.layout);
        layoutsRef.current = nextLayouts;
        setLayouts(nextLayouts);
        setGridResetKey((k) => k + 1);
        setHasCustomLayout(true);
        persistActiveLayout(nextLayouts);
        onPresetApplied?.(sys.id);
        return;
      }

      const custom = customPresets.find((p) => p.id === presetId);
      if (custom) {
        const merged = mergeStoredLayouts(custom.layouts, baseLayouts);
        layoutsRef.current = merged;
        setLayouts(merged);
        setGridResetKey((k) => k + 1);
        setHasCustomLayout(true);
        persistActiveLayout(merged);
      }
    },
    [presets, customPresets, baseLayouts, persistActiveLayout, onPresetApplied]
  );

  const handleSaveCustomPreset = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = newPresetName.trim();
      if (!trimmed) return;
      const presetObj: SavedCustomPreset = {
        id: `custom:${trimmed}`,
        name: trimmed,
        layouts,
      };
      const updated = saveLocalCustomPreset(layoutId, presetObj);
      setCustomPresets(updated);
      setSelectedPresetId(presetObj.id);
      setNewPresetName('');
      setSavingPresetMode(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 1800);

      if (user) {
        void upsertUserLayoutToSupabase(user.id, layoutId, trimmed, layouts, false);
      }
    },
    [newPresetName, layouts, layoutId, user]
  );

  const hasAnyToolbarControl = showToolbar && (showResetButton || (presets && presets.length > 0));

  return (
    <div
      className={`w-full overflow-x-hidden ${isInteracting ? 'modular-grid-interacting' : ''} ${
        locked ? 'modular-grid-locked' : ''
      } ${className}`}
    >
      {hasAnyToolbarControl && (
        <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end sm:flex-wrap gap-1.5 mb-2.5">
          {(presets && presets.length > 0) || customPresets.length > 0 ? (
            <div className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 bg-bg2 border border-line rounded-[5px] px-2.5 sm:px-2 py-1 text-[11px] font-mono">
              <LayoutTemplate size={12} className="text-gold flex-shrink-0" />
              <select
                value={selectedPresetId}
                onChange={(e) => handleSelectPreset(e.target.value)}
                aria-label="Seleccionar plantilla de grilla"
                className="w-full bg-transparent text-text focus:outline-none cursor-pointer text-[16px] sm:text-[11px]"
              >
                <option value="custom" className="bg-bg2 text-dim">
                  Diseño actual
                </option>
                {presets?.map((p) => (
                  <option key={p.id} value={p.id} className="bg-bg2 text-text">
                    {p.name}
                  </option>
                ))}
                {customPresets.map((cp) => (
                  <option key={cp.id} value={cp.id} className="bg-bg2 text-gold">
                    ★ {cp.name}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          {savingPresetMode ? (
            <form onSubmit={handleSaveCustomPreset} className="col-span-2 inline-flex items-center gap-1.5">
              <input
                type="text"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="Nombre plantilla..."
                autoFocus
                className="flex-1 sm:flex-none bg-bg2 border border-gold/50 rounded-[5px] px-2 py-1.5 sm:py-1 text-[16px] sm:text-[11px] font-mono text-text sm:w-36 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[40px] sm:min-h-0 px-3 sm:px-2 py-1 rounded-[5px] bg-gold text-bg text-[11px] font-mono font-semibold cursor-pointer"
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => setSavingPresetMode(false)}
                className="min-h-[40px] sm:min-h-0 px-3 sm:px-2 py-1 rounded-[5px] bg-bg2 border border-line text-dim text-[11px] font-mono cursor-pointer"
              >
                Cancelar
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSavingPresetMode(true)}
              className="inline-flex items-center justify-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-[5px] bg-bg2 hover:bg-card border border-line hover:border-gold/40 text-[11px] font-mono text-dim hover:text-gold transition-colors cursor-pointer"
              title="Guardar distribución actual como plantilla propia"
            >
              {savedNotice ? <Check size={11} className="text-teal" /> : <Save size={11} />}
              <span>{savedNotice ? 'Plantilla guardada' : 'Guardar plantilla'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleLocked}
            className={`inline-flex items-center justify-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-[5px] border text-[11px] font-mono transition-colors cursor-pointer ${
              locked
                ? 'bg-gold/15 border-gold/40 text-gold'
                : 'bg-bg2 hover:bg-card border-line text-dim hover:text-text'
            }`}
            title={locked ? 'Desbloquear edición de módulos' : 'Bloquear movimientos y tamaños'}
          >
            {locked ? <Lock size={11} /> : <Unlock size={11} />}
            <span>{locked ? 'Bloqueada' : 'Editar grilla'}</span>
          </button>

          {showResetButton && hasCustomLayout && (
            <button
              type="button"
              onClick={handleResetLayout}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 px-2.5 py-1 rounded-[5px] bg-bg2 hover:bg-card border border-line hover:border-gold/40 text-[11px] font-mono text-dim hover:text-gold transition-colors cursor-pointer"
              title="Restaurar plantilla general por defecto"
            >
              <RotateCcw size={11} />
              <span>Restaurar plantilla</span>
            </button>
          )}
        </div>
      )}

      <ResponsiveGridLayout
        key={gridResetKey}
        className="layout"
        layouts={layouts}
        breakpoints={MODULAR_BREAKPOINTS}
        cols={MODULAR_COLS}
        rowHeight={rowHeight}
        margin={margin}
        containerPadding={containerPadding}
        draggableHandle=".draggable-handle"
        draggableCancel="button, input, select, a, textarea, [data-no-drag]"
        resizeHandles={['se']}
        isDraggable={!locked}
        isResizable={!locked}
        allowMobileScroll
        useCSSTransforms
        onBreakpointChange={handleBreakpointChange}
        onWidthChange={handleWidthChange}
        onDragStart={() => setIsInteracting(true)}
        onDragStop={() => setIsInteracting(false)}
        onResizeStart={handleResizeStart}
        onResize={handleResize}
        onResizeStop={handleResizeStop}
        onLayoutChange={handleLayoutChange}
      >
        {children}
      </ResponsiveGridLayout>
    </div>
  );
};
