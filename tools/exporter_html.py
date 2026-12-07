"""Assemble la version HTML autonome à partir des sources V0.1."""
from base64 import b64encode
from pathlib import Path
import re

source = Path(__file__).resolve().parents[1]
html = (source / 'index.html').read_text(encoding='utf-8')
html = re.sub(r'^  <(?:link|script)[^\n]+(?:stylesheet|manifest|defer)[^\n]*\n', '', html, flags=re.M)
html = html.replace('href="./index.html"', 'href="#accueil"').replace('<body>', '<body id="accueil">')
for filename in ('icon.svg', 'gep-musique.svg'):
    encoded = b64encode((source / 'assets' / filename).read_bytes()).decode('ascii')
    html = html.replace(f'assets/{filename}', 'data:image/svg+xml;base64,' + encoded)
styles = (source / 'assets/styles.css').read_text(encoding='utf-8')
html = html.replace('</head>', f'<style>\n{styles}</style>\n</head>')

search = (source / 'assets/search.js').read_text(encoding='utf-8')
app = (source / 'assets/app.js').read_text(encoding='utf-8')
start = app.index('async function loadRows()')
end = app.index('const filterIds', start)
app = app[:start] + app[end:app.index('Library.mount(loadRows, initialize)')]
library = (source / 'assets/library.js').read_text(encoding='utf-8')
vendor = (source / 'assets/vendor/xlsx.full.min.js').read_text(encoding='utf-8')
license_text = (source / 'assets/vendor/SHEETJS-LICENSE.txt').read_text(encoding='utf-8')
html = html.replace('</head>', '<!-- SheetJS CE 0.20.3\n' + license_text + '\n-->\n</head>')
data = (source / 'data/oeuvres.json').read_text(encoding='utf-8').replace('<', '\\u003c')
scripts = f'<script type="application/json" id="educamus-data">\n{data}</script>\n'
scripts += f'<script>\n{vendor}\n</script>\n'
scripts += f'<script>\n{search}\n{library}\n{app}\n'
scripts += 'Library.mount(() => JSON.parse($("educamus-data").textContent), initialize);\n</script>\n'
assert all('</script' not in code.lower() for code in (search, library, app, vendor))
html = html.replace('</body>', scripts + '</body>')
assert 'src="assets/' not in html and 'href="manifest.' not in html and 'href="assets/' not in html
(source / 'Jukebox-Educamus-V0.1.html').write_text(html, encoding='utf-8')
