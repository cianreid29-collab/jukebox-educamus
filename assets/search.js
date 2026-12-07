'use strict';

const Search = (() => {
  // Les rapprochements pédagogiques sont indépendants du classeur.
  const synonyms = {
    voix: ['chant', 'chante', 'vocal', 'vocale', 'choeur'],
    chant: ['voix', 'vocal', 'vocale', 'choeur'],
    rythme: ['pulsation', 'tempo'],
    pulsation: ['rythme', 'tempo'],
    nuance: ['dynamique', 'intensite']
  };

  function normalize(value) {
    return String(value ?? '').toLowerCase().normalize('NFD')
      .replace(/\p{M}/gu, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }

  function tokenize(value) {
    return normalize(value).split(' ').filter(Boolean);
  }

  // Une insertion, suppression, substitution ou transposition adjacente.
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < Math.min(a.length, b.length) && a[i] === b[i]) i++;
    if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
    if (a.length > b.length) return b.slice(i) === a.slice(i + 1);
    return a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  }

  // Deux variantes du classeur partagent aussi leur lien avec la référence retenue.
  const aliases = new Map([
    [JSON.stringify(['hancock', 'chameleon']), ['hancock herbie', 'chameleon']],
    [JSON.stringify(['oldelaf', 'barres techno']), ['oldelaf', 'barres technos']]
  ]);

  function build(rows) {
    const works = new Map();
    for (const row of rows) {
      const original = JSON.stringify([normalize(row.artist), normalize(row.title)]);
      const key = aliases.has(original) ? JSON.stringify(aliases.get(original)) : original;
      const id = row.artist?.trim() && row.title?.trim() ? key : JSON.stringify([row.sheet, row.row]);
      if (!works.has(id)) works.set(id, { title: row.title, artist: row.artist, rows: [] });
      const fields = [row.title, row.artist, row.theme, row.subtheme, row.style, row.explanation,
        [row.youtube, row.hyperlink, ...row.links].join(' ')].map(value => [...new Set(tokenize(value))]);
      works.get(id).rows.push({ ...row, fields });
    }
    return [...works.values()];
  }

  function rank(fields, tokens) {
    let score = 0;
    let expanded = false;
    for (const token of tokens) {
      let best = 0;
      fields.forEach((words, index) => {
        const weight = [18, 16, 13, 12, 10, 4, 2][index];
        if (words.includes(token)) best = Math.max(best, 30 + weight);
        else if (words.some(word => word.includes(token))) best = Math.max(best, 10 + weight);
      });
      if (!best) {
        const related = Object.hasOwn(synonyms, token) ? synonyms[token] : [];
        fields.forEach((words, index) => {
          const weight = [8, 7, 6, 5, 4, 2, 1][index];
          if (related.some(word => words.includes(word))) best = Math.max(best, 10 + weight);
          else if (token.length >= 4 && words.some(word => near(token, word))) best = Math.max(best, weight);
        });
        expanded = true;
      }
      if (!best) return null;
      score += best;
    }
    return { score, expanded };
  }

  return { normalize, tokenize, build, rank };
})();
