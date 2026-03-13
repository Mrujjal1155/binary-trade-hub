import type {
  ISeriesPrimitive,
  SeriesAttachedParameter,
  IPrimitivePaneView,
  IPrimitivePaneRenderer,
  Time,
  SeriesType,
  IChartApiBase,
  ISeriesApi,
} from 'lightweight-charts';
import type { CanvasRenderingTarget2D } from 'fancy-canvas';
import type { Drawing, DrawingPoint } from '@/hooks/useChartDrawings';

// Fibonacci levels
const FIB_LEVELS = [
  { level: 0, label: '0%', color: '#787878' },
  { level: 0.236, label: '23.6%', color: '#f44336' },
  { level: 0.382, label: '38.2%', color: '#ff9800' },
  { level: 0.5, label: '50%', color: '#8bc34a' },
  { level: 0.618, label: '61.8%', color: '#00bcd4' },
  { level: 0.786, label: '78.6%', color: '#2196f3' },
  { level: 1, label: '100%', color: '#787878' },
];

const FIB_FAN_LEVELS = [0.236, 0.382, 0.5, 0.618, 0.786];

function formatPrice(price: number): string {
  if (price >= 10000) return price.toFixed(1);
  if (price >= 1000) return price.toFixed(2);
  if (price >= 1) return price.toFixed(4);
  return price.toFixed(6);
}

interface PixelPoint {
  x: number;
  y: number;
  price: number;
}

class DrawingPaneRenderer implements IPrimitivePaneRenderer {
  private _drawings: Drawing[];
  private _activeDrawing: Drawing | null;
  private _selectedId: string | null;
  private _chart: IChartApiBase<Time>;
  private _series: ISeriesApi<SeriesType, Time>;

  constructor(
    drawings: Drawing[],
    activeDrawing: Drawing | null,
    selectedId: string | null,
    chart: IChartApiBase<Time>,
    series: ISeriesApi<SeriesType, Time>
  ) {
    this._drawings = drawings;
    this._activeDrawing = activeDrawing;
    this._selectedId = selectedId;
    this._chart = chart;
    this._series = series;
  }

