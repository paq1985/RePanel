from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page()
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 p.on('request',lambda r: errors.append(r.url) if not r.url.startswith('file:') else None)
 p.goto(Path('RePanel-Demo.html').resolve().as_uri())
 assert not errors,errors
 for w in [320,390,768,1280]:
  p.set_viewport_size(dict(width=w,height=850))
  for t in ['space','fantasy','aurora','classic','sunset']:
   p.select_option('#theme',t)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,t)
 p.click('#simulate')
 p.click('#toast')
 assert p.locator('.fresh').count()>=1
 p.click('#readAll')
 p.click('#sys')
 assert p.inner_text('#cpuValue')!='—'
 assert not errors,errors
 print('Offline demo PASS')
 b.close()
