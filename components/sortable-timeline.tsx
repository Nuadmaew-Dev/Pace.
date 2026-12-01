"use client";

import { closestCorners, DndContext, DragOverlay, KeyboardSensor, PointerSensor, pointerWithin, useSensor, useSensors, type CollisionDetection } from "@dnd-kit/core";
import { arrayMove, rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import type { Copy } from "@/lib/copy";

const detectCollision: CollisionDetection = (args) => {
  const targets = pointerWithin(args);
  return targets.length ? targets : closestCorners(args);
};

export function SortableTimeline<T extends { id: string }>({ items, locked, copy, label, onChange, children, grid = false }: {
  items: T[]; locked: boolean; copy: Copy; label: (item: T) => string; onChange: (items: T[]) => void; children: ReactNode; grid?: boolean;
}) {
  const id = useId();
  const [activeId, setActiveId] = useState<string>();
  const keyboardTarget = useRef<string | undefined>(undefined);
  const reduced = useReducedMotion();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: (event, coordinates) => {
        const earlier = event.code === "ArrowUp" || (grid && event.code === "ArrowLeft");
        if (!earlier && event.code !== "ArrowDown" && !(grid && event.code === "ArrowRight")) return;
        event.preventDefault();
        const from = items.findIndex((item) => item.id === keyboardTarget.current);
        const next = items[from + (earlier ? -1 : 1)];
        if (from < 0 || !next) return;
        // Use the adjacent row even if a tall repeat group overlaps several rows.
        keyboardTarget.current = next.id;
        return sortableKeyboardCoordinates(event, coordinates);
      },
    }),
  );
  const active = items.find((item) => item.id === activeId);

  return (
    <DndContext id={id} sensors={sensors}
      collisionDetection={(args) => keyboardTarget.current ? [{ id: keyboardTarget.current }] : detectCollision(args)}
      accessibility={{ screenReaderInstructions: { draggable: copy.sortInstructions } }}
      onDragStart={({ active, activatorEvent }) => {
        keyboardTarget.current = activatorEvent.type === "keydown" ? String(active.id) : undefined;
        setActiveId(String(active.id));
      }}
      onDragCancel={() => {
        keyboardTarget.current = undefined;
        setActiveId(undefined);
      }}
      onDragEnd={({ active, over }) => {
        const target = keyboardTarget.current ?? over?.id;
        keyboardTarget.current = undefined;
        setActiveId(undefined);
        if (locked || target === undefined || active.id === target) return;
        const from = items.findIndex((item) => item.id === active.id);
        const to = items.findIndex((item) => item.id === target);
        if (from >= 0 && to >= 0) onChange(arrayMove(items, from, to));
      }}>
      <SortableContext items={items} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy} disabled={locked}>{children}</SortableContext>
      {typeof document !== "undefined" && createPortal(
        <DragOverlay dropAnimation={reduced ? null : undefined} zIndex={100} style={{ pointerEvents: "none" }}>
          {active && <div className="timeline-drag-overlay" aria-hidden="true"><GripVertical size={16} />{label(active)}</div>}
        </DragOverlay>,
        document.body,
      )}
    </DndContext>
  );
}

export function SortableTimelineItem({ id, label, className, locked, active, groupName, children, style }: {
  id: string; label: string; className: string; locked: boolean; active?: boolean; groupName?: string;
  style?: CSSProperties;
  children: (handle: ReactNode) => ReactNode;
}) {
  const reduced = useReducedMotion();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id, disabled: locked, transition: reduced ? null : { duration: 220, easing: "ease-out" },
  });
  return (
    <li ref={setNodeRef} className={className} aria-label={groupName} aria-current={active ? "step" : undefined}
      data-timeline-dragging={isDragging || undefined}
      style={{ ...style, transform: CSS.Translate.toString(transform), transition }}>
      {children(
        <Button ref={setActivatorNodeRef} size="icon" variant="ghost" className="timeline-drag-handle"
          {...attributes} {...listeners} aria-label={label} title={label} disabled={locked}>
          <GripVertical />
        </Button>,
      )}
    </li>
  );
}
