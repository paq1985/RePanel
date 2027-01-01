function Center(chart,studio){
  var $=function(id){return document.getElementById(id);};
  var it=true,notes=[],seen={},hidden={},last=null,only=false,timer,active=false;
  function tr(a,b){return it?a:b;}
  function pref(k,v){try{if(v===undefined)return localStorage.getItem('rp.'+k);localStorage.setItem('rp.'+k,v);}catch(e){}}
  var pins={},priority=Object.create(null),grouped=false,quiet=false;
  var expanded=null;
  $('options').onclick=function(){
    $('extras').hidden=!$('extras').hidden;
    this.setAttribute('aria-expanded',!$('extras').hidden);
  };
  function programs(open){
    document.body.classList.toggle('programMode',open);
    $('programs').hidden=!open;$('programTab').setAttribute('aria-pressed',open);
  }
  $('programTab').onclick=function(){
    tab(false);$('sys').setAttribute('aria-pressed',false);
    programs(true);pref('view','programs');
  };
  function showStudio(){
    programs(false);document.body.classList.remove('feedMode');
    document.body.classList.add('studioMode');$('studio').hidden=false;
    $('inbox').hidden=true;active=false;
    ['sys','feed','studioTab'].forEach(function(k){$(k).setAttribute('aria-pressed',k==='studioTab');});
    pref('view','studio');studio.paint();
  }
  $('studioTab').onclick=showStudio;
  $('group').onclick=function(){grouped=!grouped;render();};
  var vibration=pref('vibration')==='1';
  $('vibrate').hidden=typeof navigator.vibrate!=='function';
  $('vibrate').onclick=function(){
    vibration=!vibration;
    pref('vibration',vibration?'1':'0');
    render();
    if(vibration&&!quiet) navigator.vibrate(45);
  };
  $('quiet').onclick=function(){clearTimeout(batchTimer);quiet=!quiet;$('toast').hidden=true;render();};
  function tab(v){
    programs(false);
    document.body.classList.remove('studioMode');$('studio').hidden=true;$('studioTab').setAttribute('aria-pressed','false');
    active=v;document.body.classList.toggle('feedMode',v);$('inbox').hidden=!v;
    $('sys').setAttribute('aria-pressed',!v);$('feed').setAttribute('aria-pressed',v);
    pref('view',v?'feed':'sys');if(v)paint();else chart();
  }
  $('feed').onclick=function(){tab(true);};$('sys').onclick=function(){tab(false);};
  function option(select,key,name){var o=document.createElement('option');o.value=key;o.textContent=name;select.appendChild(o);}
  function theme(){document.body.setAttribute('data-theme',$('theme').value);pref('theme',$('theme').value);paint();studio.paint();}
  $('theme').onchange=theme;
  this.translate=function(lang){
    it=lang==='it';$('theme').textContent='';
    var names=[tr('Classico','Classic'),tr('Spaziale','Space'),'Fantasy',tr('Aurora','Aurora'),tr('Tramonto','Sunset'),'Cyberpunk',tr('Acquario','Aquarium'),'OLED'];
    ['classic','space','fantasy','aurora','sunset','cyber','aqua','oled'].forEach(function(k,i){option($('theme'),k,names[i]);});
    $('theme').value=pref('theme')||'fantasy';theme();
    $('heading').textContent=tr('Centro notifiche','Notification center');
    $('sys').textContent=tr('Sistema','System');$('all').textContent=tr('Tutte','All');
    $('unread').textContent=tr('Da leggere','Unread');$('readAll').textContent=tr('Segna tutte come lette','Mark all as read');
    $('clear').textContent=tr('Cancella tutte','Clear all');
    $('hint').textContent=tr('Le modifiche valgono solo su questo pannello. Per gli avvisi del PC avvia RePanel Notifications su Windows.','Changes apply to this panel only. Start RePanel Notifications on Windows for PC alerts.');
    render();
  };
  this.reset=function(){
    clearTimeout(batchTimer);last=null;notes=[];hidden={};seen={};only=false;clearTimeout(timer);$('toast').hidden=true;$('toast').textContent='';
    pins={};priority=Object.create(null);if(pref('view')==='programs')$('programTab').onclick();else if(pref('view')==='studio')showStudio();else tab(pref('view')!=='sys');render();
  };
  function title(n){
    var match=/^RP:(running|done|lost|error):[a-f0-9]{12}$/.exec(n.title);
    if(!match||!['Codex','Claude','AgenteV6','ChatGPT','Gemini','Antigravity'].includes(n.source))return n.title;
    return {running:tr('In esecuzione','Running'),done:tr('Terminata','Ended'),lost:tr('Scheda non visibile','Tab not visible'),error:tr('Errore','Error')}[match[1]];
  }
  var batchTimer;
  function showAlert(n){
      studio.notify(n);
      if(vibration&&!$('vibrate').hidden&&document.visibilityState==='visible')navigator.vibrate([70,50,70]);
      $('toast').textContent=n.source+' · '+title(n);
      $('toast').hidden=false;clearTimeout(timer);timer=setTimeout(function(){$('toast').hidden=true;},5500);
  }
  this.receive=function(rows){
    if(JSON.stringify(rows)===JSON.stringify(notes)&&last!==null)return;
    var batch=last===null?[]:rows.filter(n=>n.id>last&&/^RP:(running|done|lost|error):/.test(n.title)).reverse();
    var fresh=last!==null&&rows.length&&rows[0].id>last;
    if(last===null)rows.forEach(function(n){seen[n.id]=true;});
    studio.register(rows);notes=rows;last=rows.length?rows[0].id:0;
    if(fresh&&!quiet){
      $('noteList').classList.add('incoming');setTimeout(()=>$('noteList').classList.remove('incoming'),520);
      clearTimeout(batchTimer);
      if(batch.length>1){
        showAlert(batch[0]);
        batchTimer=setTimeout(()=>{if(!quiet)showAlert(batch[batch.length-1]);},1300);
      }else showAlert(rows[0]);
    }
    render();
  };
  $('toast').onclick=function(){$('toast').hidden=true;only=false;$('apps').value='';tab(true);render();$('inbox').scrollIntoView();};
  $('all').onclick=function(){only=false;render();};$('unread').onclick=function(){only=true;render();};
  $('apps').onchange=render;
  $('readAll').onclick=function(){notes.forEach(function(n){seen[n.id]=true;});$('toast').hidden=true;render();};
  $('clear').onclick=function(){
    if(!confirm(tr('Nascondere tutti gli avvisi su questo pannello?','Hide all notifications on this panel?')))return;
    notes.forEach(function(n){hidden[n.id]=true;});$('toast').hidden=true;render();
  };
  function add(parent,kind,cls,text){var x=document.createElement(kind);x.className=cls;x.textContent=text;parent.appendChild(x);return x;}
  function render(){
    $('vibrate').textContent=tr('Vibrazione','Vibration');
    $('vibrate').setAttribute('aria-pressed',vibration);
    $('group').textContent=tr('Per app','Group apps');$('quiet').textContent=tr('Non disturbare','Do not disturb');
    $('group').setAttribute('aria-pressed',grouped);$('quiet').setAttribute('aria-pressed',quiet);
    var rows=notes.filter(function(n){return !hidden[n.id];}),apps=[],count=0,filter=$('apps').value;
    rows.forEach(function(n){if(apps.indexOf(n.source)<0)apps.push(n.source);if(!seen[n.id])count++;});
    $('apps').textContent='';option($('apps'),'',tr('Tutte le app','All apps'));
    apps.sort().forEach(function(name){option($('apps'),name,name);});
    if(apps.indexOf(filter)<0)filter='';$('apps').value=filter;
    $('summary').textContent=rows.length+tr(' totali · ',' total · ')+count+tr(' da leggere',' unread');
    $('feed').textContent=tr('Notifiche','Notifications')+(count?'  ('+count+')':'');
    document.title=(count?'('+count+') ':'')+'RePanel';
    $('readAll').disabled=!count;$('clear').disabled=!rows.length;
    $('all').setAttribute('aria-pressed',!only);$('unread').setAttribute('aria-pressed',only);
    var list=$('noteList');list.textContent='';
    var prev=null;
    rows.sort(function(a,b){
      var rank=function(x){return pins[x.id]?2:priority[x.source]?1:0;};
      return rank(b)-rank(a)||(grouped?a.source.localeCompare(b.source):0)||b.id-a.id;
    });
    rows.forEach(function(n){
      if((only&&seen[n.id])||(filter&&filter!==n.source))return;
      var label=pins[n.id]?tr('Fissate','Pinned'):n.source;
      if(grouped&&label!==prev){add(list,'h3','groupLabel',label);prev=label;}
      var card=add(list,'article','note-item'+(seen[n.id]?'':' fresh'),'');
      var mon=add(card,'span','mon',({Teams:'T',Outlook:'✉',Calendario:'◷',RePanel:'✦'})[n.source]||String(n.source||'?').slice(0,2).toUpperCase());
      mon.style.background='hsl('+((n.source||'A').charCodeAt(0)*31%360)+',40%,32%)';
      var body=add(card,'div','copy',''),meta=add(body,'div','meta','');
      add(meta,'b','',n.source);add(meta,'time','',new Date(n.at).toLocaleTimeString(it?'it-IT':'en-GB',{hour:'2-digit',minute:'2-digit'}));
      add(body,'strong','',title(n));if(n.message)add(body,'p','',n.message);
      var more=add(meta,'button','more','');
      more.setAttribute('aria-label',tr('Azioni ','Actions ')+title(n));
      more.setAttribute('aria-expanded',expanded===n.id);
      more.onclick=function(){expanded=expanded===n.id?null:n.id;render();};
      if(pins[n.id])meta.querySelector('b').textContent+=' ★';
      card.dataset.app=n.source;
      body=add(body,'div','actions','');body.hidden=expanded!==n.id;
      var toggle=add(body,'button','toggle',seen[n.id]?tr('Segna da leggere','Mark unread'):tr('Segna come letta','Mark read'));
      toggle.onclick=function(){seen[n.id]=!seen[n.id];render();};
      function pin(){pins[n.id]=!pins[n.id];render();}
      var pinBtn=add(body,'button','mini',pins[n.id]?tr('★ Sblocca','★ Unpin'):tr('☆ Fissa','☆ Pin'));pinBtn.onclick=pin;
      var star=add(body,'button','mini',(priority[n.source]?'✓ ':'')+tr('Priorità app','Priority app'));
      star.onclick=function(){priority[n.source]=!priority[n.source];render();};
      studio.offer(body,n.source);
      var hold,x,y;
      card.onpointerdown=function(e){if(e.target.closest('button'))return;x=e.clientX;y=e.clientY;hold=setTimeout(function(){x=null;pin();},650);};
      card.onpointermove=function(e){if(x!=null&&e.clientX<x&&Math.abs(e.clientY-y)<36)card.style.transform='translateX('+Math.max(-90,e.clientX-x)+'px)';if(Math.abs(e.clientX-x)>9||Math.abs(e.clientY-y)>9)clearTimeout(hold);};
      card.onpointercancel=function(){card.style.transform='';clearTimeout(hold);x=null;};
      card.onpointerup=function(e){card.style.transform='';clearTimeout(hold);if(x!=null&&x-e.clientX>72&&Math.abs(e.clientY-y)<42){hidden[n.id]=true;render();}x=null;};
      var dismiss=add(body,'button','mini',tr('Nascondi','Dismiss'));dismiss.setAttribute('aria-label',tr('Nascondi ','Dismiss ')+n.source);
      dismiss.onclick=function(){hidden[n.id]=true;render();};
    });
    $('blank').hidden=!!list.children.length;
    $('blank').textContent=rows.length?tr('Nessuna notifica con questi filtri','No matching notifications'):tr('Nessuna notifica. Qui appariranno i nuovi avvisi.','No notifications. New alerts will appear here.');
  }
  function paint(){
    var c=$('art'),w=c.clientWidth,h=c.clientHeight;if(!w||!h)return;
    c.width=w*2;c.height=h*2;var g=c.getContext('2d');g.scale(2,2);
    if(studio.scene(c))return;
    var k=$('theme').value,x=w*.81,y=h*.5;
    function dot(a,b,r,color){g.fillStyle=color;g.beginPath();g.arc(a,b,r,0,Math.PI*2);g.fill();}
    function poly(points,color){g.fillStyle=color;g.beginPath();points.forEach(function(p){g.lineTo(p[0],p[1]);});g.closePath();g.fill();}
    for(var i=1;i<230;i++)dot((i*137.57)%w,(i*i*13.9)%h,i%4*.32,'rgba(255,255,255,.55)');
    if(k==='space'){
      var grad=g.createLinearGradient(x-40,y-50,x+30,y+36);grad.addColorStop(0,'#ffb0ac');grad.addColorStop(.46,'#9464de');grad.addColorStop(1,'#23154c');
      g.save();g.translate(x,y);g.rotate(-.27);g.scale(1,.24);g.strokeStyle='#cab6ff';g.lineWidth=7;g.beginPath();g.arc(0,0,85,Math.PI,2*Math.PI);g.stroke();g.restore();
      dot(x,y,47,grad);g.save();g.translate(x,y);g.rotate(-.27);g.scale(1,.24);g.beginPath();g.arc(0,0,85,0,Math.PI);g.lineWidth=10;g.strokeStyle='#efdfff';g.stroke();g.restore();
    }else if(k==='fantasy'||k==='sunset'){
      dot(x+10,51,35,'#ffe6ad');
      for(var j=0;j<3;j++)for(i=-1;i<w/75+1;i++)poly([[i*75-80,h],[i*75,59+j*24+Math.sin(i*9+j)*20],[i*75+100,h]],['#604467','#382b4c','#191d34'][j]);
      if(k==='fantasy')[-37,-17,0,18,37].forEach(function(dx,i){
        var a=x+dx,b=48+Math.abs(dx)*.87;
        g.fillStyle='#14152c';g.fillRect(a-9,b,19,h-b);poly([[a-13,b],[a,b-26],[a+13,b]],'#201835');
        g.fillStyle='#ffcf70';g.fillRect(a-1,b+7,3,7);
      });
    }else{
      for(i=0;i<60;i++){g.beginPath();g.moveTo(0,h);g.bezierCurveTo(w*.5,h-2*i,w*.67,2*i-60,w,10+i);g.strokeStyle='rgba(121,255,222,.18)';g.stroke();}
    }
  }
  window.addEventListener('resize',paint);window.addEventListener('load',paint);
  this.paint=paint;
}