  draw(target: CanvasRenderingTarget2D): void {
    target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
      ctx.save();
      for (const drawing of this._drawings) {
        this._renderDrawing(ctx, drawing, drawing.id === this._selectedId, mediaSize);
      }
      if (this._activeDrawing) {
        this._renderDrawing(ctx, this._activeDrawing, false, mediaSize, 0.7);
      }
      ctx.restore();
    });
  }

  private _toPixel(point: DrawingPoint): PixelPoint | null {
    const time = Math.floor(point.timeMs / 1000) as Time;
    const x = this._chart.timeScale().timeToCoordinate(time);
    const y = this._series.priceToCoordinate(point.price);
    if (x === null || y === null) return null;
    return { x, y, price: point.price };
  }

  private _renderDrawing(
    ctx: CanvasRenderingContext2D,
    drawing: Drawing,
    isSelected: boolean,
    mediaSize: { width: number; height: number },
    opacity: number = 1
  ): void {
    const { type, points, color, strokeWidth, text } = drawing;
    if (points.length < 1) return;

    const p1 = this._toPixel(points[0]);
    const p2 = points.length > 1 ? this._toPixel(points[1]) : p1;
    if (!p1 || !p2) return;

    const effectiveWidth = isSelected ? strokeWidth + 1 : strokeWidth;
    ctx.globalAlpha = opacity;

    switch (type) {
      case 'trendline':
        this._drawLine(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'horizontal':
        this._drawHorizontalLine(ctx, p1, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'vertical':
        this._drawVerticalLine(ctx, p1, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'ray':
        this._drawRay(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'fibonacci':
        this._drawFibonacci(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'rectangle':
        this._drawRectangle(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'ellipse':
        this._drawEllipse(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'arrow':
        this._drawArrow(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'text':
        this._drawText(ctx, p1, color, text || 'Note', isSelected);
        break;
      case 'measure':
        this._drawMeasure(ctx, p1, p2, color, effectiveWidth);
        break;
      case 'extended_line':
        this._drawExtendedLine(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'crossline':
        this._drawCrossLine(ctx, p1, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'trend_angle':
        this._drawTrendAngle(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'parallel_channel':
        this._drawParallelChannel(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'disjoint_channel':
        this._drawDisjointChannel(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'flat_top_bottom':
        this._drawFlatTopBottom(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'fibonacci_fan':
        this._drawFibonacciFan(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'triangle':
        this._drawTriangle(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'arc':
        this._drawArc(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'curve':
        this._drawCurve(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'pitchfork':
        this._drawPitchfork(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'pitchfan':
        this._drawPitchfan(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'gann_box':
        this._drawGannBox(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'cyclic_lines':
        this._drawCyclicLines(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'price_range':
        this._drawPriceRange(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'date_range':
        this._drawDateRange(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'date_price_range':
        this._drawDatePriceRange(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'andrews_pitchfork':
        this._drawAndrewsPitchfork(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'schiff_pitchfork':
        this._drawSchiffPitchfork(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'xabcd_pattern':
        this._drawXABCDPattern(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'head_shoulders':
        this._drawHeadShoulders(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'elliott_wave':
        this._drawElliottWave(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'cypher_pattern':
        this._drawCypherPattern(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'abcd_pattern':
        this._drawABCDPattern(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'fib_extension':
        this._drawFibExtension(ctx, p1, p2, color, effectiveWidth, isSelected);
        break;
      case 'fib_channel':
        this._drawFibChannel(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'fib_timezone':
        this._drawFibTimezone(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'linear_regression':
        this._drawLinearRegression(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
      case 'speed_resistance':
        this._drawSpeedResistance(ctx, p1, p2, color, effectiveWidth, isSelected, mediaSize);
        break;
    }

    ctx.globalAlpha = 1;
  }

  // ===== EXISTING DRAWINGS =====

  private _drawLine(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    if (isSelected) {
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = width + 4;
      ctx.globalAlpha = 0.3;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.stroke();
    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawHorizontalLine(ctx: CanvasRenderingContext2D, p: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    ctx.beginPath();
    ctx.setLineDash([6, 3]);
    ctx.moveTo(0, p.y);
    ctx.lineTo(mediaSize.width, p.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([]);

    const label = formatPrice(p.price);
    const labelWidth = ctx.measureText(label).width + 10;
    ctx.fillStyle = color;
    this._roundRect(ctx, mediaSize.width - labelWidth - 5, p.y - 10, labelWidth, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, mediaSize.width - labelWidth / 2 - 5, p.y + 4);

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(50, p.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private _drawVerticalLine(ctx: CanvasRenderingContext2D, p: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    ctx.beginPath();
    ctx.setLineDash([6, 3]);
    ctx.moveTo(p.x, 0);
    ctx.lineTo(p.x, mediaSize.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([]);

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(p.x, mediaSize.height / 2, 5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private _drawRay(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    let extX: number, extY: number;
    if (dx !== 0) {
      extX = dx > 0 ? mediaSize.width : 0;
      extY = p1.y + (dy / dx) * (extX - p1.x);
    } else {
      extX = p2.x;
      extY = dy > 0 ? mediaSize.height : 0;
    }
    extY = Math.max(0, Math.min(mediaSize.height, extY));

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(extX, extY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    if (isSelected) this._drawControlPoints(ctx, [p1], color);
  }

  private _drawFibonacci(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);
    const fibHeight = bottom - top;
    const fibWidth = right - left;

    const topPrice = Math.max(p1.price, p2.price);
    const bottomPrice = Math.min(p1.price, p2.price);
    const priceRange = topPrice - bottomPrice;

    ctx.fillStyle = color;
    ctx.globalAlpha = 0.05;
    ctx.fillRect(left, top, fibWidth, fibHeight);
    ctx.globalAlpha = 1;

    for (let i = 0; i < FIB_LEVELS.length; i++) {
      const fib = FIB_LEVELS[i];
      const y = top + fibHeight * fib.level;
      const levelPrice = topPrice - priceRange * fib.level;
      const isMainLevel = fib.level === 0 || fib.level === 0.5 || fib.level === 0.618 || fib.level === 1;

      ctx.beginPath();
      if (fib.level === 0.5) ctx.setLineDash([4, 2]);
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.strokeStyle = fib.color;
      ctx.lineWidth = isMainLevel ? 1.5 : 1;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      this._roundRect(ctx, right + 5, y - 8, 85, 16, 2);
      ctx.fill();
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = fib.color;
      ctx.textAlign = 'left';
      ctx.fillText(fib.label, right + 10, y + 3);
      ctx.fillStyle = '#fff';
      ctx.font = '9px monospace';
      ctx.fillText(formatPrice(levelPrice), right + 45, y + 3);

      if (i < FIB_LEVELS.length - 1) {
        const nextY = top + fibHeight * FIB_LEVELS[i + 1].level;
        ctx.fillStyle = fib.color;
        ctx.globalAlpha = 0.08;
        ctx.fillRect(left, y, fibWidth, nextY - y);
        ctx.globalAlpha = 1;
      }
    }

    ctx.beginPath();
    ctx.setLineDash([3, 2]);
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawRectangle(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const x = Math.min(p1.x, p2.x);
    const y = Math.min(p1.y, p2.y);
    const w = Math.abs(p2.x - p1.x);
    const h = Math.abs(p2.y - p1.y);

    ctx.fillStyle = color;
    ctx.globalAlpha = 0.1;
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(x, y, w, h);

    if (isSelected) {
      this._drawControlPoints(ctx, [
        p1, p2,
        { x: p1.x, y: p2.y, price: 0 },
        { x: p2.x, y: p1.y, price: 0 },
      ], color);
    }
  }

  private _drawEllipse(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const cx = (p1.x + p2.x) / 2;
    const cy = (p1.y + p2.y) / 2;
    const rx = Math.abs(p2.x - p1.x) / 2;
    const ry = Math.abs(p2.y - p1.y) / 2;

    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(rx, 1), Math.max(ry, 1), 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.1;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawArrow(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const len = Math.sqrt((p2.x - p1.x) ** 2 + (p2.y - p1.y) ** 2);
    const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
    const headLen = Math.min(15, len * 0.3);
    const headAngle = Math.PI / 6;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(p2.x, p2.y);
    ctx.lineTo(p2.x - headLen * Math.cos(angle - headAngle), p2.y - headLen * Math.sin(angle - headAngle));
    ctx.lineTo(p2.x - headLen * Math.cos(angle + headAngle), p2.y - headLen * Math.sin(angle + headAngle));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawText(ctx: CanvasRenderingContext2D, p: PixelPoint, color: string, text: string, isSelected: boolean): void {
    ctx.font = '12px sans-serif';
    const textWidth = ctx.measureText(text).width + 8;

    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    this._roundRect(ctx, p.x - 2, p.y - 14, textWidth, 20, 4);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.font = '500 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(text, p.x + 2, p.y);

    if (isSelected) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 2]);
      ctx.strokeRect(p.x - 4, p.y - 16, textWidth + 4, 24);
      ctx.setLineDash([]);
    }
  }

  private _drawMeasure(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number): void {
    const priceDiff = p2.price - p1.price;
    const pctChange = (priceDiff / p1.price) * 100;
    const isPositive = priceDiff >= 0;
    const lineColor = isPositive ? '#22c55e' : '#ef4444';

    ctx.beginPath();
    ctx.setLineDash([4, 2]);
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(p1.x, p1.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(p2.x, p2.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = lineColor;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    this._roundRect(ctx, midX - 40, midY - 28, 80, 32, 4);
    ctx.fill();

    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = lineColor;
    ctx.fillText(`${isPositive ? '+' : ''}${pctChange.toFixed(2)}%`, midX, midY - 14);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${isPositive ? '+' : ''}${formatPrice(priceDiff)}`, midX, midY - 1);
  }

  // ===== NEW DRAWINGS =====

  private _drawExtendedLine(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    if (dx === 0 && dy === 0) return;

    // Extend in both directions
    const scale = Math.max(mediaSize.width, mediaSize.height) * 2;
    const len = Math.sqrt(dx * dx + dy * dy);
    const ux = dx / len, uy = dy / len;
    const startX = p1.x - ux * scale, startY = p1.y - uy * scale;
    const endX = p1.x + ux * scale, endY = p1.y + uy * scale;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawCrossLine(ctx: CanvasRenderingContext2D, p: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    // Horizontal
    ctx.beginPath();
    ctx.setLineDash([6, 3]);
    ctx.moveTo(0, p.y);
    ctx.lineTo(mediaSize.width, p.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    // Vertical
    ctx.moveTo(p.x, 0);
    ctx.lineTo(p.x, mediaSize.height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Price label
    const label = formatPrice(p.price);
    const lw = ctx.measureText(label).width + 10;
    ctx.fillStyle = color;
    this._roundRect(ctx, mediaSize.width - lw - 5, p.y - 10, lw, 20, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, mediaSize.width - lw / 2 - 5, p.y + 4);

    if (isSelected) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private _drawTrendAngle(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    // Draw the line
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Draw horizontal reference
    ctx.beginPath();
    ctx.setLineDash([4, 2]);
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p1.y);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Angle arc
    const angle = Math.atan2(-(p2.y - p1.y), p2.x - p1.x);
    const angleDeg = (angle * 180 / Math.PI);
    const arcRadius = 30;
    ctx.beginPath();
    if (angle >= 0) {
      ctx.arc(p1.x, p1.y, arcRadius, 0, -angle, true);
    } else {
      ctx.arc(p1.x, p1.y, arcRadius, 0, -angle, false);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Angle label
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    this._roundRect(ctx, p1.x + arcRadius + 5, p1.y - 18, 50, 18, 3);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${angleDeg.toFixed(1)}°`, p1.x + arcRadius + 10, p1.y - 5);

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawParallelChannel(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const channelHeight = Math.abs(p2.y - p1.y) * 0.3;
    const dy = p2.y - p1.y;
    const perpY = dy >= 0 ? -channelHeight : channelHeight;

    // Top line
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Bottom line (parallel)
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + perpY);
    ctx.lineTo(p2.x, p2.y + perpY);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Middle line (dashed)
    ctx.beginPath();
    ctx.setLineDash([4, 3]);
    ctx.moveTo(p1.x, p1.y + perpY / 2);
    ctx.lineTo(p2.x, p2.y + perpY / 2);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Fill
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y + perpY);
    ctx.lineTo(p1.x, p1.y + perpY);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.08;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawDisjointChannel(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const gap = Math.abs(p2.y - p1.y) * 0.15;
    const midY1 = (p1.y + p2.y) / 2 - gap;
    const midY2 = (p1.y + p2.y) / 2 + gap;

    // Upper channel
    ctx.beginPath();
    ctx.moveTo(p1.x, Math.min(p1.y, p2.y));
    ctx.lineTo(p2.x, Math.min(p1.y, p2.y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(p1.x, midY1);
    ctx.lineTo(p2.x, midY1);
    ctx.stroke();

    // Lower channel
    ctx.beginPath();
    ctx.moveTo(p1.x, midY2);
    ctx.lineTo(p2.x, midY2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(p1.x, Math.max(p1.y, p2.y));
    ctx.lineTo(p2.x, Math.max(p1.y, p2.y));
    ctx.stroke();

    // Fills
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.06;
    ctx.fillRect(Math.min(p1.x, p2.x), Math.min(p1.y, p2.y), Math.abs(p2.x - p1.x), midY1 - Math.min(p1.y, p2.y));
    ctx.fillRect(Math.min(p1.x, p2.x), midY2, Math.abs(p2.x - p1.x), Math.max(p1.y, p2.y) - midY2);
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawFlatTopBottom(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);

    // Top flat line
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, top);
    ctx.strokeStyle = color;
    ctx.lineWidth = width + 1;
    ctx.stroke();

    // Bottom flat line
    ctx.beginPath();
    ctx.moveTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.stroke();

    // Fill
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.globalAlpha = 1;

    // Labels
    const topLabel = formatPrice(Math.max(p1.price, p2.price));
    const botLabel = formatPrice(Math.min(p1.price, p2.price));
    ctx.fillStyle = color;
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(topLabel, right - 5, top - 5);
    ctx.fillText(botLabel, right - 5, bottom + 13);

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawFibonacciFan(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    // Main line
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const fanColors = ['#f44336', '#ff9800', '#8bc34a', '#00bcd4', '#2196f3'];

    for (let i = 0; i < FIB_FAN_LEVELS.length; i++) {
      const level = FIB_FAN_LEVELS[i];
      const fanY = p1.y + dy * level;
      const extScale = mediaSize.width * 2;
      const extX = dx !== 0 ? (dx > 0 ? extScale : -extScale) + p1.x : p2.x;
      const slope = (fanY - p1.y) / (p2.x - p1.x);
      const extFanY = p1.y + slope * (extX - p1.x);

      ctx.beginPath();
      ctx.setLineDash([4, 3]);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(extX, extFanY);
      ctx.strokeStyle = fanColors[i % fanColors.length];
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.7;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Label
      const labelX = p1.x + (p2.x - p1.x) * 1.1;
      const labelY = p1.y + slope * (labelX - p1.x);
      ctx.fillStyle = fanColors[i % fanColors.length];
      ctx.font = '9px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${(level * 100).toFixed(1)}%`, labelX, labelY);
    }

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawTriangle(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const cx = (p1.x + p2.x) / 2;
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);

    ctx.beginPath();
    ctx.moveTo(cx, top);
    ctx.lineTo(left, bottom);
    ctx.lineTo(right, bottom);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.1;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawArc(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const cx = (p1.x + p2.x) / 2;
    const cy = (p1.y + p2.y) / 2;
    const rx = Math.abs(p2.x - p1.x) / 2;
    const ry = Math.abs(p2.y - p1.y) / 2;

    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(rx, 1), Math.max(ry, 1), 0, Math.PI, 0);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawCurve(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const cpx = (p1.x + p2.x) / 2;
    const cpy = Math.min(p1.y, p2.y) - Math.abs(p2.y - p1.y) * 0.5;

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(cpx, cpy, p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawPitchfork(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    // Median line from p1 through midpoint of p2
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const dx = midX - p1.x;
    const dy = midY - p1.y;
    const ext = 3;

    // Median
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Upper prong
    const offsetY = Math.abs(p2.y - p1.y) * 0.3;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext - offsetY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.7;
    ctx.stroke();

    // Lower prong
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext + offsetY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Fill between prongs
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext - offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext + offsetY);
    ctx.lineTo(p1.x, p1.y + offsetY);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.05;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawPitchfan(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const angles = [-0.3, -0.15, 0, 0.15, 0.3];

    for (const offset of angles) {
      const fanDy = dy + Math.abs(dy) * offset;
      const extX = p1.x + dx * 3;
      const extY = p1.y + fanDy * 3;

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(extX, extY);
      ctx.strokeStyle = color;
      ctx.lineWidth = offset === 0 ? width : 1;
      ctx.globalAlpha = offset === 0 ? 1 : 0.6;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawGannBox(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);
    const w = right - left;
    const h = bottom - top;

    // Outer rect
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.strokeRect(left, top, w, h);

    // Grid lines
    const divisions = [0.25, 0.333, 0.5, 0.667, 0.75];
    ctx.setLineDash([3, 2]);
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5;

    for (const d of divisions) {
      // Horizontal
      ctx.beginPath();
      ctx.moveTo(left, top + h * d);
      ctx.lineTo(right, top + h * d);
      ctx.strokeStyle = color;
      ctx.stroke();
      // Vertical
      ctx.beginPath();
      ctx.moveTo(left + w * d, top);
      ctx.lineTo(left + w * d, bottom);
      ctx.stroke();
    }

    // Diagonals
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(right, bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(right, top);
    ctx.lineTo(left, bottom);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Fill
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.04;
    ctx.fillRect(left, top, w, h);
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawCyclicLines(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const interval = Math.abs(p2.x - p1.x);
    if (interval < 5) return;

    const startX = Math.min(p1.x, p2.x);
    const count = Math.ceil((mediaSize.width - startX) / interval) + 1;

    for (let i = 0; i < count; i++) {
      const x = startX + i * interval;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, mediaSize.height);
      ctx.strokeStyle = color;
      ctx.lineWidth = i === 0 ? width : 1;
      ctx.globalAlpha = i === 0 ? 1 : 0.4;
      ctx.setLineDash(i === 0 ? [] : [4, 3]);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawPriceRange(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);
    const topPrice = Math.max(p1.price, p2.price);
    const bottomPrice = Math.min(p1.price, p2.price);
    const diff = topPrice - bottomPrice;
    const pct = (diff / bottomPrice * 100);
    const isPositive = p2.price >= p1.price;

    // Horizontal lines
    ctx.beginPath();
    ctx.setLineDash([6, 3]);
    ctx.moveTo(0, top);
    ctx.lineTo(mediaSize.width, top);
    ctx.moveTo(0, bottom);
    ctx.lineTo(mediaSize.width, bottom);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // Fill
    ctx.fillStyle = isPositive ? '#22c55e' : '#ef4444';
    ctx.globalAlpha = 0.08;
    ctx.fillRect(0, top, mediaSize.width, bottom - top);
    ctx.globalAlpha = 1;

    // Label
    const midY = (top + bottom) / 2;
    const labelColor = isPositive ? '#22c55e' : '#ef4444';
    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    this._roundRect(ctx, mediaSize.width / 2 - 50, midY - 18, 100, 36, 4);
    ctx.fill();

    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = labelColor;
    ctx.fillText(`${isPositive ? '+' : '-'}${pct.toFixed(2)}%`, mediaSize.width / 2, midY - 3);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#fff';
    ctx.fillText(`${formatPrice(diff)}`, mediaSize.width / 2, midY + 12);

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawDateRange(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);

    // Vertical lines
    ctx.beginPath();
    ctx.setLineDash([6, 3]);
    ctx.moveTo(left, 0);
    ctx.lineTo(left, mediaSize.height);
    ctx.moveTo(right, 0);
    ctx.lineTo(right, mediaSize.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);

    // Fill
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.06;
    ctx.fillRect(left, 0, right - left, mediaSize.height);
    ctx.globalAlpha = 1;

    // Width label
    const bars = Math.round(Math.abs(p2.x - p1.x) / 10);
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    const midX = (left + right) / 2;
    this._roundRect(ctx, midX - 30, mediaSize.height - 30, 60, 20, 3);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${bars} bars`, midX, mediaSize.height - 16);

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawDatePriceRange(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);

    // Rectangle
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash([4, 2]);
    ctx.strokeRect(left, top, right - left, bottom - top);
    ctx.setLineDash([]);

    // Fill
    const isPositive = p2.price >= p1.price;
    ctx.fillStyle = isPositive ? '#22c55e' : '#ef4444';
    ctx.globalAlpha = 0.06;
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.globalAlpha = 1;

    // Label
    const diff = Math.abs(p2.price - p1.price);
    const pct = (diff / Math.min(p1.price, p2.price) * 100);
    const bars = Math.round(Math.abs(p2.x - p1.x) / 10);
    const midX = (left + right) / 2;
    const midY = (top + bottom) / 2;
    const labelColor = isPositive ? '#22c55e' : '#ef4444';

    ctx.fillStyle = 'rgba(0,0,0,0.9)';
    this._roundRect(ctx, midX - 55, midY - 22, 110, 44, 4);
    ctx.fill();

    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = labelColor;
    ctx.fillText(`${isPositive ? '+' : '-'}${pct.toFixed(2)}% | ${formatPrice(diff)}`, midX, midY - 6);
    ctx.font = '9px monospace';
    ctx.fillStyle = '#aaa';
    ctx.fillText(`${bars} bars`, midX, midY + 10);

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  // ===== ADVANCED PATTERNS =====

  private _drawAndrewsPitchfork(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    // Andrews: median from p1 through midpoint of p2 range, with parallel upper/lower
    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const dx = midX - p1.x;
    const dy = midY - p1.y;
    const ext = 4;
    const offsetY = Math.abs(p2.y - p1.y) * 0.4;

    // Median line (thick)
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Upper parallel
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext - offsetY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.8;
    ctx.stroke();

    // Lower parallel
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext + offsetY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 0.5 lines (dashed)
    ctx.setLineDash([5, 3]);
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - offsetY / 2);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext - offsetY / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y + offsetY / 2);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext + offsetY / 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Fill
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext - offsetY);
    ctx.lineTo(p1.x + dx * ext, p1.y + dy * ext + offsetY);
    ctx.lineTo(p1.x, p1.y + offsetY);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.04;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawSchiffPitchfork(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    // Schiff: shifted origin - median starts from midpoint between p1 and the horizontal of p2
    const shiftedX = (p1.x + p2.x) / 2;
    const shiftedY = (p1.y + p2.y) / 2;
    const midX = (shiftedX + p2.x) / 2;
    const midY = (shiftedY + p2.y) / 2;
    const dx = midX - shiftedX;
    const dy = midY - shiftedY;
    const ext = 4;
    const offsetY = Math.abs(p2.y - p1.y) * 0.35;

    // Median
    ctx.beginPath();
    ctx.moveTo(shiftedX, shiftedY);
    ctx.lineTo(shiftedX + dx * ext, shiftedY + dy * ext);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Upper
    ctx.beginPath();
    ctx.moveTo(shiftedX, shiftedY - offsetY);
    ctx.lineTo(shiftedX + dx * ext, shiftedY + dy * ext - offsetY);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.7;
    ctx.stroke();

    // Lower
    ctx.beginPath();
    ctx.moveTo(shiftedX, shiftedY + offsetY);
    ctx.lineTo(shiftedX + dx * ext, shiftedY + dy * ext + offsetY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Origin marker
    ctx.beginPath();
    ctx.arc(shiftedX, shiftedY, 4, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();

    // Fill
    ctx.beginPath();
    ctx.moveTo(shiftedX, shiftedY - offsetY);
    ctx.lineTo(shiftedX + dx * ext, shiftedY + dy * ext - offsetY);
    ctx.lineTo(shiftedX + dx * ext, shiftedY + dy * ext + offsetY);
    ctx.lineTo(shiftedX, shiftedY + offsetY);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.04;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawXABCDPattern(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    // Generate 5 points (X, A, B, C, D) from 2 control points
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const pts: PixelPoint[] = [
      { x: p1.x, y: p1.y, price: p1.price },                           // X
      { x: p1.x + dx * 0.2, y: p1.y + dy * 0.8, price: 0 },           // A
      { x: p1.x + dx * 0.45, y: p1.y + dy * 0.2, price: 0 },          // B
      { x: p1.x + dx * 0.7, y: p1.y + dy * 0.65, price: 0 },          // C
      { x: p2.x, y: p2.y, price: p2.price },                            // D
    ];
    const labels = ['X', 'A', 'B', 'C', 'D'];

    // Draw lines
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // XB and AC connectors (dashed)
    ctx.setLineDash([4, 3]);
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Fill
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.lineTo(pts[4].x, pts[4].y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.06;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Labels
    for (let i = 0; i < pts.length; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      this._roundRect(ctx, pts[i].x - 8, pts[i].y - 20, 16, 16, 3);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], pts[i].x, pts[i].y - 8);
    }

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawHeadShoulders(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const isInverted = dy > 0;
    const h = Math.abs(dy);

    // 5 key points: left shoulder, head, right shoulder
    const pts: PixelPoint[] = [
      { x: p1.x, y: p1.y, price: 0 },                                                    // Start
      { x: p1.x + dx * 0.15, y: p1.y + (isInverted ? h * 0.6 : -h * 0.6), price: 0 },   // Left shoulder
      { x: p1.x + dx * 0.3, y: p1.y + (isInverted ? h * 0.15 : -h * 0.15), price: 0 },   // Neckline left
      { x: p1.x + dx * 0.5, y: p2.y, price: 0 },                                          // Head
      { x: p1.x + dx * 0.7, y: p1.y + (isInverted ? h * 0.15 : -h * 0.15), price: 0 },   // Neckline right
      { x: p1.x + dx * 0.85, y: p1.y + (isInverted ? h * 0.6 : -h * 0.6), price: 0 },   // Right shoulder
      { x: p2.x, y: p1.y, price: 0 },                                                     // End
    ];

    // Pattern line
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Neckline (dashed)
    ctx.beginPath();
    ctx.setLineDash([6, 3]);
    ctx.moveTo(pts[2].x - dx * 0.1, pts[2].y);
    ctx.lineTo(pts[4].x + dx * 0.2, pts[4].y);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);

    // Labels
    const labelPts = [
      { pt: pts[1], label: 'LS' },
      { pt: pts[3], label: 'H' },
      { pt: pts[5], label: 'RS' },
    ];
    for (const { pt, label } of labelPts) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      this._roundRect(ctx, pt.x - 10, pt.y + (isInverted ? 5 : -22), 20, 16, 3);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, pt.x, pt.y + (isInverted ? 16 : -10));
    }

    // Fill
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.06;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawElliottWave(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;

    // 5-wave impulse pattern
    const pts: PixelPoint[] = [
      { x: p1.x, y: p1.y, price: 0 },
      { x: p1.x + dx * 0.15, y: p1.y + dy * 0.4, price: 0 },    // Wave 1
      { x: p1.x + dx * 0.28, y: p1.y + dy * 0.15, price: 0 },   // Wave 2
      { x: p1.x + dx * 0.5, y: p1.y + dy * 0.75, price: 0 },    // Wave 3
      { x: p1.x + dx * 0.65, y: p1.y + dy * 0.45, price: 0 },   // Wave 4
      { x: p2.x, y: p2.y, price: 0 },                             // Wave 5
    ];
    const labels = ['0', '1', '2', '3', '4', '5'];

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Labels
    for (let i = 0; i < pts.length; i++) {
      const isTop = i % 2 === 1;
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      this._roundRect(ctx, pts[i].x - 7, pts[i].y + (isTop ? -20 : 5), 14, 14, 2);
      ctx.fill();
      ctx.fillStyle = i === 0 ? '#888' : color;
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], pts[i].x, pts[i].y + (isTop ? -10 : 15));
    }

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawCypherPattern(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;

    const pts: PixelPoint[] = [
      { x: p1.x, y: p1.y, price: 0 },                            // X
      { x: p1.x + dx * 0.25, y: p1.y + dy * 0.78, price: 0 },   // A
      { x: p1.x + dx * 0.45, y: p1.y + dy * 0.24, price: 0 },   // B
      { x: p1.x + dx * 0.7, y: p1.y + dy * 1.1, price: 0 },     // C
      { x: p2.x, y: p2.y, price: p2.price },                      // D
    ];
    const labels = ['X', 'A', 'B', 'C', 'D'];

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // XB diagonal
    ctx.setLineDash([3, 3]);
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Fill
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.06;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Labels
    for (let i = 0; i < pts.length; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      this._roundRect(ctx, pts[i].x - 8, pts[i].y - 20, 16, 16, 3);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], pts[i].x, pts[i].y - 8);
    }

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawABCDPattern(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;

    const pts: PixelPoint[] = [
      { x: p1.x, y: p1.y, price: 0 },                            // A
      { x: p1.x + dx * 0.33, y: p1.y + dy * 0.9, price: 0 },    // B
      { x: p1.x + dx * 0.66, y: p1.y + dy * 0.2, price: 0 },    // C
      { x: p2.x, y: p2.y, price: 0 },                             // D
    ];
    const labels = ['A', 'B', 'C', 'D'];

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // AC diagonal
    ctx.setLineDash([4, 3]);
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[2].x, pts[2].y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pts[1].x, pts[1].y);
    ctx.lineTo(pts[3].x, pts[3].y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Fill
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.06;
    ctx.fill();
    ctx.globalAlpha = 1;

    for (let i = 0; i < pts.length; i++) {
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      this._roundRect(ctx, pts[i].x - 8, pts[i].y - 20, 16, 16, 3);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], pts[i].x, pts[i].y - 8);
    }

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawFibExtension(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean): void {
    const top = Math.min(p1.y, p2.y);
    const bottom = Math.max(p1.y, p2.y);
    const left = Math.min(p1.x, p2.x);
    const right = Math.max(p1.x, p2.x);
    const h = bottom - top;
    const topPrice = Math.max(p1.price, p2.price);
    const bottomPrice = Math.min(p1.price, p2.price);
    const priceRange = topPrice - bottomPrice;

    const extLevels = [
      { level: 0, label: '0%', color: '#787878' },
      { level: 1, label: '100%', color: '#787878' },
      { level: 1.272, label: '127.2%', color: '#f44336' },
      { level: 1.414, label: '141.4%', color: '#ff9800' },
      { level: 1.618, label: '161.8%', color: '#8bc34a' },
      { level: 2, label: '200%', color: '#00bcd4' },
      { level: 2.618, label: '261.8%', color: '#2196f3' },
    ];

    for (let i = 0; i < extLevels.length; i++) {
      const lev = extLevels[i];
      const y = top - h * (lev.level - 1);
      const levelPrice = topPrice + priceRange * (lev.level - 1);

      ctx.beginPath();
      ctx.setLineDash(lev.level > 1 ? [5, 3] : []);
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.strokeStyle = lev.color;
      ctx.lineWidth = lev.level === 1 || lev.level === 1.618 ? 1.5 : 1;
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = 'rgba(0,0,0,0.8)';
      this._roundRect(ctx, right + 5, y - 8, 90, 16, 2);
      ctx.fill();
      ctx.font = 'bold 9px monospace';
      ctx.fillStyle = lev.color;
      ctx.textAlign = 'left';
      ctx.fillText(lev.label, right + 10, y + 3);
      ctx.fillStyle = '#fff';
      ctx.font = '9px monospace';
      ctx.fillText(formatPrice(levelPrice), right + 50, y + 3);
    }

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawFibChannel(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const channelH = Math.abs(dy) * 0.5;
    const fibLevels = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1];
    const fibColors = ['#787878', '#f44336', '#ff9800', '#8bc34a', '#00bcd4', '#2196f3', '#787878'];

    for (let i = 0; i < fibLevels.length; i++) {
      const offset = channelH * fibLevels[i];
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y - offset);
      ctx.lineTo(p2.x, p2.y - offset);
      ctx.strokeStyle = fibColors[i];
      ctx.lineWidth = fibLevels[i] === 0 || fibLevels[i] === 1 ? width : 1;
      ctx.setLineDash(fibLevels[i] === 0.5 ? [4, 2] : []);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Fill
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p2.x, p2.y - channelH);
    ctx.lineTo(p1.x, p1.y - channelH);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.04;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawFibTimezone(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    const baseInterval = Math.abs(p2.x - p1.x);
    if (baseInterval < 3) return;

    const fibSeq = [1, 1, 2, 3, 5, 8, 13, 21];
    let cumulative = 0;
    const startX = Math.min(p1.x, p2.x);

    for (let i = 0; i < fibSeq.length; i++) {
      cumulative += fibSeq[i];
      const x = startX + (baseInterval / 1) * cumulative;
      if (x > mediaSize.width * 1.5) break;

      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, mediaSize.height);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Label
      ctx.fillStyle = color;
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${cumulative}`, x, 15);
    }

    // Base line
    ctx.beginPath();
    ctx.moveTo(startX, 0);
    ctx.lineTo(startX, mediaSize.height);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawLinearRegression(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    // Central regression line
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Standard deviation bands
    const deviation = Math.abs(p2.y - p1.y) * 0.2;
    const deviations = [1, 2];

    for (const d of deviations) {
      const offset = deviation * d;
      ctx.beginPath();
      ctx.setLineDash(d === 1 ? [] : [5, 3]);
      ctx.moveTo(p1.x, p1.y - offset);
      ctx.lineTo(p2.x, p2.y - offset);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.globalAlpha = d === 1 ? 0.6 : 0.3;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y + offset);
      ctx.lineTo(p2.x, p2.y + offset);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    // Fill 1 std dev
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y - deviation);
    ctx.lineTo(p2.x, p2.y - deviation);
    ctx.lineTo(p2.x, p2.y + deviation);
    ctx.lineTo(p1.x, p1.y + deviation);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.06;
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }

  private _drawSpeedResistance(ctx: CanvasRenderingContext2D, p1: PixelPoint, p2: PixelPoint, color: string, width: number, isSelected: boolean, mediaSize: { width: number; height: number }): void {
    // Speed resistance fan: lines from p1 through 1/3 and 2/3 of the move
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const ext = 3;

    // Main line
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();

    // Speed lines at 1/3 and 2/3
    const fractions = [1/3, 2/3];
    const lineColors = ['#ff9800', '#00bcd4'];

    for (let i = 0; i < fractions.length; i++) {
      const targetY = p1.y + dy * fractions[i];
      const slope = (targetY - p1.y) / dx;
      const extX = p1.x + dx * ext;
      const extY = p1.y + slope * (extX - p1.x);

      ctx.beginPath();
      ctx.setLineDash([5, 3]);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(extX, extY);
      ctx.strokeStyle = lineColors[i];
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.7;
      ctx.stroke();

      // Label
      const labelX = p2.x + 10;
      const labelY = p1.y + slope * (labelX - p1.x);
      ctx.fillStyle = lineColors[i];
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
      ctx.fillText(`${Math.round(fractions[i] * 100)}%`, labelX, labelY);
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    if (isSelected) this._drawControlPoints(ctx, [p1, p2], color);
  }


  private _drawControlPoints(ctx: CanvasRenderingContext2D, points: PixelPoint[], color: string): void {
    for (const p of points) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  private _roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}

class DrawingPaneView implements IPrimitivePaneView {
  private _drawings: Drawing[];
  private _activeDrawing: Drawing | null;
  private _selectedId: string | null;
  private _chart: IChartApiBase<Time>;
  private _series: ISeriesApi<SeriesType, Time>;

  constructor(
    drawings: Drawing[],
    activeDrawing: Drawing | null,
    selectedId: string | null,
    chart: IChartApiBase<Time>,
    series: ISeriesApi<SeriesType, Time>
  ) {
    this._drawings = drawings;
    this._activeDrawing = activeDrawing;
    this._selectedId = selectedId;
    this._chart = chart;
    this._series = series;
  }

  zOrder(): 'top' {
    return 'top';
  }

  renderer(): IPrimitivePaneRenderer {
    return new DrawingPaneRenderer(
      this._drawings,
      this._activeDrawing,
      this._selectedId,
      this._chart,
      this._series
    );
  }
}

export class ChartDrawingPrimitive implements ISeriesPrimitive<Time> {
  private _drawings: Drawing[] = [];
  private _activeDrawing: Drawing | null = null;
  private _selectedId: string | null = null;
  private _chart: IChartApiBase<Time> | null = null;
  private _series: ISeriesApi<SeriesType, Time> | null = null;
  private _requestUpdate: (() => void) | null = null;
  private _paneViews: DrawingPaneView[] = [];

  attached(param: SeriesAttachedParameter<Time, SeriesType>): void {
    this._chart = param.chart;
    this._series = param.series;
    this._requestUpdate = param.requestUpdate;
  }

  detached(): void {
    this._chart = null;
    this._series = null;
    this._requestUpdate = null;
  }

  updateAllViews(): void {
    if (!this._chart || !this._series) return;
    this._paneViews = [
      new DrawingPaneView(
        this._drawings,
        this._activeDrawing,
        this._selectedId,
        this._chart,
        this._series
      ),
    ];
  }

  paneViews(): readonly IPrimitivePaneView[] {
    return this._paneViews;
  }

  setDrawings(drawings: Drawing[], activeDrawing: Drawing | null, selectedId: string | null): void {
    this._drawings = drawings;
    this._activeDrawing = activeDrawing;
    this._selectedId = selectedId;
    this._requestUpdate?.();
  }

  pixelToPoint(x: number, y: number): DrawingPoint | null {
    if (!this._chart || !this._series) return null;
    const time = this._chart.timeScale().coordinateToTime(x);
    const price = this._series.coordinateToPrice(y);
    if (time === null || price === null) return null;
    return { price: price as number, timeMs: (time as number) * 1000 };
  }

  drawingHitTest(px: number, py: number, tolerance: number = 20): string | null {
    if (!this._chart || !this._series) return null;

    let bestId: string | null = null;
    let bestDist = tolerance;

    for (const drawing of this._drawings) {
      const dist = this._distanceToDrawing(drawing, px, py);
      if (dist !== null && dist < bestDist) {
        bestDist = dist;
        bestId = drawing.id;
      }
    }
    return bestId;
  }

  resizeHandleHitTest(px: number, py: number, tolerance: number = 14): { drawingId: string; pointIndex: number } | null {
    if (!this._chart || !this._series || !this._selectedId) return null;

    const drawing = this._drawings.find(d => d.id === this._selectedId);
    if (!drawing || drawing.points.length < 2) return null;

    let bestResult: { drawingId: string; pointIndex: number } | null = null;
    let bestDist = tolerance;

    for (let i = 0; i < drawing.points.length; i++) {
      const pp = this._pixelOf(drawing.points[i]);
      if (!pp) continue;
      const dist = Math.sqrt((px - pp.x) ** 2 + (py - pp.y) ** 2);
      if (dist < bestDist) {
        bestDist = dist;
        bestResult = { drawingId: drawing.id, pointIndex: i };
      }
    }

    return bestResult;
  }

  private _pixelOf(point: DrawingPoint): { x: number; y: number } | null {
    if (!this._chart || !this._series) return null;
    const time = Math.floor(point.timeMs / 1000) as Time;
    const x = this._chart.timeScale().timeToCoordinate(time);
    const y = this._series.priceToCoordinate(point.price);
    if (x === null || y === null) return null;
    return { x, y };
  }

  private _distanceToDrawing(drawing: Drawing, px: number, py: number): number | null {
    const { type, points } = drawing;
    if (points.length < 1) return null;

    const p1 = this._pixelOf(points[0]);
    if (!p1) return null;

    if (type === 'text') {
      return (px >= p1.x - 4 && px <= p1.x + 84 && py >= p1.y - 16 && py <= p1.y + 8) ? 0 : null;
    }

    if (type === 'horizontal' || type === 'crossline') {
      return Math.abs(py - p1.y);
    }

    if (type === 'vertical') {
      return Math.abs(px - p1.x);
    }

    const p2 = points.length > 1 ? this._pixelOf(points[1]) : null;
    if (!p2) return Math.sqrt((px - p1.x) ** 2 + (py - p1.y) ** 2);

    if (type === 'rectangle' || type === 'ellipse' || type === 'gann_box' || type === 'flat_top_bottom' || type === 'date_price_range' || type === 'fib_extension') {
      const left = Math.min(p1.x, p2.x);
      const right = Math.max(p1.x, p2.x);
      const top = Math.min(p1.y, p2.y);
      const bottom = Math.max(p1.y, p2.y);
      if (px >= left - 10 && px <= right + 10 && py >= top - 10 && py <= bottom + 10) {
        const dLeft = Math.abs(px - left);
        const dRight = Math.abs(px - right);
        const dTop = Math.abs(py - top);
        const dBottom = Math.abs(py - bottom);
        return Math.min(dLeft, dRight, dTop, dBottom);
      }
      return null;
    }

    if (type === 'triangle') {
      const left = Math.min(p1.x, p2.x);
      const right = Math.max(p1.x, p2.x);
      const top = Math.min(p1.y, p2.y);
      const bottom = Math.max(p1.y, p2.y);
      if (px >= left - 10 && px <= right + 10 && py >= top - 10 && py <= bottom + 10) {
        return Math.min(Math.abs(py - bottom), Math.abs(py - top));
      }
      return null;
    }

    if (type === 'price_range') {
      const top = Math.min(p1.y, p2.y);
      const bottom = Math.max(p1.y, p2.y);
      if (py >= top - 5 && py <= bottom + 5) {
        return Math.min(Math.abs(py - top), Math.abs(py - bottom));
      }
      return null;
    }

    if (type === 'date_range') {
      const left = Math.min(p1.x, p2.x);
      const right = Math.max(p1.x, p2.x);
      if (px >= left - 5 && px <= right + 5) {
        return Math.min(Math.abs(px - left), Math.abs(px - right));
      }
      return null;
    }

    if (type === 'cyclic_lines') {
      const interval = Math.abs(p2.x - p1.x);
      if (interval < 5) return null;
      const startX = Math.min(p1.x, p2.x);
      const offset = (px - startX) % interval;
      return Math.min(Math.abs(offset), Math.abs(offset - interval));
    }

    // Line-based drawings
    return this._pointToSegmentDist(px, py, p1.x, p1.y, p2.x, p2.y);
  }

  private _pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.sqrt((px - x1) ** 2 + (py - y1) ** 2);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Math.sqrt((px - projX) ** 2 + (py - projY) ** 2);
  }
}
