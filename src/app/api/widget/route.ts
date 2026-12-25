import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    new URL(req.url).origin ||
    "https://tokentrim.meterline.dev";

  const script = `(function(){
  var s = document.currentScript;
  if (!s) return;
  var box = document.createElement('div');
  box.style.cssText = 'font-family:system-ui,-apple-system,sans-serif;border:1px solid #1e293b;background:#090d11;color:#f8fafc;border-radius:12px;padding:16px 20px;max-width:460px;margin:16px 0;';
  box.innerHTML = '<div style="font-size:12px;color:#5eead4;font-weight:600;margin-bottom:4px;">TokenTrim by Meterline</div>'
    + '<div style="font-size:16px;font-weight:700;margin-bottom:6px;">Are you overpaying for frontier LLM tokens?</div>'
    + '<div style="font-size:13px;color:#94a3b8;margin-bottom:12px;">Audit model downgrades, prompt caching, batching & routing in 60 seconds.</div>'
    + '<a href="${origin}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#2dd4bf;color:#042f2e;font-weight:700;font-size:13px;padding:8px 14px;border-radius:8px;text-decoration:none;">Run Free Cost Audit &rarr;</a>';
  s.parentNode.insertBefore(box, s.nextSibling);
})();`;

  return new NextResponse(script, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
