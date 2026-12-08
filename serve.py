"""Local dev server. DEV ONLY: not part of the public site.

Like `python3 -m http.server`, plus:
  - tells the browser not to cache, so a normal refresh shows the latest files
  - lets the page's Save button write the content files (PUT /AI_Content.json)

Only listens on this computer (127.0.0.1), so nothing else on the network can
reach it, and only the files in SAVABLE can be written.
"""
import json
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HOST = "127.0.0.1"
PORT = 8000
ROOT = Path(__file__).parent.resolve()
SAVABLE = {"AI_Content.json", "Human_Content.json"}
MAX_BYTES = 1_000_000


class DevHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        # The page asks this to decide whether to show the Save button.
        if self.path == "/_dev/save":
            return self.reply(200, {"enabled": True, "files": sorted(SAVABLE)})
        super().do_GET()

    def do_PUT(self):
        name = self.path.lstrip("/")
        if name not in SAVABLE:
            return self.reply(403, {"error": f"{name} can't be saved"})

        # Only accept saves from this page, not from other sites open in the browser.
        origin = self.headers.get("Origin")
        if origin and origin not in (f"http://localhost:{PORT}", f"http://127.0.0.1:{PORT}"):
            return self.reply(403, {"error": "wrong origin"})

        length = int(self.headers.get("Content-Length", 0))
        if not 0 < length <= MAX_BYTES:
            return self.reply(413, {"error": "empty or too large"})

        try:
            data = json.loads(self.rfile.read(length))
        except ValueError:
            return self.reply(400, {"error": "not valid JSON"})

        # Write to a temp file, then swap it in, so a crash can't leave half a file.
        target = ROOT / name
        tmp = target.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        os.replace(tmp, target)
        self.reply(200, {"saved": name})

    def reply(self, status, body):
        payload = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    handler = partial(DevHandler, directory=str(ROOT))
    print(f"Serving on http://localhost:{PORT}  (Ctrl+C to stop)")
    ThreadingHTTPServer((HOST, PORT), handler).serve_forever()
