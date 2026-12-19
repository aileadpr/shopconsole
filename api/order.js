// Receives the order from the page instantly and forwards it to FormSubmit,
// which can take more than a minute to answer. The customer is not kept waiting.
const FORMSUBMIT = "https://formsubmit.co/ajax/702cbb6ef8df861316dc368824789996";

async function forward(data, site) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(FORMSUBMIT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json", Origin: site, Referer: site + "/" },
        body: JSON.stringify(data),
      });
      const txt = await r.text();
      console.log("formsubmit", data.order_id, r.status, txt.slice(0, 120));
      if (r.ok && /true/.test(txt)) return;
    } catch (e) { console.log("formsubmit error", data.order_id, String(e)); }
    await new Promise(r => setTimeout(r, 3000));
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") { res.status(405).end(); return; }
  let data = req.body;
  if (typeof data === "string") { try { data = JSON.parse(data); } catch (_) { data = null; } }
  if (!data || !data.order_id && !data._subject) { res.status(400).json({ ok: false }); return; }
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const site = "https://" + host;
  const job = forward(data, site);
  const ctx = globalThis[Symbol.for("@vercel/request-context")];
  const wu = ctx && ctx.get && ctx.get() && ctx.get().waitUntil;
  if (wu) { wu(job); res.status(200).json({ ok: true }); }
  else { res.status(200).json({ ok: true }); await job; }
};
