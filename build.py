"""Build a self-contained static site using only the Python standard library."""
from pathlib import Path
from shutil import copy2, copytree

root = Path(__file__).resolve().parent
site = root / 'site'
out = root / 'dist'
video = Path('assets/hero.mp4')
copytree(site, out, dirs_exist_ok=True)
copy2(root / 'ui-kit/tokens.css', out)
css = (site / 'elysium.css').read_text()
(out / 'elysium.css').write_text(css.replace('../ui-kit/tokens.css', './tokens.css'))
if not (site / video).is_file() or not (site / video).stat().st_size:
    (out / video).unlink(missing_ok=True)
    html = (site / 'index.html').read_text()
    (out / 'index.html').write_text(html.replace(f' data-src="{video}"', ''))
    print('Using hero.png only')
