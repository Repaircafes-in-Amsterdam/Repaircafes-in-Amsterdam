type Address = { address: string; city: string };

// Most are in Amsterdam, so only mention the city when it's another one.
export function getAddressText({ address, city }: Address) {
  return city === "Amsterdam" ? address : `${address}, ${city}`;
}

export function getMapsLink({ address, city }: Address) {
  return `https://maps.google.com?q=${encodeURIComponent(`${address} ${city}`)}`;
}
