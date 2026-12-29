import { readFile, writeFile, mkdir } from "node:fs/promises";
import { pages, metadata, site } from "./src/seo.js";
const base = process.env.VITE_SERVER_URL || "https://local-chef-bazar-server-silk.vercel.app";
const html = await readFile("dist/index.html","utf8");
const escape = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const routes = new Map(Object.keys(pages).map(path => [path,null]));
async function collect(endpoint, prefix) {
  const result = await fetch(base + endpoint, { signal: AbortSignal.timeout(12000) });
  if (!result.ok) throw Error("Catalog unavailable");
  const data = await result.json();
  for (const item of data.meals || data) {
    if (/^[a-f0-9]{24}$/.test(item._id)) routes.set(prefix + item._id, item);
  }
}
const results = await Promise.allSettled([collect("/meals?limit=1000&available=1","/meal/"),collect("/users/chefs","/chefs/")]);
if (results.some(r=>r.status==="rejected")) console.warn("Some catalog metadata unavailable. Using live client metadata for missing pages.");
for (const [path,record] of routes) {
  const meta = metadata(path,record);
  const tags = [
    '<meta data-static name="description" content="' + escape(meta.description) + '">',
    '<link data-static rel="canonical" href="' + escape(meta.url) + '">',
    ...["title","description","image","url"].map(k=>'<meta data-static property="og:'+ k +'" content="' + escape(meta[k]) + '">'),
  ];
  const dir = "dist" + path;
  await mkdir(dir, {recursive:true});
  await writeFile(dir + "/index.html", html.replace(/<title>.*?<\/title>/,() => "<title>" + escape(meta.title) + "</title>\n" + tags.join("\n")));
}
const entries = [...routes.keys()].map(path=>"<url><loc>" + site + path + "</loc></url>");
await writeFile("dist/sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + entries.join("") + "</urlset>");
console.log("Generated public metadata and sitemap entries:",routes.size);
