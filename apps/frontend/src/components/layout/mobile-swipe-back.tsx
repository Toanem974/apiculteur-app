import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';

import { useSidebar } from '@/components/ui/sidebar';
import { useApiaryStore } from '@/hooks/use-apiary';

const SYSTEM_EDGE_EXCLUSION_PX = 12;
const VERTICAL_CANCEL_PX = 12;
const HORIZONTAL_LOCK_PX = 18;
const LOCK_HORIZONTAL_RATIO = 2.2;
const TRIGGER_HORIZONTAL_RATIO = 2.0;
const MIN_TRIGGER_DISTANCE_PX = 110;
const TRIGGER_VIEWPORT_RATIO = 0.32;

function getTriggerDistancePx(): number {
  if (typeof window === 'undefined') return MIN_TRIGGER_DISTANCE_PX;
  return Math.max(
    MIN_TRIGGER_DISTANCE_PX,
    Math.round(window.innerWidth * TRIGGER_VIEWPORT_RATIO),
  );
}

function hasOpenOverlay(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector(
      'dialog[open], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [data-slot="dialog-content"][data-state="open"], [data-slot="sheet-content"][data-state="open"], [data-slot="drawer-content"][data-state="open"], [data-vaul-drawer][data-state="open"]',
    ),
  );
}

function isConflictingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;

  if (target.closest('.leaflet-container')) return true;

  if (
    target.closest(
      'input, textarea, select, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"], [role="slider"], [data-slot="slider"]',
    )
  ) {
    return true;
  }

  if (target instanceof HTMLElement && target.isContentEditable) {
    return true;
  }

  let current: Element | null = target;
  while (
    current &&
    current !== document.body &&
    current !== document.documentElement
  ) {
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

interface SwipeVisualState {
  dragDistance: number;
  triggerDistance: number;
  isDragging: boolean;
  isReady: boolean;
}

const INITIAL_VISUAL_STATE: SwipeVisualState = {
  dragDistance: 0,
  triggerDistance: MIN_TRIGGER_DISTANCE_PX,
  isDragging: false,
  isReady: false,
};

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

  const [visual, setVisual] = useState<SwipeVisualState>(INITIAL_VISUAL_STATE);

  const gestureRef = useRef<{
    active: boolean;
    locked: boolean;
    startX: number;
    startY: number;
    lastDx: number;
    lastDy: number;
    triggerDistance: number;
  }>({
    active: false,
    locked: false,
    startX: 0,
    startY: 0,
    lastDx: 0,
    lastDy: 0,
    triggerDistance: MIN_TRIGGER_DISTANCE_PX,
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
      const wasLocked = gestureRef.current.locked;
      gestureRef.current.active = false;
      gestureRef.current.locked = false;
      gestureRef.current.lastDx = 0;
      gestureRef.current.lastDy = 0;
      if (wasLocked) {
        setVisual(prev => ({
          ...prev,
          dragDistance: 0,
          isDragging: false,
          isReady: false,
        }));
      }
    };

    const handleTouchStart = (event: TouchEvent) => {
      const { canSwipeBack: allowed, openMobile: sidebarOpen } =
        stateRef.current;
      if (!allowed || sidebarOpen) return;
      if (event.touches.length !== 1) return;

      const touch = event.touches[0];
      if (touch.clientX < SYSTEM_EDGE_EXCLUSION_PX) return;
      if (hasOpenOverlay()) return;
      if (isConflictingTarget(event.target)) return;

      gestureRef.current = {
        active: true,
        locked: false,
        startX: touch.clientX,
        startY: touch.clientY,
        lastDx: 0,
        lastDy: 0,
        triggerDistance: getTriggerDistancePx(),
      };
    };

    const handleTouchMove = (event: TouchEvent) => {
      const g = gestureRef.current;
      if (!g.active) return;
      if (event.touches.length !== 1) {
        resetGesture();
        return;
      }

      const touch = event.touches[0];
      const dx = touch.clientX - g.startX;
      const dy = Math.abs(touch.clientY - g.startY);
      g.lastDx = dx;
      g.lastDy = dy;

      if (!g.locked) {
        if (dx < -8) {
          resetGesture();
          return;
        }
        if (dy >= VERTICAL_CANCEL_PX && dx < dy * LOCK_HORIZONTAL_RATIO) {
          resetGesture();
          return;
        }
        if (dx >= HORIZONTAL_LOCK_PX && dx > dy * LOCK_HORIZONTAL_RATIO) {
          g.locked = true;
        } else {
          return;
        }
      }

      if (event.cancelable) {
        event.preventDefault();
      }

      const clampedDx = Math.max(0, dx);
      const isReady =
        clampedDx >= g.triggerDistance &&
        clampedDx > dy * TRIGGER_HORIZONTAL_RATIO;

      setVisual({
        dragDistance: clampedDx,
        triggerDistance: g.triggerDistance,
        isDragging: true,
        isReady,
      });
    };

    const handleTouchEnd = () => {
      const g = gestureRef.current;
      if (!g.active) return;

      const shouldTrigger =
        g.locked &&
        g.lastDx >= g.triggerDistance &&
        g.lastDx > g.lastDy * TRIGGER_HORIZONTAL_RATIO;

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
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', resetGesture, { passive: true });

    return () => {
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', resetGesture);
    };
  }, []);

  const progress = Math.min(visual.dragDistance / visual.triggerDistance, 1);
  const isVisible = visual.dragDistance > 0;
  const translateX = isVisible
    ? Math.min(-36 + visual.dragDistance * 0.45, 24)
    : -48;
  const opacity = isVisible ? Math.min(0.25 + progress * 0.75, 1) : 0;

  return (
    <div
      aria-hidden="true"
      className={`fixed left-0 top-1/2 z-50 pointer-events-none ${
        visual.isDragging ? '' : 'transition-all duration-200 ease-out'
      }`}
      style={{
        transform: `translate3d(${translateX}px, -50%, 0)`,
        opacity,
      }}
    >
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-full border shadow-md transition-all duration-200 ease-out ${
          visual.isReady
            ? 'scale-110 bg-[#F5C518] text-[#0B0B0B] border-[#0B0B0B]/20'
            : 'scale-100 bg-background/95 text-foreground border-border'
        }`}
      >
        <ArrowLeft className="h-5 w-5" />
      </div>
    </div>
  );
};
