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
  for t in ['space','fantasy','aurora','classic','sunset','cyber','aqua','oled']:
   p.select_option('#theme',t)
   assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,t)
 p.click('#simulate')
 p.click('#toast')
 assert p.locator('.fresh').count()>=1
 p.click('#readAll')
 p.click('#sys')
 assert p.inner_text('#cpuValue')!='—'
 assert not errors,errors
 p.click('#studioTab')
 p.select_option('#profile','gaming')
 p.click('#edit');p.click('#widget-buddy .down');p.click('#widget-buddy .size');p.click('#edit')
 p.click('#buddy');assert 'carezza' in p.inner_text('#mood')
 p.click('#run');p.click('#restart');assert p.inner_text('#countdown')=='25:00'
 for w in (320,390,768,1280):
  p.set_viewport_size(dict(width=w,height=850))
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),w
 p.click('#feed');p.click('#group');p.click('#quiet');p.click('.mini >> nth=0');assert p.locator('.groupLabel').count()
 assert not errors,errors
 p.click('#studioTab');p.click('#lock');assert p.is_visible('#shield')
 p.keyboard.press('Escape');assert not p.is_visible('#shield')
 p.reload();p.wait_for_selector('#deck')
 assert p.input_value('#profile')=='gaming' and p.input_value('#theme')=='oled'
 assert p.locator('#deck > section').first.get_attribute('id')=='widget-pc'
 assert not errors,errors
 print('Offline demo PASS')
 b.close()
