export type DateRange = { start: Temporal.PlainDate; end: Temporal.PlainDate };

const DAY_FORMAT = /^(?:(\d{4})-)?(\d{2})-(\d{2})$/;
const MONTH_FORMAT = /^(?:(\d{4})-)?(\d{2})$/;
const YEAR_FORMAT = /^(\d{4})$/;

// Parses a day (2026-05-23 or 05-23), month (2026-05 or 05) or year (2026) to its first and last day.
// The provided year is used when the part doesn't have one.
export default function parseDateRangePart(
  part: string,
  year: number,
): DateRange | null {
  try {
    let match = part.match(DAY_FORMAT);
    if (match) {
      const day = Temporal.PlainDate.from(
        `${match[1] ?? year}-${match[2]}-${match[3]}`,
      );
      return { start: day, end: day };
    }

    match = part.match(MONTH_FORMAT);
    if (match) {
      const month = Temporal.PlainYearMonth.from(
        `${match[1] ?? year}-${match[2]}`,
      );
      return {
        start: month.toPlainDate({ day: 1 }),
        end: month.toPlainDate({ day: month.daysInMonth }),
      };
    }

    match = part.match(YEAR_FORMAT);
    if (match) {
      return {
        start: Temporal.PlainDate.from(`${match[1]}-01-01`),
        end: Temporal.PlainDate.from(`${match[1]}-12-31`),
      };
    }
  } catch (error) {
    // Dates that don't exist, like 02-30
    if (!(error instanceof RangeError)) throw error;
  }
  return null;
}
