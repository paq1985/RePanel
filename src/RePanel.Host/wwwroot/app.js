(function () {
  'use strict';
  var dictionaries = {
    en: {
      setup:'DEVICE SETUP',pairTitle:'Give your screen a new purpose.',pairHelp:'Enter the 8-digit pairing code shown in RePanel on your PC. Your tablet stays exactly as it is.',
      pairLabel:'Pairing code',connect:'Connect device',pairNote:'Use a trusted private network. Data stays on your local connection; Remote access requires HTTPS.',
      overview:'SYSTEM OVERVIEW',fullscreen:'Full screen',disconnect:'Disconnect',offline:'Connection lost. Values are from the last successful update. Reconnecting…',
      load:'LOAD',memory:'MEMORY',disk:'Storage',used:'USED',cpuDesc:'Processor utilization',uptime:'Uptime',uptimeDesc:'Since system startup',
      activity:'System activity',chartHelp:'Last 2 minutes · sampled every 2 seconds',chartEmpty:'Waiting for samples…',
      controls:'Quick controls',controlsHelp:'Control your Windows PC',volumeDown:'Volume down',volumeUp:'Volume up',mute:'Mute',playPause:'Play / pause',calculator:'Calculator',explorer:'File Explorer',
      notifications:'Notifications',notesHelp:'System alerts and locally submitted notifications',allClear:'All clear',noNotes:'New notifications will appear here.',
      integration:'Teams and Outlook require the optional Windows listener.',local:'Local connection',connecting:'Connecting to RePanel…',
      online:'Connected',notPaired:'Not paired',disconnected:'Offline',invalid:'Invalid code. Check the code on the PC.',expired:'Code expired or used. Type pair in the PC console for a new code.',
      locked:'Pairing blocked. Type pair in the PC console or revoke old sessions.',network:'Unable to reach RePanel. Check your connection.',pairing:'Connecting…',
      free:'free',unavailable:'Not available',updated:'Updated',sent:'Command sent to PC.',failed:'Command could not be sent.',noFullscreen:'Use your browser’s full-screen or home-screen shortcut.',confirmDisconnect:'Disconnect this device?'
    },
    it: {
      setup:'CONFIGURAZIONE',pairTitle:'Dai una nuova vita al tuo schermo.',pairHelp:'Inserisci il codice di 8 cifre mostrato da RePanel sul PC. Il tablet resta esattamente com’è.',
      pairLabel:'Codice di associazione',connect:'Collega dispositivo',pairNote:'Usa una rete privata affidabile. I dati restano sulla rete locale; Per la rete esterna serve HTTPS.',
      overview:'PANORAMICA SISTEMA',fullscreen:'Schermo intero',disconnect:'Disconnetti',offline:'Connessione persa. I valori risalgono all’ultimo aggiornamento. Riconnessione…',
      load:'CARICO',memory:'MEMORIA',disk:'Disco',used:'UTILIZZO',cpuDesc:'Utilizzo processore',uptime:'Tempo attivo',uptimeDesc:'Dall’avvio del sistema',
      activity:'Attività di sistema',chartHelp:'Ultimi 2 minuti · campioni ogni 2 secondi',chartEmpty:'In attesa dei dati…',
      controls:'Comandi rapidi',controlsHelp:'Controlla il tuo PC Windows',volumeDown:'Abbassa volume',volumeUp:'Alza volume',mute:'Silenzioso',playPause:'Play / pausa',calculator:'Calcolatrice',explorer:'Esplora file',
      notifications:'Notifiche',notesHelp:'Avvisi di sistema e notifiche inviate in locale',allClear:'Nessun avviso',noNotes:'Le nuove notifiche appariranno qui.',
      integration:'Teams e Outlook richiedono il monitor Windows opzionale.',local:'Connessione locale',connecting:'Collegamento a RePanel…',
      online:'Connesso',notPaired:'Non associato',disconnected:'Offline',invalid:'Codice non valido. Controlla il codice sul PC.',expired:'Codice scaduto o già usato. Digita pair nella console del PC.',
      locked:'Associazione bloccata. Digita pair nella console del PC o revoca le vecchie sessioni.',network:'Impossibile raggiungere RePanel. Controlla la rete.',pairing:'Connessione…',
      free:'liberi',unavailable:'Non disponibile',updated:'Aggiornato',sent:'Comando inviato al PC.',failed:'Invio del comando non riuscito.',noFullscreen:'Usa la modalità a schermo intero o il collegamento Home del browser.',confirmDisconnect:'Disconnettere questo dispositivo?'
    }
  };
  function el(id) { return document.getElementById(id); }
  function show(id, visible) { if (visible) el(id).removeAttribute('hidden'); else el(id).setAttribute('hidden', ''); }
  function str(id, value) { el(id).textContent = String(value); }
  var language = 'en';
  try { language = localStorage.getItem('repanel.language') || ((navigator.language || '').slice(0, 2) === 'it' ? 'it' : 'en'); } catch (_) {}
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
    str('language', language === 'it' ? 'EN' : 'IT');
    setConnection(connection); setPairFeedback(pairFeedback); setCommandFeedback(commandFeedback);
    if (last && paired) render(last, false);
  }
  function request(method, path, body, done) {
    var xhr = new XMLHttpRequest(), finished = false;
    function finish(status, data) { if (!finished) { finished = true; done(status, data); } }
    xhr.open(method, path, true);
    xhr.timeout = 6000;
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
  });
  var center = new Center(drawChart,studio);
  function setPaired(value) {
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
  function setControls(available, disabled) {
    document.querySelector('.controls-panel').hidden = !available.length;
    var buttons = document.querySelectorAll('[data-command]');
    for (var i = 0; i < buttons.length; i++) {
      var supported = available.indexOf(buttons[i].getAttribute('data-command')) !== -1;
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
    studio.sample(m,data.commands||[]);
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
  function poll() {
    if (!paired || busy) return;
    busy = true; var g = generation;
    request('GET','/api/status',null,function(status,data){
      if (g !== generation) return;
      busy=false;
      if (status===401) {setPaired(false);setPairFeedback('expired');return;}
      if (status!==200 || !data.metrics) {setConnection('disconnected');setControls([],true);return;}
      setConnection('online'); last=data; render(data,true);
    });
  }
  function start() {
    request('GET','/api/session',null,function(status,data){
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
