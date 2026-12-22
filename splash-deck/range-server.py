"""Open the Splash Deck practice range in the default browser."""
import argparse
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import webbrowser
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent / "range"

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-open", action="store_true")
    args = parser.parse_args()
    handler = functools.partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    for port in range(8756, 8777):
        base = f"http://127.0.0.1:{port}/"
        url = base + "summatime/?mode=range&toy=buddy"
        try:
            server = ThreadingHTTPServer(("127.0.0.1", port), handler)
        except PermissionError:
            raise
        except OSError:
            try:
                with urlopen(url, timeout=0.6) as response:
                    marker = b"Summatime!"
                    ours = marker in response.read(2048) and response.status == 200
            except OSError:
                ours = False
            if not ours:
                continue
            print(f"Game is already running at {url}", flush=True)
            if not args.no_open:
                webbrowser.open(url)
            return
        print(f"Play at {url}", flush=True)
        if not args.no_open:
            webbrowser.open(url)
        with server:
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass
        return
    sys.exit("Local range ports are in use.")

if __name__ == "__main__":
    main()
