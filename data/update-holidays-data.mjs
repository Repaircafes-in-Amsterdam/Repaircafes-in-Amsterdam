import saveJSON from "./saveJSON.mjs";

updateData("https://openholidaysapi.org/PublicHolidays?", "holidays-data.json");

updateData(
  "https://openholidaysapi.org/SchoolHolidays?",
  "school-holidays-data.json",
);

async function updateData(url, fileName, transform) {
  const today = Temporal.Now.plainDateISO();
  const validFrom = today.toString();
  const validTo = today.add({ years: 2 }).toString();

  const country = "NL";

  const params = new URLSearchParams({
    validFrom,
    validTo,
    countryIsoCode: country,
    languageIsoCode: country,
    subdivisionCode: "NL-NH-AD",
  });

  const response = await fetch(url + params.toString());
  const list = await response.json();
  const transformedList = transform ? transform(list) : list;
  const cleanedList = transformedList.map((item) => ({
    name: item.name[0].text,
    startDate: item.startDate,
    endDate: item.endDate, // the last day of the holiday
  }));
  saveJSON(fileName, cleanedList);
}
