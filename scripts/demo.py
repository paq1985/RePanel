from pathlib import Path
import re
root=Path('src/RePanel.Host/wwwroot')
def read(name):return (root/name).read_text(encoding='utf8')
html=re.sub(r'<link [^>]+>|<script [^>]+></script>','',read('index.html'))
html=html.replace('</head>',"""<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src https://api.open-meteo.com https://geocoding-api.open-meteo.com; media-src blob:; img-src blob: data:"><style>"""+read('style.css')+read('center.css')+read('studio.css')+'.intro,#hint,#disconnect,.controls-panel,footer span:last-child{display:none!important}</style></head>').replace('<nav id="switcher">','<nav id="switcher"><button id="simulate">＋ Avviso</button>')
js=read('app.js')
js=js[:js.index('  function request(')]+js[js.index('  var studio='):]
js=js[:js.index('  function poll()')]+js[js.index("  el('language').addEventListener"):js.index("  el('disconnect').addEventListener")]+js[js.index("  el('fullscreen').addEventListener"):js.index("  el('controls').addEventListener")]
js=js[:js.index('  function setPaired')]+js[js.index('  function numeric'):]
js=js.replace("request('POST','/api/command',{action:action},function(status){cb(status===200);});","cb(false);")
js+="""
var rows=[],seq=0;
function add(){
 var samples=[['Outlook','Riepilogo settimanale','La nuova bozza è pronta.'],['Teams','Gruppo di progetto','Ci vediamo alle 15?'],['Calendario','Pausa caffè','Tra dieci minuti'],['RePanel','Backup completato','Tutti i file sono aggiornati.']];
 var a=samples[seq%4];rows.unshift({id:++seq,source:a[0],title:a[1],message:a[2],at:new Date().toISOString()});rows=rows.slice(0,30);
}
function tick(){
 var stamp=Date.now(),m={host:'DEMO · PC simulato',platform:'Windows · Simulazione',cpu:34+21*Math.sin(stamp/4400),memory:51+7*Math.cos(stamp/8300),memoryUsedGb:0,memoryTotalGb:16,disk:42,diskFreeGb:297,uptimeSeconds:11300+seq,at:new Date().toISOString()};
 m.memoryUsedGb=(m.memory*.16).toFixed(1)*1;
 last={metrics:m,notifications:rows.slice(),commands:[]};render(last,true);
}
el('motion').after(el('fullscreen'));
language='it';paired=true;show('loading',false);show('dashboard',true);
dictionaries.it.online=dictionaries.en.online='Demo';setConnection('online');localize();center.reset();add();add();tick();
el('simulate').onclick=function(){add();tick();};
el('language').addEventListener('click',function(){str('simulate',language==='it'?'＋ Avviso':'＋ Alert');});
setInterval(tick,2000);setInterval(el('simulate').onclick,20000);window.addEventListener('resize',drawChart);
}());
"""
Path('RePanel-Demo.html').write_text(html.replace('</body>','<script>'+read('studio.js')+read('center.js')+js+'</script></body>'),encoding='utf8')
