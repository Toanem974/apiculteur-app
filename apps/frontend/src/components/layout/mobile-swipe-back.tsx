import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';

import { useSidebar } from '@/components/ui/sidebar';
import { useApiaryStore } from '@/hooks/use-apiary';

const EDGE_START_MAX_X = 40;
const TRIGGER_DISTANCE_PX = 70;
const HORIZONTAL_RATIO = 1.5;
const LOCK_THRESHOLD_PX = 12;
const MAX_INDICATOR_DRAG_PX = 120;

function hasOpenOverlay(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector(
      '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [data-slot="dialog-content"][data-state="open"], [data-slot="sheet-content"][data-state="open"], [data-slot="drawer-content"][data-state="open"], [data-vaul-drawer][data-state="open"]',
    ),
  );
}

function isConflictingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;

  if (target.closest('.leaflet-container')) return true;

  if (
    target.closest(
      'input[type="range"], [role="slider"], [data-slot="slider"]',
    )
  ) {
    return true;
  }

  let current: Element | null = target;
  while (current && current !== document.body && current !== document.documentElement) {
    if (current.scrollWidth > current.clientWidth + 1) {
      const style = window.getComputedStyle(current);
      if (style.overflowX === 'auto' || style.overflowX === 'scroll') {
        return true;
      }
    }
    current = current.parentElement;
  }

  return false;
}

export const MobileSwipeBack: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { openMobile } = useSidebar();
  const { hasSelectedApiary, viewAllApiaries, resetApiaryChoice } =
    useApiaryStore(
      useShallow(state => ({
        hasSelectedApiary: state.hasSelectedApiary,
        viewAllApiaries: state.viewAllApiaries,
        resetApiaryChoice: state.resetApiaryChoice,
      })),
    );

  const [dragDistance, setDragDistance] = useState(0);

  const gestureRef = useRef<{
    active: boolean;
    locked: boolean;
    startX: number;
    startY: number;
    lastDx: number;
    lastDy: number;
  }>({
    active: false,
    locked: false,
    startX: 0,
    startY: 0,
    lastDx: 0,
    lastDy: 0,
  });

  const canSwipeBack =
    pathname !== '/' || hasSelectedApiary || viewAllApiaries;

  const stateRef = useRef({
    canSwipeBack,
    openMobile,
    pathname,
    hasSelectedApiary,
    viewAllApiaries,
    resetApiaryChoice,
    navigate,
  });

  stateRef.current = {
    canSwipeBack,
    openMobile,
    pathname,
    hasSelectedApiary,
    viewAllApiaries,
    resetApiaryChoice,
    navigate,
  };

  useEffect(() => {
    const resetGesture = () => {
      gestureRef.current.active = false;
      gestureRef.current.locked = false;
      gestureRef.current.lastDx = 0;
      gestureRef.current.lastDy = 0;
      setDragDistance(0);
    };

    const handleTouchStart = (event: TouchEvent) => {
      const { canSwipeBack: allowed, openMobile: sidebarOpen } =
        stateRef.current;
      if (!allowed || sidebarOpen) return;
      if (event.touches.length !== 1) return;

      const touch = event.touches[0];
      if (touch.clientX > EDGE_START_MAX_X) return;
      if (hasOpenOverlay()) return;
      if (isConflictingTarget(event.target)) return;

      gestureRef.current = {
        active: true,
        locked: false,
        startX: touch.clientX,
        startY: touch.clientY,
        lastDx: 0,
        lastDy: 0,
      };
    };

    const handleTouchMove = (event: TouchEvent) => {
      const g = gestureRef.current;
      if (!g.active || event.touches.length !== 1) return;

      const touch = event.touches[0];
      const dx = touch.clientX - g.startX;
      const dy = Math.abs(touch.clientY - g.startY);
      g.lastDx = dx;
      g.lastDy = dy;

      if (!g.locked) {
        if (dx < 0) {
          resetGesture();
          return;
        }
        if (dx < LOCK_THRESHOLD_PX && dy < LOCK_THRESHOLD_PX) {
          return;
        }
        if (dx > dy * HORIZONTAL_RATIO) {
          g.locked = true;
        } else {
          resetGesture();
          return;
        }
      }

      if (dx <= 0 || dx <= dy * HORIZONTAL_RATIO) {
        setDragDistance(0);
        return;
      }

      setDragDistance(Math.min(dx, MAX_INDICATOR_DRAG_PX));
    };

    const handleTouchEnd = () => {
      const g = gestureRef.current;
      if (!g.active) return;

      const shouldTrigger =
        g.locked &&
        g.lastDx > TRIGGER_DISTANCE_PX &&
        g.lastDx > g.lastDy * HORIZONTAL_RATIO;

      resetGesture();

      if (!shouldTrigger) return;

      const {
        pathname: currentPath,
        hasSelectedApiary: selected,
        viewAllApiaries: viewAll,
        resetApiaryChoice: resetChoice,
        navigate: nav,
      } = stateRef.current;

      if (currentPath === '/') {
        if (selected || viewAll) {
          resetChoice();
        }
        return;
      }

      const historyState = window.history.state as { idx?: number } | null;
      const hasHistory =
        typeof historyState?.idx === 'number'
          ? historyState.idx > 0
          : window.history.length > 1;

      if (hasHistory) {
        nav(-1);
      } else {
        nav('/', { replace: true });
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', resetGesture, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', resetGesture);
    };
  }, []);

  if (dragDistance <= LOCK_THRESHOLD_PX) return null;

  const progress = Math.min(dragDistance / TRIGGER_DISTANCE_PX, 1);
  const isReady = dragDistance > TRIGGER_DISTANCE_PX;
  const translateX = Math.min(dragDistance * 0.45, 44) - 36;

  return (
    <div
      aria-hidden="true"
      className="fixed left-0 top-1/2 z-50 -translate-y-1/2 pointer-events-none"
      style={{
        transform: `translate3d(${translateX}px, -50%, 0)`,
        opacity: progress,
      }}
    >
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-md transition-colors ${
          isReady
            ? 'bg-[#F5C518] text-[#0B0B0B] border-[#0B0B0B]/20'
            : 'bg-background/95 text-foreground border-border'
        }`}
      >
        <ArrowLeft className="h-5 w-5" />
      </div>
    </div>
  );
};
