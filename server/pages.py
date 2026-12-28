"""Build the browser-only demo for GitHub Pages: python -m server.pages site

The demo has no accounts, no instructor page and no server. web/js/local-api.js
takes the server's place and keeps progress in the visitor's own browser.
"""
import json
import pathlib
import shutil
import sys

from .app import WEB, public_content
from .content import rewards as R

FLAG = '<meta name="falcon-mode" content="demo">'
SERVER_ONLY = ("instructor.html", "instructor.css", "instructor.js")


def demo_content():
    return {**public_content(), "rules": {
        "xp_challenge": R.XP_CHALLENGE, "credits_challenge": R.CREDITS_CHALLENGE, "credits_first_try": R.CREDITS_FIRST_TRY,
        "credits_no_hints": R.CREDITS_NO_HINTS, "xp_game_star": R.XP_GAME_STAR, "credits_game_star": R.CREDITS_GAME_STAR,
        "tier_xp": R.TIER_XP, "titles": R.TITLES, "section": "DEMO"}}


def build(out):
    out = pathlib.Path(out)
    if out.exists() and any(out.iterdir()) and not (out / "data" / "content.json").exists():
        raise SystemExit("%s holds other files. Choose an empty folder." % out)
    shutil.rmtree(out, ignore_errors=True)
    shutil.copytree(WEB, out, ignore=shutil.ignore_patterns(*SERVER_ONLY))
    page = out / "index.html"
    html = page.read_text(encoding="utf-8")
    page.write_text(html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + FLAG, 1), encoding="utf-8")
    (out / "data").mkdir()
    (out / "data" / "content.json").write_text(json.dumps(demo_content(), separators=(",", ":")), encoding="utf-8")
    return out


if __name__ == "__main__":
    print("Demo written to", build(sys.argv[1] if len(sys.argv) > 1 else "site"))
