import { describe, expect, it } from "vitest";
import getPieLabels from "./getPieLabels";

const pie = { cx: 156, cy: 144, radius: 60 };

describe("getPieLabels", () => {
  it("puts labels next to their slice", () => {
    const [right, left] = getPieLabels(
      [
        { label: "Ja", value: 1 },
        { label: "Nee", value: 1 },
      ],
      pie,
    );
    expect(right).toMatchObject({ side: "right", x: 238, lines: ["Ja"] });
    expect(right.y).toBeCloseTo(144);
    expect(left).toMatchObject({ side: "left", x: 74 });
  });

  it("moves labels of small slices apart", () => {
    const labels = getPieLabels(
      [
        { label: "Zaterdag", value: 36 },
        { label: "Zondag", value: 1 },
        { label: "Meerdere", value: 3 },
        { label: "Anders", value: 1 },
      ],
      pie,
    )
      .filter(({ side }) => side === "left")
      .sort((a, b) => a.y - b.y);
    expect(labels.length).toBeGreaterThan(2);
    labels.slice(1).forEach((label, index) => {
      const above = labels[index];
      expect(label.y - above.y).toBeGreaterThanOrEqual(
        (label.height + above.height) / 2,
      );
    });
  });

  it("wraps long labels and keeps them within the chart", () => {
    const [label] = getPieLabels(
      [
        { label: "Meerdere keren per week", value: 1 },
        { label: "Wekelijks", value: 1 },
      ],
      pie,
    );
    expect(label.lines).toEqual(["Meerdere keren", "per week"]);
    expect(label.x + 14 * 7.7).toBeLessThanOrEqual(312);
  });
});
