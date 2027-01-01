"""Send one local alert to RePanel without passing the private key in arguments."""
import argparse, getpass, json, urllib.request, urllib.error
parser = argparse.ArgumentParser()
parser.add_argument('title')
parser.add_argument('message', nargs='?', default='')
parser.add_argument('--source', default='Local')
parser.add_argument('--port', type=int, default=8765)
args = parser.parse_args()
key = getpass.getpass('Local notification key: ').strip()
body = json.dumps(dict(source=args.source, title=args.title, message=args.message)).encode()
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None
client = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
request = urllib.request.Request(f'http://127.0.0.1:{args.port}/api/notify', body,
    {'Content-Type':'application/json','X-RePanel-Request':'1','X-RePanel-Notify-Key':key})
try:
    with client.open(request,timeout=5) as response:
        print('OK',response.status)
except urllib.error.URLError as error:
    raise SystemExit(f'Local notification failed: {error}')
