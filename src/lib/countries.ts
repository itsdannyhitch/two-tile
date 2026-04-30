// ISO 3166-1 alpha-2 → display name. Trimmed to a globally relevant subset.
export const COUNTRY_NAMES: Record<string, string> = {
  AE: "United Arab Emirates", AF: "Afghanistan", AR: "Argentina", AT: "Austria",
  AU: "Australia", BD: "Bangladesh", BE: "Belgium", BG: "Bulgaria", BR: "Brazil",
  CA: "Canada", CH: "Switzerland", CL: "Chile", CN: "China", CO: "Colombia",
  CZ: "Czechia", DE: "Germany", DK: "Denmark", EC: "Ecuador", EG: "Egypt",
  ES: "Spain", ET: "Ethiopia", FI: "Finland", FR: "France", GB: "United Kingdom",
  GH: "Ghana", GR: "Greece", HK: "Hong Kong", HU: "Hungary", ID: "Indonesia",
  IE: "Ireland", IL: "Israel", IN: "India", IQ: "Iraq", IR: "Iran",
  IT: "Italy", JP: "Japan", KE: "Kenya", KR: "South Korea", LK: "Sri Lanka",
  MA: "Morocco", MX: "Mexico", MY: "Malaysia", NG: "Nigeria", NL: "Netherlands",
  NO: "Norway", NP: "Nepal", NZ: "New Zealand", PE: "Peru", PH: "Philippines",
  PK: "Pakistan", PL: "Poland", PT: "Portugal", RO: "Romania", RS: "Serbia",
  RU: "Russia", SA: "Saudi Arabia", SE: "Sweden", SG: "Singapore", TH: "Thailand",
  TR: "Türkiye", TW: "Taiwan", UA: "Ukraine", US: "United States", VN: "Vietnam",
  ZA: "South Africa",
};

export function countryName(code: string | null | undefined): string {
  if (!code) return "Somewhere on Earth";
  return COUNTRY_NAMES[code.toUpperCase()] ?? code.toUpperCase();
}

// Pull the visitor's country code from edge / proxy headers. We try several
// well-known headers (Vercel, Cloudflare, generic).
export function inferCountry(headers: Headers): string | null {
  const candidates = [
    headers.get("x-vercel-ip-country"),
    headers.get("cf-ipcountry"),
    headers.get("x-country-code"),
  ];
  for (const c of candidates) {
    if (c && /^[A-Z]{2}$/i.test(c)) return c.toUpperCase();
  }
  return null;
}

export function inferIp(headers: Headers): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "0.0.0.0";
}
