// Regenerate the static portfolio and terminal data using node scripts/build-data.mjs
import { fileURLToPath } from "node:url";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG = JSON.parse(fs.readFileSync(path.join(ROOT, "portfolio.config.json"), "utf8"));
const ID = CONFIG.identity;
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");
const write = (file, value) => {
  fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, file), typeof value === "string" ? value : JSON.stringify(value, null, 1));
  console.log("wrote", file);
};
const slug = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9.]+/g, "-").replace(/^-|-$/g, "");
// ---------- 2. Themes ----------
const mixHex = (a, b, t) =>
  "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
const T = (name, description, light, bg, fg, accent, kw, str, num, fn, type, comment) => ({
  name,
  description,
  light,
  bg,
  fg,
  accent,
  kinds: { keyword: kw, string: str, number: num, function: fn, type, comment, text: fg, ident: mixHex(fg, kw, 0.3), member: fn, punct: mixHex(fg, bg, 0.45) },
});
const THEME_DEFS = [
  T("Ink", "Warm paper on near-black", false, "#0b0b0a", "#ebe6db", "#e7c58a", "#7fd1a0", "#e6c37a", "#f0885b", "#8fd0ee", "#c9a0e8", "#7a766a"),
  T("Paper", "Light, ink on cream", true, "#f6f2e9", "#1d1c1a", "#b4532a", "#2f6f4f", "#8a5a1a", "#b4532a", "#2c5d8a", "#5a4a8a", "#8c887c"),
  T("Sora", "Cool steel and teal", false, "#0b1015", "#d9e4ee", "#4cc9f0", "#4cc9f0", "#a9d6e5", "#ffa94d", "#9fb4ff", "#6ee7b7", "#56687a"),
  T("Circuit", "Board green, phosphor on black", false, "#07110c", "#d3f0dd", "#3ddc84", "#3ddc84", "#ffd166", "#ff8f70", "#59c3f0", "#c792ea", "#4d6b5a"),
  T("Amber", "Warm amber on ink", false, "#0e0c08", "#f1e6cc", "#f7931a", "#f7931a", "#e8d9a0", "#ff7a59", "#ffcf6b", "#9ad1d4", "#7a6a4a"),
  T("Indigo", "Violet on deep indigo", false, "#0d0b14", "#e2dcf2", "#a97bff", "#a97bff", "#c7b8f0", "#ff9ecb", "#8fb2ff", "#7ad9d0", "#665f80"),
  T("Crimson", "Warm terracotta and charcoal", false, "#140a0a", "#f4e3d0", "#ff8f1f", "#ff8f1f", "#e8c39e", "#ffd27a", "#7fd1c8", "#e08a96", "#7a5a52"),
  T("Slate", "Neutral graphite", false, "#111214", "#d6d8dc", "#9aa5b1", "#9ab0c4", "#b9c4b0", "#d3a37a", "#c4b8d6", "#a3c4c0", "#666b73"),
];
const shade = (hex, f) =>
  "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, "0")).join("");
const palettes = THEME_DEFS.map((t) => ({
  ...t,
  cursorline: shade(t.bg, t.light ? 0.96 : 1.5),
  ansi: [t.bg, t.kinds.keyword, t.kinds.string, t.kinds.number, t.kinds.function, t.kinds.type, t.accent, t.fg, t.kinds.comment, t.kinds.keyword, t.kinds.string, t.kinds.number, t.kinds.function, t.kinds.type, t.accent, t.fg],
  color1: t.kinds.keyword,
}));

// Keep all of the primary reading experience in static markup.
// The same data drives the optional interactive terminal and project dialogs.
const esc = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const icon = n => `<svg class="icon ${n}" aria-hidden="true"><use href="#i-${n}"></use></svg>`;
const socials = CONFIG.links.map(l=>`<a href="${esc(l.url)}" aria-label="${esc(l.label)}" title="${esc(l.label)}" ${l.url.startsWith("https:")?'target="_blank" rel="me noopener"':''}>${icon(slug(l.label))}</a>`).join("");
const filters = ["All", ...new Set(CONFIG.projects.map(p=>p.category))].map((category,i)=>`<button aria-pressed="${!i}" data-category="${esc(category)}">${esc(category)}</button>`).join("");
const projects = CONFIG.projects.map(p=>`
    <article data-category="${esc(p.category)}" class="card">
      <div class="cover"><div class="art art-${p.art}" role="img" aria-label="${esc(p.name)} pixel illustration"></div></div>
      <div class="card-body">
        <div class="card-title"><h3><button data-id="${esc(p.id)}" aria-haspopup="dialog" aria-label="Read about ${esc(p.name)}">${esc(p.name)}</button></h3>${icon('plus')}</div>
        <p>${esc(p.desc)}</p>
        <div class="meta">${p.stack.slice(0,p.previewTags??3).map(t=>`<span>${esc(t)}</span>`).join("")}</div>
      </div>
    </article>`).join("");
const jobs = CONFIG.work.map(j=>`
    <details>
      <summary><span class="company">${esc(j.org)}</span><span class="job">${esc(j.title)}</span><span class="duration">${esc(j.when)}</span>${icon("plus")}</summary>
      <div class="job-info"><span>${esc(j.where)}</span><p>${esc(j.desc)}</p></div>
    </details>`).join("");
const skills = Object.entries(CONFIG.skills).map(([label, list])=>`<p><strong>${esc(label)}</strong><br>${esc(list)}</p>`).join("");
const beyond = CONFIG.beyond.map(j=>`<details><summary>${esc(j.title)}${icon("plus")}</summary><p><strong>${esc(j.org)}</strong> · ${esc(j.when)}</p><p>${esc(j.desc)}</p></details>`).join("");
const vars = {socials, filters, projects, jobs, beyond, skills, sprites: read("icons.svg"),email:esc(CONFIG.links.find(i=>i.label==="Email").url.slice(7))};
for (const [name,value] of Object.entries({...ID,...CONFIG.about})) vars[name]=esc(value);
write("dist/index.html",read("index.template.html").replace(/{{([\w:]+)}}/g,(_,k)=>{
  if(k.startsWith("icon:")) return icon(k.slice(5));
  if(!(k in vars)) throw Error("Missing template property "+k);
  return vars[k];
}));
write("dist/site/content.js", "// Generated by scripts/build-data.mjs from portfolio.config.json\nconst portfolio = "+JSON.stringify({...CONFIG,palettes},null,2)+";\n");

