const LINE_HEIGHT = 14;
const LABEL_GAP = 4;
const PIE_GAP = 22;
// An estimate for the font size of 12, since text can't be measured before it's drawn
const CHARACTER_WIDTH = 7.7;
// Between the text and the side of the chart, and between the text and its line
const MARGIN = 8;
const MAX_CHARACTERS = 14;

export type PieLabel = {
  /** The name in one or two lines, the percentage goes below it */
  lines: string[];
  side: "left" | "right";
  /** Where the text starts (right) or ends (left), and its vertical middle */
  x: number;
  y: number;
  height: number;
  /** Where the line to the label starts, on the edge of the pie */
  edgeX: number;
  edgeY: number;
};

function wrap(label: string): string[] {
  const middle = label.length / 2;
  const spaces = [...label.matchAll(/ /g)].map(({ index }) => index);
  if (label.length <= MAX_CHARACTERS || spaces.length === 0) return [label];
  const split = spaces.reduce((best, space) =>
    Math.abs(space - middle) < Math.abs(best - middle) ? space : best,
  );
  return [label.slice(0, split), label.slice(split + 1)];
}

/**
 * Where to put the labels around a pie chart that starts at the top and goes clockwise. Labels of
 * small slices are moved apart, and long ones are kept within the chart.
 */
export default function getPieLabels(
  slices: { label: string; value: number }[],
  { cx, cy, radius }: { cx: number; cy: number; radius: number },
): PieLabel[] {
  const total = slices.reduce((sum, { value }) => sum + value, 0);
  const distance = radius + PIE_GAP;
  let before = 0;

  const labels = slices.map(({ label, value }): PieLabel => {
    const angle =
      total === 0 ? 0 : ((before + value / 2) / total) * 2 * Math.PI;
    before += value;
    const lines = wrap(label);
    return {
      lines,
      side: Math.sin(angle) >= 0 ? "right" : "left",
      x: cx + distance * Math.sin(angle),
      y: cy - distance * Math.cos(angle),
      height: (lines.length + 1) * LINE_HEIGHT,
      edgeX: cx + radius * Math.sin(angle),
      edgeY: cy - radius * Math.cos(angle),
    };
  });

  for (const side of ["left", "right"] as const) {
    const column = labels
      .filter((label) => label.side === side)
      .sort((a, b) => a.y - b.y);
    const getSpace = (above: PieLabel, below: PieLabel) =>
      (above.height + below.height) / 2 + LABEL_GAP;

    // Down from the top, and then back up when that goes past the bottom
    column.forEach((label, index) => {
      const above = column[index - 1];
      const min = above ? above.y + getSpace(above, label) : label.height / 2;
      label.y = Math.max(label.y, min);
    });
    column.toReversed().forEach((label, index, reversed) => {
      const below = reversed[index - 1];
      const max = below
        ? below.y - getSpace(label, below)
        : 2 * cy - label.height / 2;
      label.y = Math.min(label.y, max);
    });

    for (const label of column) {
      // Moved labels stay outside of the pie
      const outside = Math.sqrt(
        Math.max(0, distance ** 2 - (label.y - cy) ** 2),
      );
      const width =
        Math.max(...label.lines.map(({ length }) => length)) * CHARACTER_WIDTH;
      const offset = Math.max(
        0,
        Math.min(
          Math.max(Math.abs(label.x - cx), outside),
          cx - width - MARGIN,
        ),
      );
      label.x = side === "right" ? cx + offset : cx - offset;
    }
  }

  return labels;
}
