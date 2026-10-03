import {Rect, Txt, type RectProps} from '@motion-canvas/2d';

/**
 * A rounded card with an accent bar, a title and an optional subtitle.
 * It knows nothing about what the node represents: every colour, size and
 * string is a prop. Forward `ref`, `position`, `opacity`, `scale` like any Rect.
 */
export interface ArchitectureNodeProps extends Omit<RectProps, 'width' | 'height'> {
  title: string;
  subtitle?: string;
  width: number;
  height: number;
  accent: string;
  accentBar?: number;
  font: string;
  titleSize: number;
  subtitleSize: number;
  titleColor: string;
  subtitleColor: string;
}

export function ArchitectureNode({
  title,
  subtitle,
  width,
  height,
  accent,
  accentBar = 4,
  font,
  titleSize,
  subtitleSize,
  titleColor,
  subtitleColor,
  ...rest
}: ArchitectureNodeProps) {
  const textX = -width / 2 + 46;
  return (
    <Rect
      width={width}
      height={height}
      shadowColor={'rgba(70,62,52,0.08)'}
      shadowBlur={28}
      shadowOffset={[0, 8]}
      {...rest}
    >
      <Rect position={[-width / 2 + 22, 0]} width={accentBar} height={height - 40} radius={accentBar / 2} fill={accent} />
      <Txt
        text={title}
        position={[textX, subtitle ? -14 : 0]}
        offset={[-1, 0]}
        fontFamily={font}
        fontSize={titleSize}
        fontWeight={700}
        fill={titleColor}
      />
      {subtitle && (
        <Txt
          text={subtitle}
          position={[textX, 18]}
          offset={[-1, 0]}
          fontFamily={font}
          fontSize={subtitleSize}
          fontWeight={400}
          fill={subtitleColor}
        />
      )}
    </Rect>
  );
}
