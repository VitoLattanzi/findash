'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { CalendarEvent, CalendarResponse } from '@/lib/calendar';

export function useCalendarEvents(days = 21) {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [sources, setSources] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/calendar?days=${days}`, {
        cache: 'no-store',
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = (await res.json()) as Partial<CalendarResponse>;
      if (controller.signal.aborted) return;

      if (Array.isArray(json.events)) {
        setEvents(json.events);
        setUpdatedAt(typeof json.updatedAt === 'string' ? json.updatedAt : new Date().toISOString());
        setSources(Array.isArray(json.sources) ? json.sources : []);
      } else {
        setEvents([]);
        setError('No se pudieron cargar los próximos eventos.');
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (!controller.signal.aborted) {
        setError('No se pudo actualizar el calendario.');
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [days]);

  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled) void refresh();
    });
    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, [refresh]);

  return {
    events,
    updatedAt,
    sources,
    loading,
    error,
    refresh,
  };
}
