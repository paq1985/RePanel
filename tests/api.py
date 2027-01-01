import os, subprocess, re, time, urllib.request, socket
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
url='http://127.0.0.1:'+str(port)
p=subprocess.Popen(([os.environ['REPANEL_TEST_START']] if 'REPANEL_TEST_START' in os.environ else ['dotnet','app/RePanel.dll'])+['--port',str(port)],stdout=subprocess.PIPE,text=True)
try:
    for line in p.stdout:
        if 'Pairing code' in line: code=re.search(r'\d{8}',line)[0]
        if 'notification key' in line: key=line.split()[-1];break
    for _ in range(50):
        try: urllib.request.urlopen(url+'/api/health');break
        except OSError: time.sleep(.1)
    import http.cookiejar,json
    jar=http.cookiejar.CookieJar()
    client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    def check(path,expected,body=None,headers=None):
        req=urllib.request.Request(url+path,None if body is None else json.dumps(body).encode(),{'Content-Type':'application/json',**(headers if headers is not None else {'X-RePanel-Request':'1'})})
        try: res=client.open(req,timeout=4)
        except urllib.error.HTTPError as error: res=error
        assert res.status==expected,(path,res.status)
        print(path,expected)
        return res.read()
    check('/',200)
    check('/app.js',200)
    check('/api/status',401)
    check('/api/pair',403,dict(code=None,ticket='A'*48))
    check('/api/app-icon/unknown',401)
    check('/api/launch',401,dict(id='invalid'))
    check('/api/windows',401)
    check('/api/desktop',401,dict(action='invalid',confirmed=False))
    check('/api/pair',403,dict(code=code),{})
    check('/api/pair',200,dict(code=code))
    check('/api/pair',401,dict(code=code))
    if os.getenv("TEST_SIGNALR"):
        from websockets.sync.client import connect
        cookie='; '.join(c.name+'='+c.value for c in jar)
        with connect(url.replace('http:', 'ws:')+'/live',origin=url,additional_headers={'Cookie':cookie},proxy=None) as ws:
            ws.send('{"protocol":"json","version":1}'+chr(30))
            assert ws.recv(timeout=5).startswith('{}')
            assert 'Refresh' in ws.recv(timeout=6)
            print("SignalR PASS")
    check('/api/command' ,403,dict(action='calculator'))
    check('/api/app-icon/unknown',403)
    check('/api/launch',403,dict(id='invalid'))
    check('/api/windows',403)
    check('/api/desktop',403,dict(action='invalid',confirmed=False))
    assert json.loads(check('/api/status',200))['desktop'] is False
    note=dict(source='test',title='test',message='hello')
    check('/api/notify',403,note)
    check('/api/notify',200,note,{'X-RePanel-Request':'1','X-RePanel-Notify-Key':key})
    assert json.loads(check('/api/status',200))['notifications'][0]['message']=='hello'
    if 'REPANEL_TEST_START' in os.environ:
        for _ in range(20):
            snapshot=json.loads(check('/api/status',200))
            metrics=snapshot['metrics']
            if metrics.get('cpu') is not None: break
            time.sleep(.5)
        for field in ('cpu','memory','disk'):
            assert 0 <= metrics[field] <= 100, field
        assert metrics['memoryTotalGb']>0 and metrics['diskTotalGb']>0
        assert snapshot['commands']==[]
        print('Native metrics PASS',metrics['platform'])
    check('/api/unpair',200,{})
    check('/api/status',401)
finally:
    p.terminate()
    p.wait(timeout=10)
