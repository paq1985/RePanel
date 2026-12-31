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
 p.click('#studioTab')
 p.select_option('#profile','gaming')
 p.click('#edit');p.click('#widget-buddy .down');p.click('#widget-buddy .size');p.click('#edit')
 p.click('#buddy');assert 'carezza' in p.inner_text('#mood')
 p.click('#run');p.click('#restart');assert p.inner_text('#countdown')=='25:00'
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
 p.remove_listener('request',offline_check)
 # Stub both endpoints so CI never sends real location data.
 import time
 def weather_route(route):
  if 'geocoding-api' in route.request.url:
   route.fulfill(json={'results':[dict(name='Roma',latitude=41.9,longitude=12.5)]})
  else:
   times=[int(time.time())+3600*i for i in range(1,8)]
   route.fulfill(json=dict(hourly=dict(time=times,temperature_2m=[12]*7,precipitation_probability=[65]*7),
                           current=dict(temperature_2m=12.2,weather_code=61,is_day=1)))
 p.route('**/*',weather_route)
 p.click('#weather')
 p.locator('#temp',has_text='12').wait_for()
 p.fill('#city','Roma')
 p.click('#searchCity')
 p.click('#results button')
 p.locator('#place',has_text='Roma').wait_for()
 p.click('#weatherBox .closeBox')
 p.click('#bedBtn')
 assert p.locator('#hoursBig div').count()==6
 p.click('#lowBtn')
 p.click('#secondBtn')
 p.click('#exitBed')
 p.unroute('**/*')
 p.route('**/*',lambda route:route.abort())
 p.click('#weather')
 p.click('#refresh')
 p.locator('#condition',has_text='Dato salvato').wait_for()
 p.click('#disableWx')
 assert 'Attiva' in p.inner_text('#condition')
 assert not errors,errors
 print('Weather and bedside mode PASS')
 b.close()
