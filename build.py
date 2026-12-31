"""Build a self-contained static site using only the Python standard library."""
from pathlib import Path
from shutil import copy2, copytree

root = Path(__file__).resolve().parent
site = root / 'site'
out = root / 'dist'
copytree(site, out, dirs_exist_ok=True)
for style in ('tokens.css', 'hero.css'):
    copy2(root / 'ui-kit' / style, out)
html = (site / 'index.html').read_text()
(out / 'index.html').write_text(html.replace('../ui-kit/hero.css', './hero.css'))
css = (site / 'elysium.css').read_text()
(out / 'elysium.css').write_text(css.replace('../ui-kit/tokens.css', './tokens.css'))
# Drop obsolete assets when rebuilding over the previous video version.
for stale in ('assets/hero.mp4', 'hero.js'):
    (out / stale).unlink(missing_ok=True)
