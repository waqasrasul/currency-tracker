// Checks every link in provider-candidates.json and writes ONLY the ones that load into provider-links.json.
// The app shows a provider link only if it appears in provider-links.json (and is fresh), so an unchecked or
// failing link can never be revealed.
//   node scripts/check-links.mjs
// Env: CANDIDATES (default provider-candidates.json), OUT (default provider-links.json)
import fs from "node:fs";

const CANDIDATES = process.env.CANDIDATES || "provider-candidates.json";
const OUT = process.env.OUT || "provider-links.json";
const UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";
const TIMEOUT_MS = 20000;
const ATTEMPTS = 2;

const rootDomain = host => host.replace(/^www\./, "").split(".").slice(-2).join(".");

async function checkOnce(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: { "user-agent": UA, accept: "text/html,application/xhtml+xml", "accept-language": "en-GB,en;q=0.9" }
    });
    const finalUrl = new URL(res.url);
    if (finalUrl.protocol !== "https:") return { ok: false, why: `ends on non-https URL ${res.url}` };
    if (rootDomain(finalUrl.hostname) !== rootDomain(new URL(url).hostname))
      return { ok: false, why: `redirects to a different site (${finalUrl.hostname})` };
    if (!res.ok) return { ok: false, why: `HTTP ${res.status}` };
    const type = res.headers.get("content-type") || "";
    if (!/text\/html|application\/xhtml/i.test(type)) return { ok: false, why: `unexpected content-type ${type || "none"}` };
    return { ok: true, finalUrl: res.url, status: res.status };
  } catch (e) {
    return { ok: false, why: e.name === "AbortError" ? "timeout" : String(e.cause?.code || e.message) };
  } finally {
    clearTimeout(timer);
  }
}

async function check(url) {
  let last;
  for (let a = 1; a <= ATTEMPTS; a++) {
    last = await checkOnce(url);
    if (last.ok) return last;
    await new Promise(r => setTimeout(r, 1500));
  }
  return last;
}

const { links } = JSON.parse(fs.readFileSync(CANDIDATES, "utf8"));
const out = { checkedAt: new Date().toISOString(), links: {} };
let pass = 0, fail = 0;
for (const [name, url] of Object.entries(links)) {
  if (!/^https:\/\//.test(url)) { console.log(`SKIP  ${name}: not an https URL`); fail++; continue; }
  const r = await check(url);
  if (r.ok) {
    out.links[name] = { url, checkedAt: new Date().toISOString(), status: r.status };
    pass++;
    console.log(`OK    ${name.padEnd(22)} ${url}`);
  } else {
    fail++;
    console.log(`HIDE  ${name.padEnd(22)} ${url}  (${r.why})`);
  }
}
fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + "\n");
console.log(`\n${pass} verified, ${fail} hidden -> ${OUT}`);
