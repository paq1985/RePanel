"""Smoke-test the self-contained Windows distribution without user credentials."""
import json, socket, subprocess, threading, urllib.request
from pathlib import Path

root = Path('portable').resolve()
for name in ['RePanel.exe','app/RePanel.exe','app/wwwroot/studio.js','RePanel-Demo.html',
             'listener/AppxManifest.xml','Install-Notifications.cmd','LICENSE','README.md']:
    assert (root / name).stat().st_size > 0, name
assert not any(f.suffix.lower() in {'.pfx','.pem','.key'} for f in root.rglob('*'))
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port = sock.getsockname()[1]
proc = subprocess.Popen([str(root/'app/RePanel.exe'),'--launcher','--port',str(port)],
                        cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE)
timeout = threading.Timer(30, proc.kill)
timeout.start()
try:
    assert any(line.strip()==b'REPANEL_READY' for line in proc.stdout)
    base = 'http://127.0.0.1:'+str(port)
    with urllib.request.urlopen(base+'/api/session',timeout=5) as response:
        assert json.load(response)['version']=='1.0.0-rc.2'
    with urllib.request.urlopen(base+'/',timeout=5) as response:
        assert b'1.0.0-rc.2' in response.read()
    proc.stdin.close()
    assert proc.wait(timeout=8)==0
finally:
    timeout.cancel()
    if proc.poll() is None:
        proc.kill()
        proc.wait()
print('Portable host PASS')
