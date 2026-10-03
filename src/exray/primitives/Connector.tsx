import {Line, type LineProps} from '@motion-canvas/2d';

/**
 * A line between two points, optionally dashed, optionally with an arrowhead.
 * Pass `points` and animate `end` from 0 to 1 to draw it.
 */
export interface ConnectorProps extends LineProps {
  dashed?: boolean;
  /** Dash pattern used when `dashed` is true. */
  dash?: number[];
  arrow?: boolean;
  arrowSize?: number;
}

export function Connector({dashed = false, dash = [8, 8], arrow = true, arrowSize = 11, ...rest}: ConnectorProps) {
  return <Line lineDash={dashed ? dash : []} endArrow={arrow} arrowSize={arrowSize} lineCap={'round'} {...rest} />;
}
