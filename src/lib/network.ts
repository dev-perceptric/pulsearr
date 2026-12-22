// What an address says about a visitor: the country, and whether it belongs to a rented server, where a "browser" is
// almost always a bot. Looked up in two files on our own server (scripts/geo.mjs, DB-IP Lite), so no address leaves it.
// The lookup follows Umami's and the list of networks is FounderData's (THIRD_PARTY_NOTICES.md).
import { join } from "node:path";
import { open, validate, type AsnResponse, type CountryResponse, type Reader } from "maxmind";

/** Networks that rent servers. Ones that carry people stay out: iCloud Private Relay, Cloudflare WARP, consumer VPNs,
 *  mobile and home internet. */
export const HOSTING: ReadonlySet<number> = new Set([
  16509, 14618, // Amazon
  396982, // Google Cloud
  8075, // Microsoft Azure
  14061, // DigitalOcean
  24940, 213230, // Hetzner
  16276, // OVH
  63949, // Linode
  31898, // Oracle Cloud
  20473, // Vultr
  51167, // Contabo
  12876, // Scaleway
  45102, // Alibaba Cloud
  132203, // Tencent Cloud
  60781, // Leaseweb
]);

type Files = { country: Pick<Reader<CountryResponse>, "get"> | null; asn: Pick<Reader<AsnResponse>, "get"> | null };
let files: Promise<Files> | null = null;

const load = <T extends CountryResponse | AsnResponse>(name: string) =>
  open<T>(join(process.cwd(), "geo", name)).catch((e: unknown) => {
    console.error(`${name} didn't open, so visits go without it:`, e instanceof Error ? e.message : e);
    return null;
  });

/** Opened once per server; the files are read whole (18 MB). */
const opened = () => (files ??= Promise.all([load<CountryResponse>("country.mmdb"), load<AsnResponse>("asn.mmdb")]).then(([country, asn]) => ({ country, asn })));

export const geoReady = async () => {
  const f = await opened();
  return !!f.country && !!f.asn;
};

export type Network = { country: string | null; hosting: boolean };

export async function networkOf(ip: string, from?: Files): Promise<Network> {
  if (!validate(ip)) return { country: null, hosting: false };
  try {
    const f = from ?? (await opened());
    const code = f.country?.get(ip)?.country?.iso_code ?? "";
    // ZZ is the file's own "nowhere".
    return { country: /^[A-Z]{2}$/.test(code) && code !== "ZZ" ? code : null, hosting: HOSTING.has(f.asn?.get(ip)?.autonomous_system_number ?? 0) };
  } catch (e) {
    console.error("Address lookup failed:", e instanceof Error ? e.message : e);
    return { country: null, hosting: false };
  }
}
