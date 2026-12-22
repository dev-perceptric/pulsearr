// Downloads the files src/lib/network.ts reads into geo/: which country and which network an address belongs to. Run
// by the image build (npm run geo). DB-IP Lite, free under CC BY 4.0 with a link back, which the Countries card has.
// A new file comes out each month; in its first hours last month's is used.
import { mkdir, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";

const MAGIC = Buffer.from("\xab\xcd\xefMaxMind.com", "latin1");
const now = new Date();
const months = [0, 1].map((back) => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)).toISOString().slice(0, 7));

async function get(kind) {
  let why = "";
  for (const month of months) {
    for (let tries = 1; tries <= 3; tries++) {
      try {
        const res = await fetch(`https://download.db-ip.com/free/dbip-${kind}-lite-${month}.mmdb.gz`, { signal: AbortSignal.timeout(60_000) });
        why = `${month}: ${res.status}`;
        if (res.status === 404) break;
        if (res.ok) {
          const file = gunzipSync(Buffer.from(await res.arrayBuffer()));
          if (file.lastIndexOf(MAGIC) < 0) throw new Error("not a lookup file");
          await writeFile(`geo/${kind}.mmdb`, file);
          console.log(`geo/${kind}.mmdb, ${month}, ${(file.length / 1e6).toFixed(1)} MB`);
          return;
        }
      } catch (e) {
        why = `${month}: ${e.message}`;
      }
      await new Promise((r) => setTimeout(r, tries * 2000));
    }
  }
  console.error(`WARNING: no ${kind} file (${why}). Visits go without it until the next build.`);
}

await mkdir("geo", { recursive: true });
await Promise.all(["country", "asn"].map(get));
