import {Rect, Txt, type RectProps} from '@motion-canvas/2d';

/**
 * A single line of text, optionally on a pill. The wrapper is a layout Rect
 * so the same props work for captions, markers and annotations; `align`
 * decides which edge sits on `position`.
 */
export interface LabelProps extends RectProps {
  text: string;
  font: string;
  fontSize: number;
  fontWeight?: number;
  letterSpacing?: number;
  color: string;
  align?: 'left' | 'center' | 'right';
  pill?: {fill: string; padding: [number, number]; radius: number; stroke?: string; lineWidth?: number; shadow?: 'none'};
}

const OFFSET_X = {left: -1, center: 0, right: 1} as const;

export function Label({text, font, fontSize, fontWeight = 400, letterSpacing = 0, color, align = 'center', pill, ...rest}: LabelProps) {
  return (
    <Rect
      layout
      offset={[OFFSET_X[align], 0]}
      padding={pill ? pill.padding : 0}
      radius={pill ? pill.radius : 0}
      fill={pill ? pill.fill : null}
      {...(pill?.stroke ? {stroke: pill.stroke, lineWidth: pill.lineWidth ?? 1} : {})}
      shadowColor={pill && pill.shadow !== 'none' ? 'rgba(70,62,52,0.10)' : 'rgba(0,0,0,0)'}
      shadowBlur={pill && pill.shadow !== 'none' ? 30 : 0}
      shadowOffset={[0, pill && pill.shadow !== 'none' ? 8 : 0]}
      {...rest}
    >
      <Txt text={text} fontFamily={font} fontSize={fontSize} fontWeight={fontWeight} letterSpacing={letterSpacing} fill={color} />
    </Rect>
  );
}
