
# Chart Drawing Tools — Feature Summary

## ✅ সম্পন্ন Features

### 1. Drawing Tools ফ্লোটিং পপআপ (Mobile)
- Drawer বাদ দিয়ে Timeframe/Chart Type পপআপের মতো **ফ্লোটিং পপআপ** implement করা হয়েছে
- পজিশন: `absolute left-12 top-[56px]`, Drawing বাটনের পাশে
- `activeSubmenu === 'drawing'` দিয়ে টগল, টুল সিলেক্ট করলে পপআপ বন্ধ হয়
- Outside click এ বন্ধ হয় না (complex analysis এর জন্য)

### 2. Drawing Selection ও Hit Detection
- **20px tolerance** দিয়ে hit-test — সহজে drawing select করা যায়
- `ChartDrawingPrimitive.ts` এ `drawingHitTest(px, py, tolerance)` ফাংশন
- Point-to-segment distance calculation (lines), bounding-box check (shapes)
- Cursor mode (no active tool) এ click করলে নিকটতম drawing select হয়

### 3. Style Editor
- Selected drawing এর জন্য `DrawingStyleEditor` পপআপ ওপেন হয়
- Color, line width, line style (solid/dashed/dotted) পরিবর্তন করা যায়
- Empty area তে click করলে deselect হয়

### 4. Drag-to-Move
- Selected drawing কে drag করে reposition করা যায়
- `useChartDrawings.ts` এ `moveDrawing(id, deltaPrice, deltaTimeMs)` ফাংশন
- Drag চলাকালীন chart scroll/scale disable হয়, শেষে re-enable
- Mouse ও touch উভয় event support করে

### 5. Magnet/Snap to OHLC
- Drawing points candle এর Open/High/Low/Close values এ snap করে
- `LWChartCore.tsx` এ `snapToOHLC` helper — nearest candle খুঁজে nearest OHLC value এ snap
- ChartDrawingTools toolbar এ Magnet toggle button (🧲)
- ON/OFF toggle — OFF থাকলে freeform drawing

### 6. Resize via Handle Drag
- Selected drawing এর control points (corners) drag করে resize করা যায়
- `ChartDrawingPrimitive.ts` এ `resizeHandleHitTest(px, py, tolerance)` — selected drawing এর points check করে
- `useChartDrawings.ts` এ `resizeDrawingPoint(id, pointIndex, price, timeMs)` ফাংশন
- Resize handle hit priority > move hit > deselect — সঠিক interaction hierarchy
- Magnet snap resize এও কাজ করে

## আর্কিটেকচার

```
CandlestickChart.tsx          — State management, wiring
├── LWChartCore.tsx            — Chart rendering, pointer events, snap logic, drag/resize
│   └── ChartDrawingPrimitive.ts — Canvas drawing, hit-test, resize handle hit-test, style
├── ChartDrawingTools.tsx      — Toolbar UI (tools, colors, magnet, lock)
├── DrawingStyleEditor.tsx     — Selected drawing style popup
└── useChartDrawings.ts        — Drawing CRUD, move, resize, style update hooks
```

## ভবিষ্যৎ উন্নতি (Backlog)
- Drawing duplication
- Drawing layer ordering (bring to front/send to back)

## ✅ Undo/Redo Multi-Step Stack
- `useChartDrawings.ts` এ `undoStackRef` ও `redoStackRef` (max 50 history entries)
- `undo()` / `redo()` ফাংশন — stack-based state restore
- Keyboard shortcuts: `Ctrl+Z` (undo), `Ctrl+Y` / `Ctrl+Shift+Z` (redo)
- `canUndo` / `canRedo` boolean flags UI তে disable/enable করতে
- Redo button (Redo2 icon) ChartDrawingTools toolbar এ যুক্ত
- Move/resize এ per-pixel history push হয় না (performance), শুধু discrete actions এ history push হয়
- Market/timeframe পরিবর্তনে history reset হয়
