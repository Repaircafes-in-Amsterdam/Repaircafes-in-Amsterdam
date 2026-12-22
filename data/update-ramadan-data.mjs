import saveJSON from "./saveJSON.mjs";

const NUM_YEARS = 5;

const ramadans = [];
const hijriYear = await getCurrentHijriYear();

// get next 5 years of Ramadan data
for (let i = 0; i < NUM_YEARS; i++) {
  const year = hijriYear + i;
  const ramadan = await getRamadan(year);
  ramadans.push(ramadan);
}
saveJSON("ramadan-data.json", ramadans);

async function getCurrentHijriYear() {
  const url = "https://api.aladhan.com/v1/currentIslamicYear";
  const response = await fetch(url);
  const { data } = await response.json();
  return data;
}

function getDate(dayData) {
  const { date, format } = dayData.gregorian;
  if (format !== "DD-MM-YYYY") {
    throw new Error(`Unexpected Ramadan date format: ${format}`);
  }
  return date.split("-").reverse().join("-");
}

async function getRamadan(hijriYear) {
  const ramadanMonth = 9;
  const url = `https://api.aladhan.com/v1/hToGCalendar/${ramadanMonth}/${hijriYear}`;

  const response = await fetch(url);
  const { data } = await response.json();
  if (!data) {
    throw new Error("Error getting Ramadan data");
  }
  const startDate = getDate(data[0]);
  const endDate = getDate(data.at(-1));
  return {
    startDate,
    endDate,
  };
}
