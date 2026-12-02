"""Screenshot Willowmere v4 with invisible-playwright (patched driver + Firefox engine).
Usage: ~/workspace/spider-ai/venv/bin/python shoot.py  (serve.ts must run on :8091)
Writes 4 JPEGs into screenshots/. Exits non-zero on JS errors."""
import json, os, sys
from invisible_playwright import InvisiblePlaywright

BASE = "http://127.0.0.1:8091"
ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "screenshots")
SHOTS = json.load(open(os.path.join(ROOT, "shots.json")))

def main():
    errors = []
    with InvisiblePlaywright(headless=True) as browser:
        for shot in SHOTS:
            page = browser.new_page(viewport={"width": 1280, "height": 980})
            page.on("console", lambda m: errors.append(f"{shot['name']} console.{m.type}: {m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(f"{shot['name']} pageerror: {e}"))
            page.goto(BASE + "/" + shot["query"], wait_until="networkidle")
            page.wait_for_timeout(900)
            path = os.path.join(OUT, shot["name"])
            page.screenshot(path=path, type="jpeg", quality=62)
            size = os.path.getsize(path)
            print(f"{shot['name']}: 1280x980 {shot['query']} -> {size} bytes", flush=True)
            page.close()
    if errors:
        print("JS ERRORS:", file=sys.stderr)
        for e in errors:
            print(" ", e, file=sys.stderr)
        sys.exit(1)
    print("no JS errors")

if __name__ == "__main__":
    main()
