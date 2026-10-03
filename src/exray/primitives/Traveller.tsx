import {Circle, Txt, type CircleProps} from '@motion-canvas/2d';

/**
 * A small marker that the caller moves along a path (bind `position` to a
 * curve point). Optional label rides above it. Knows nothing about what it
 * represents.
 */
export interface TravellerProps extends CircleProps {
  radius: number;
  font: string;
  label?: {text: string; fontSize: number; fontWeight: number; color: string; offsetY: number};
}

export function Traveller({radius, font, label, ...rest}: TravellerProps) {
  return (
    <Circle size={radius * 2} {...rest}>
      {label && (
        <Txt text={label.text} position={[0, label.offsetY]} fontFamily={font} fontSize={label.fontSize} fontWeight={label.fontWeight} fill={label.color} />
      )}
    </Circle>
  );
}
