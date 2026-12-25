import parseDateRangePart from "./parseDateRangePart";

export default function isDateInRange(
  date: Temporal.PlainDate,
  range: string,
): boolean {
  const [startPart, endPart] = range.split(":");

  const first = parseDateRangePart(startPart, date.year);
  if (!first) {
    throw Error("Invalid start range: " + startPart);
  }
  const last = endPart ? parseDateRangePart(endPart, date.year) : first;
  if (!last) {
    throw Error("Invalid end range: " + endPart);
  }

  const afterStart = Temporal.PlainDate.compare(date, first.start) >= 0;
  const beforeEnd = Temporal.PlainDate.compare(date, last.end) <= 0;

  // A range like 12:01 crosses the new year, so it covers both the end and the start of the year
  const crossesNewYear =
    first.start.year === last.end.year &&
    Temporal.PlainDate.compare(first.start, last.end) > 0;

  return crossesNewYear ? afterStart || beforeEnd : afterStart && beforeEnd;
}
