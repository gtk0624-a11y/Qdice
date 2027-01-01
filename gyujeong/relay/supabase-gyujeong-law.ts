// 도디쌤의 규정줍줍 — 법령 중계 (Supabase Edge Function "gyujeong-law")
// © 김정환 · M.A.D.T
// 하는 일: 규정줍줍 화면이 국가법령정보센터 Open API(www.law.go.kr/DRF)를 부를 수 있게 대신 전달만 합니다.
//  - 브라우저는 법제처 서버를 직접 부를 수 없습니다(다른 사이트 호출 막힘 + 법제처가 Referer 헤더를 요구).
//  - 인증키(OC)는 화면에서 받아 그대로 넘기기만 하고, 이 코드는 키를 저장하지 않습니다.
//  - 법제처 DRF의 검색(lawSearch.do)·본문(lawService.do)만, 정해진 항목만 넘깁니다. 다른 주소로는 가지 않습니다.
// 참고: 헤더·안티봇 처리 방식은 korean-law-mcp(MIT, chrisryugj)의 fetch-with-retry·law-antibot을 참고했습니다.

const ALLOW_ORIGINS = ["https://gtk0624-a11y.github.io"];
const BASE = "https://www.law.go.kr/DRF/";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
const TARGETS = new Set(["law", "eflaw", "ordin", "admrul"]);
const PASS = ["query", "display", "page", "MST", "ID", "JO", "search", "knd", "nw", "efYd", "sort"];

function cors(origin: string): Record<string, string> {
  const ok = ALLOW_ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : ALLOW_ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}

function antibotPath(html: string): string | null {
  const a = html.match(/t:'([^']*)',h:'([^']*)'/);
  if (a) { const o = html.match(/o:'([^']*)'/); if (o) return a[1] + a[2] + o[1]; }
  const b = html.match(/o:'([^']*)',c:(\d+)},z=(\d+)/);
  if (b) { const o = b[1], c = +b[2], z = +b[3]; return o.slice(0, c) + o.slice(c + z); }
  return null;
}

async function fetchLaw(url: string): Promise<{ status: number; text: string }> {
  const headers = { "User-Agent": UA, "Referer": "https://www.law.go.kr/", "Accept": "application/json, text/plain, */*" };
  let cur = url;
  for (let hop = 0; hop < 4; hop++) {
    const ac = new AbortController(); const tm = setTimeout(() => ac.abort(), 15000);
    let r: Response;
    try { r = await fetch(cur, { headers, signal: ac.signal }); } finally { clearTimeout(tm); }
    const text = await r.text();
    if (!text.includes("location.assign")) return { status: r.status, text };
    const p = antibotPath(text); if (!p) return { status: r.status, text };
    const next = new URL(p, url);
    if (next.hostname !== "www.law.go.kr") return { status: 502, text: '{"error":"bad-redirect"}' };
    cur = next.toString();
  }
  return { status: 502, text: '{"error":"antibot"}' };
}

Deno.serve(async (req: Request) => {
  const h = cors(req.headers.get("origin") || "");
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  const json = (o: unknown, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { ...h, "Content-Type": "application/json; charset=utf-8" } });
  if (req.method !== "GET") return json({ error: "method" }, 405);
  const u = new URL(req.url);
  if (u.searchParams.get("ping") === "1") return json({ ok: true, name: "gyujeong-law" });
  const ep = u.searchParams.get("ep");
  const oc = u.searchParams.get("OC") || "";
  const target = u.searchParams.get("target") || "";
  if (ep !== "search" && ep !== "service") return json({ error: "ep" }, 400);
  if (!/^[A-Za-z0-9_.@\-]{2,64}$/.test(oc)) return json({ error: "oc" }, 400);
  if (!TARGETS.has(target)) return json({ error: "target" }, 400);
  const p = new URLSearchParams({ OC: oc, target, type: "JSON" });
  for (const k of PASS) { const v = u.searchParams.get(k); if (v != null && v.length <= 200) p.set(k, v); }
  const url = BASE + (ep === "search" ? "lawSearch.do" : "lawService.do") + "?" + p.toString();
  try {
    const r = await fetchLaw(url);
    return new Response(r.text, { status: r.status === 200 ? 200 : 502, headers: { ...h, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  } catch (e) {
    return json({ error: "upstream", detail: String((e as Error)?.message || e).slice(0, 120) }, 502);
  }
});
