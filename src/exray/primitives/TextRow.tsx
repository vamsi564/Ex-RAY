import {Rect, Txt, type RectProps} from '@motion-canvas/2d';
import type {ReferenceReceiver} from '@motion-canvas/core';

/**
 * A single row of text segments laid out by Motion Canvas, each with its own
 * size, weight, colour and opacity, so the caller can reveal them one by one
 * without measuring text. Domain-neutral: strings and styles only.
 */
export interface TextRowSegment {
  text: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  opacity?: number;
  ref?: ReferenceReceiver<Txt>;
}

export interface TextRowProps extends RectProps {
  font: string;
  gap: number;
  align?: 'left' | 'center' | 'right';
  segments: TextRowSegment[];
}

const OFFSET_X = {left: -1, center: 0, right: 1} as const;

export function TextRow({font, gap, align = 'center', segments, ...rest}: TextRowProps) {
  return (
    <Rect layout direction={'row'} alignItems={'center'} gap={gap} offset={[OFFSET_X[align], 0]} {...rest}>
      {segments.map(s => (
        <Txt ref={s.ref} text={s.text} fontFamily={font} fontSize={s.fontSize} fontWeight={s.fontWeight} fill={s.color} opacity={s.opacity ?? 1} />
      ))}
    </Rect>
  );
}
