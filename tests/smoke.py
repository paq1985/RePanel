import os, subprocess, re, time, urllib.request, socket
from playwright.sync_api import sync_playwright
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
url='http://127.0.0.1:'+str(port)
p=subprocess.Popen(['dotnet','app/RePanel.dll','--port',str(port)],stdout=subprocess.PIPE,text=True)
try:
    for line in p.stdout:
        if 'Pairing code' in line: code=re.search(r'\d{8}',line)[0]
        if 'notification key' in line: key=line.split()[-1];break
    for _ in range(50):
        try: urllib.request.urlopen(url+'/api/health');break
        except OSError: time.sleep(.1)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page=browser.new_page(locale='it-IT')
        page.set_default_timeout(5000)
        api=page.request
        headers={'X-RePanel-Request':'1'}
        assert api.get(url+'/api/status').status==401
        assert api.post(url+'/api/pair',data={'code':code}).status==403
        page.goto(url)
        page.fill('#pairCode',code)
        page.click('#pairButton')
        page.wait_for_selector('#connection.online')
        assert api.post(url+'/api/pair',headers=headers,data={'code':code}).status==401
        assert api.post(url+'/api/command',headers=headers,data={'action':'calculator'}).status==403
        note=dict(source='Test',title='Avviso',message='<b>Test</b>')
        assert api.post(url+'/api/notify',headers=headers,data=note).status==403
        assert api.post(url+'/api/notify',headers={**headers,'X-RePanel-Notify-Key':key},data=note).ok
        page.wait_for_selector('.note-item'); page.click('#toast'); page.click('#unread'); assert page.locator('.fresh').count()==1; page.select_option('#apps','Test')
        assert page.inner_text('.note-item p')==note['message']
        for w,h in [(320,640),(390,844),(1024,768),(1366,768)]:
            page.set_viewport_size(dict(width=w,height=h))
            for theme in ['classic','space','aurora','sunset','fantasy']:
                page.select_option('#theme',theme)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,theme)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
        page.click('.more');page.click('.toggle');assert page.locator('.note-item').count()==0;page.click('#all');page.click('#sys');page.click('#feed')
        page.click('#language')
        assert page.inner_text('#disconnect')=='Disconnect'
        page.reload()
        page.wait_for_selector('#connection.online')
        page.route('**/api/status',lambda r:r.abort())
        page.wait_for_selector('#offline')
        page.unroute('**/api/status')
        page.wait_for_selector('#connection.online')
        page.on('dialog',lambda dialog:dialog.accept())
        page.click('#disconnect')
        page.wait_for_selector('#pairCode')
        assert api.get(url+'/api/status').status==401
        browser.close()
        print('PASS')
finally:
    p.terminate()
    p.wait(timeout=10)
