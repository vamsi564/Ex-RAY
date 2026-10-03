import {Node, type NodeProps} from '@motion-canvas/2d';
import {BBox} from '@motion-canvas/core';

/**
 * A static field of dots drawn in one pass from an explicit point list. The
 * caller precomputes every point (position, radius, alpha); this node only
 * draws them. With `cache` on, Motion Canvas rasterises the field once and
 * reuses it, so nothing is recomputed per frame.
 */
export interface StipplePoint {
  x: number;
  y: number;
  r: number;
  a: number;
}

export interface StippleFieldProps extends NodeProps {
  points: ReadonlyArray<StipplePoint>;
  color: string;
  width: number;
  height: number;
}

export class StippleField extends Node {
  private readonly points: ReadonlyArray<StipplePoint>;
  private readonly color: string;
  private readonly fieldWidth: number;
  private readonly fieldHeight: number;

  public constructor({points, color, width, height, ...rest}: StippleFieldProps) {
    super(rest);
    this.points = points;
    this.color = color;
    this.fieldWidth = width;
    this.fieldHeight = height;
  }

  protected override getCacheBBox(): BBox {
    return new BBox(-this.fieldWidth / 2, -this.fieldHeight / 2, this.fieldWidth, this.fieldHeight);
  }

  protected override draw(context: CanvasRenderingContext2D): void {
    context.save();
    context.fillStyle = this.color;
    for (const p of this.points) {
      context.globalAlpha = p.a;
      context.beginPath();
      context.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    super.draw(context);
  }
}
