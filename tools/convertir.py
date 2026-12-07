"""Convertit le classeur sans modifier les cellules ou les cibles de liens."""
import argparse
import json
from pathlib import Path
import re
from urllib.parse import urlparse

from openpyxl import load_workbook

HEADERS = ['Thémes', 'Détails du thème', 'style', 'Compositeur', 'Titre', 'Explications', 'Liens youtube']
FIELDS = ['theme', 'subtheme', 'style', 'artist', 'title', 'explanation', 'youtube']
HOSTS = {'youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'}
DESTINATION = Path(__file__).resolve().parents[1] / 'data'


def extract(filename):
    workbook = load_workbook(filename)
    records = []
    for sheet in workbook:
        rows = (cells for cells in sheet.iter_rows() if any(cell.value is not None for cell in cells))
        header = next(rows, None)
        if header is None:
            continue
        if [cell.value for cell in header[:7]] != HEADERS or any(cell.value is not None for cell in header[7:]):
            raise ValueError(f'Colonnes inattendues dans {sheet.title}')
        for cells in rows:
            if any(cell.value is not None for cell in cells[7:]):
                raise ValueError(f'Données hors des colonnes prévues, ligne {cells[0].row}')
            record = dict(zip(FIELDS, (cell.value for cell in cells[:7])))
            cell = cells[6]
            target = cell.hyperlink.target if cell.hyperlink else None
            candidates = [target, *re.findall(r'https?://[^\s<>]+', record['youtube'] or '')]
            links = []
            for candidate in filter(None, candidates):
                parsed = urlparse(candidate)
                if parsed.scheme in {'http', 'https'} and parsed.netloc.lower() in HOSTS and candidate not in links:
                    links.append(candidate)
            records.append(dict(record, sheet=sheet.title, row=cell.row, hyperlink=target, links=links))
    if not records:
        raise ValueError('Le classeur ne contient aucune référence.')
    return records


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('classeur', type=Path)
    args = parser.parse_args()
    records = extract(args.classeur)
    payload = json.dumps(records, ensure_ascii=False, indent=2)
    (DESTINATION / 'oeuvres.json').write_text(payload + '\n', encoding='utf-8')
    (DESTINATION / 'oeuvres.js').write_text('window.EDUCAMUS_DATA = ' + payload + ';\n', encoding='utf-8')
    print(f'{len(records)} lignes converties.')


if __name__ == '__main__':
    main()
