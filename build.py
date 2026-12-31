"""Build a self-contained static site using only the Python standard library."""
from pathlib import Path
from shutil import copy2, copytree

root = Path(__file__).resolve().parent
site = root / 'site'
out = root / 'dist'
copytree(site, out, dirs_exist_ok=True)
for style in ('tokens.css', 'hero.css', 'motion.css', 'motion.js'):
    copy2(root / 'ui-kit' / style, out)
for page in site.glob('*.html'):
    (out / page.name).write_text(page.read_text().replace('../ui-kit/', './'))
css = (site / 'elysium.css').read_text()
(out / 'elysium.css').write_text(css.replace('../ui-kit/tokens.css', './tokens.css'))
# Drop obsolete assets when rebuilding over the previous video version.
for stale in ('assets/hero.mp4', 'hero.js'):
    (out / stale).unlink(missing_ok=True)
