"""Local dev server: like `python3 -m http.server`, but tells the browser not
to cache, so a normal refresh always shows the latest CSS/JS/JSON."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

PORT = 8000


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


handler = partial(NoCacheHandler, directory=str(Path(__file__).parent))
print(f"Serving on http://localhost:{PORT}  (Ctrl+C to stop)")
ThreadingHTTPServer(("", PORT), handler).serve_forever()
