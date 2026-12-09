// Usage: node render_post.js <background.jpg> "<post text>" <out.png> [logo.jpg]
// Renders a 1080x1080 square PNG: full-bleed photo (cropped to fill, not darkened) with a white
// "shared post" card: round logo, bold "Abolition Network", then the post text underneath.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const [bg, text, out, logoArg] = process.argv.slice(2);
if (!bg || !text || !out) { console.error('usage: node render_post.js bg.jpg "text" out.png [logo.jpg]'); process.exit(1); }
const logo = logoArg || path.join(__dirname, '..', 'logo.jpg');
const dataUrl = f => 'data:image/' + (f.toLowerCase().endsWith('png') ? 'png' : 'jpeg') + ';base64,' + fs.readFileSync(f).toString('base64');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Type size shrinks with length so nothing is cut off.
const n = text.length;
const size = n <= 90 ? 54 : n <= 140 ? 48 : n <= 190 ? 42 : n <= 250 ? 36 : 30;

const html = `<html><body style="margin:0;width:1080px;height:1080px;position:relative;overflow:hidden;
 font-family:'Inter','Helvetica Neue','Liberation Sans','DejaVu Sans',Arial,sans-serif">
 <img src="${dataUrl(bg)}" style="position:absolute;inset:0;width:1080px;height:1080px;object-fit:cover">
 <div id="card" style="position:absolute;left:70px;width:940px;top:50%;transform:translateY(-50%);box-sizing:border-box;
   background:#fff;border-radius:14px;padding:48px 56px 54px;box-shadow:0 6px 24px rgba(0,0,0,.25)">
   <div style="display:flex;align-items:center;gap:18px;margin-bottom:28px">
     <img src="${dataUrl(logo)}" style="width:84px;height:84px;border-radius:50%;object-fit:cover">
     <div style="font-size:32px;font-weight:700;color:#0f1419">Abolition Network</div>
   </div>
   <div style="font-size:${size}px;line-height:1.3;color:#0f1419">${esc(text)}</div>
 </div></body></html>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  await p.setContent(html);
  const box = await (await p.$('#card')).boundingBox();
  if (box.y < 20 || box.y + box.height > 1060) console.warn('WARNING: card is tall (' + Math.round(box.height) + 'px); text may be too long');
  await p.screenshot({ path: out });
  await b.close();
})();
