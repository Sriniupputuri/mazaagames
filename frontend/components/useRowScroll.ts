import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Space inside a sideways-scrolling row for a card's hover zoom and the marks at its corner, which
 * the scroll box would cut off. The margins undo it: on the right (--room) the row reaches into the
 * page's side padding, at the top it lies over its heading (give that `relative z-10` if clickable).
 */
export const ROW_ROOM = "[--room:0.75rem] lg:[--room:2rem] pt-8 -mt-5 pb-3 pr-(--room) -mr-(--room)";

/**
 * A row that scrolls sideways: tells which way there is more to see, and scrolls most of a
 * screenful at a time. `count` is the number of items, so it re-checks when they change.
 */
export function useRowScroll<T extends HTMLElement>(count: number) {
  const rowRef = useRef<T>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const update = useCallback(() => {
    const row = rowRef.current;
    if (!row) return;
    setCanLeft(row.scrollLeft > 4);
    setCanRight(row.scrollLeft + row.clientWidth < row.scrollWidth - 4);
  }, []);

  // Besides scrolling: the row or its items changing size
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const ro = new ResizeObserver(update);
    ro.observe(row);
    if (row.lastElementChild) ro.observe(row.lastElementChild);
    return () => ro.disconnect();
  }, [update, count]);

  const scroll = useCallback((direction: 1 | -1) => {
    const row = rowRef.current;
    row?.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: "smooth" });
  }, []);

  return { rowRef, canLeft, canRight, update, scroll };
}
