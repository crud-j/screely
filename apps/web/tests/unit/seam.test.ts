import { expect, it } from "vitest";
import { seamGeometry } from "../../app/_landing/seam";

it.each([
  { width: 320, height: 568, start: 20 },
  { width: 667, height: 375, start: 20 },
  { width: 1440, height: 900, start: 66 },
])("keeps the cloth and library aligned at $width px", (size) => {
  const { width, height, start } = size;
  const rest = seamGeometry(size, 0, 0);
  expect(rest.x).toBe(start);
  const partial = seamGeometry(size, 0.6, 0);
  expect(partial.x).toBeCloseTo(start + (width - start) * 0.6);
  expect(partial.edge).toContain(` ${partial.x} ${height / 2} C`);
  expect(partial.clip).toContain(partial.edge);
  expect(partial.gather).toBeGreaterThan(rest.gather);
  const open = seamGeometry(size, 1, 0);
  expect(open.x).toBeGreaterThan(width);
  expect(open.clip).toBe("none");
  // Even the trailing ends of the fold leave the viewport before it disappears.
  expect(parseFloat(open.edge.slice(1))).toBeGreaterThan(width);
});

it("changes the folds on reversal without pulling the tab away from the pointer", () => {
  const size = { width: 390, height: 844, start: 20 };
  const opening = seamGeometry(size, 0.5, 0.1);
  const closing = seamGeometry(size, 0.5, -0.1);
  expect(opening.x).toBe(closing.x);
  expect(opening.gather).toBeGreaterThan(closing.gather);
  expect(opening.angle).not.toBe(closing.angle);
  expect(opening.clip).not.toBe(closing.clip);
});
