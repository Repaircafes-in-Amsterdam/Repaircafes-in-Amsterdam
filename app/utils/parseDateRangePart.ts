import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import customParseFormat from "dayjs/plugin/customParseFormat";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(customParseFormat);

dayjs.tz.setDefault("Europe/Amsterdam");

const formatsPerGranularity = {
  day: ["YYYY-MM-DD"],
  month: ["YYYY-MM"],
  year: ["YYYY"],
};

type ParsedPart = [dayjs.Dayjs, string] | null;

// The ranges come from the static café data and are checked for every event, while parsing them
// with a time zone is slow. So each part is parsed once per year. Dayjs objects are immutable, so
// sharing them is safe.
const cache = new Map<string, ParsedPart>();

export default function parseDateRangePart(
  part: string,
  year: number,
): ParsedPart {
  const key = `${part}|${year}`;
  if (!cache.has(key)) cache.set(key, parse(part, year));
  return cache.get(key)!;
}

function parse(part: string, year: number): ParsedPart {
  for (const [granularity, formats] of Object.entries(formatsPerGranularity)) {
    for (const format of formats) {
      // Check both the part and the part with the year
      for (const finalPart of [part, `${year}-${part}`]) {
        const date = dayjs(finalPart, format, true).tz();
        if (date.isValid()) {
          return [date, granularity];
        }
      }
    }
  }
  return null;
}
