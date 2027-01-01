from http.server import BaseHTTPRequestHandler, HTTPServer
from unittest.mock import patch
from threading import Thread
from pathlib import Path
import json,sys
sys.path.insert(0,str(Path('scripts').resolve()))
import task

events=[]
class Listener(BaseHTTPRequestHandler):
    def do_POST(self):
        assert self.path=='/api/notify'
        assert self.headers['X-RePanel-Notify-Key']=='a'*64
        events.append(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
        self.send_response(200)
        self.end_headers()

with HTTPServer(('127.0.0.1',0),Listener) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        for code,state in [(0,'done'),(5,'error')]:
            args=['task','--port',str(server.server_port),'Codex','test','--',sys.executable,'-c',f'raise SystemExit({code})']
            with patch.object(sys,'argv',args),patch('getpass.getpass',return_value='a'*64):
                assert task.main()==code
            first,last=events[-2:]
            assert first['title'].startswith('RP:running:')
            assert last['title']=='RP:'+state+':'+first['title'].split(':')[-1]
            assert last['message']=='test' and 'SystemExit' not in str(events)
    finally:
        server.shutdown()
print('Task bridge passed')
