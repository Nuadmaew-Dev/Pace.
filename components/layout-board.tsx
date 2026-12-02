"use client";

import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { GripVertical, Plus, X } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { memo, useId, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import type { Copy } from "@/lib/copy";
import { boardCells, boardSize, canPlace, containsCell, firstAvailableCell, isPlaced, minWidgetSize, type Cell, type LayoutWidget, type PlacedWidget, type WidgetId } from "@/lib/layout-studio";
import type { PagesCopy } from "@/lib/pages-copy";

const corners = ["nw", "ne", "sw", "se"] as const;
const boardStyle = { "--board-size": boardSize } as CSSProperties;
type Corner = typeof corners[number];
type Resize = { original: PlacedWidget; draft: PlacedWidget; corner: Corner; pointer: number; x: number; y: number; step: number };
type Destination = Cell | "tray" | null;

function cellId({ column, row }: Cell) { return `cell-${column}-${row}`; }

function gridPosition({ column, row }: Cell, width = 1, height = 1): CSSProperties {
  return { gridColumn: `${column + 1} / span ${width}`, gridRow: `${row + 1} / span ${height}` };
}

function fromCorner(widget: PlacedWidget, corner: Corner, horizontal: number, vertical: number): PlacedWidget {
  const min = minWidgetSize(widget.id);
  const width = Math.min(boardSize, Math.max(min, widget.width + horizontal));
  const height = Math.min(boardSize, Math.max(min, widget.height + vertical));
  return { ...widget, width, height, position: {
    column: widget.position.column + (corner.endsWith("w") ? widget.width - width : 0),
    row: widget.position.row + (corner.startsWith("n") ? widget.height - height : 0),
  } };
}

const GridOutline = memo(function GridOutline({ widgets }: { widgets: PlacedWidget[] }) {
  const occupied = (column: number, row: number) => widgets.some((widget) => containsCell(widget, { column, row }));
  const edges: string[] = [];
  for (const { column: x, row: y } of boardCells) {
    if (!occupied(x, y)) continue;
    if (!occupied(x, y - 1)) edges.push(`M${x} ${y}h1`);
    if (!occupied(x, y + 1)) edges.push(`M${x} ${y + 1}h1`);
    if (!occupied(x - 1, y)) edges.push(`M${x} ${y}v1`);
    if (!occupied(x + 1, y)) edges.push(`M${x + 1} ${y}v1`);
  }
  return <svg className="grid-outline" viewBox={`0 0 ${boardSize} ${boardSize}`} aria-hidden="true">
    <path d={edges.join(" ")} vectorEffect="non-scaling-stroke" />
  </svg>;
}, (previous, next) => previous.widgets.length === next.widgets.length
  && previous.widgets.every((widget, index) => widget === next.widgets[index]));

function DropCell({ position }: { position: Cell }) {
  const { setNodeRef } = useDroppable({ id: cellId(position), data: { position } });
  return <span className="layout-drop-cell" data-cell={cellId(position)} ref={setNodeRef} style={gridPosition(position)} aria-hidden="true" />;
}

function ModuleGrip({ widget, label, children }: { widget: LayoutWidget; label: string; children?: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef } = useDraggable({ id: widget.id });
  return (
    <div ref={setNodeRef} className="module-grip">
      <Button ref={setActivatorNodeRef} variant="ghost" size="icon" {...attributes} {...listeners}
        className="layout-grip" aria-label={label} title={label}><GripVertical /></Button>
      {children}
    </div>
  );
}

function ModuleTray({ widgets, words, onPlace }: { widgets: LayoutWidget[]; words: PagesCopy; onPlace: (widget: LayoutWidget, target: Cell) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: "tray" });
  const available = widgets.filter((widget) => !isPlaced(widget));
  return (
    <section className="module-tray" ref={setNodeRef} data-tray-over={isOver || undefined} aria-label={words.moduleTray}>
      <h3>{words.moduleTray}</h3>
      {!available.length && <p>{words.moduleTrayEmpty}</p>}
      <ul>{available.map((widget) => {
        const name = words.widgets[widget.id];
        const position = firstAvailableCell(widgets, widget);
        return <li key={widget.id} data-module={widget.id}>
          <ModuleGrip widget={widget} label={words.dragBlock(name)}><strong>{name}</strong></ModuleGrip>
          <small>{widget.width}×{widget.height}</small>
          <Button variant="ghost" size="icon" disabled={!position} aria-label={words.addModule(name)}
            onClick={() => { if (position) onPlace(widget, position); }}><Plus /></Button>
        </li>;
      })}</ul>
    </section>
  );
}

