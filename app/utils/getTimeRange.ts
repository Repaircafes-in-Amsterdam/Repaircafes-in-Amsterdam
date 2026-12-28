type Times = { startTime?: string | null; endTime?: string | null };

/** Stored as 09:30, shown as 9:30 */
export const showTime = (time: string): string => time.replace(/^0(?=\d:)/, "");

// A draft in the admin can miss a time
const formatTime = (time?: string | null) => (time ? showTime(time) : "?");

/** Like "9:30 - 12:00" */
export default function getTimeRange({ startTime, endTime }: Times): string {
  return `${formatTime(startTime)} - ${formatTime(endTime)}`;
}
