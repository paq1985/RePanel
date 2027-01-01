import subprocess,socket,re,urllib.request,json
with socket.socket() as s:
 s.bind(('127.0.0.1',0))
 port=s.getsockname()[1]
p=subprocess.Popen(['dotnet','app/RePanel.dll','--launcher','--port',str(port)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
try:
 lines=[]
 for line in p.stdout:
  lines.append(line)
  if line.strip()=='REPANEL_READY':break
 assert lines[-1].strip()=='REPANEL_READY'
 assert re.search(r'single use\): (\d{8})',''.join(lines))
 assert urllib.request.urlopen('http://127.0.0.1:%s/api/health'%port).status==200
 p.stdin.write('pair\n');p.stdin.flush()
 pin=re.search(r'single use\): (\d{8})',p.stdout.readline())[1]
 req=urllib.request.Request('http://127.0.0.1:%s/api/pair'%port,json.dumps({'code':pin}).encode(),{'Content-Type':'application/json','X-RePanel-Request':'1'})
 with urllib.request.urlopen(req,timeout=4) as response:
  assert response.status==200
  cookie=response.headers['Set-Cookie'].split(';')[0]
 assert p.stdout.readline().strip()=='REPANEL_PAIRED'
 p.stdin.write('revoke\n');p.stdin.flush()
 assert 'Pairing code' in p.stdout.readline()
 assert 'All sessions revoked' in p.stdout.readline()
 session=urllib.request.Request('http://127.0.0.1:%s/api/session'%port,headers={'Cookie':cookie})
 assert not json.load(urllib.request.urlopen(session,timeout=4))['paired']
 p.stdin.close()
 assert p.wait(timeout=5)==0
 print('Launcher protocol PASS')
finally:
 if p.poll() is None:p.kill()
