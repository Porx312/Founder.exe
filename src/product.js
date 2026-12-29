export const template = {
  name: "Lap Notes",
  pitch: "Turn your last lap into a faster next lap.",
  audience: "Sim racers who want to improve their consistency.",
  email: "",
  theme: 0,
};
export function productPage(item) {
  const escape = (t) =>
    String(t)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const email = /^[\w.+-]+@[\w.-]+\.[a-z]+$/i.test(item.email)
    ? item.email
    : "";
  const color = ["#c5b2ff", "#b6ec8f", "#ffb89a"][item.theme] || "#c5b2ff";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(item.name)}</title>
 <style>*{box-sizing:border-box}body{margin:0;color:#1b1930;font:18px/1.5 system-ui;background:${color};display:grid;min-height:100vh;align-items:center;overflow-wrap:anywhere}main{width:min(90%,960px);margin:auto;padding:6vw 0}b{font:bold clamp(14px,3vw,30px) monospace}h1{font-size:clamp(28px,8vw,95px);line-height:1.04;letter-spacing:-.05em;margin:8vw 0 4vw}p{font-size:clamp(14px,3.8vw,26px)}a{display:inline-block;background:#1b1930;color:white;border-radius:6px;padding:.7em 1em;text-decoration:none;font-size:clamp(14px,3vw,18px)}</style></head>
 <body><main><b>✳ ${escape(item.name)}</b><h1>${escape(item.pitch)}</h1><p>${escape(item.audience)}</p>${email ? '<a href="mailto:' + email + '">Get early access ↗</a>' : ""}</main></body></html>`;
}
