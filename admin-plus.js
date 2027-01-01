// MilanHD Admin-Control-Center. Nach dem Haupt-Script einbinden.
(() => {
const css = el('style', `
.tabs{display:flex;gap:6px;flex-wrap:wrap;position:sticky;top:-24px;background:#0c1322;padding:10px 0;z-index:2}
.tabs button{padding:8px 14px}
.bar{height:10px;border-radius:9px;background:var(--red);margin:2px 0 10px}
#panel .row{margin:8px 0}summary input{width:auto;margin:0 10px 0 0}`);
document.head.append(css);

// ---------- Reiter ----------
const panel = $('panel'), tabs = el('div'), seiten = {};
tabs.className = 'tabs';
for (const n of ['Übersicht','Bewerbungen','Entbannungen','Inhalte','Werkzeuge']) seiten[n] = el('section');
let ziel = 'Übersicht';
for (const k of [...panel.children]) {
  if (k.id === 'hi') continue;
  if (k.classList.contains('row')) continue; // Abmelden/Schließen bleibt unten
  if (k.tagName === 'H3' && k.textContent === 'Bewerbungen') ziel = 'Bewerbungen';
  if (k.tagName === 'H3' && k.textContent === 'Entbannungsanträge') ziel = 'Entbannungen';
  if (k.tagName === 'DETAILS') ziel = 'Inhalte';
  seiten[ziel].append(k);
}
function zeige(n) {
  for (const [name, s] of Object.entries(seiten)) s.hidden = name !== n;
  for (const b of tabs.children) b.className = b.dataset.n === n ? '' : 'alt';
}
for (const n in seiten) { const b = knopf(n, 'alt', () => zeige(n)); b.dataset.n = n; tabs.append(b); }
$('hi').after(tabs, ...Object.values(seiten));
// Bearbeiten-Knöpfe auf der Startseite öffnen den richtigen Reiter
const alteFuelle = fuelle;
fuelle = (id, o) => { zeige('Inhalte'); alteFuelle(id, o); };

// ---------- Bewerbungen: Sortieren, Auswahl, Antworttext ----------
const wahl = new Set();
const sort = el('select');
for (const t of ['Neueste zuerst','Älteste zuerst','Name A–Z']) sort.append(el('option', t));
sort.setAttribute('aria-label', 'Sortierung');
const masse = el('div'); masse.className = 'row';
const sichtbar = () => [...$('list').querySelectorAll('input[type=checkbox]')];
masse.append(knopf('Alle sichtbaren wählen', 'alt', () => sichtbar().forEach(c => { c.checked = true; wahl.add(c.value); })));
for (const s of ['Angenommen','Abgelehnt','Archiviert']) masse.append(knopf('Auswahl: ' + s, 'alt', async () => {
  const ids = sichtbar().filter(c => c.checked).map(c => c.value);
  if (!ids.length) return say('Nichts ausgewählt.');
  if (confirm(ids.length + ' Bewerbung(en) auf „' + s + '“ setzen?') &&
      await tue(db.from('team_bewerbungen').update({status: s}).in('id', ids))) wahl.clear();
}));
$('list').before(sort, masse);

const antwort = a => a.status === 'Angenommen'
  ? `Hey ${a.discord}, deine Bewerbung als ${a.rang} wurde angenommen. Willkommen im Team!`
  : a.status === 'Abgelehnt'
  ? `Hey ${a.discord}, danke für deine Bewerbung als ${a.rang}. Leider hat es diesmal nicht geklappt.`
  : `Hey ${a.discord}, deine Bewerbung als ${a.rang} wird gerade geprüft.`;

const alteListe = liste;
liste = function () {
  alteListe();
  const q = $('q').value.toLowerCase(), f = $('fs').value;
  const hits = apps.filter(a => (f ? a.status === f : a.status !== 'Archiviert') && (a.discord+' '+a.roblox+' '+a.rang).toLowerCase().includes(q));
  const paare = [...$('list').children].map((d, i) => [hits[i], d]).filter(p => p[0]);
  for (const [a, d] of paare) {
    const c = el('input'); c.type = 'checkbox'; c.value = String(a.id); c.checked = wahl.has(c.value);
    c.setAttribute('aria-label', 'Auswählen');
    c.onclick = e => e.stopPropagation();
    c.onchange = () => c.checked ? wahl.add(c.value) : wahl.delete(c.value);
    d.querySelector('summary').prepend(c);
    d.append(knopf('Antworttext kopieren', 'alt', async () => say(await kopiere(antwort(a)) ? 'Antwort kopiert.' : 'Kopieren nicht möglich.')));
  }
  if (sort.selectedIndex === 1) paare.reverse();
  if (sort.selectedIndex === 2) paare.sort((x, y) => x[0].discord.localeCompare(y[0].discord, 'de'));
  if (paare.length) $('list').append(...paare.map(p => p[1]));
};
$('q').oninput = $('fs').onchange = sort.onchange = () => liste();

// ---------- Entbannungen: Suche ----------
const bq = el('input'); bq.placeholder = 'User-ID, Grund oder Status suchen';
bq.setAttribute('aria-label', 'Entbannungen durchsuchen');
$('bans').before(bq);
const filtereBans = () => [...$('bans').children].forEach(d => d.hidden = !d.textContent.toLowerCase().includes(bq.value.toLowerCase()));
bq.oninput = filtereBans;

// ---------- Übersicht: Balken ----------
const balken = el('div'); seiten['Übersicht'].append(balken);

// ---------- Werkzeuge: Export ----------
function lade(name, text, typ) {
  const a = el('a'); a.href = URL.createObjectURL(new Blob([text], {type: typ})); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function csv(name, rows) {
  if (!rows.length) return say('Keine Daten zum Exportieren.');
  const feld = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const k = Object.keys(rows[0]);
  lade(name, '\ufeff' + [k, ...rows.map(r => k.map(x => r[x]))].map(z => z.map(feld).join(';')).join('\r\n'), 'text/csv');
}
const w = el('div'); w.className = 'row';
w.append(
  knopf('Bewerbungen als CSV', '', () => csv('bewerbungen.csv', apps)),
  knopf('Entbannungen als CSV', '', () => csv('entbannungen.csv', bans)),
  knopf('Team als CSV', '', () => csv('team.csv', team)),
  knopf('Komplettes Backup', 'alt', () => lade('milanhd-backup.json', JSON.stringify({apps, bans, team, news, notes}, null, 2), 'application/json')),
  knopf('Daten neu laden', 'alt', async () => { await refresh(); say('Aktualisiert.'); }));
seiten['Werkzeuge'].append(el('p', 'Exporte enthalten persönliche Daten. Nicht weitergeben.'), w);

// ---------- Neu zeichnen + Hinweis auf neue Bewerbungen ----------
const titel = document.title;
let bekannt = null;
const altesRender = render;
render = function () {
  altesRender();
  if (!me) { bekannt = null; wahl.clear(); document.title = titel; for (const id of ['list','bans','recent']) $(id).replaceChildren(); balken.replaceChildren(); return; }
  filtereBans();
  balken.replaceChildren(el('h3', 'Verteilung'), ...['Offen','In Bearbeitung','Angenommen','Abgelehnt','Archiviert'].flatMap(s => {
    const n = apps.filter(a => a.status === s).length, b = el('div'); b.className = 'bar';
    b.style.width = (apps.length ? n / apps.length * 100 : 0) + '%';
    return [el('div', s + ': ' + n), b];
  }));
  if (bekannt && apps.some(a => !bekannt.has(a.id))) { document.title = '(Neu) ' + titel; say('Neue Bewerbung eingegangen.'); }
  bekannt = new Set(apps.map(a => a.id));
};
$('dlg').addEventListener('pointerdown', () => document.title = titel);

// ---------- Automatisch abmelden nach 15 Minuten ohne Aktivität ----------
let ruhe = Date.now();
for (const e of ['pointerdown','keydown','scroll']) addEventListener(e, () => ruhe = Date.now(), true);
setInterval(() => { if (me && Date.now() - ruhe > 9e5) $('out').click(); }, 30000);

zeige('Übersicht');
})();
