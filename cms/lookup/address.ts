import type { Cafe } from "../payload-types";

export type FoundAddress = Pick<Cafe, "address" | "city"> &
  Partial<Pick<Cafe, "postcode" | "district" | "latitude" | "longitude">>;

export type AddressResult = {
  /** Whether the first one is the address that was asked for, instead of something similar. */
  isExact: boolean;
  addresses: FoundAddress[];
};

type PdokAddress = {
  straatnaam: string;
  huisnummer: number;
  /** With the letter and addition, like 48A-2 */
  huis_nlt: string;
  postcode?: string;
  woonplaatsnaam: string;
  wijkcode?: string;
  centroide_ll: string;
};

// PDOK is the address service of the Dutch government, https://api.pdok.nl/bzk/locatieserver/search/v3_1/ui/
const PDOK_URL = "https://api.pdok.nl/bzk/locatieserver/search/v3_1";
const PDOK_FIELDS =
  "straatnaam,huisnummer,huis_nlt,postcode,woonplaatsnaam,wijkcode,centroide_ll";
export const TIMEOUT = 8_000;
const MAX_SUGGESTIONS = 5;

// The neighbourhood codes of Amsterdam (0363) start with the letter of the district
const DISTRICT_LETTERS: Record<string, Cafe["district"]> = {
  A: "Centrum",
  E: "West",
  F: "Nieuw-West",
  K: "Zuid",
  M: "Oost",
  N: "Noord",
  S: "Weesp",
  T: "Zuidoost",
};

function getDistrict({ wijkcode, woonplaatsnaam }: PdokAddress) {
  const letter = wijkcode?.match(/^WK0363([A-Z])/)?.[1];
  if (letter) return DISTRICT_LETTERS[letter];
  // A municipality of its own
  return woonplaatsnaam === "Diemen" ? "Diemen" : undefined;
}

/** Only the letters and digits, to compare texts that are written a bit differently. */
export const simplify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[^a-z0-9]/gi, "")
    .toLowerCase();

/** Splits "Buurthuis, Dorpsstraat 5-7" into the street, the first house number and what's after it. */
export function parseAddress(address: string) {
  const match = address.match(/^(.*?\p{L}.*?)\s+(\d+)\s*-?\s*(\p{L}{1,2}\b)?/u);
  if (!match) return;
  const [, beforeNumber, number, addition = ""] = match;
  const street = beforeNumber.split(",").at(-1)!.trim();
  return { street, number: Number(number), addition };
}

function convert(found: PdokAddress): FoundAddress {
  const [longitude, latitude] = found.centroide_ll
    .match(/[\d.]+/g)!
    .map((degrees) => Number(Number(degrees).toFixed(6)));
  return {
    address: `${found.straatnaam} ${found.huis_nlt}`,
    postcode: found.postcode?.replace(/^(\d{4})/, "$1 "),
    city: found.woonplaatsnaam,
    district: getDistrict(found),
    latitude,
    longitude,
  };
}

type PdokResponse = {
  response: { docs: PdokAddress[] };
  /** Pairs of a name and a value, only from /suggest */
  spellcheck?: { collations: (string | { collationQuery: string })[] };
};

async function askPdok(
  path: "free" | "suggest",
  query: string,
): Promise<PdokResponse> {
  const params = new URLSearchParams({
    q: query,
    fq: "type:adres",
    fl: PDOK_FIELDS,
    rows: "25",
  });
  const response = await fetch(`${PDOK_URL}/${path}?${params}`, {
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) throw new Error(`PDOK responded with ${response.status}`);
  return response.json();
}

/** Always finds something, also when it's not the right address. */
const search = async (query: string) =>
  (await askPdok("free", query)).response.docs;

/** Finds similar addresses, also with a typo in the street. */
async function suggest(query: string): Promise<FoundAddress[]> {
  let { response, spellcheck } = await askPdok("suggest", query);
  const corrected = spellcheck?.collations.find(
    (value) => typeof value === "object",
  );
  if (!response.docs.length && corrected)
    ({ response } = await askPdok("suggest", corrected.collationQuery));
  return response.docs.slice(0, MAX_SUGGESTIONS).map(convert);
}

/** Looks up the postcode, district and coordinates of an address. */
export async function findAddress(
  address: string,
  city: string,
  postcode = "",
): Promise<AddressResult> {
  const parsed = parseAddress(address);
  if (!parsed)
    return {
      isExact: false,
      addresses: await suggest(`${address} ${city}`),
    };

  const { street, number, addition } = parsed;
  // Check whether it's really this address. Only the last word of the
  // street, since we write A.J. Ernststraat and they Arent Janszoon Ernststraat.
  const isSame = ({ straatnaam, huisnummer, woonplaatsnaam }: PdokAddress) =>
    huisnummer === number &&
    simplify(woonplaatsnaam) === simplify(city) &&
    simplify(street).endsWith(simplify(straatnaam.split(" ").at(-1)!));
  const hasAddition = ({ huis_nlt }: PdokAddress) =>
    simplify(huis_nlt) === simplify(`${number}${addition}`);

  const withAddition = `${street} ${number}${addition}`;
  let same = (await search(`${withAddition} ${postcode} ${city}`)).filter(
    isSame,
  );
  // The postcode can still be the one of a previous address
  if (!same.length && postcode)
    same = (await search(`${withAddition} ${city}`)).filter(isSame);
  // They don't know every addition, like 48hs
  if (!same.length && addition)
    same = (await search(`${street} ${number} ${city}`)).filter(isSame);
  const best = same.find(hasAddition) ?? same[0];
  return best
    ? { isExact: true, addresses: [convert(best)] }
    : {
        isExact: false,
        addresses: await suggest(`${street} ${number} ${city}`),
      };
}
