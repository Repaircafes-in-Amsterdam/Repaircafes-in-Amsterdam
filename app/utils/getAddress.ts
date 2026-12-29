type Address = { address: string; city: string };

/** What visitors see: most are in Amsterdam, so it only mentions other cities. */
export function getShortAddress({ address, city }: Address) {
  return !city || city === "Amsterdam" ? address : `${address}, ${city}`;
}

export function getFullAddress({ address, city }: Address) {
  return `${address}, ${city}`;
}

export function getMapsLink({ address, city }: Address) {
  return `https://maps.google.com?q=${encodeURIComponent(`${address} ${city}`)}`;
}
