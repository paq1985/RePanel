"""Run one local command and report only its status and user-provided label."""
import argparse
import getpass
import json
import secrets
import subprocess
import sys
import urllib.request

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('source', choices=['Codex','Claude','AgenteV6','Antigravity'])
    parser.add_argument('label')
    parser.add_argument('command', nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if not args.command or not 1 <= args.port <= 65535 or not 1 <= len(args.label) <= 120:
        parser.error('Supply a local command, a valid port and a label of 1–120 characters.')
    key = getpass.getpass('Local notification key: ').strip()
    if len(key)!=64 or any(c not in '0123456789abcdefABCDEF' for c in key):
        parser.error('Invalid local key')
    client = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect())
    job = secrets.token_hex(6)
    def notify(state):
        body = json.dumps(dict(source=args.source,title=f'RP:{state}:{job}',message=args.label)).encode()
        request = urllib.request.Request(f'http://127.0.0.1:{args.port}/api/notify', body,
            {'Content-Type':'application/json','X-RePanel-Request':'1','X-RePanel-Notify-Key':key})
        try:
            with client.open(request,timeout=3):
                pass
        except OSError:
            print('RePanel notification failed:',state,file=sys.stderr)
    notify('running')
    try:
        code = subprocess.run(args.command, shell=False).returncode
    except OSError:
        print('Unable to launch local command',file=sys.stderr)
        code = 127
    except KeyboardInterrupt:
        code = 130
    notify('done' if code == 0 else 'error')
    return code

if __name__ == '__main__':
    sys.exit(main())
