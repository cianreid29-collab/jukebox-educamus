'use strict';

const Library = (() => {
  const columns = [
    ['themes', 'theme'], ['details du theme', 'subtheme'], ['style', 'style'],
    ['compositeur', 'artist'], ['titre', 'title'], ['explications', 'explanation'],
    ['liens youtube', 'youtube']
  ];
  const hosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
  const storageKey = 'educamus-library-v1';
  const maxBytes = 10 * 1024 * 1024;

  function linksFor(values) {
    return [...new Set(values.filter(value => {
      try {
        const url = new URL(value);
        return ['http:', 'https:'].includes(url.protocol) && hosts.has(url.host) &&
          !url.username && !url.password;
      } catch {
        return false;
      }
    }))];
  }

  function normalizeRows(records, allowEmpty = false) {
    if (!Array.isArray(records) || (!allowEmpty && !records.length) || records.length > 20000) {
      throw new Error('La bibliothèque doit contenir entre 1 et 20 000 lignes.');
    }
    return records.map((record, index) => {
      if (!record || typeof record !== 'object' || typeof record.title !== 'string' || !record.title.trim()) {
        throw new Error('Titre manquant à la ligne ' + (record?.row ?? index + 1) + '.');
      }
      const fields = Object.fromEntries(columns.map(([, field]) => {
        const value = record[field];
        if (value != null && typeof value !== 'string') {
          throw new Error('Valeur inattendue à la ligne ' + (record.row ?? index + 1) + '.');
        }
        return [field, value ?? null];
      }));
      const hyperlink = typeof record.hyperlink === 'string' ? record.hyperlink : null;
      const candidates = [
        hyperlink, ...((fields.youtube ?? '').match(/https?:\/\/[^\s<>]+/g) ?? []),
        ...(Array.isArray(record.links) ? record.links.filter(url => typeof url === 'string') : [])
      ];
      return { ...fields, hyperlink, links: linksFor(candidates),
        row: Number.isInteger(record.row) ? record.row : index + 1,
        sheet: typeof record.sheet === 'string' ? record.sheet : 'Bibliothèque' };
    });
  }

  function fromExcel(buffer) {
    const workbook = XLSX.read(buffer, { type: 'array', cellFormula: false, cellHTML: false });
    const records = [];
    for (const name of workbook.SheetNames) {
      const sheet = workbook.Sheets[name];
      if (!sheet['!ref']) continue;
      const range = XLSX.utils.decode_range(sheet['!ref']);
      if (range.e.r - range.s.r > 20000) throw new Error('La feuille « ' + name + ' » est trop grande.');
      const cellAt = (r, c) => sheet[XLSX.utils.encode_cell({ r, c })];
      const dataColumns = Array.from({ length: columns.length }, (_, i) => range.s.c + i);
      const hasData = row => dataColumns.some(col => String(cellAt(row, col)?.v ?? '').trim());
      let header = range.s.r;
      while (header <= range.e.r && !hasData(header)) header++;
      if (header > range.e.r) continue;
      if (!columns.every(([label], i) => Search.normalize(cellAt(header, dataColumns[i])?.v) === label)) {
        throw new Error('Colonnes non reconnues dans « ' + name + ' ». Utilise les en-têtes du classeur Éducamus.');
      }
      for (let r = header + 1; r <= range.e.r; r++) {
        if (!hasData(r)) continue;
        const record = { sheet: name, row: r + 1 };
        columns.forEach(([, field], i) => {
          const value = cellAt(r, dataColumns[i])?.v;
          record[field] = value == null ? null : String(value);
        });
        record.hyperlink = cellAt(r, dataColumns.at(-1))?.l?.Target;
        records.push(record);
      }
    }
    return records;
  }

  async function mount(loadDefault, initialize) {
    const dialog = document.getElementById('library-dialog');
    const trigger = document.getElementById('library-button');
    const file = document.getElementById('library-file');
    const status = document.getElementById('library-status');
    const summary = document.getElementById('library-summary');
    const restore = document.getElementById('library-restore');
    let original = [];
    let saved = null;
    try { original = normalizeRows(await loadDefault(), true); } catch { /* L’import reste disponible. */ }
    try {
      const value = JSON.parse(localStorage.getItem(storageKey));
      if (value) saved = { name: String(value.name), rows: normalizeRows(value.rows) };
    } catch { /* Une bibliothèque invalide ou inaccessible est ignorée. */ }
    const replace = initialize(saved?.rows ?? original);

    function showLibrary(current) {
      const rows = current?.rows ?? original;
      const total = Search.build(rows).length;
      summary.textContent = current ? current.name + ' · ' + total + ' œuvres'
        : total ? 'Bibliothèque d’origine · ' + total + ' œuvres' : 'Aucune bibliothèque chargée';
      restore.hidden = !current;
    }
    showLibrary(saved);
    trigger.disabled = false;
    trigger.addEventListener('click', () => dialog.showModal());
    file.addEventListener('change', async () => {
      const selected = file.files[0];
      if (!selected) return;
      file.disabled = true;
      restore.disabled = true;
      status.textContent = 'Lecture du fichier…';
      try {
        if (selected.size > maxBytes) throw new Error('Le fichier dépasse la limite de 10 Mo.');
        const isJson = /\.json$/i.test(selected.name);
        if (!isJson && !/\.xlsx$/i.test(selected.name)) throw new Error('Choisis un fichier .xlsx ou .json.');
        const records = isJson ? JSON.parse(await selected.text()) : fromExcel(await selected.arrayBuffer());
        const current = { name: selected.name, rows: normalizeRows(records) };
        let persisted = true;
        try { localStorage.setItem(storageKey, JSON.stringify(current)); } catch { persisted = false; }
        replace(current.rows);
        showLibrary(current);
        status.textContent = persisted ? 'Bibliothèque mise à jour.'
          : 'Bibliothèque mise à jour pour cette session. Le navigateur a bloqué l’enregistrement local.';
      } catch (error) {
        status.textContent = 'Import impossible. ' + error.message;
      } finally {
        file.value = '';
        file.disabled = false;
        restore.disabled = false;
      }
    });
    restore.addEventListener('click', () => {
      try { localStorage.removeItem(storageKey); } catch { /* Restaurer pour la session. */ }
      replace(original);
      showLibrary(null);
      status.textContent = 'Bibliothèque d’origine rétablie.';
    });
  }

  return { mount };
})();
