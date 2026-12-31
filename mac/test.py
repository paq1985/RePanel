import subprocess,re,json,urllib.request,http.cookiejar,time,sys
url='http://127.0.0.1:18765'
client=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
p=subprocess.Popen(['./smoke',sys.argv[1]],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True)
try:
    for line in p.stdout:
        if 'Pairing code' in line: code=re.search(r'\d{8}',line)[0]
        if 'fixtures PASS' in line: print(line.strip())
        if line.strip()=='READY': break
    else: raise RuntimeError('No host')
    req=urllib.request.Request(url+'/api/pair',json.dumps({'code':code}).encode(),{'Content-Type':'application/json','X-RePanel-Request':'1'})
    assert client.open(req,timeout=4).status==200
    for _ in range(25):
        notices=json.load(client.open(url+'/api/status',timeout=4))['notifications']
        if any(n['source']=='Mac' and n['title']=='Avviso di prova' for n in notices): break
        time.sleep(.2)
    else: raise RuntimeError('Missing Mac alert')
    p.stdin.close()
    assert p.wait(timeout=10)==0
    print('Swift host, pairing and alert delivery PASS')
finally:
    if p.poll() is None: p.kill()
