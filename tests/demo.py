from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page()
 p.set_default_timeout(3000)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def offline_check(r): errors.append(r.url) if not r.url.startswith('file:') else None
 p.on('request',offline_check)
 p.goto(Path('RePanel-Demo.html').resolve().as_uri())
 assert not errors,errors
 for w in [320,390,768,1280]:
  p.set_viewport_size(dict(width=w,height=850))
  for t in ['space','fantasy','aurora','classic','sunset','cyber','aqua','oled']:
   p.select_option('#theme',t)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,t)
 p.click('#simulate')
 p.click('#toast')
 assert p.locator('.fresh').count()>=1
 p.click('#options');p.click('#readAll')
 p.click('#sys')
 assert p.inner_text('#cpuValue')!='—'
 assert not errors,errors
 p.click('#programTab');p.fill('#findProgram','Excel');p.click('#programList button');assert 'Demo' in p.inner_text('#launchStatus')
 p.click('#studioTab')
 p.select_option('#profile','dev')
 p.fill('#eventDay','2032-03-15')
 p.fill('#eventTime','09:00')
 p.fill('#eventTitle','RePanel QA')
 p.click('#addEvent')
 assert 'RePanel QA' in p.inner_text('#events')
 assert 'MB/s' in p.inner_text('#traffic') or 'kB/s' in p.inner_text('#traffic')
 for i in range(7):
  if p.locator('#jobs [data-state]').count():break
  p.click('#simulate')
 assert p.locator('#jobs [data-state]').count()
 for w,h in [(667,375),(844,390),(1024,768)]:
  p.set_viewport_size(dict(width=w,height=h))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 p.select_option('#profile','gaming')
 p.click('#edit');p.click('#widget-buddy .down');p.click('#widget-buddy .size');p.click('#edit')
 p.click('#buddy');assert 'carezza' in p.inner_text('#mood')
 p.click('#run');p.click('#restart');assert p.inner_text('#countdown')=='00:00'
 p.select_option('#timeMode','timer');assert p.inner_text('#countdown')=='25:00'
 for w in (320,390,768,1280):
  p.set_viewport_size(dict(width=w,height=850))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 p.click('#feed');p.click('#group');p.click('#quiet');p.click('.more');p.click('.mini >> nth=0');assert p.locator('.groupLabel').count()
 assert not errors,errors
 p.click('#studioTab');p.click('#lock');assert p.is_visible('#shield')
 p.keyboard.press('Escape');assert not p.is_visible('#shield')
 p.reload();p.wait_for_selector('#deck')
 assert p.input_value('#profile')=='gaming' and p.input_value('#theme')=='oled'
 assert p.locator('#deck > section').first.get_attribute('id')=='widget-pc'
 assert not errors,errors
 print('Offline demo PASS')
 p.click('#weather')
 p.fill('#city','Roma')
 p.click('#saveWx')
 assert 'Roma' in p.inner_text('#place') and '18' in p.inner_text('#temp')
 p.click('#bedBtn')
 assert 'Roma' in p.inner_text('#bedWx')
 p.click('#lowBtn')
 p.click('#secondBtn')
 p.click('#exitBed')
 p.click('#weather')
 p.click('#disableWx')
 assert 'Attiva meteo' in p.inner_text('#condition')
 assert not errors,errors
 print('Offline weather and bedside mode PASS')
 b.close()
