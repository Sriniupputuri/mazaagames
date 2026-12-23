"use client";

import { Icon, type IconProps } from "@iconify/react";

/**
 * Moves an icon so its drawing, not its square canvas, is in the middle. Emoji icons like the
 * gem or the racing car are drawn low in their canvas and look out of line beside text.
 */
function centre(el: Element | null) {
  if (!(el instanceof SVGSVGElement)) return; // still loading, or the fallback
  const canvas = el.viewBox.baseVal;
  const art = el.getBBox();
  if (!canvas?.height || !art.height) return;
  // Only the part inside the canvas is visible
  const middle = (from: number, size: number, start: number, length: number) =>
    (Math.max(from, start) + Math.min(from + size, start + length)) / 2 - (start + length / 2);
  const dx = middle(art.x, art.width, canvas.x, canvas.width) / canvas.width;
  const dy = middle(art.y, art.height, canvas.y, canvas.height) / canvas.height;
  el.style.translate = `${-dx * 100}% ${-dy * 100}%`;
}

export default function CenteredIcon(props: IconProps) {
  // key: a different icon is a new element, so it gets measured again
  return <Icon key={String(props.icon)} {...props} ref={centre as never} />;
}
