'use strict';

const $ = id => document.getElementById(id);
const collator = new Intl.Collator('fr', { sensitivity: 'base' });
const sessionPreferences = new Map();
const preferences = {
  read(key) {
    if (sessionPreferences.has(key)) return sessionPreferences.get(key);
    try { return localStorage.getItem('educamus-' + key); } catch { return null; }
  },
  write(key, value) {
    sessionPreferences.set(key, value);
    try { localStorage.setItem('educamus-' + key, value); } catch { /* Réglage conservé pour la session. */ }
  }
};
const icons = {
  moon: '<path d="M20 15.4A8.5 8.5 0 0 1 8.6 4 8.5 8.5 0 1 0 20 15.4Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  cards: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
  list: '<path d="M7 6h13M7 12h13M7 18h13M4 6h.01M4 12h.01M4 18h.01"/>',
  note: '<path d="M9 18V5l11-2v13M9 8l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/>',
  play: '<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
}
function el(tag, className = '', value = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

function applyAppearance() {
  const dark = (preferences.read('appearance') ?? 'dark') === 'dark';
  document.documentElement.dataset.appearance = dark ? 'dark' : 'light';
  $('appearance').innerHTML = icon(dark ? 'sun' : 'moon');
  $('appearance').setAttribute('aria-label', dark ? 'Activer le mode clair' : 'Activer le mode sombre');
}
$('appearance').addEventListener('click', () => {
  preferences.write('appearance', document.documentElement.dataset.appearance === 'dark' ? 'light' : 'dark');
  applyAppearance();
});
applyAppearance();

document.querySelector('.search-icon').innerHTML = icon('search');
const viewButtons = ['cards', 'list'];
function setView(view) {
  $('results').dataset.view = view;
  for (const id of viewButtons) $(id).setAttribute('aria-pressed', String(id === view));
}
for (const id of viewButtons) {
  $(id).innerHTML = icon(id);
  $(id).addEventListener('click', () => {
    preferences.write('view', id);
    setView(id);
  });
}
setView(preferences.read('view') === 'list' ? 'list' : 'cards');

$('toggle-filters').addEventListener('click', event => {
  const button = event.currentTarget;
  const wasOpen = button.getAttribute('aria-expanded') === 'true';
  button.setAttribute('aria-expanded', String(!wasOpen));
  $('filter-controls').classList.toggle('open', !wasOpen);
  button.textContent = wasOpen ? 'Afficher' : 'Masquer';
});

async function loadRows() {
  if (location.protocol === 'file:') {
    const script = document.createElement('script');
    script.src = 'data/oeuvres.js';
    await new Promise((resolve, reject) => {
      script.onload = resolve;
      script.onerror = reject;
      document.head.append(script);
    });
    return window.EDUCAMUS_DATA;
  }
  const response = await fetch('data/oeuvres.json');
  if (!response.ok) throw new Error('Données indisponibles');
  return response.json();
}

const filterIds = ['theme', 'subtheme', 'style', 'artist'];
const allOptions = 'all:';
function filterValues(row, field) {
  const value = row[field] ?? '';
  return (field === 'style' ? value.split(',') : [value]).map(part => part.trim()).filter(Boolean);
}
function valuesFor(rows, field) {
  const variants = new Map();
  for (const row of rows) {
    for (const value of filterValues(row, field)) {
      const key = Search.normalize(value);
      if (key && !variants.has(key)) variants.set(key, value);
    }
  }
  return [...variants.values()].sort(collator.compare);
}
function options(id, values) {
  const select = $(id);
  const oldValue = select.value;
  select.length = 2;
  for (const value of values) select.add(new Option(value, Search.normalize(value)));
  if ([...select.options].some(option => option.value === oldValue)) select.value = oldValue;
}
function groupLabel(row) {
  return [row.theme?.trim(), row.subtheme?.trim()].filter(Boolean).join(' · ');
}
function association(row, primary) {
  const block = el('div', 'association');
  if (primary) {
    if (groupLabel(row)) block.append(el('p', 'association-label', groupLabel(row)));
    const variants = ['title', 'artist']
      .filter(field => row[field]?.trim() !== primary[field]?.trim())
      .map(field => row[field]?.trim()).filter(Boolean);
    if (variants.length) block.append(el('p', 'artist', variants.join(' · ')));
  }
  if (row.style?.trim()) block.append(el('span', 'style-tag', row.style.trim()));
  if (row.explanation?.trim()) block.append(el('p', 'explanation', row.explanation));
  if (row.links.length) {
    const actions = el('div', 'listen-links');
    row.links.forEach((url, index) => {
      const searchPage = new URL(url).pathname === '/results';
      const link = el('a', 'listen');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.innerHTML = icon('play');
      link.append(searchPage ? ' Voir la recherche YouTube' : index ? ' Autre lien YouTube' : ' Écouter sur YouTube');
      actions.append(link);
    });
    block.append(actions);
  }
  return block;
}
function card(match) {
  const { work, row, expanded } = match;
  const item = el('article', 'card');
  const top = el('div', 'card-head');
  const mark = el('span', 'note-icon');
  mark.innerHTML = icon('note');
  const title = el('div', 'card-title');
  if (row.title?.trim()) title.append(el('h5', '', row.title.trim()));
  if (row.artist?.trim()) title.append(el('p', 'artist', row.artist.trim()));
  top.append(mark, title);
  item.append(top);
  if (expanded) item.append(el('span', 'expanded', 'Correspondance élargie'));
  item.append(association(row));
  const others = work.rows.filter(related => related !== row);
  if (others.length) {
    const details = el('details', 'related');
    details.append(el('summary', '', others.length + (others.length === 1 ? ' autre association pédagogique' : ' autres associations pédagogiques')));
    for (const other of others) details.append(association(other, row));
    item.append(details);
  }
  return item;
}

function renderGroups(matches) {
  const themes = new Map();
  for (const match of matches) {
    const theme = match.row.theme?.trim() || 'Sans thème renseigné';
    const subtheme = match.row.subtheme?.trim() || '';
    if (!themes.has(theme)) themes.set(theme, new Map());
    const sections = themes.get(theme);
    if (!sections.has(subtheme)) sections.set(subtheme, []);
    sections.get(subtheme).push(match);
  }
  const fragment = document.createDocumentFragment();
  for (const [theme, sections] of themes) {
    const group = el('section', 'theme-group');
    const heading = el('h3', 'theme-heading', theme);
    const hue = [...theme].reduce((sum, char) => sum + char.codePointAt(0), 0);
    group.dataset.tone = hue % 7;
    group.append(heading);
    for (const [subtheme, entries] of sections) {
      const section = el('div', 'subtheme');
      if (subtheme) section.append(el('h4', 'subtheme-heading', subtheme));
      const grid = el('div', 'grid');
      for (const match of entries) grid.append(card(match));
      section.append(grid);
      group.append(section);
    }
    fragment.append(group);
  }
  if (!matches.length) {
    const empty = el('div', 'empty');
    empty.append(el('h3', '', 'Aucune œuvre trouvée'), el('p', '', 'Essayez un autre mot-clé ou réinitialisez les filtres.'));
    fragment.append(empty);
  }
  $('results').replaceChildren(fragment);
}

function initialize(rows) {
  let works;
  let categories;
  const query = $('query');
  const menu = $('suggestions');
  const categoryLabels = [
    ['theme', 'Thème'], ['subtheme', 'Sous-thème'], ['style', 'Style'],
    ['title', 'Œuvre'], ['artist', 'Compositeur ou artiste']
  ];
  function replaceRows(next) {
    rows = next;
    works = Search.build(rows);
    categories = categoryLabels.map(([field, label]) => ({
      label, entries: valuesFor(rows, field).map(value => ({ value, key: Search.normalize(value) }))
    }));
    query.value = '';
    for (const field of filterIds) {
      $(field).value = '';
      options(field, valuesFor(rows, field));
    }
    $('listenable').checked = false;
    update();
    return works.length;
  }
  function updateSuggestions(tokens) {
    if (document.activeElement !== query || !tokens.length) {
      menu.hidden = true;
      return;
    }
    const matches = categories.map(({ label, entries }) => entries
      .filter(({ key }) => tokens.every(token => key.includes(token)))
      .sort((a, b) => Number(b.key.startsWith(tokens[0])) - Number(a.key.startsWith(tokens[0])))
      .slice(0, 3).map(entry => ({ ...entry, label })));
    // Intercaler les catégories afin que les notions restent visibles parmi les titres.
    const ordered = [0, 1, 2].flatMap(index => matches.map(group => group[index]).filter(Boolean));
    menu.replaceChildren(...ordered.slice(0, 8).map(({ value, label }) => {
      const item = el('li');
      const choice = el('button', 'suggestion');
      choice.type = 'button';
      choice.append(el('span', '', value), el('small', '', label));
      choice.addEventListener('click', () => {
        query.value = value;
        update();
        $('result-title').focus();
      });
      item.append(choice);
      return item;
    }));
    menu.hidden = !ordered.length;
  }
  function updateSubthemes() {
    const theme = $('theme').value;
    const available = !theme || theme === allOptions
      ? rows
      : rows.filter(row => Search.normalize(row.theme) === theme);
    options('subtheme', valuesFor(available, 'subtheme'));
  }
  function update() {
    const term = query.value.trim();
    const tokens = [...new Set(Search.tokenize(term))];
    $('active-query').textContent = term;
    $('active-search').hidden = !term;
    updateSuggestions(tokens);
    const selected = filterIds.map(id => [id, $(id).value]).filter(([, value]) => value);
    const filters = selected.filter(([, value]) => value !== allOptions);
    const linked = $('listenable').checked;
    const searching = Boolean(tokens.length || selected.length || linked);
    $('view-switch').hidden = !searching || !works.length;
    $('browse-all').hidden = searching || !works.length;
    if (!works.length) {
      $('count').textContent = 'Importe une bibliothèque pour afficher les œuvres.';
      $('results').replaceChildren();
      return;
    }
    if (!searching) {
      $('count').textContent = 'Saisis un mot-clé ou choisis un filtre pour afficher les œuvres.';
      $('results').replaceChildren();
      return;
    }
    const matches = [];
    for (const work of works) {
      let best;
      for (const row of work.rows) {
        if (linked && !row.links.length) continue;
        if (filters.some(([field, value]) => !filterValues(row, field).some(item => Search.normalize(item) === value))) continue;
        const rank = Search.rank(row.fields, tokens);
        if (!rank) continue;
        if (!best || (best.expanded && !rank.expanded) ||
            (best.expanded === rank.expanded && rank.score > best.score)) best = { work, row, ...rank };
      }
      if (best) matches.push(best);
    }
    if (tokens.length) matches.sort((a, b) => Number(a.expanded) - Number(b.expanded) || b.score - a.score);
    else matches.sort((a, b) => collator.compare(a.row.theme, b.row.theme) ||
      collator.compare(a.row.subtheme, b.row.subtheme) || a.row.row - b.row.row);
    $('count').textContent = matches.length + (matches.length === 1 ? ' œuvre' : ' œuvres') + ' sur ' + works.length;
    renderGroups(matches);
  }
  function refreshTheme() {
    updateSubthemes();
    update();
  }
  $('browse-all').addEventListener('click', () => {
    query.value = '';
    $('theme').value = allOptions;
    $('result-title').focus();
    refreshTheme();
  });
  query.addEventListener('input', update);
  query.addEventListener('focus', () => updateSuggestions(Search.tokenize(query.value)));
  $('search-form').addEventListener('submit', event => {
    event.preventDefault();
    menu.hidden = true;
    if (Search.tokenize(query.value).length) $('result-title').focus();
  });
  $('clear-query').addEventListener('click', () => {
    query.value = '';
    $('result-title').focus();
    update();
  });
  $('search-form').addEventListener('focusout', event => {
    if (!$('search-form').contains(event.relatedTarget)) menu.hidden = true;
  });
  $('search-form').addEventListener('keydown', event => {
    if (menu.hidden) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      query.focus();
      menu.hidden = true;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const buttons = [...menu.querySelectorAll('button')];
      const index = buttons.indexOf(document.activeElement);
      const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
      (buttons[next] ?? query).focus();
    }
  });
  $('theme').addEventListener('change', refreshTheme);
  for (const id of [...filterIds.slice(1), 'listenable']) $(id).addEventListener('change', update);
  $('reset').addEventListener('click', () => {
    for (const id of filterIds) $(id).value = '';
    $('listenable').checked = false;
    refreshTheme();
  });
  replaceRows(rows);
  return replaceRows;
}

Library.mount(loadRows, initialize);
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./service-worker.js').catch(() => { /* Le catalogue reste utilisable. */ });
}
