import {Rect, Txt, type RectProps} from '@motion-canvas/2d';

/**
 * A highlight ring around a region, with a badge above it. The ring is the
 * node you animate (fade it in, pulse its scale). The state it represents
 * is just a colour and a badge text here; meaning stays upstream.
 */
export interface ChangeIndicatorBadge {
  text: string;
  /** Vertical offset of the badge centre from the ring centre. */
  offsetY: number;
  fill: string;
  textColor: string;
  fontSize: number;
  padding: [number, number];
  radius: number;
}

export interface ChangeIndicatorProps extends Omit<RectProps, 'width' | 'height'> {
  width: number;
  height: number;
  color: string;
  lineWidth: number;
  font: string;
  badge: ChangeIndicatorBadge;
}

export function ChangeIndicator({width, height, color, lineWidth, font, badge, ...rest}: ChangeIndicatorProps) {
  return (
    <Rect width={width} height={height} stroke={color} lineWidth={lineWidth} {...rest}>
      <Rect layout position={[0, badge.offsetY]} padding={badge.padding} radius={badge.radius} fill={badge.fill}>
        <Txt text={badge.text} fontFamily={font} fontSize={badge.fontSize} fontWeight={700} letterSpacing={1.6} fill={badge.textColor} />
      </Rect>
    </Rect>
  );
}
