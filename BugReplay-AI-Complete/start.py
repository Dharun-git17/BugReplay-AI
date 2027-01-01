"""Local preview for the browser app. No pip packages or paid API keys."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import webbrowser

class AppHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        '.js': 'text/javascript', '.mjs': 'text/javascript',
        '.mp4': 'video/mp4', '.webm': 'video/webm',
        '.woff2': 'font/woff2', '.svg': 'image/svg+xml',
    }

    def list_directory(self, path):
        self.send_error(404)
        return None

def main():
    folder = Path(__file__).resolve().parent / "dist"
    handler = partial(AppHandler, directory=str(folder))
    try:
        httpd = ThreadingHTTPServer(("127.0.0.1", 18761), handler)
    except OSError:
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    with httpd:
        url = "http://127.0.0.1:%d/" % httpd.server_port
        print("BugReplay AI: " + url + "\nPress Ctrl+C to stop.", flush=True)
        if sys.platform == "win32":
            webbrowser.open(url)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__ == "__main__":
    main()
