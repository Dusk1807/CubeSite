import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Erzeugt zusätzlich demo/index.html: dieselbe Seite, aber fest in der
// kindgerechten Demo-Ansicht ohne Umschaltleiste.
function demoPage(single) {
  return {
    name: 'demo-page',
    enforce: 'post',
    generateBundle(_, bundle) {
      const page = bundle['index.html'];
      if (!page) return;
      let html = String(page.source)
        .replace('<body data-view="plan">', '<body data-view="demo" data-locked="1">')
        .replace(/<title>[^<]*<\/title>/, '<title>Müll-Würfel – Demo</title>');
      if (!single) html = html.replaceAll('"./assets/', '"../assets/');
      this.emitFile({ type: 'asset', fileName: 'demo/index.html', source: html });
    },
  };
}

// Besucherzähler (GoatCounter) – nur für die veröffentlichte Website, nicht für die Einzeldatei.
// Statistik: https://dusk1807.goatcounter.com
const GOATCOUNTER = '<script data-goatcounter="https://dusk1807.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>';
const counter = {
  name: 'goatcounter',
  apply: 'build',
  transformIndexHtml: (html) => html.replace('</body>', `  ${GOATCOUNTER}\n</body>`),
};

// `npm run build`        -> Website in dist/ (Planung unter /, Demo unter /demo/)
// `npm run build:single` -> je EINE HTML-Datei in dist-single/ (offline doppelklickbar)
export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    base: './',
    // Sicherungen in public/versionen/ nur in die Website übernehmen, nicht in die Einzeldateien
    publicDir: single ? false : 'public',
    define: { __APP_VERSION__: JSON.stringify(process.env.npm_package_version || pkg.version) },
    plugins: [...(single ? [viteSingleFile()] : [counter]), demoPage(single)],
    build: { outDir: single ? 'dist-single' : 'dist' },
  };
});
