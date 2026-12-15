// Legt eine Sicherung der aktuellen Version an:
//   npm run sicherung -- "Titel" "Was ist neu?"
// 1. baut die Seite als Einzeldateien (Planung + Demo)
// 2. kopiert sie nach public/versionen/v<version>/
// 3. trägt die Version in public/versionen/versionen.json ein
// 4. erzeugt die Übersichtsseite public/versionen/index.html neu
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const root = new URL('..', import.meta.url).pathname;
const pkg = JSON.parse(readFileSync(root + 'package.json', 'utf8'));
const v = pkg.version;
const dir = root + 'public/versionen/';
const listFile = dir + 'versionen.json';
const [titel, notizen] = process.argv.slice(2);

if (titel !== '--nur-index') {
  execSync('npx vite build --mode single', { cwd: root, stdio: 'inherit' });
  const target = dir + 'v' + v;
  if (existsSync(target)) rmSync(target, { recursive: true });
  mkdirSync(target, { recursive: true });
  cpSync(root + 'dist-single', target, { recursive: true });

  const list = JSON.parse(readFileSync(listFile, 'utf8'));
  const entry = list.find((e) => e.version === v);
  const heute = new Date().toLocaleDateString('sv-SE');
  if (entry) Object.assign(entry, titel ? { titel } : {}, notizen ? { notizen } : {});
  // ohne "commit" nimmt der Release-Workflow den Commit, mit dem die Sicherung hochgeladen wird
  else list.push({ version: v, datum: heute, titel: titel || 'Version ' + v, notizen: notizen || '' });
  writeFileSync(listFile, JSON.stringify(list, null, 2) + '\n');
  console.log(`Sicherung v${v} angelegt.`);
}

// Übersichtsseite
const list = JSON.parse(readFileSync(listFile, 'utf8'));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rows = [...list].reverse().map((e) => {
  const demo = existsSync(`${dir}v${e.version}/demo/index.html`);
  return `<li><div class="head"><b>v${esc(e.version)}</b> <span>${esc(e.datum)}</span> – ${esc(e.titel)}</div>
  <p>${esc(e.notizen)}</p>
  <div class="links"><a href="v${esc(e.version)}/">Öffnen</a>${demo ? ` <a href="v${esc(e.version)}/demo/">Demo</a>` : ''}</div></li>`;
}).join('\n');
writeFileSync(dir + 'index.html', `<!DOCTYPE html>
<html lang="de"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Müll-Würfel – Versionen</title>
<style>
body{margin:0;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1d2733;background:#f4f7fb}
main{max-width:760px;margin:0 auto;padding:24px 16px}
h1{margin:0 0 4px;font-size:28px}
.sub{margin:0 0 20px;color:#5b6b7d}
ul{list-style:none;padding:0;margin:0}
li{background:#fff;border:1px solid #d3dce6;border-radius:10px;padding:12px 16px;margin-bottom:10px}
.head span{color:#5b6b7d}
p{margin:4px 0 8px}
a{display:inline-block;margin-right:8px;padding:4px 12px;border-radius:6px;background:#3d7cc9;color:#fff;text-decoration:none;font-weight:600}
a:hover{background:#2f68ad}
</style></head><body><main>
<h1>Müll-Würfel – Versionen</h1>
<p class="sub">Sicherungen aller Versionen. Jede Version läuft für sich, auch ohne Internet (Datei herunterladen und öffnen).<br><a href="../">Zur aktuellen Version</a></p>
<ul>
${rows}
</ul>
</main></body></html>
`);
console.log('Übersicht public/versionen/index.html aktualisiert.');