export function CustomTimerGrid({ widgets, content, stage }: {
  widgets: LayoutWidget[]; content: Partial<Record<WidgetId, ReactNode>>; stage: string;
}) {
  const placed = widgets.filter(isPlaced).filter((widget) => content[widget.id] != null);
  return (
    <div className="custom-grid custom-timer-grid" data-stage={stage} style={boardStyle}>
      {placed.map((widget) => (
        <section key={widget.id} className="custom-tile" data-widget={widget.id}
          style={gridPosition(widget.position, widget.width, widget.height)}>{content[widget.id]}</section>
      ))}
      <GridOutline widgets={placed} />
    </div>
  );
}

export function LayoutBoard({ widgets, copy, words, content, onChange }: {
  widgets: LayoutWidget[]; copy: Copy; words: PagesCopy; content: Partial<Record<WidgetId, ReactNode>>;
  onChange: (widgets: LayoutWidget[]) => void;
}) {
  const id = useId();
  const board = useRef<HTMLDivElement>(null);
  const keyboardCell = useRef<Cell | null>(null);
  const resizing = useRef<Resize | null>(null);
  const [dragged, setDragged] = useState<WidgetId>();
  const [destination, setDestination] = useState<Destination>(null);
  const [resized, setResized] = useState<PlacedWidget>();
  const [message, setMessage] = useState("");
  const reduced = useReducedMotion();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: (event, { context }) => {
      const offsets: Partial<Record<string, [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
      const offset = offsets[event.code];
      if (!offset || !keyboardCell.current) return;
      event.preventDefault();
      const column = Math.max(0, Math.min(boardSize - 1, keyboardCell.current.column + offset[0]));
      const row = Math.max(0, Math.min(boardSize - 1, keyboardCell.current.row + offset[1]));
      const next = { column, row };
      keyboardCell.current = next;
      setDestination(next);
      const rect = context.droppableRects.get(cellId(next));
      return rect ? { x: rect.left, y: rect.top } : undefined;
    } }),
  );

  function replace(widget: LayoutWidget) {
    setMessage("");
    onChange(widgets.map((entry) => entry.id === widget.id ? widget : entry));
  }

  function place(widget: LayoutWidget, position: Cell) {
    const candidate = { ...widget, position };
    if (canPlace(widgets, candidate)) replace(candidate);
    else setMessage(words.invalidPlacement);
  }

  function clearDrag() {
    keyboardCell.current = null;
    setDragged(undefined);
    setDestination(null);
  }

  function startResize(event: PointerEvent<HTMLButtonElement>, widget: PlacedWidget, corner: Corner) {
    if (event.button !== 0 || !board.current || resizing.current || dragged) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    resizing.current = { original: widget, draft: widget, corner, pointer: event.pointerId,
      x: event.clientX, y: event.clientY, step: board.current.getBoundingClientRect().width / boardSize };
    setResized(widget);
    setMessage("");
  }

  function moveResize(event: PointerEvent<HTMLButtonElement>) {
    const session = resizing.current;
    if (!session || event.pointerId !== session.pointer) return;
    const horizontal = (event.clientX - session.x) * (session.corner.endsWith("w") ? -1 : 1);
    const vertical = (event.clientY - session.y) * (session.corner.startsWith("n") ? -1 : 1);
    session.draft = fromCorner(session.original, session.corner, Math.round(horizontal / session.step), Math.round(vertical / session.step));
    setResized(session.draft);
  }

  function endResize(event: PointerEvent<HTMLButtonElement>, canceled: boolean) {
    const session = resizing.current;
    if (!session || event.pointerId !== session.pointer) return;
    if (!canceled) moveResize(event);
    resizing.current = null;
    setResized(undefined);
    if (canceled) return;
    if (canPlace(widgets, session.draft)) replace(session.draft);
    else setMessage(words.invalidPlacement);
  }

  const active = widgets.find((widget) => widget.id === dragged);
  const preview = resized ?? (active && destination && destination !== "tray" ? { ...active, position: destination } : undefined);
  const valid = preview ? canPlace(widgets, preview) : false;
  const placed = widgets.filter(isPlaced).map((widget) => valid && resized?.id === widget.id ? resized : widget);
  const destinationOf = (over: { id: unknown; data: { current?: { position?: Cell } } } | null): Destination =>
    keyboardCell.current ?? (over?.id === "tray" ? "tray" : over?.data.current?.position ?? null);

  return (
    <DndContext id={id} sensors={sensors} collisionDetection={(args) => keyboardCell.current ? [{ id: cellId(keyboardCell.current) }] : pointerWithin(args)}
      accessibility={{ screenReaderInstructions: { draggable: copy.sortInstructions } }}
      onDragStart={({ active: item, activatorEvent }) => {
        const widget = widgets.find(({ id }) => id === item.id);
        if (!widget) return;
        setMessage("");
        setDragged(widget.id);
        if (activatorEvent.type === "keydown") {
          keyboardCell.current = widget.position ?? firstAvailableCell(widgets, widget) ?? boardCells[0];
          setDestination(keyboardCell.current);
        }
      }}
      onDragOver={({ over }) => setDestination(destinationOf(over))}
      onDragCancel={clearDrag}
      onDragEnd={({ active: item, over }) => {
        const widget = widgets.find(({ id }) => id === item.id);
        const target = destinationOf(over);
        if (widget && target) {
          if (target === "tray") replace({ ...widget, position: null });
          else place(widget, target);
        }
        clearDrag();
      }}>
      <p className="board-help">{words.boardHelp}</p>
      <div className="layout-editor">
        <div className="custom-grid studio-grid" ref={board} role="region" aria-label={words.board} data-layout-board style={boardStyle}>
          {boardCells.map((position) => <DropCell key={cellId(position)} position={position} />)}
          {placed.map((widget) => {
            const name = words.widgets[widget.id];
            return (
              <section key={widget.id} className="custom-tile studio-tile" data-widget={widget.id}
                data-dragging={dragged === widget.id || undefined} data-resizing={resized?.id === widget.id || undefined}
                style={gridPosition(widget.position, widget.width, widget.height)} aria-label={name}>
                <div className="studio-tile-head">
                  <ModuleGrip widget={widget} label={words.dragBlock(name)}><strong>{name}</strong></ModuleGrip>
                  <Button size="icon" variant="ghost" aria-label={words.returnModule(name)} title={words.returnModule(name)}
                  onClick={() => replace({ ...widget, position: null })}><X /></Button>
                </div>
                <div className="studio-sample">{content[widget.id]}</div>
                <small className="module-size">{widget.width}×{widget.height}</small>
                {corners.map((corner) => (
                  <Button key={corner} variant="ghost" size="icon" className="layout-resize-handle" data-corner={corner}
                    aria-label={words.resizeCorner(name, words.corners[corner])} disabled={Boolean(dragged)}
                    onPointerDown={(event) => startResize(event, widget, corner)} onPointerMove={moveResize}
                    onPointerUp={(event) => endResize(event, false)} onPointerCancel={(event) => endResize(event, true)}
                    onLostPointerCapture={(event) => endResize(event, true)}
                    onKeyDown={(event) => {
                      const horizontal = event.code === "ArrowRight" ? 1 : event.code === "ArrowLeft" ? -1 : 0;
                      const vertical = event.code === "ArrowDown" ? 1 : event.code === "ArrowUp" ? -1 : 0;
                      if (!horizontal && !vertical) return;
                      event.preventDefault();
                      const next = fromCorner(widget, corner, horizontal, vertical);
                      if (canPlace(widgets, next)) replace(next);
                      else setMessage(words.invalidPlacement);
                    }} />
                ))}
              </section>
            );
          })}
          <GridOutline widgets={placed} />
          {preview && boardCells.filter((position) => containsCell(preview, position)).map((position) => (
            <span key={cellId(position)} className="layout-drop-highlight" data-drop={valid ? "valid" : "invalid"}
              style={gridPosition(position)} aria-hidden="true" />
          ))}
        </div>
        <ModuleTray widgets={widgets} words={words} onPlace={place} />
      </div>
      <p className="layout-feedback" role="status">{message}</p>
      {typeof document !== "undefined" && createPortal(
        <DragOverlay dropAnimation={reduced ? null : undefined} zIndex={100} style={{ pointerEvents: "none" }}>
          {active && <div className="layout-drag-overlay" aria-hidden="true"><GripVertical size={16} />{words.widgets[active.id]} · {active.width}×{active.height}</div>}
        </DragOverlay>, document.body)}
    </DndContext>
  );
}
