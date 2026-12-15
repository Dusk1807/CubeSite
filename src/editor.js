// Motiv-Editor (Planungsansicht): Würfel-Belegung und Müll-Teile bearbeiten.
import { TONNEN } from './config.js';
import { data, setData, resetData, defaults, validate } from './store.js';
import { iconUrl } from './textures.js';

const SEITEN = ['rechts', 'links', 'unten', 'vorne', 'hinten'];
const clone = (o) => JSON.parse(JSON.stringify(o));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// Bild verkleinern (max. 256 px), damit es im Browser gespeichert werden kann
function readImage(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = reject;
    fr.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const s = Math.min(1, 256 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * s);
        c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/png'));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}

export function openEditor(onApply) {
  let work = clone({ muell: data.muell, wuerfel: data.wuerfel });
  let tab = 'wuerfel';
  const thumbs = new Map(); // id -> url (für neue Bilder vor dem Übernehmen)
  const thumb = (id) => thumbs.get(id) || work.muell[id]?.bild || iconUrl(id);

  const root = document.createElement('div');
  root.className = 'editor-overlay';
  root.innerHTML = `
    <div class="editor" role="dialog" aria-label="Motive bearbeiten">
      <header>
        <h2>Motive bearbeiten</h2>
        <div class="seg"><button data-tab="wuerfel">Würfel</button><button data-tab="teile">Müll-Teile</button></div>
        <button class="x" data-act="close" title="Schließen">✕</button>
      </header>
      <div class="body"></div>
      <div class="json hidden">
        <p>JSON hier einfügen (z. B. aus „JSON kopieren“ auf einem anderen Gerät):</p>
        <textarea rows="8"></textarea>
        <div class="row"><button data-act="json-load">Laden</button><button data-act="json-cancel">Abbrechen</button></div>
      </div>
      <footer>
        <span class="msg"></span>
        <button data-act="reset">Standard wiederherstellen</button>
        <button data-act="json-copy">JSON kopieren</button>
        <button data-act="json-open">JSON einfügen</button>
        <button data-act="close">Abbrechen</button>
        <button data-act="apply" class="primary">Übernehmen</button>
      </footer>
    </div>`;
  document.body.appendChild(root);
  const body = root.querySelector('.body');
  const msg = root.querySelector('.msg');
  const jsonBox = root.querySelector('.json');

  const tonneOptions = (sel) => Object.entries(TONNEN).map(([id, t]) => `<option value="${id}" ${id === sel ? 'selected' : ''}>${esc(t.name)}</option>`).join('');
  const itemOptions = (sel) => Object.entries(TONNEN).map(([tid, t]) => {
    const opts = Object.entries(work.muell).filter(([, it]) => it.tonne === tid)
      .map(([id, it]) => `<option value="${esc(id)}" ${id === sel ? 'selected' : ''}>${esc(it.name)}</option>`).join('');
    return `<optgroup label="${esc(t.name)}">${opts}</optgroup>`;
  }).join('');

  function renderWuerfel() {
    const v = validate(work);
    body.innerHTML = `
      <p class="intro">Pro Würfel: die Tonne (Startseite oben) und 5 Müll-Teile. Genau <b>ein</b> Teil muss zur Tonne passen – gegenüber davon sitzt der Magnet.</p>
      <table class="ed-cubes"><thead><tr><th>#</th><th>Tonne (oben)</th>${SEITEN.map((s) => `<th>${s}</th>`).join('')}<th>Prüfung</th></tr></thead>
      <tbody>${work.wuerfel.map((w, i) => `<tr>
        <td>W${i + 1}</td>
        <td><select data-cube="${i}" data-field="tonne">${tonneOptions(w.tonne)}</select></td>
        ${w.muell.map((id, k) => `<td class="${work.muell[id]?.tonne === w.tonne ? 'match' : ''}">
          <img src="${esc(thumb(id))}" alt=""><select data-cube="${i}" data-face="${k}">${itemOptions(id)}</select></td>`).join('')}
        <td class="${v[i].length ? 'bad' : 'ok'}">${v[i].length ? esc(v[i].join(', ')) : '✓'}</td></tr>`).join('')}
      </tbody></table>`;
  }

  function renderTeile() {
    const used = new Set(work.wuerfel.flatMap((w) => w.muell));
    body.innerHTML = `
      <p class="intro">Eigene Teile anlegen oder vorhandene ändern. Eigene Bilder werden auf 256 px verkleinert und nur in diesem Browser gespeichert.</p>
      <div class="ed-items">${Object.entries(work.muell).map(([id, it]) => `
        <div class="ed-item" data-id="${esc(id)}">
          <img src="${esc(thumb(id))}" alt="">
          <div class="fields">
            <div class="row">
              <input data-f="name" value="${esc(it.name)}" placeholder="Name">
              <select data-f="tonne">${tonneOptions(it.tonne)}</select>
            </div>
            <textarea data-f="erklaerung" rows="2" placeholder="Erklärung für die Demo (warum gehört es in diese Tonne?)">${esc(it.erklaerung)}</textarea>
            <div class="row">
              <label class="file">Bild wählen…<input type="file" accept="image/*" data-f="bild"></label>
              ${it.bild ? '<button data-act="bild-weg">Eigenes Bild entfernen</button>' : ''}
              <button data-act="del" ${used.has(id) ? 'disabled title="Wird auf einem Würfel benutzt"' : ''}>Löschen</button>
            </div>
          </div>
        </div>`).join('')}
      </div>
      <button data-act="add" class="add">+ Neues Teil</button>`;
  }

  function render() {
    root.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    tab === 'wuerfel' ? renderWuerfel() : renderTeile();
  }

  function close() { root.remove(); }

  root.addEventListener('change', async (e) => {
    const el = e.target;
    if (el.dataset.cube !== undefined) {
      const w = work.wuerfel[+el.dataset.cube];
      if (el.dataset.field === 'tonne') w.tonne = el.value; else w.muell[+el.dataset.face] = el.value;
      renderWuerfel();
      return;
    }
    const item = el.closest('.ed-item');
    if (!item) return;
    const id = item.dataset.id;
    const f = el.dataset.f;
    if (f === 'bild' && el.files[0]) {
      try {
        const url = await readImage(el.files[0]);
        work.muell[id].bild = url;
        thumbs.set(id, url);
        renderTeile();
      } catch { msg.textContent = 'Bild konnte nicht gelesen werden.'; }
    } else if (f === 'tonne') {
      work.muell[id].tonne = el.value;
    }
  });
  root.addEventListener('input', (e) => {
    const el = e.target;
    const item = el.closest('.ed-item');
    if (item && (el.dataset.f === 'name' || el.dataset.f === 'erklaerung')) work.muell[item.dataset.id][el.dataset.f] = el.value;
  });

  root.addEventListener('click', async (e) => {
    const t = e.target.closest('[data-tab],[data-act]');
    if (!t) return;
    if (t.dataset.tab) { tab = t.dataset.tab; render(); return; }
    const act = t.dataset.act;
    const item = t.closest('.ed-item');
    switch (act) {
      case 'close': close(); break;
      case 'add': {
        let n = 1;
        while (work.muell['eigen' + n]) n++;
        work.muell['eigen' + n] = { name: 'Neues Teil ' + n, tonne: 'papier', erklaerung: '' };
        renderTeile();
        body.querySelector('.ed-item:last-child input')?.focus();
        break;
      }
      case 'del': delete work.muell[item.dataset.id]; renderTeile(); break;
      case 'bild-weg': delete work.muell[item.dataset.id].bild; thumbs.delete(item.dataset.id); renderTeile(); break;
      case 'reset': work = defaults(); thumbs.clear(); msg.textContent = 'Standard geladen – mit „Übernehmen“ bestätigen.'; render(); break;
      case 'json-copy':
        try {
          await navigator.clipboard.writeText(JSON.stringify(work, null, 2));
          msg.textContent = 'JSON in die Zwischenablage kopiert.';
        } catch { msg.textContent = 'Kopieren nicht möglich.'; }
        break;
      case 'json-open': jsonBox.classList.remove('hidden'); jsonBox.querySelector('textarea').focus(); break;
      case 'json-cancel': jsonBox.classList.add('hidden'); break;
      case 'json-load':
        try {
          const d = JSON.parse(jsonBox.querySelector('textarea').value);
          if (!d.muell || !Array.isArray(d.wuerfel) || d.wuerfel.length !== 9) throw new Error();
          work = d; thumbs.clear();
          jsonBox.classList.add('hidden');
          msg.textContent = 'JSON geladen – mit „Übernehmen“ bestätigen.';
          render();
        } catch { msg.textContent = 'Das JSON ist ungültig.'; }
        break;
      case 'apply': {
        const probleme = validate(work).map((m, i) => (m.length ? `W${i + 1}: ${m.join(', ')}` : '')).filter(Boolean);
        if (probleme.length && !t.dataset.confirm) {
          msg.textContent = 'Achtung – ' + probleme.join(' · ') + '. Nochmal klicken zum Übernehmen.';
          t.dataset.confirm = '1';
          return;
        }
        const isDefault = JSON.stringify(work) === JSON.stringify(defaults());
        if (isDefault) resetData();
        else if (!setData(work)) { msg.textContent = 'Speichern fehlgeschlagen (Bilder zu groß?). Änderungen gelten nur bis zum Neuladen.'; }
        onApply();
        close();
        break;
      }
    }
  });

  render();
}
