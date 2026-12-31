"use client";

import { useMemo } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { LabeledBucket } from "./types";
import getPieLabels from "@/app/utils/stats/getPieLabels";
import { colors, chartColors } from "@/colors.mjs";

const PIE_COLORS = chartColors;

type PieLabelProps = {
  cx?: number;
  cy?: number;
  outerRadius?: number | string;
  percent?: number;
  index?: number;
};

type PieChartCardProps = {
  title: string;
  buckets: LabeledBucket[];
  locale: string;
  /** Explains a term, shown below the chart */
  note?: string;
};

function formatPercent(value: number, locale: string) {
  return value.toLocaleString(locale, {
    style: "percent",
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function renderPieLabel(data: LabeledBucket[], locale: string) {
  return function PieSliceLabel({
    cx = 0,
    cy = 0,
    outerRadius = 0,
    percent = 0,
    index = 0,
  }: PieLabelProps) {
    const label = getPieLabels(data, { cx, cy, radius: Number(outerRadius) })[
      index
    ];
    if (!label) return null;
    const { lines, side, x, y, height, edgeX, edgeY } = label;
    const textX = side === "right" ? x + 3 : x - 3;
    const lineHeight = height / (lines.length + 1);
    const getLineY = (line: number) =>
      y - height / 2 + lineHeight * (line + 0.5);

    return (
      <g>
        <line
          x1={edgeX}
          y1={edgeY}
          x2={x}
          y2={y}
          stroke={colors.blue.DEFAULT}
        />
        <text
          textAnchor={side === "right" ? "start" : "end"}
          dominantBaseline="central"
          fill={colors.blue.DEFAULT}
          fontSize={12}
        >
          {lines.map((line, index) => (
            <tspan key={index} x={textX} y={getLineY(index)}>
              {line}
            </tspan>
          ))}
          <tspan
            x={textX}
            y={getLineY(lines.length)}
            fill={colors.orange.DEFAULT}
            fontSize={11}
          >
            {formatPercent(percent, locale)}
          </tspan>
        </text>
      </g>
    );
  };
}

export default function PieChartCard({
  title,
  buckets,
  locale,
  note,
}: PieChartCardProps) {
  const numberFormatter = useMemo(
    () => new Intl.NumberFormat(locale),
    [locale],
  );
  const data = useMemo(
    () => buckets.filter((bucket) => bucket.value > 0),
    [buckets],
  );
  const total = useMemo(
    () => data.reduce((sum, bucket) => sum + bucket.value, 0),
    [data],
  );

  return (
    <article className="border-blue border-2 bg-white">
      <div className="bg-blue flex items-center justify-between gap-3 px-3 py-2 text-white">
        <h2 className="font-bold">{title}</h2>
      </div>
      <div className="bg-blue-250 relative h-72">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 16, right: 44, bottom: 16, left: 44 }}>
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              startAngle={90}
              endAngle={-270}
              outerRadius="54%"
              labelLine={false}
              label={renderPieLabel(data, locale)}
              isAnimationActive={false}
            >
              {data.map((bucket, index) => (
                <Cell
                  key={bucket.id}
                  fill={PIE_COLORS[index % PIE_COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => {
                const numericValue = Number(value);

                return [
                  `${numberFormatter.format(numericValue)} (${formatPercent(
                    total === 0 ? 0 : numericValue / total,
                    locale,
                  )})`,
                ];
              }}
              contentStyle={{
                borderRadius: "0",
                border: `2px solid ${colors.blue.DEFAULT}`,
                boxShadow: "none",
                color: colors.blue.DEFAULT,
              }}
              itemStyle={{ color: colors.blue.DEFAULT }}
            />
          </PieChart>
        </ResponsiveContainer>
        {note && (
          <p className="absolute inset-x-3 bottom-2 text-center text-xs">
            {note}
          </p>
        )}
      </div>
    </article>
  );
}
