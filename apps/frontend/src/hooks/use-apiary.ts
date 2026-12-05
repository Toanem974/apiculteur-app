import { useEffect, useMemo } from 'react';
import { APIARY_SELECTION, VIEW_ALL_APIARIES } from '@/context/auth-context';
import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { useApiaries } from '@/api/hooks';
import { ApiaryResponse } from 'shared-schemas';

interface ApiaryState {
  activeApiaryId: string | null;
  // When true, the app shows data across ALL of the user's apiaries instead of
  // filtering to a single one. The concrete activeApiaryId is still kept around
  // as the default write target (creating hives etc. needs a target apiary).
  viewAllApiaries: boolean;
  // Session-only flag (not persisted in localStorage): false on every fresh
  // app open/login so the home dashboard prompts the user to pick an apiary.
  hasSelectedApiary: boolean;
  setActiveApiaryId: (id: string) => void;
  clearActiveApiaryId: () => void;
  setViewAllApiaries: (value: boolean) => void;
  selectApiary: (id: string) => void;
  resetApiaryChoice: () => void;
}

export const useApiaryStore = create<ApiaryState>(set => {
  // Initialize from localStorage
  // No storage while prerendering on the server.
  const hasStorage = typeof localStorage !== 'undefined';
  const apiaryFromLocalStorage = hasStorage
    ? localStorage.getItem(APIARY_SELECTION)
    : null;
  const viewAllFromLocalStorage =
    hasStorage && localStorage.getItem(VIEW_ALL_APIARIES) === 'true';

  return {
    activeApiaryId: apiaryFromLocalStorage || null,
    viewAllApiaries: viewAllFromLocalStorage,
    hasSelectedApiary: false,
    setActiveApiaryId: (id: string) => {
      // Always update localStorage first to ensure the interceptor has access to the latest value.
      // Note: this is the low-level setter for the concrete apiary (also used as
      // the write target). It intentionally does NOT change viewAllApiaries, so
      // the auto-select effect below can refresh the write target without
      // leaving the "all apiaries" view. Use setViewAllApiaries to toggle mode.
      localStorage.setItem(APIARY_SELECTION, id);
      set({ activeApiaryId: id });
    },
    clearActiveApiaryId: () => {
      localStorage.removeItem(APIARY_SELECTION);
      set({ activeApiaryId: null, hasSelectedApiary: false });
    },
    setViewAllApiaries: (value: boolean) => {
      if (value) {
        localStorage.setItem(VIEW_ALL_APIARIES, 'true');
      } else {
        localStorage.removeItem(VIEW_ALL_APIARIES);
      }
      set(state => ({
        viewAllApiaries: value,
        hasSelectedApiary: value ? true : state.hasSelectedApiary,
      }));
    },
    selectApiary: (id: string) => {
      localStorage.setItem(APIARY_SELECTION, id);
      localStorage.removeItem(VIEW_ALL_APIARIES);
      set({
        activeApiaryId: id,
        viewAllApiaries: false,
        hasSelectedApiary: true,
      });
    },
    resetApiaryChoice: () => {
      localStorage.removeItem(VIEW_ALL_APIARIES);
      set({
        viewAllApiaries: false,
        hasSelectedApiary: false,
      });
    },
  };
});

/**
 * Validates the persisted activeApiaryId against the user's apiaries and
 * auto-selects the first one when it is missing or stale. Mounted once for
 * logged-in pages (see ApiarySelectionSync in routes/protected-route.tsx) so
 * the many `useApiary()` callers don't each run this effect.
 */
export const useApiarySelectionSync = () => {
  const { data: apiaries } = useApiaries();
  const {
    activeApiaryId,
    viewAllApiaries,
    setActiveApiaryId,
    clearActiveApiaryId,
    setViewAllApiaries,
  } = useApiaryStore(
    useShallow(state => ({
      activeApiaryId: state.activeApiaryId,
      viewAllApiaries: state.viewAllApiaries,
      setActiveApiaryId: state.setActiveApiaryId,
      clearActiveApiaryId: state.clearActiveApiaryId,
      setViewAllApiaries: state.setViewAllApiaries,
    })),
  );

  useEffect(() => {
    if (!apiaries) return;

    if (apiaries.length === 0) {
      // User has no apiaries — clear any stale selection and leave all-view.
      if (activeApiaryId) {
        clearActiveApiaryId();
      }
      if (viewAllApiaries) {
        setViewAllApiaries(false);
      }
    } else if (
      !activeApiaryId ||
      !apiaries.some(a => a.id === activeApiaryId)
    ) {
      // No selection or stale selection — set to first available. This keeps a
      // valid write target even while viewing all apiaries.
      setActiveApiaryId(apiaries[0].id);
    }
  }, [
    apiaries,
    activeApiaryId,
    viewAllApiaries,
    setActiveApiaryId,
    clearActiveApiaryId,
    setViewAllApiaries,
  ]);
};

export const useApiary = () => {
  const { data: apiaries } = useApiaries();
  const {
    activeApiaryId,
    viewAllApiaries,
    hasSelectedApiary,
    setActiveApiaryId,
    setViewAllApiaries,
    selectApiary,
    resetApiaryChoice,
  } = useApiaryStore(
    useShallow(state => ({
      activeApiaryId: state.activeApiaryId,
      viewAllApiaries: state.viewAllApiaries,
      hasSelectedApiary: state.hasSelectedApiary,
      setActiveApiaryId: state.setActiveApiaryId,
      setViewAllApiaries: state.setViewAllApiaries,
      selectApiary: state.selectApiary,
      resetApiaryChoice: state.resetApiaryChoice,
    })),
  );

  // Find the active apiary object
  const activeApiary = useMemo(
    () =>
      apiaries?.find((apiary: ApiaryResponse) => apiary.id === activeApiaryId),
    [apiaries, activeApiaryId],
  );

  return {
    activeApiary,
    setActiveApiaryId,
    setViewAllApiaries,
    selectApiary,
    resetApiaryChoice,
    viewAllApiaries,
    hasSelectedApiary,
    apiaries,
    activeApiaryId,
  };
};
