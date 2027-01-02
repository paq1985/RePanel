(function () {
  'use strict';
  var dictionaries = {
    en: {
      setup:'DEVICE SETUP',pairTitle:'Connect to your PC',pairHelp:'Enter the 8-digit PIN shown on the PC. If needed, choose New PIN on the PC.',
      quickHelp:'Scan this private QR and open the link within 90 seconds. Anyone with this code can connect. Do not share it. The PIN is optional.',quickExpired:'QR expired. Choose Connect device on the PC to refresh it.',scanTitle:'Scan with your phone',scanHelp:'Use the camera on a device on the same private network. Open the link, then enter the PIN from RePanel on your phone. If the certificate is not trusted, stop and check the connection.',guideExit:'Open on this PC',
      pairLabel:'Pairing code',connect:'Connect device',pairNote:'Use a trusted private network. Data stays on your local connection; Remote access requires HTTPS.',
      overview:'SYSTEM OVERVIEW',fullscreen:'Full screen',disconnect:'Disconnect',offline:'Connection lost. Values are from the last successful update. Reconnecting…',
      load:'LOAD',memory:'MEMORY',disk:'Storage',used:'USED',cpuDesc:'Processor utilization',uptime:'Uptime',uptimeDesc:'Since system startup',
      activity:'System activity',chartHelp:'Last 2 minutes · sampled every 2 seconds',chartEmpty:'Waiting for samples…',
      appTab:'Apps',programs:'Applications',desktopTitle:'Manage computer',pcLock:'Lock PC',pcSleep:'Sleep',pcOff:'Shut down',pcApps:'Open apps',pcClose:'Request close',previous:'Previous',next:'Next',soundSettings:'Audio settings',teams:'Teams',outlook:'Outlook',editDeck:'Customize',doneDeck:'Done',controls:'Quick controls',controlsHelp:'Control your computer',volumeDown:'Volume down',volumeUp:'Volume up',mute:'Mute',playPause:'Play / pause',calculator:'Calculator',explorer:'File Explorer',
      notifications:'Notifications',notesHelp:'System alerts and locally submitted notifications',allClear:'All clear',noNotes:'New notifications will appear here.',
      integration:'Teams and Outlook require the optional Windows listener.',local:'Local connection',connecting:'Connecting to RePanel…',
      online:'Connected',notPaired:'Not paired',disconnected:'Offline',invalid:'Invalid code. Check the code on the PC.',expired:'Code expired or used. Choose New PIN on the PC.',
      locked:'Pairing blocked. Type pair in the PC console or revoke old sessions.',network:'Unable to reach RePanel. Check your connection.',pairing:'Connecting…',
      free:'free',unavailable:'Not available',updated:'Updated',sent:'Command sent to PC.',failed:'Command could not be sent.',noFullscreen:'Use your browser’s full-screen or home-screen shortcut.',confirmDisconnect:'Disconnect this device?'
    },
    it: {
      setup:'CONFIGURAZIONE',pairTitle:'Collegati al PC',pairHelp:'Inserisci il PIN di 8 cifre mostrato sul PC. Se è scaduto, premi Nuovo PIN sul PC.',
      quickHelp:'Inquadra il QR e apri il link entro 90 secondi. Chiunque lo scansioni può collegarsi. Non condividerlo. PIN facoltativo.',quickExpired:'QR scaduto. Premi Collega dispositivo sul PC per generarne un altro.',scanTitle:'Inquadra con il telefono',scanHelp:'Usa la fotocamera di un dispositivo sulla stessa rete privata. Apri il link e inserisci sul telefono il PIN mostrato da RePanel sul PC. Se il certificato non è attendibile, fermati e verifica la connessione.',guideExit:'Apri su questo PC',
      pairLabel:'Codice di associazione',connect:'Collega dispositivo',pairNote:'Usa una rete privata affidabile. I dati restano sulla rete locale; Per la rete esterna serve HTTPS.',
      overview:'PANORAMICA SISTEMA',fullscreen:'Schermo intero',disconnect:'Disconnetti',offline:'Connessione persa. I valori risalgono all’ultimo aggiornamento. Riconnessione…',
      load:'CARICO',memory:'MEMORIA',disk:'Disco',used:'UTILIZZO',cpuDesc:'Utilizzo processore',uptime:'Tempo attivo',uptimeDesc:'Dall’avvio del sistema',
      activity:'Attività di sistema',chartHelp:'Ultimi 2 minuti · campioni ogni 2 secondi',chartEmpty:'In attesa dei dati…',
      appTab:'App',programs:'Applicazioni',desktopTitle:'Gestione computer',pcLock:'Blocca PC',pcSleep:'Sospendi',pcOff:'Spegni',pcApps:'App aperte',pcClose:'Richiedi chiusura',previous:'Precedente',next:'Successivo',soundSettings:'Impostazioni audio',teams:'Teams',outlook:'Outlook',editDeck:'Personalizza',doneDeck:'Fine',controls:'Comandi rapidi',controlsHelp:'Controlla il computer',volumeDown:'Abbassa volume',volumeUp:'Alza volume',mute:'Silenzioso',playPause:'Play / pausa',calculator:'Calcolatrice',explorer:'Esplora file',
      notifications:'Notifiche',notesHelp:'Avvisi di sistema e notifiche inviate in locale',allClear:'Nessun avviso',noNotes:'Le nuove notifiche appariranno qui.',
      integration:'Teams e Outlook richiedono il monitor Windows opzionale.',local:'Connessione locale',connecting:'Collegamento a RePanel…',
      online:'Connesso',notPaired:'Non associato',disconnected:'Offline',invalid:'Codice non valido. Controlla il codice sul PC.',expired:'Codice scaduto o già usato. Premi Nuovo PIN sul PC.',
      locked:'Associazione bloccata. Digita pair nella console del PC o revoca le vecchie sessioni.',network:'Impossibile raggiungere RePanel. Controlla la rete.',pairing:'Connessione…',
      free:'liberi',unavailable:'Non disponibile',updated:'Aggiornato',sent:'Comando inviato al PC.',failed:'Invio del comando non riuscito.',noFullscreen:'Usa la modalità a schermo intero o il collegamento Home del browser.',confirmDisconnect:'Disconnettere questo dispositivo?'
    }
  };
  function el(id) { return document.getElementById(id); }
  function show(id, visible) { if (visible) el(id).removeAttribute('hidden'); else el(id).setAttribute('hidden', ''); }
  function str(id, value) { el(id).textContent = String(value); }
  var language = 'en';
  try { language = localStorage.getItem('repanel.language') || ((navigator.language || '').slice(0, 2) === 'it' ? 'it' : 'en'); } catch (_) {}
  try {
    var fromPC=new URLSearchParams(location.search).get('lang');
    if(fromPC==='en'||fromPC==='it'){
      language=fromPC;localStorage.setItem('repanel.language',language);
      window.history.replaceState(null,'',location.pathname+location.hash);
    }
  } catch(_){}
  if (!dictionaries[language]) language = 'en';
  function t(key) { return dictionaries[language][key] || key; }
  var paired = false, interval = null, last = null, history = [], connection = 'connecting', busy = false, generation = 0;
  var pairFeedback = '', commandFeedback = '', notificationSignature = null;
  function setConnection(state) {
    connection = state;
    el('connection').className = 'connection' + (state === 'online' ? ' online' : state === 'disconnected' ? ' bad' : '');
    str('connectionText', t(state));
    show('offline', paired && state === 'disconnected');
  }
  function setPairFeedback(key) { pairFeedback = key; str('pairFeedback', key ? t(key) : ''); }
  function setCommandFeedback(key) { commandFeedback = key; str('commandFeedback', key ? t(key) : ''); }
  function localize() {
    document.documentElement.lang = language; center.translate(language);studio.translate(language);
    var labels = document.querySelectorAll('[data-i18n]');
    for (var i = 0; i < labels.length; i++) labels[i].textContent = t(labels[i].getAttribute('data-i18n'));
    el('language').setAttribute('aria-label',language==='it'?'Passa a inglese':'Switch to Italian');
    el('diskProgress').setAttribute('aria-label',language==='it'?'Disco':'Storage');
    el('chart').setAttribute('aria-label',language==='it'?'Cronologia CPU e RAM':'CPU and RAM usage history');
    el('options').setAttribute('aria-label',language==='it'?'Opzioni':'Options');
    el('findProgram').setAttribute('aria-label',language==='it'?'Cerca applicazione':'Search applications');
    str('language', language === 'it' ? 'EN' : 'IT');
    setConnection(connection); setPairFeedback(pairFeedback); setCommandFeedback(commandFeedback);
    if (last && paired) render(last, false);
  }
  function request(method, path, body, done) {
    var xhr = new XMLHttpRequest(), finished = false;
    function finish(status, data) { if (!finished) { finished = true; done(status, data); } }
    xhr.open(method, path, true);
    xhr.timeout = path==='/api/weather'?18000:6000;
    if (method === 'POST') {
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('X-RePanel-Request', '1');
    }
    xhr.onreadystatechange = function () {
      if (xhr.readyState === 4) {
        var data = {};
        try { data = JSON.parse(xhr.responseText); } catch (_) {}
        finish(xhr.status, data);
      }
    };
    xhr.onerror = xhr.ontimeout = function () { finish(0, {}); };
    xhr.send(body === null ? null : JSON.stringify(body));
  }
  // SignalR JSON over WebSockets. The hub only signals a new sample.
  // All private data still goes through the authenticated status endpoint.
  var live = null, lastPush = 0;
  function connectLive(g) {
    if (!window.WebSocket || g !== generation || !paired) return;
    var socket;
    try {
      socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/live');
    } catch (_) { return; }
    live = socket;
    socket.onopen = function () { socket.send('{"protocol":"json","version":1}\x1e'); };
    socket.onmessage = function (event) {
      if (g !== generation || typeof event.data !== 'string') return;
      var frames = event.data.split('\x1e');
      for (var i=0; i<frames.length; i++) {
        if (!frames[i]) continue;
        var msg;
        try { msg = JSON.parse(frames[i]); } catch (_) { continue; }
        if (msg.type === 1 && msg.target === 'Refresh') {
          lastPush = Date.now(); poll();
          if (socket.readyState === 1) socket.send('{"type":6}\x1e');
        }
      }
    };
    socket.onclose = function () {
      if (g !== generation) return;
      lastPush = 0;
      setTimeout(function () { connectLive(g); }, 15000);
    };
  }
  var studio=new Studio(function(action,cb){
    if(!paired||connection!=='online'){cb(false);return;}
    request('POST','/api/command',{action:action},function(status){cb(status===200);});
  },function(query,cb){
    if(!paired||connection!=='online'){cb(0,{});return;}
    request('POST','/api/weather',query,cb);
  });
  var center = new Center(drawChart,studio);
  function setPaired(value) {
    launching=false;el('findProgram').value='';str('launchStatus','');
    studio.reset(); center.reset();
    generation++; lastPush = 0;
    if (live) { live.close(); live = null; }
    paired = value;
    show('loading', false); show('pairing', !value); show('dashboard', value);
    if(value)center.paint();
    if (interval !== null) clearInterval(interval);
    interval = null; busy = false;
    if (value) {
      history = []; last = null; notificationSignature = null;
      render({metrics:{},notifications:[],commands:[]},false);
      setControls([], true); setConnection('connecting'); poll();
      connectLive(generation);
      interval = setInterval(function () { if (Date.now() - lastPush > 3100) poll(); }, 2000);
    } else {
      history = []; last = null; notificationSignature = null;
      render({metrics:{},notifications:[],commands:[]},false);
      setConnection('notPaired'); setCommandFeedback(''); el('pairCode').value = '';
    }
  }
  var appList=null, appSignature='', launching=false;
  function programIcon(a){
    var key=a.name.toLowerCase().replace(/^microsoft |^google /,'');
    var marks={
      chrome:'<circle cx="32" cy="32" r="31" fill="#e94235"/><path fill="#fabc04" d="M32 19h29a31 31 0 0 1-32 44l15-26Z"/><path fill="#34a853" d="M7 14a31 31 0 0 0 22 49l15-26-23 2Z"/><circle cx="32" cy="32" r="13" fill="#4285f4" stroke="white" stroke-width="3"/>',
      spotify:'<circle cx="32" cy="32" r="31" fill="#1ed760"/><g stroke="#071910" stroke-linecap="round" fill="none"><path d="M13 23Q33 16 52 26" stroke-width="6"/><path d="M16 33Q33 27 49 36" stroke-width="5"/><path d="M18 42Q33 38 46 45" stroke-width="4"/></g>',
      'visual studio code':'<path fill="#007acc" d="M2 19l7-5 52 38-15 9z"/><path fill="#1598ef" d="M2 45l7 5L61 12 46 3z"/><path fill="#38b3f6" d="M46 3l15 7v44l-15 7z"/>',
      calcolatrice:'<rect x="9" y="2" width="46" height="60" rx="8" fill="#879bae"/><rect x="15" y="8" width="34" height="14" rx="3" fill="#e0f6ff"/><path stroke="white" stroke-width="7" stroke-dasharray="8 5" d="M15 31h34M15 42h34M15 53h21"/><rect x="41" y="38" width="8" height="19" rx="2" fill="#ffb448"/>',
      teams:'<circle cx="36" cy="13" r="10" fill="#a2a3ff"/><circle cx="54" cy="17" r="7" fill="#8888ef"/><path fill="#6869d8" d="M46 27h17v15a10 10 0 0 1-20 0Z"/><path fill="#9094fc" d="M19 26h31v19a16 16 0 0 1-32 0Z"/>',
      outlook:'<rect x="17" y="4" width="40" height="47" rx="4" fill="#42baff"/><path fill="#1173cb" d="M12 25h51v32H12z"/><path fill="#38a6ed" d="M12 25l26 18 25-18v32H12z"/>',
      excel:'<rect x="17" y="4" width="44" height="56" rx="5" fill="#1a965d"/><path fill="#53c58b" d="M17 18V9q0-5 5-5h34q5 0 5 5v9Z"/><path fill="#136b45" d="M39 18h22v28H39Z"/>',
      word:'<rect x="17" y="4" width="44" height="56" rx="5" fill="#2865d8"/><path fill="#6baeff" d="M17 18V9q0-5 5-5h34q5 0 5 5v9Z"/><path fill="#1544a4" d="M17 34h44v12H17Z"/>'
    };
    if(key==='calculator')key='calcolatrice';
    if(key==='code')key='visual studio code';
    var mark=Object.prototype.hasOwnProperty.call(marks,key)?marks[key]:'<rect x="3" y="6" width="58" height="52" rx="10" fill="#8973df"/><path stroke="white" stroke-width="4" d="M4 20h56M12 13h4m4 0h4M20 33l8 7-8 7m13 0h11"/>';
    var tile={teams:['#484ab9','T'],excel:['#107043','X'],word:['#1646ac','W'],outlook:['#0654ae','O']};
    if(Object.prototype.hasOwnProperty.call(tile,key)){
      mark+='<rect x="1" y="17" width="34" height="34" rx="4" fill="'+tile[key][0]+'"/><text x="18" y="42" font-family="Arial,sans-serif" font-weight="bold" font-size="23" text-anchor="middle" fill="white">'+tile[key][1]+'</text>';
    }
    var fallback='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'+mark+'</svg>');
    var img=document.createElement('img');
    img.alt='';img.width=img.height=48;
    img.onerror=function(){img.onerror=null;img.src=fallback;};
    img.src=a.hasIcon&&/^[a-f0-9]{32}$/.test(a.id)?'/api/app-icon/'+a.id:fallback;
    return img;
  }
  function showPrograms(items){
    var signature=JSON.stringify([language,connection,items]);
    if(signature===appSignature)return;
    appSignature=signature;appList=items;
    el('findProgram').placeholder=language==='it'?'Cerca applicazione…':'Search applications…';
    drawPrograms();
  }
  function drawPrograms(){
    var list=el('programList'), it=language==='it';
    list.textContent='';
    var query=el('findProgram').value.trim().toLowerCase();
    el('findProgram').disabled=!appList||!appList.length;
    var filtered=(appList||[]).filter(function(a){return a.name.toLowerCase().includes(query);});
    str('programInfo',connection!=='online'?(it?'PC disconnesso':'PC disconnected'):
      !appList?(it?'Sul PC abilita l’avvio delle app e riavvia RePanel.':'Enable app launching on the computer and restart RePanel.'):
      !appList.length?(it?'Seleziona i programmi sul PC.':'Select programs on your computer.'):
      !filtered.length?(it?'Nessun risultato':'No matches'):
      (it?'Tocca per aprire sul PC':'Tap to open on the computer')+' · '+filtered.length);
    filtered.forEach(function(a){
      var b=document.createElement('button'),icon=programIcon(a),name=document.createElement('strong');
      b.className='launchTile';b.disabled=connection!=='online'||launching;

      name.textContent=a.name;b.append(icon,name);list.appendChild(b);
      b.onclick=function(){
        if(launching||connection!=='online'||!paired||!appList||!appList.includes(a))return;
        var g=generation;
        launching=true;drawPrograms();str('launchStatus',a.name+' …');
        launchProgram(a.id,function(result){
          if(g!==generation)return;
          launching=false;drawPrograms();
          str('launchStatus',(result==='demo'?'Demo · ':result?(it?'Richiesta inviata · ':'Launch requested · '):
            (it?'Avvio non riuscito · ':'Launch failed · '))+a.name);
        });
      };
    });
  }
  el('findProgram').oninput=drawPrograms;
  function numeric(value) { return typeof value === 'number' && isFinite(value); }
  function metric(prefix, value) {
    str(prefix + 'Value', numeric(value) ? Math.round(value) : '—');
    el(prefix + 'Bar').style.width = (numeric(value) ? Math.max(0, Math.min(100, value)) : 0) + '%';
    var progress = el(prefix + 'Progress');
    if (numeric(value)) progress.setAttribute('aria-valuenow', Math.round(value));
    else progress.removeAttribute('aria-valuenow');
  }
  function uptime(seconds) {
    if (!numeric(seconds)) return '—';
    var d = Math.floor(seconds/86400), h = Math.floor(seconds%86400/3600), m = Math.floor(seconds%3600/60);
    return (d ? d+'d ' : '') + h+'h '+m+'m';
  }
  function dateLabel(date, full) {
    var d = new Date(date);
    if (!isFinite(d.getTime())) return '—';
    function pad(v) { return ('0' + v).slice(-2); }
    return (full ? pad(d.getDate())+'/'+pad(d.getMonth()+1)+' ' : '') + pad(d.getHours())+':'+pad(d.getMinutes())+(full?'':':'+pad(d.getSeconds()));
  }
  var editingDeck=false, excluded=[];
  try {
    var savedDeck=JSON.parse(localStorage.getItem('rp.excluded'));
    if(Array.isArray(savedDeck))excluded=savedDeck;
  } catch(_) {}
  el('editDeck').onclick=function(){
    editingDeck=!editingDeck;
    setControls(last.commands,connection!=='online');
  };
  function setControls(available, disabled) {
    document.querySelector('.controls-panel').hidden = !available.length;
    if(!available.length)editingDeck=false;
    str('editDeck',t(editingDeck?'doneDeck':'editDeck'));
    el('editDeck').setAttribute('aria-pressed',editingDeck);
    var buttons = document.querySelectorAll('[data-command]');
    for (var i = 0; i < buttons.length; i++) {
      var supported = available.indexOf(buttons[i].getAttribute('data-command')) !== -1;
      var selected=excluded.indexOf(buttons[i].getAttribute('data-command'))===-1;
      buttons[i].hidden=!supported||(!editingDeck&&!selected);
      if(editingDeck)buttons[i].setAttribute('aria-pressed',selected);
      else buttons[i].removeAttribute('aria-pressed');
      buttons[i].disabled = disabled || !supported;
      buttons[i].title = supported ? '' : t('unavailable');
    }
  }
  function render(data, addHistory) {
    var m = data.metrics || {};
    str('hostName', m.host || '—'); str('platform', m.platform || '—');
    metric('cpu', m.cpu); metric('ram', m.memory); metric('disk', m.disk);
    str('ramDetail', numeric(m.memoryUsedGb) && numeric(m.memoryTotalGb) ? m.memoryUsedGb+' / '+m.memoryTotalGb+' GiB' : t('unavailable'));
    str('diskDetail', numeric(m.diskFreeGb) ? m.diskFreeGb+' GiB '+t('free') : t('unavailable'));
    str('uptimeValue', uptime(m.uptimeSeconds)); str('updated', t('updated')+' '+dateLabel(m.at, false));
    if (addHistory) {
      var timestamp = new Date(m.at).getTime();
      if (isFinite(timestamp) && (!history.length || history[history.length-1].time !== timestamp)) {
        history.push({time:timestamp,cpu:m.cpu,memory:m.memory});
        while (history.length > 61) history.shift();
      }
    }
    drawChart();
    showPrograms(data.applications||null);
    studio.sample(m,data.commands||[]);
    el('desktopActions').hidden=!data.desktop;
    if(!data.desktop)el('windows').textContent='';
    setControls(data.commands || [], connection !== 'online');
    if(addHistory || last)center.receive(data.notifications || []);
  }
  function drawChart() {
    var canvas = el('chart'), rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height || !canvas.getContext) return;
    var ctx = canvas.getContext('2d'); if (!ctx) return;
    var ratio = Math.min(window.devicePixelRatio || 1, 2), w = rect.width, h = rect.height;
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    ctx.scale(ratio, ratio);
    var left = 34, right = w - 9, top = 10, bottom = h - 24;
    ctx.font = '10px Arial'; ctx.fillStyle = '#9bafbf'; ctx.strokeStyle = '#32444f'; ctx.lineWidth = 1;
    for (var value = 0; value <= 100; value += 25) {
      var y = bottom - (bottom-top)*value/100;
      ctx.beginPath(); ctx.moveTo(left,y); ctx.lineTo(right,y); ctx.stroke(); ctx.fillText(value+'%',0,y+3);
    }
    ctx.fillText('-2m',left,bottom+16); ctx.textAlign='right'; ctx.fillText('0m',right,bottom+16);
    var end = history.length ? history[history.length-1].time : Date.now();
    // Plot elapsed time, preserving gaps after lost connectivity.
    var hasSamples = false;
    function series(key, color) {
      ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath();
      var started=false, previousTime = null;
      for (var i=0;i<history.length;i++) {
        var sample=history[i], v=sample[key];
        if (!numeric(v) || sample.time < end-120000 || sample.time > end) { started=false; continue; }
        hasSamples=true;
        var x = right-(right-left)*(end-sample.time)/120000;
        var y = bottom-(bottom-top)*Math.max(0,Math.min(100,v))/100;
        if (started && sample.time-previousTime < 6500) ctx.lineTo(x,y);
        else ctx.moveTo(x,y);
        started=true; previousTime=sample.time;
      }
      ctx.stroke();
    }
    series('cpu','#51dfc5'); series('memory','#a9a0ff'); show('chartEmpty',!hasSamples || history.length < 2);
  }
  function launchProgram(id,done){
    request('POST','/api/launch',{id:id},function(status){done(status===200);});
  }
  function poll() {
    if (!paired || busy) return;
    busy = true; var g = generation;
    request('GET','/api/status',null,function(status,data){
      if (g !== generation) return;
      busy=false;
      if (status===401) {setPaired(false);setPairFeedback('expired');return;}
      if (status!==200 || !data.metrics) {setConnection('disconnected');showPrograms(null);setControls([],true);return;}
      setConnection('online'); last=data; render(data,true);
    });
  }
  function desktopAction(action,label,item){
    if(!paired||connection!=='online'||!last.desktop)return;
    if(!window.confirm(label+'? '+(language==='it'?'Salva prima il lavoro sul PC.':'Save your work on the PC first.')))return;
    var g=generation;
    request('POST','/api/desktop',{action:action,confirmed:true,pid:item?item.pid:0,started:item?item.started:null},function(status){
      if(g!==generation)return;
      setCommandFeedback(status===200?'sent':'failed');
      el('windows').textContent='';
    });
  }
  document.querySelectorAll('[data-desktop]').forEach(function(b){
    b.onclick=function(){desktopAction(b.dataset.desktop,b.textContent);};
  });
  el('listWindows').onclick=function(){
    if(!paired||connection!=='online'||!last.desktop)return;
    var g=generation;
    request('GET','/api/windows',null,function(status,rows){
      if(g!==generation)return;
      var list=el('windows');list.textContent='';
      if(status!==200){setCommandFeedback('failed');return;}
      if(!rows.length)list.textContent='—';
      rows.forEach(function(row){
        var b=document.createElement('button');b.className='button subtle';
        b.textContent=t('pcClose')+' · '+row.name+' · '+row.memoryMb+' MiB';
        b.onclick=function(){desktopAction('close',b.textContent,row);};
        list.appendChild(b);
      });
    });
  };
  function showConnectionGuide(links,hash,ticket,allowHttp){
    var match=/^#connect-(\d+)$/.exec(hash);
    if(!match||!Array.isArray(links)||!links.length)return false;
    var selected=links[Number(match[1])]||links[0];
    if(!mobileLink(selected,allowHttp))return false;
    show('loading',false);show('pairing',true);show('pairForm',false);
    show('dashboard',false);show('guideExit',true);
    el('pairHeading').setAttribute('data-i18n','scanTitle');
    el('pairHelp').setAttribute('data-i18n',ticket?'quickHelp':'scanHelp');
    var box=el('pairLinks');
    box.textContent=selected;
    var destination=selected;
    if(typeof language!=='undefined' && (language==='it'||language==='en'))destination+='?lang='+language;
    box.appendChild(pairQR(ticket?destination+'#join-'+ticket:destination));
    if(ticket)setTimeout(function(){
      box.textContent=selected;
      el('pairHelp').setAttribute('data-i18n','quickExpired');
      localize();
    },90000);
    localize();
    return true;
  }
  function mobileLink(s,allowHttp){
    var m=(allowHttp?/^https?:\/\/(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):(\d{1,5})\/$/:/^https:\/\/(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):(\d{1,5})\/$/).exec(s);
    if(!m||+m[5]<1024||+m[5]>65535)return false;
    for(var i=1;i<=4;i++)if(+m[i]>255||String(+m[i])!==m[i])return false;
    return +m[1]===10||(+m[1]===192&&+m[2]===168)||(+m[1]===172&&+m[2]>=16&&+m[2]<=31);
  }
  function start() {
    var hash=location.hash;
    var guide=/^(#connect-[0-9]+)-([0-9A-F]{48})$/.exec(hash);
    var join=/^#join-([0-9A-F]{48})$/.exec(hash);
    if(guide||join)window.history.replaceState(null,'',location.pathname+location.search);
    request('GET','/api/session',null,function(status,data){
      var allowHttp=Boolean(data&&data.allowHttp);
      if(status===200 && showConnectionGuide(data.links,guide?guide[1]:hash,guide&&guide[2],allowHttp))return;
      if(join && (location.protocol==='https:'||allowHttp) && status===200 && !data.paired){
        request('POST','/api/pair',{code:null,ticket:join[1]},function(result,response){
          if(result===200 && response.paired){setPaired(true);return;}
          setPaired(false);setPairFeedback(response.error||'network');
        });
        return;
      }
      if(status===200 && Array.isArray(data.links))data.links.filter(function(link){return mobileLink(link,allowHttp);}).forEach(function(link){
        var box=document.createElement('div');
        box.textContent=link;box.appendChild(pairQR(link));el('pairLinks').appendChild(box);
      });
      if(status===200 && data.paired){setPaired(true);}
      else{setPaired(false);if(status!==200){setConnection('disconnected');setPairFeedback('network');}}
    });
  }
  el('pairForm').addEventListener('submit',function(e){
    e.preventDefault();
    var code=el('pairCode').value;
    if(!/^\d{8}$/.test(code)){setPairFeedback('invalid');return;}
    el('pairButton').disabled=true;setPairFeedback('pairing');
    request('POST','/api/pair',{code:code},function(status,data){
      el('pairButton').disabled=false;
      if(status===200 && data.paired){setPairFeedback('');setPaired(true);}
      else setPairFeedback(data.error || 'network');
    });
  });
  el('language').addEventListener('click',function(){
    language=language==='en'?'it':'en';
    try{localStorage.setItem('repanel.language',language);}catch(_){}
    localize();
  });
  el('disconnect').addEventListener('click',function(){
    if(!window.confirm(t('confirmDisconnect')))return;
    el('disconnect').disabled=true;
    request('POST','/api/unpair',{},function(status){
      el('disconnect').disabled=false;
      if(status===200 || status===401){setPaired(false);setPairFeedback('');}
      else setCommandFeedback('network');
    });
  });
  el('fullscreen').addEventListener('click',function(){
    var root=document.documentElement;
    var method=root.requestFullscreen||root.webkitRequestFullscreen||root.mozRequestFullScreen||root.msRequestFullscreen;
    var exit=document.exitFullscreen||document.webkitExitFullscreen||document.mozCancelFullScreen||document.msExitFullscreen;
    try{
      var result;
      if(document.fullscreenElement||document.webkitFullscreenElement||document.mozFullScreenElement){if(exit)result=exit.call(document);}
      else if(method)result=method.call(root);
      else{setCommandFeedback('noFullscreen');return;}
      if(result && result.catch)result.catch(function(){setCommandFeedback('noFullscreen');});
    }catch(_){setCommandFeedback('noFullscreen');}
  });
  el('controls').addEventListener('click',function(e){
    var button=e.target;
    while(button && button!==this && !button.getAttribute('data-command'))button=button.parentNode;
    if(!button || button===this || button.disabled || connection!=='online')return;
    if(editingDeck){
      var key=button.getAttribute('data-command'),index=excluded.indexOf(key);
      if(index===-1)excluded.push(key);else excluded.splice(index,1);
      try{localStorage.setItem('rp.excluded',JSON.stringify(excluded));}catch(_){}
      setControls(last.commands,false);
      return;
    }
    button.disabled=true;var g=generation;
    request('POST','/api/command',{action:button.getAttribute('data-command')},function(status){
      if(g!==generation)return;
      if(status===401){setPaired(false);setPairFeedback('expired');return;}
      setCommandFeedback(status===200?'sent':'failed');
      if(last)setControls(last.commands||[],connection!=='online');
    });
  });
  window.addEventListener('resize',drawChart);
  localize();start();
}());
