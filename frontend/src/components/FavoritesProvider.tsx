"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { recordVehicleSave } from "../lib/vehicleApi";
import { getOrCreateVisitorId } from "../lib/visitorId";

const STORAGE_KEY = "broadway-auto-favorites";

function loadFavorites(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function saveFavorites(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

type FavoritesContextValue = {
  favoriteIds: string[];
  /** Returns false if visitor id / storage is unavailable (server sync skipped). */
  addFavorite: (id: string) => boolean;
  removeFavorite: (id: string) => boolean;
  toggleFavorite: (id: string) => boolean;
  isFavorite: (id: string) => boolean;
};

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  useEffect(() => {
    const ids = loadFavorites();
    setFavoriteIds(ids);
    const vid = getOrCreateVisitorId();
    if (!vid) return;
    for (const id of ids) {
      void recordVehicleSave(id, vid, true).catch(() => {});
    }
  }, []);

  const addFavorite = useCallback((id: string) => {
    const vid = getOrCreateVisitorId();
    if (!vid) return false;
    setFavoriteIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      saveFavorites(next);
      void recordVehicleSave(id, vid, true).catch(() => {
        saveFavorites(prev);
        setFavoriteIds(prev);
      });
      return next;
    });
    return true;
  }, []);

  const removeFavorite = useCallback((id: string) => {
    const vid = getOrCreateVisitorId();
    if (!vid) return false;
    setFavoriteIds((prev) => {
      if (!prev.includes(id)) return prev;
      const next = prev.filter((x) => x !== id);
      saveFavorites(next);
      void recordVehicleSave(id, vid, false).catch(() => {
        saveFavorites(prev);
        setFavoriteIds(prev);
      });
      return next;
    });
    return true;
  }, []);

  const toggleFavorite = useCallback((id: string) => {
    const vid = getOrCreateVisitorId();
    if (!vid) return false;
    setFavoriteIds((prev) => {
      const wasSaved = prev.includes(id);
      const next = wasSaved ? prev.filter((x) => x !== id) : [...prev, id];
      saveFavorites(next);
      void recordVehicleSave(id, vid, !wasSaved).catch(() => {
        saveFavorites(prev);
        setFavoriteIds(prev);
      });
      return next;
    });
    return true;
  }, []);

  const isFavorite = useCallback(
    (id: string) => favoriteIds.includes(id),
    [favoriteIds]
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({ favoriteIds, addFavorite, removeFavorite, toggleFavorite, isFavorite }),
    [favoriteIds, addFavorite, removeFavorite, toggleFavorite, isFavorite]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
