
# Chart Drawing Tools — Feature Summary

## ✅ Completed Features

### 1. Drawing Tools Floating Popup (Mobile)
- Replaced Drawer with a **floating popup** similar to Timeframe/Chart Type popups
- Position: `absolute left-12 top-[56px]`, next to the Drawing button
- Toggled via `activeSubmenu === 'drawing'`, popup closes when a tool is selected
- Does not close on outside click (for complex analysis workflows)

### 2. Drawing Selection & Hit Detection
- **20px tolerance** hit-test — easy drawing selection
- `ChartDrawingPrimitive.ts` has `drawingHitTest(px, py, tolerance)` function
- Point-to-segment distance calculation (lines), bounding-box check (shapes)
- In cursor mode (no active tool), clicking selects the nearest drawing

### 3. Style Editor
- `DrawingStyleEditor` popup opens for selected drawings
- Color, line width, line style (solid/dashed/dotted) can be changed
- Clicking empty area deselects the drawing

### 4. Drag-to-Move
- Selected drawings can be repositioned by dragging
- `useChartDrawings.ts` has `moveDrawing(id, deltaPrice, deltaTimeMs)` function
- Chart scroll/scale is disabled during drag, re-enabled after
- Supports both mouse and touch events

### 5. Magnet/Snap to OHLC
- Drawing points snap to candle Open/High/Low/Close values
- `LWChartCore.tsx` has `snapToOHLC` helper — finds nearest candle and snaps to nearest OHLC value
- Magnet toggle button (🧲) in ChartDrawingTools toolbar
- ON/OFF toggle — freeform drawing when OFF

### 6. Resize via Handle Drag
- Selected drawing control points (corners) can be dragged to resize
- `ChartDrawingPrimitive.ts` has `resizeHandleHitTest(px, py, tolerance)` — checks selected drawing points
- `useChartDrawings.ts` has `resizeDrawingPoint(id, pointIndex, price, timeMs)` function
- Resize handle hit priority > move hit > deselect — correct interaction hierarchy
- Magnet snap also works during resize

## Architecture

```
CandlestickChart.tsx          — State management, wiring
├── LWChartCore.tsx            — Chart rendering, pointer events, snap logic, drag/resize
│   └── ChartDrawingPrimitive.ts — Canvas drawing, hit-test, resize handle hit-test, style
├── ChartDrawingTools.tsx      — Toolbar UI (tools, colors, magnet, lock)
├── DrawingStyleEditor.tsx     — Selected drawing style popup
└── useChartDrawings.ts        — Drawing CRUD, move, resize, style update hooks
```

## Backlog
- Drawing duplication
- Drawing layer ordering (bring to front/send to back)

## ✅ Undo/Redo Multi-Step Stack
- `useChartDrawings.ts` has `undoStackRef` and `redoStackRef` (max 50 history entries)
- `undo()` / `redo()` functions — stack-based state restore
- Keyboard shortcuts: `Ctrl+Z` (undo), `Ctrl+Y` / `Ctrl+Shift+Z` (redo)
- `canUndo` / `canRedo` boolean flags for UI enable/disable
- Redo button (Redo2 icon) added to ChartDrawingTools toolbar
- No per-pixel history push during move/resize (performance), only discrete actions push to history
- History resets on market/timeframe change
