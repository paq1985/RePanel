import subprocess,socket,re,urllib.request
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
 assert re.search(r'single use\): (\d{8})',p.stdout.readline())
 p.stdin.close()
 assert p.wait(timeout=5)==0
 print('Launcher protocol PASS')
finally:
 if p.poll() is None:p.kill()
