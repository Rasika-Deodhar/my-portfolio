import { ReactNode, useEffect, useRef, useState } from 'react';
import { GripHorizontal } from 'lucide-react';

interface DraggablePanelProps {
  /** Initial position relative to viewport */
  initialPosition: { x: number; y: number };
  widthClass?: string;
  maxHeightClass?: string;
  zIndexClass?: string;
  headerLeft: ReactNode;
  headerRight?: ReactNode;
  children: ReactNode;
  opacity?: number;
  ariaLabel?: string;
  role?: string;
}

export function DraggablePanel({
  initialPosition,
  widthClass = 'w-[calc(100vw-2rem)] sm:w-[350px]',
  maxHeightClass = 'max-h-[calc(100vh-11rem)]',
  zIndexClass = 'z-20',
  headerLeft,
  headerRight,
  children,
  opacity = 1,
  ariaLabel,
  role,
}: DraggablePanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState(initialPosition);
  const [dragging, setDragging] = useState(false);

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: initialPosition.x,
    origY: initialPosition.y,
  });

  // Clamp position if viewport resizes
  useEffect(() => {
    const clampPos = () => {
      const el = panelRef.current;
      const panelW = el ? el.offsetWidth : 340;
      const panelH = el ? el.offsetHeight : 260;
      const maxX = Math.max(12, window.innerWidth - panelW - 12);
      const maxY = Math.max(64, window.innerHeight - Math.min(panelH, 160) - 24);

      setPos((prev) => ({
        x: Math.min(Math.max(12, prev.x), maxX),
        y: Math.min(Math.max(60, prev.y), maxY),
      }));
    };

    clampPos();
    window.addEventListener('resize', clampPos);
    return () => window.removeEventListener('resize', clampPos);
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active) return;

      const el = panelRef.current;
      const panelW = el ? el.offsetWidth : 340;
      const panelH = el ? el.offsetHeight : 260;
      const maxX = Math.max(12, window.innerWidth - panelW - 12);
      const maxY = Math.max(64, window.innerHeight - Math.min(panelH, 160) - 24);

      const nextX = Math.min(Math.max(12, ds.origX + (e.clientX - ds.startX)), maxX);
      const nextY = Math.min(Math.max(60, ds.origY + (e.clientY - ds.startY)), maxY);
      setPos({ x: nextX, y: nextY });
    };

    const onPointerUp = () => {
      if (dragStateRef.current.active) {
        dragStateRef.current.active = false;
        setDragging(false);
      }
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const handleHeaderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not drag when clicking interactive buttons/links inside the header
    if (e.target instanceof HTMLElement && e.target.closest('button, a')) {
      return;
    }
    e.preventDefault();
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
    setDragging(true);
  };

  return (
    <aside
      ref={panelRef}
      role={role}
      aria-label={ariaLabel}
      style={{
        transform: `translate3d(${Math.round(pos.x)}px, ${Math.round(pos.y)}px, 0)`,
        opacity,
      }}
      className={`fixed top-0 left-0 ${zIndexClass} ${widthClass} ${maxHeightClass} rounded-2xl bg-[#080d1e]/94 border ${
        dragging ? 'border-sky-400/70' : 'border-slate-700/65'
      } shadow-2xl flex flex-col overflow-hidden pointer-events-auto transition-opacity duration-200`}
    >
      <div
        onPointerDown={handleHeaderPointerDown}
        title="Drag to move panel"
        className={`px-4 py-3 border-b border-slate-800/90 flex items-center justify-between gap-3 shrink-0 touch-none select-none ${
          dragging ? 'cursor-grabbing bg-slate-900/90' : 'cursor-grab hover:bg-slate-900/50'
        } transition-colors`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
          <div className="min-w-0 truncate">{headerLeft}</div>
        </div>

        {headerRight && <div className="flex items-center gap-1 shrink-0">{headerRight}</div>}
      </div>

      {children}
    </aside>
  );
}
