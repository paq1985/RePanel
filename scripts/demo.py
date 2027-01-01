from pathlib import Path
import re
root=Path('src/RePanel.Host/wwwroot')
def read(name):return (root/name).read_text(encoding='utf8')
html=re.sub(r'<link [^>]+>|<script [^>]+></script>','',read('index.html'))
html=re.sub(r'    <a class="liteLink"[^>]*>.*?</a>\n','',html)
html=html.replace('</head>',"""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; media-src blob:; img-src blob: data:"><style>"""+read('style.css')+read('center.css')+read('studio.css')+'.intro,#hint,#disconnect,footer span:last-child{display:none!important}</style></head>').replace('<nav id="switcher">','<nav id="switcher"><button id="simulate">＋ Avviso</button>')
js=read('app.js')
js=js[:js.index('  function request(')]+js[js.index('  var studio='):]
js=js[:js.index('  function launchProgram(')]+js[js.index("  el('language').addEventListener"):js.index("  el('disconnect').addEventListener")]+js[js.index("  el('fullscreen').addEventListener"):js.index("    button.disabled=true;var g=generation;")]
js=js[:js.index('  function setPaired')]+js[js.index('  var appList='):]
js=js.replace("request('POST','/api/command',{action:action},function(status){cb(status===200);});","cb(false);")
js=js[:js.index("  },function(query,cb){")]+"""  },function(query,cb){
    cb(200,{name:query.city||'Demo',temperature_2m:18,weather_code:2,ts:Date.now()});
  });
"""+js[js.index('  var center = new Center'):]
js+="""
    str('commandFeedback','Demo · '+button.textContent);
  });
function launchProgram(id,done){done('demo');}
var demoApps=['Calcolatrice','Chrome','Excel','Outlook','Spotify','Teams','Visual Studio Code','Word'].map((name,id)=>({name,id}));
var rows=[],seq=0;
function add(){
 var samples=[['Outlook','Riepilogo settimanale','La nuova bozza è pronta.'],['Teams','Gruppo di progetto','Ci vediamo alle 15?'],['Calendario','Pausa caffè','Tra dieci minuti'],['Codex','RP:running:000000000001','Test demo'],['Codex','RP:done:000000000001','Test demo'],['Claude','RP:error:000000000002','Build demo'],['AgenteV6','RP:done:000000000003','Report demo']];
 if(language==='en')samples.splice(0,3,['Outlook','Weekly summary','Your new draft is ready.'],['Teams','Project group','Meet at 3 pm?'],['Calendar','Coffee break','In ten minutes']);
 var a=samples[seq%samples.length];rows.unshift({id:++seq,source:a[0],title:a[1],message:a[2],at:new Date().toISOString()});rows=rows.slice(0,30);
}
function tick(){
 var stamp=Date.now(),m={host:language==='it'?'DEMO · PC simulato':'DEMO · Simulated PC',platform:language==='it'?'Windows · Simulazione':'Windows · Simulation',cpu:34+21*Math.sin(stamp/4400),memory:51+7*Math.cos(stamp/8300),memoryUsedGb:0,memoryTotalGb:16,disk:42,diskFreeGb:297,uptimeSeconds:11300+seq,at:new Date().toISOString()};
 m.downloadBps=1300000+900000*Math.cos(stamp/4000);m.uploadBps=320000;m.gpuLoad=26;m.cpuCelsius=48;
 m.memoryUsedGb=(m.memory*.16).toFixed(1)*1;
 demoApps[0].name=language==='it'?'Calcolatrice':'Calculator';
 last={applications:demoApps,metrics:m,notifications:rows.slice(),commands:Array.from(document.querySelectorAll('[data-command]'),b=>b.dataset.command)};render(last,true);
}
el('motion').after(el('fullscreen'));
try{language=localStorage.getItem('repanel.language')||'it';}catch(_){}
str('simulate',language==='it'?'＋ Avviso':'＋ Alert');paired=true;show('loading',false);show('dashboard',true);
dictionaries.it.online=dictionaries.en.online='Demo';setConnection('online');localize();center.reset();add();add();tick();
if(location.hash==='#apps')el('programTab').click();
el('simulate').onclick=function(){add();tick();};
el('language').addEventListener('click',function(){str('simulate',language==='it'?'＋ Avviso':'＋ Alert');});
setInterval(tick,2000);setInterval(el('simulate').onclick,20000);window.addEventListener('resize',drawChart);
}());
"""
Path('RePanel-Demo.html').write_text(html.replace('</body>','<script>'+read('studio.js')+read('center.js')+js+'</script></body>'),encoding='utf8')
