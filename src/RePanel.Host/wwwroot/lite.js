(function(){
  'use strict';
  function el(id){return document.getElementById(id);}
  function text(id,s){el(id).textContent=s;}
  var it=/^it/i.test(navigator.language||'it'), timer, connected=false, epoch=0, signature='', state='loading';
  try{var saved=localStorage.getItem('repanel.language');if(saved==='it'||saved==='en')it=saved==='it';}catch(_){}
  function tr(a,b){return it?a:b;}
  function status(key){
    state=key;
    text('state',{
      loading:tr('Connessione…','Connecting…'),ready:tr('Connesso · sola lettura','Connected · read only'),
      pin:tr('Associa questo dispositivo','Pair this device'),
      invalid:tr('PIN errato o scaduto. Richiedine uno nuovo sul PC.','Invalid or expired PIN. Request a new one on the PC.'),
      locked:tr('Tentativi esauriti. Genera un nuovo PIN sul PC.','Too many attempts. Generate a new PIN on the PC.'),
      offline:tr('PC non raggiungibile. Riprovo…','PC unreachable. Retrying…'),
      logout:tr('Disconnessione non confermata. Riprova.','Disconnect not confirmed. Retry.')
    }[key]);
  }
  function labels(){
    document.documentElement.lang=tr('it','en');
    text('lang',tr('EN','IT'));text('full',tr('Completa','Full view'));
    text('go',tr('Collega','Connect'));text('quit',tr('Disconnetti','Disconnect'));
    text('help',tr('PIN di 8 cifre mostrato sul PC','8-digit PIN shown on the computer'));
    text('diskTitle',tr('Disco','Disk'));text('alerts',tr('Ultimi avvisi','Recent alerts'));
    signature='';status(state);
  }
  function api(path,body,cb){
    var xhr=new XMLHttpRequest(), current=epoch;
    xhr.open(body?'POST':'GET','/api/'+path,true);xhr.timeout=6000;
    if(body){xhr.setRequestHeader('Content-Type','application/json');xhr.setRequestHeader('X-RePanel-Request','1');}
    xhr.onloadend=function(){
      if(current!==epoch)return;
      var data={};try{data=JSON.parse(xhr.responseText);}catch(e){}
      cb(xhr.status,data);
    };
    xhr.send(body?JSON.stringify(body):null);
  }
  function reset(key){
    connected=false;signature='';el('panel').hidden=true;el('login').hidden=false;
    text('host','');text('list','');text('cpu','');text('memory','');text('disk','');
    el('pin').value='';el('go').disabled=false;status(key);el('pin').focus();
  }
  function refresh(){
    api('status',null,function(code,data){
      if(code===401){reset('pin');return;}
      if(code!==200||!data.metrics){status('offline');timer=setTimeout(refresh,4000);return;}
      el('login').hidden=true;el('panel').hidden=false;status('ready');
      if(!connected)el('quit').focus();
      connected=true;
      text('host',data.metrics.host);
      ['cpu','memory','disk'].forEach(function(k){
        var v=data.metrics[k];text(k,typeof v==='number'?Math.round(v)+'%':'—');
      });
      var rows=(data.notifications||[]).slice(0,8), next=JSON.stringify(rows);
      if(next!==signature){
        signature=next;text('list',rows.length?'':tr('Nessun avviso','No alerts'));
        rows.forEach(function(n){
          var item=document.createElement('li'),label=document.createElement('b');
          label.textContent=n.source+' · '+n.title;item.appendChild(label);
          if(n.message){var line=document.createElement('div');line.textContent=n.message;item.appendChild(line);}
          el('list').appendChild(item);
        });
      }
      timer=setTimeout(refresh,3000);
    });
  }
  el('lang').onclick=function(){it=!it;try{localStorage.setItem('repanel.language',it?'it':'en');}catch(_){}labels();};
  el('login').onsubmit=function(e){
    e.preventDefault();var code=el('pin').value;
    if(!/^[0-9]{8}$/.test(code)||el('go').disabled)return;
    el('go').disabled=true;status('loading');
    api('pair',{code:code},function(s,d){
      el('pin').value='';
      if(s===200&&d.paired){refresh();return;}
      if(!s){el('login').hidden=true;status('offline');timer=setTimeout(refresh,3000);return;}
      reset(s===429?'locked':'invalid');
    });
  };
  el('quit').onclick=function(){
    epoch++;clearTimeout(timer);el('quit').disabled=true;
    api('unpair',{},function(s){
      el('quit').disabled=false;
      if(s===200||s===401)reset('pin');else{status('logout');timer=setTimeout(refresh,5000);}
    });
  };
  document.addEventListener('keydown',function(e){
    var d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];
    if(!d||e.altKey||e.ctrlKey)return;
    if(e.target===el('pin')&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))return;
    if(connected&&(e.key==='ArrowDown'||e.key==='ArrowUp')){
      var bottom=window.innerHeight+window.pageYOffset>=document.documentElement.scrollHeight-2;
      if((d>0&&!bottom)||(d<0&&window.pageYOffset>0)){e.preventDefault();window.scrollBy(0,d*window.innerHeight/3);return;}
    }
    var order=connected?['lang','full','quit']:['lang','full','pin','go'];
    var i=order.indexOf(e.target.id);e.preventDefault();
    el(order[i<0?0:(i+d+order.length)%order.length]).focus();
  });
  labels();refresh();
}());
