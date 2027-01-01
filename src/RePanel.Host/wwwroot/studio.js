function Studio(send,readWeather){
 const $=id=>document.getElementById(id),root=$('studio');
 let it=true,cmd=[],cpu=0,activity=Date.now(),mailUntil=0,petUntil=0,wait=false;
 const tr=(a,b)=>it?a:b;
 function storage(k,v){try{if(v===undefined)return localStorage.getItem('studio.'+k);localStorage.setItem('studio.'+k,v);}catch(e){}}
 root.innerHTML=`
 <div class="studioTools"><select id="profile" aria-label="Profile"></select><button id="edit"></button><button id="lock">🔒</button></div>
 <dialog id="bed"><button id="exitBed" aria-label="Close">×</button><main><div id="bigDay"></div><div id="bigTime"></div><button id="bedWx"></button><div id="rainBig"></div><div class="hours" id="hoursBig"></div><div id="bedNote"></div><div><button id="secondBtn"></button><button id="lowBtn"></button><button id="expandBed"></button></div></main></dialog><div id="deck"></div><dialog id="weatherBox"><button class="closeBox" aria-label="Close">×</button><b id="wxHead"></b><p id="wxInfo"></p><div id="stamp"></div><small id="rainHint"></small><div class="hours" id="hours"></div><button id="autoWx"></button><form id="lookup"><input id="city" maxlength="60" required aria-label="Luogo / Place"><button id="saveWx" type="submit"></button></form><button id="disableWx"></button><div id="wxError" role="status"></div></dialog>
 <p id="studioStatus" role="status"></p>`;
 const blocks={
 agenda:['Agenda locale','Local agenda','<div class="eventInput"><input type="date" id="eventDay" aria-label="Data / Date"><input type="time" id="eventTime" aria-label="Ora / Time"><input id="eventTitle" maxlength="80" aria-label="Titolo / Title"><button id="addEvent"></button></div><small role="status" id="eventError"></small><div id="events"></div>'],
 tasks:['Attività IA','AI tasks','<div id="jobs"></div>'],
 network:['Rete e sensori','Network and sensors','<div id="traffic"></div><div id="sensors"></div>'],
 buddy:['Compagno','Companion','<button id="buddy" aria-label="Pet"><canvas id="sprite" width="430" height="210"></canvas></button><div id="mood"></div>'],
 time:['Orologio','Clock','<canvas id="horizon" width="800" height="340"></canvas><div id="clock"></div><div id="today"></div><button id="weather"><span id="place"></span><strong id="temp"></strong><small id="condition"></small></button><div class="clockRow"><label id="dateBtn">▦<input id="calendar" type="date" aria-label="Calendar"></label><button id="bedBtn"></button></div>'],
 focus:['Cronometro','Stopwatch','<select id="timeMode"><option value="watch"></option><option value="timer">Timer</option></select><div id="countdown"></div><select hidden id="minutes" aria-label="Timer"><option>25 min</option><option>5 min</option><option>15 min</option><option>1 min</option></select><button id="run">▶</button><button id="restart">↺</button>'],
 audio:['Musica sul PC','PC music','<div id="cover">♫</div><div id="song"></div><div id="mediaPad"></div>'],
 pc:['Computer','Computer','<div id="pcLoad"></div><div id="meters"><i></i><i></i></div><div id="remote"></div>'],
 prefs:['Schermo e suoni','Display and sound','<button id="prefsOpen" aria-label="Settings">☷</button><dialog id="settings"><button class="closeBox" aria-label="Close">×</button><label id="dimLabel" for="dim"></label><input id="dim" type="range" min="30" max="100" value="100"><button id="wake"></button><button id="motion"></button><button id="landscape"></button><div id="rotationHint" role="status"></div><label class="picker"><span id="paperLabel"></span><input id="paper" type="file" accept="image/jpeg,image/png,image/webp"></label><button id="clearPaper"></button><div class="tones"><label id="alertLabel" for="level"></label><input id="level" type="range" min="0" max="100"><select id="origin" aria-label="App"></select><select id="tone" aria-label="Suono / Sound"></select><button id="previewTone"></button></div><label class="picker"><span id="soundName"></span><input id="sound" type="file" accept="audio/*"></label></dialog>']
 };
 const layouts={work:['time','focus','tasks','buddy','pc','prefs','audio'],gaming:['buddy','pc','time','audio','focus','prefs'],media:['audio','pc','buddy','time','prefs','focus']};
 layouts.dev=['pc','tasks','network','time','focus','agenda','buddy','prefs','audio'];
 layouts.relax=['time','audio','buddy','focus','agenda','prefs','pc','network','tasks'];
 for(const order of Object.values(layouts))for(const id of Object.keys(blocks))if(!order.includes(id))order.push(id);
 let profile=storage('profile')||'work',editing=false,layout,widths,drag;
 if(!Object.keys(layouts).includes(profile))profile='work';
 Object.keys(blocks).forEach(k=>{
   const item=document.createElement('section');item.id='widget-'+k;item.className='panel widget';
   item.innerHTML='<header><b></b><div class="handles"><button class="grab" aria-label="Drag">⠿</button><button class="up">↑</button><button class="down">↓</button><button class="size">↔</button></div></header>'+blocks[k][2];
   $('deck').appendChild(item);
   function move(to){let i=layout.indexOf(k);layout.splice(i,1);layout.splice(Math.max(0,to),0,k);arrange();}
   item.querySelector('.up').onclick=()=>move(layout.indexOf(k)-1);
   item.querySelector('.down').onclick=()=>move(layout.indexOf(k)+1);
   item.querySelector('.size').onclick=()=>{widths[k]=!widths[k];arrange();};
   let handle=item.querySelector('.grab');
   handle.onpointerdown=e=>{drag=k;handle.setPointerCapture(e.pointerId);item.style.opacity='.6';};
   handle.onpointercancel=()=>{drag=null;item.style.opacity='';};
   handle.onpointerup=e=>{
     let target=document.elementFromPoint(e.clientX,e.clientY);
     target=target&&target.closest('.widget');item.style.opacity='';
     if(drag===k&&target)move(layout.indexOf(target.id.slice(7)));drag=null;
   };
 });
 function arrange(){
   layout.forEach(k=>{let item=$('widget-'+k);item.classList.toggle('wide',!!widths[k]);$('deck').appendChild(item);});
   storage(profile,JSON.stringify([layout,widths]));
 }
 function load(){
   layout=layouts[profile].slice();widths={time:true,audio:true,pc:true,prefs:true,agenda:true,tasks:true,network:true};
   try{
     const [order,sizes]=JSON.parse(storage(profile)||'[]');
     if(Array.isArray(order)&&order.every(k=>layout.includes(k))&&new Set(order).size===order.length){
       layout=order.concat(layout.filter(k=>!order.includes(k)));
       Object.assign(widths,sizes);
     }
   }catch{}
   arrange();storage('profile',profile);
 }
 load();$('profile').onchange=()=>{profile=$('profile').value;load();};
 $('edit').onclick=()=>{editing=!editing;root.classList.toggle('editing',editing);labels();};
 $('dock').addEventListener('keydown',e=>{
   const order=['sys','feed','studioTab','programTab'];
   let index=order.indexOf(e.target.id);
   if(index<0||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
   e.preventDefault();
   const target=$(order[e.key==='Home'?0:e.key==='End'?3:(index+(e.key==='ArrowRight'?1:3))%4]);
   target.focus();target.click();
 });
 let startX,startY;
 document.addEventListener('touchstart',e=>{
   startX=null;if(e.target.closest('button,input,select,.note-item,.sky,.picker')||e.touches.length!==1)return;
   startX=e.touches[0].clientX;startY=e.touches[0].clientY;
 },{passive:true});
 document.addEventListener('touchend',e=>{
   if(startX==null||$('dashboard').hidden)return;
   let dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;startX=null;
   if(Math.abs(dx)<85||Math.abs(dy)>52)return;
   let ids=['sys','feed','studioTab','programTab'],idx=ids.findIndex(k=>$(k).getAttribute('aria-pressed')==='true');
   $(ids[(idx+(dx<0?1:ids.length-1))%ids.length]).click();
 });
 const companion=document.createElement('button');companion.id='messenger';companion.hidden=true;companion.setAttribute('aria-label','Studio');
 const portrait=document.createElement('canvas');portrait.width=215;portrait.height=105;companion.appendChild(portrait);
 $('dashboard').appendChild(companion);companion.onclick=()=>{$('studioTab').click();$('buddy').scrollIntoView({block:'center'});$('buddy').click();};
 let veil=document.createElement('div');veil.id='shade';document.body.appendChild(veil);
 $('dim').oninput=()=>veil.style.opacity=1-$('dim').value/100;
 let lock=document.createElement('button');lock.id='shield';lock.hidden=true;document.body.appendChild(lock);
 $('lock').onclick=()=>{lock.hidden=false;lock.focus();};
 let hold;
 lock.onpointerdown=()=>{hold=setTimeout(()=>lock.hidden=true,1100);};
 lock.onpointerup=lock.onpointercancel=()=>clearTimeout(hold);
 lock.onkeydown=e=>{if(e.key==='Escape'||e.key==='Enter')lock.hidden=true;};
 const status=s=>$('studioStatus').textContent=s;
 const lowPower=navigator.hardwareConcurrency<=2||navigator.deviceMemory<=2||navigator.connection?.saveData;
 let wake=null,keep=false,moving=(storage('motion')==='on'||(!lowPower&&storage('motion')!=='off'))&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 async function wakeUp(){
   try{wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null;labels();});}
   catch(e){keep=false;status(tr('Schermo sempre acceso non disponibile.','Wake lock unavailable.'));}labels();
 }
 $('wake').onclick=async()=>{keep=!keep;if(keep)await wakeUp();else if(wake)await wake.release();labels();};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&keep&&!wake)wakeUp();});
 const rotate=$('landscape'), orientation=window.screen.orientation;
 let locked=false, enteredFull=false;
 function rotationLabel(){
   rotate.textContent=locked?tr('Rotazione automatica','Auto-rotate'):tr('Orizzontale','Landscape');
   rotate.setAttribute('aria-pressed',String(locked));
 }
 function releaseRotation(){
   if(locked)orientation.unlock();
   locked=false;
   rotationLabel();
 }
 document.addEventListener('fullscreenchange',()=>{
   if(!document.fullscreenElement){enteredFull=false;releaseRotation();}
 });
 rotate.onclick=async()=>{
   rotate.disabled=true;
   $('rotationHint').textContent='';
   try{
     if(locked){
       releaseRotation();
       if(enteredFull&&document.fullscreenElement)await document.exitFullscreen();
       return;
     }
     if(!orientation||!orientation.lock||!orientation.unlock)throw new Error();
     if(!document.fullscreenElement&&document.fullscreenEnabled){
       await document.documentElement.requestFullscreen();
       enteredFull=true;
     }
     await orientation.lock('landscape');
     locked=true;
   }catch{
     $('rotationHint').textContent=tr('Attiva la rotazione automatica del dispositivo e giralo di lato.','Enable auto-rotate on your device and turn it sideways.');
     if(enteredFull&&document.fullscreenElement)await document.exitFullscreen().catch(()=>{});
   }finally{
     rotate.disabled=false;
     rotationLabel();
   }
 };
 window.addEventListener('resize',()=>requestAnimationFrame(paint));
 $('motion').onclick=()=>{moving=!moving;storage('motion',moving?'on':'off');labels();paint();};
 const kinds=[[0,'Sereno','Clear'],[2,'Poco nuvoloso','Partly cloudy'],[3,'Nuvoloso','Cloudy'],[45,'Nebbia','Fog'],[61,'Pioggia','Rain'],[71,'Neve','Snow'],[95,'Temporale','Storm']];
 let weather=null,wxMode=storage('weatherMode')||'',wxEpoch=0,wxNext=0,wxBusy=false,wxFailed=false;
 function kindFor(code){
   return code===0?0:code<=2?2:code===3?3:code<=48?45:code>=95?95:
     ((code>=71&&code<=77)||code===85||code===86)?71:61;
 }
 function refreshWeather(mode){
   const epoch=++wxEpoch;
   wxBusy=true;wxFailed=false;wxNext=Date.now()+300000;
   $('wxError').textContent=tr('Aggiornamento…','Updating…');weatherLabel();
   function fail(reason){
     if(epoch!==wxEpoch)return;
     wxBusy=false;wxFailed=true;
     $('wxError').textContent=reason;weatherLabel();
   }
   function fetchReading(query){
     if(epoch!==wxEpoch)return;
     readWeather(query,(status,data)=>{
       if(epoch!==wxEpoch)return;
       if(status!==200||!Number.isFinite(data?.temperature_2m)||!Number.isFinite(data?.weather_code))
         return fail(status===404?tr('Località non trovata','Place not found'):tr('Meteo non disponibile. Riprova.','Weather unavailable. Try again.'));
       weather={...data,weather_code:kindFor(data.weather_code)};
       wxMode=mode;storage('weatherMode',mode);wxNext=Date.now()+1200000;wxBusy=false;
       $('wxError').textContent='';weatherLabel();if($('weatherBox').open)$('weatherBox').close();
     });
   }
   if(mode==='auto'){
     const denied=()=>fail(tr('Posizione non disponibile. Scegli una città.','Location unavailable. Choose a city.'));
     if(!navigator.geolocation||location.protocol==='file:')return denied();
     navigator.geolocation.getCurrentPosition(p=>fetchReading({lat:+p.coords.latitude.toFixed(2),lon:+p.coords.longitude.toFixed(2)}),denied,{timeout:10000,maximumAge:600000});
   }else fetchReading({city:mode.slice(5)});
 }
 let seconds=storage('seconds')==='yes',nightMode=storage('dimNight')==='yes';
 function forecast(){
   $('bed').classList.toggle('low',nightMode);
   $('secondBtn').textContent=(seconds?'✓ ':'')+tr('Secondi','Seconds');
   $('lowBtn').textContent=(nightMode?'✓ ':'')+tr('Luce bassa','Dim');
   $('bedBtn').textContent=tr('Comodino','Bedside');
   $('expandBed').textContent=tr('Schermo intero','Full screen');
   $('bedWx').textContent=weather?$('place').textContent+' · '+$('temp').textContent+' · '+$('condition').textContent:tr('Meteo locale','Local weather');
 }
 $('bedBtn').onclick=()=>{forecast();$('bed').showModal();update()};
 let bedFull=false;$('bed').onclose=()=>{if(bedFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
 $('exitBed').onclick=()=>$('bed').close();
 $('bedWx').onclick=()=>$('weather').click();
 $('secondBtn').onclick=()=>{seconds=!seconds;storage('seconds',seconds?'yes':'no');forecast();update()};
 $('lowBtn').onclick=()=>{nightMode=!nightMode;storage('dimNight',nightMode?'yes':'no');forecast()};
 $('expandBed').hidden=!document.fullscreenEnabled;
 $('expandBed').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else {await document.documentElement.requestFullscreen();bedFull=true}}catch{$('expandBed').hidden=true}};
 setInterval(forecast,60000);
 function weatherLabel(){
   const w=weather,i=kinds.findIndex(k=>k[0]===w?.weather_code);
   if(w&&!w.name)w.name=tr('Qui','Here');
   $('place').textContent=w?(wxMode==='auto'?tr('Qui','Here'):w.name):tr('Meteo','Weather');
   $('temp').textContent=w?['☀','⛅','☁','≋','☂','❄','ϟ'][i]+' '+Math.round(w.temperature_2m)+'°C':'☁';
   $('condition').textContent=wxBusy?tr('Aggiornamento…','Updating…'):wxFailed?tr('Non aggiornato','Not updated'):w?tr(kinds[i][1],kinds[i][2])+' · Open-Meteo':tr('Attiva meteo','Enable weather');
   $('stamp').textContent=w?tr('Aggiornato ','Updated ')+new Date(w.ts).toLocaleString(it?'it-IT':'en-GB'):'';
   $('wxHead').textContent=tr('Meteo automatico','Automatic weather');
   $('wxInfo').textContent=location.protocol==='file:'?tr('Demo simulata. Digita una città.','Simulation. Enter a city.'):tr('Ogni 20 min il PC invia a Open-Meteo la città o le coordinate approssimate del dispositivo. Richiede Internet.','Every 20 min the PC sends Open-Meteo the city or approximate device coordinates. Internet required.');
   $('autoWx').textContent=tr('Usa la mia posizione','Use my location');$('autoWx').hidden=location.protocol==='file:';
   $('city').placeholder=tr('Oppure cerca città','Or search city');
   $('saveWx').textContent=tr('Cerca','Search');
   $('disableWx').textContent=tr('Disattiva','Disable');$('disableWx').hidden=!wxMode&&!wxBusy;
   forecast();
 }
 $('weather').onclick=()=>{
   $('city').value=wxMode.startsWith('city:')?wxMode.slice(5):'';
   weatherLabel();$('weatherBox').showModal();
 };
 $('autoWx').onclick=()=>refreshWeather('auto');
 $('lookup').onsubmit=e=>{e.preventDefault();const city=$('city').value.trim();if(city)refreshWeather('city:'+city);};
 $('disableWx').onclick=()=>{wxEpoch++;wxMode='';weather=null;wxFailed=wxBusy=false;storage('weatherMode','');$('wxError').textContent='';weatherLabel();$('weatherBox').close();};
 $('prefsOpen').onclick=()=>$('settings').showModal();
 for(let box of [$('settings'),$('weatherBox')])box.querySelector('.closeBox').onclick=()=>box.close();
 let end=0,left=1500,elapsed=0,started=null;
 const watch=()=>$('timeMode').value==='watch';
 function watchSeconds(){return Math.floor((elapsed+(started===null?0:performance.now()-started))/1000);}
 $('run').onclick=()=>{
   if(watch()){
     if(started===null)started=performance.now();
     else{elapsed+=performance.now()-started;started=null;}
   }else if(end){left=Math.max(0,Math.ceil((end-Date.now())/1000));end=0;}
   else{if(!left)left=parseInt($('minutes').value)*60;end=Date.now()+left*1000;}
   update();
 };
 $('restart').onclick=$('minutes').onchange=()=>{
   if(watch()){elapsed=0;started=null;}else{end=0;left=parseInt($('minutes').value)*60;}
   update();
 };
 $('timeMode').onchange=()=>{$('minutes').hidden=watch();update();};
 // Local appointments use the device's wall clock, including after a timezone change.
 const dayKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 let appointments=[], jobRows=[], lastDay='', lastMetrics={};
 try{
   const saved=JSON.parse(storage('appointments'));
   if(Array.isArray(saved))appointments=saved.filter(e=>e&&typeof e.title==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(e.when));
 }catch{}
 function agenda(){
   const day=$('calendar').value||dayKey(new Date());
   $('eventDay').value=day;
   const list=$('events');list.textContent='';
   for(const e of appointments.filter(e=>e.when.startsWith(day+'T'))){
     const row=document.createElement('div'), label=document.createElement('span'),del=document.createElement('button');
     label.textContent=e.when.slice(11)+' · '+e.title;
     del.textContent='×';del.setAttribute('aria-label',tr('Elimina ','Delete ')+e.title);
     del.onclick=()=>{
       if(!confirm(tr('Eliminare ','Delete ')+e.title+'?'))return;
       appointments=appointments.filter(item=>item!==e);saveAgenda();
     };
     row.append(label,del);list.append(row);
   }
   if(!list.children.length)list.textContent=tr('Nessun appuntamento','No appointments');
 }
 function saveAgenda(){
   appointments.sort((a,b)=>a.when.localeCompare(b.when));
   const json=JSON.stringify(appointments);
   storage('appointments',json);agenda();
   $('eventError').textContent=storage('appointments')===json?'':tr('Salvato solo in questa sessione','Saved for this session only');
 }
 $('calendar').onchange=agenda;
 $('eventDay').onchange=()=>{$('calendar').value=$('eventDay').value;agenda();};
 $('addEvent').onclick=()=>{
   const title=$('eventTitle').value.trim(), time=$('eventTime').value;
   if(!title||!time||!$('eventDay').value){
     $('eventError').textContent=tr('Inserisci data, ora e titolo','Enter date, time and title');return;
   }
   appointments.push({when:$('eventDay').value+'T'+time,title});
   $('eventTitle').value='';saveAgenda();
 };
 function jobs(){
   const list=$('jobs');list.textContent='';
   const latest=new Map();
   for(const row of jobRows){
     const match=/^RP:(running|done|lost|error):([a-f0-9]{12})$/.exec(row.title);
     if(!match||!['Claude','Codex','AgenteV6','ChatGPT','Gemini','Antigravity'].includes(row.source)||latest.has(match[2]))continue;
     latest.set(match[2],row);
     const state=match[1], item=document.createElement('div');
     item.dataset.state=state;
     const text={running:tr('In esecuzione','Running'),done:tr('Terminata','Ended'),lost:tr('Scheda non visibile','Tab not visible'),error:tr('Errore','Error')};
     item.textContent=row.source+' · '+text[state]+(row.message?' · '+row.message:'')+(row.at?' · '+new Date(row.at).toLocaleTimeString():'');
     list.append(item);
     if(latest.size===5)break;
   }
   if(!latest.size)list.textContent=tr('In attesa · collega un agente o attiva RePanel nella scheda della chat','Waiting · connect an agent or enable RePanel in the chat tab');
 }
 function telemetry(){
   const m=lastMetrics;
   const speed=n=>n==null?'—':n>=1000000?(n/1000000).toFixed(1)+' MB/s':Math.round(n/1000)+' kB/s';
   $('traffic').textContent='↓ '+speed(m.downloadBps)+'   ↑ '+speed(m.uploadBps);
   $('sensors').textContent=['GPU '+(m.gpuLoad==null?'—':m.gpuLoad+'%'),tr('CPU ','CPU ')+(m.cpuCelsius==null?'—':m.cpuCelsius+' °C')].join(' · ');
 }
 let wallpaper='';
 function setWallpaper(file){
   if(wallpaper)URL.revokeObjectURL(wallpaper);
   wallpaper=file?URL.createObjectURL(file):'';
   document.body.style.backgroundImage=wallpaper?'linear-gradient(#090c18aa,#090c18dd),url("'+wallpaper+'")':'';
   document.body.classList.toggle('customPaper',!!wallpaper);
   $('paper').value='';
 }
 $('paper').onchange=()=>{
   const file=$('paper').files[0];
   if(!file)return;
   if(file.size>8000000||!/^image\/(png|jpeg|webp)$/.test(file.type)){
     status(tr('Scegli JPG, PNG o WebP fino a 8 MB','Choose JPG, PNG or WebP up to 8 MB'));return;
   }
   setWallpaper(file);
 };
 $('clearPaper').onclick=()=>setWallpaper(null);
 function update(){
   let now=new Date(),locale=it?'it-IT':'en-GB';
   if(lastDay!==dayKey(now)){lastDay=dayKey(now);agenda();}
   if($('bed').open){
     $('bigTime').textContent=now.toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit',second:seconds?'2-digit':undefined});
     $('bigDay').textContent=now.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long'});
     $('bedNote').textContent=mailUntil>Date.now()?tr('✉ Nuova notifica','✉ New notification'):(watch()?started!==null:end)?'◷ '+$('countdown').textContent:'';
   }
   $('clock').textContent=now.toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'});
   $('today').textContent=($('calendar').value?new Date($('calendar').value+'T12:00'):now).toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long'});
   if(end){left=Math.max(0,Math.ceil((end-Date.now())/1000));if(!left){end=0;ring();status(tr('Timer terminato','Timer finished'));$('studioTab').textContent='Studio ✓';}}
   const value=watch()?watchSeconds():left;
   $('widget-focus').querySelector('b').textContent=watch()?tr('Cronometro','Stopwatch'):'Timer';
   $('widget-focus').style.setProperty('--progress',watch()?value%60/60*100+'%':left/(parseInt($('minutes').value)*60)*100+'%');
   $('run').textContent=(watch()?started!==null:end)?'Ⅱ':'▶';
   $('countdown').textContent=String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
   if(!$('dashboard').hidden)pet();
 }
 let chime=new Audio();
 const melodies={ping:[880,1320],mail:[784,523],meeting:[523,659,784],system:[440,660,440],drop:[1047]};
 const names={ping:['Cristallo','Crystal'],mail:['Posta','Mail'],meeting:['Arpa','Harp'],system:['Radar','Radar'],drop:['Goccia','Drop'],off:['Silenzioso','Silent']};
 const sources=new Map([['*','ping'],['Teams','ping'],['Outlook','mail'],['Calendario','meeting'],['Sistema','system']]);
 const assigned=new Map();
 let ctx,volume=Number(storage('alertVolume')??45);
 const files=new Map();
 function unlock(){
   if(!window.AudioContext)return;
   try{ctx??=new AudioContext();if(ctx.state!=='running')ctx.resume().catch(()=>{});}catch{}
 }
 for(const evt of ['click','keydown','touchend'])document.addEventListener(evt,unlock,true);
 function category(s){
   if(/teams/i.test(s))return 'Teams';
   if(/outlook/i.test(s))return 'Outlook';
   if(/calend/i.test(s))return 'Calendario';
   if(/^(RePanel|Windows|Sistema|System)$/i.test(s))return 'Sistema';
   return s||'*';
 }
 function chosen(k){return assigned.get(k)??storage('tone.'+k)??sources.get(k)??'default';}
 function ring(k='*'){
   let tone=chosen(k);
   if(tone==='default'){k='*';tone=chosen(k);}
   chime.pause();
   if(!volume||tone==='off')return;
   if(tone==='file'&&files.has(k)){
     chime.src=files.get(k);chime.volume=volume/100;chime.play().catch(()=>status(tr('Audio non disponibile','Audio unavailable')));return;
   }
   if(!ctx)return;
   (melodies[tone]||melodies.ping).forEach((hz,i)=>{
     const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.135;
     o.frequency.value=hz;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.002*volume,t+.012);
     g.gain.exponentialRampToValueAtTime(.0001,t+.39);
     o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.4);
   });
 }
 function audioLabels(){
   const list=$('origin'),k=list.value||'*',sel=$('tone');
   list.replaceChildren();sel.replaceChildren();
   for(const key of sources.keys())list.add(new Option(key==='*'?tr('Altre app','Other apps'):key==='Calendario'?tr(key,'Calendar'):key==='Sistema'?tr(key,'System'):key,key));
   list.value=k;
   if(k!=='*')sel.add(new Option(tr('Predefinito','Default'),'default'));
   for(const [id,pair] of Object.entries(names))sel.add(new Option(pair[it?0:1],id));
   if(files.has(k))sel.add(new Option(tr('File locale','Local file'),'file'));
   sel.value=chosen(k);
   $('alertLabel').textContent=tr('Volume avvisi ','Alert volume ')+volume+'%';
   $('level').value=volume;
   $('previewTone').textContent=tr('▶ Prova','▶ Preview');
   $('soundName').textContent=tr('Carica audio · sessione','Load audio · session');
 }
 $('origin').onchange=audioLabels;
 $('tone').onchange=e=>{
   const k=$('origin').value,v=e.target.value;
   assigned.set(k,v);if(v!=='file')storage('tone.'+k,v);
   ring(k);
 };
 $('previewTone').onclick=()=>ring($('origin').value);
 $('level').oninput=e=>{volume=+e.target.value;storage('alertVolume',volume);chime.volume=volume/100;$('alertLabel').textContent=tr('Volume avvisi ','Alert volume ')+volume+'%';};
 $('sound').onchange=e=>{
   let f=e.target.files[0],k=$('origin').value;if(!f)return;
   if(files.has(k))URL.revokeObjectURL(files.get(k));
   files.set(k,URL.createObjectURL(f));assigned.set(k,'file');e.target.value='';audioLabels();ring(k);
 };
 this.register=rows=>{jobRows=rows;jobs();for(const n of rows){let k=category(n.source);if(!sources.has(k)){sources.set(k,'default');audioLabels();}}};

 function command(action,button){
   if(!cmd.includes(action)||wait)return;wait=true;
   send(action,ok=>{wait=false;button.textContent=ok?'✓':'!';setTimeout(()=>{if(button.isConnected)button.textContent=button.title;},1100);});
 }
 function control(parent,name,key){
   let b=document.createElement('button');b.title=b.textContent=name;b.onclick=()=>command(key,b);parent.appendChild(b);
 }
 function remote(){
   const pad=$('mediaPad'),el=$('remote');pad.textContent=el.textContent='';
   const actions={previous:'⏮',playPause:'▶ / Ⅱ',next:'⏭',volumeDown:'−',mute:tr('Muto','Mute'),volumeUp:'+'};
   for(const [key,name] of Object.entries(actions))if(cmd.includes(key))control(pad,name,key);
   $('song').textContent=pad.children.length?tr('Lettore attivo sul PC','Active PC player'):tr('Controlli multimediali non disponibili','Media controls unavailable');
   if(cmd.includes('soundSettings'))control(el,tr('Uscita audio sul PC','PC audio output'),'soundSettings');
   else el.textContent=pad.children.length?tr('Controlli in Musica sul PC','See PC music'):tr('Sola lettura','Read only');
 }
 this.offer=(parent,source)=>{
   let k=/^(microsoft )?teams( |$)/i.test(source)?'teams':/^(microsoft )?outlook( |$)/i.test(source)?'outlook':'';
   if(k&&cmd.includes(k))control(parent,tr('Apri sul PC','Open on PC'),k);
 };
 this.sample=(m,commands)=>{
   if(m.host&&wxMode&&!wxBusy&&Date.now()>=wxNext&&!document.hidden)refreshWeather(wxMode);
   lastMetrics=m;telemetry();
   if(cmd.join()!==commands.join()){cmd=commands;remote();}
   cpu=m.cpu||0;activity=Date.now()-(m.idleSeconds||0)*1000;
   $('meters').style.setProperty('--cpu',cpu+'%');$('meters').style.setProperty('--ram',(m.memory||0)+'%');$('pcLoad').textContent='CPU '+(m.cpu==null?'—':Math.round(cpu)+'%')+'  ·  RAM '+(m.memory==null?'—':Math.round(m.memory)+'%');
 };
 this.notify=n=>{mailUntil=Date.now()+6000;ring(category(n.source));pet();};
 this.reset=()=>{wxEpoch++;wxBusy=false;wxNext=0;weather=null;weatherLabel();jobRows=[];jobs();cmd=[];remote();mailUntil=0;lock.hidden=true;chime.pause();if(wake)wake.release();keep=false;};
 function labels(){document.body.classList.toggle('still',!moving);
   $('profile').textContent='';Object.keys(layouts).forEach((k,i)=>$('profile').add(new Option((it?['Lavoro','Gaming','Multimedia','Sviluppo','Relax']:['Work','Gaming','Media','Development','Relax'])[i],k)));$('profile').value=profile;
   for(let k in blocks)$('widget-'+k).querySelector('b').textContent=blocks[k][it?0:1];
   $('edit').textContent=editing?tr('Fine','Done'):tr('Modifica','Edit');
   $('lock').textContent=tr('Blocca','Lock');lock.textContent=tr('Tieni premuto per sbloccare','Hold to unlock');
   $('dimLabel').textContent=tr('Luminosità pannello','Panel brightness');$('timeMode').options[0].textContent=tr('Cronometro','Stopwatch');
   $('wake').textContent=(wake?'✓ ':'')+tr('Schermo acceso','Stay awake');
   $('paperLabel').textContent=tr('Sfondo per questa sessione','Session background');
   $('clearPaper').textContent=tr('Rimuovi sfondo','Remove background');
   $('eventTitle').placeholder=tr('Appuntamento','Appointment');
   $('addEvent').textContent=tr('Aggiungi','Add');
   agenda();jobs();telemetry();
   rotationLabel();
   $('motion').textContent=(moving?'✓ ':'')+tr('Animazioni','Motion');audioLabels();weatherLabel();update();remote();
 }
 this.translate=lang=>{it=lang==='it';labels();};
 function ellipse(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();}
 function poly(g,pts,color){g.fillStyle=color;g.beginPath();pts.forEach(p=>g.lineTo(...p));g.closePath();g.fill();}
 function dragon(g,x,y,s,t,sleep,hot){
   g.save();g.translate(x,y);g.scale(s,s);let body=g.createLinearGradient(0,-60,0,52),flap=17*Math.sin(t*5);
   body.addColorStop(0,hot?'#ffd89c':'#bcffe5');body.addColorStop(.48,hot?'#ff8b67':'#50ddbe');body.addColorStop(1,hot?'#d64449':'#13728b');
   sleep=sleep||(t>0&&t%4.5<.14);
   for(let d of [-1,1]){
     g.save();g.scale(d,1);
     poly(g,[[25,12],[71,-26+flap],[106,0+flap],[88,3],[94,23],[74,17],[66,36],[28,29]],'#497e9c');
     poly(g,[[44,12],[71,-17+flap],[82,11],[65,8],[60,26]],'#9ac4ff');
     poly(g,[[16,-43],[46,-76],[42,-31]],'#ffd895');g.restore();
   }
   ellipse(g,0,28,44,43,body);ellipse(g,0,33,29,31,'#fff1c8');
   ellipse(g,0,-12,60,48,body);
   for(let d of [-1,1]){ellipse(g,35*d,-37,4,3,'#fff9');ellipse(g,42*d,-31,2,2,'#fffb');}
   poly(g,[[-7,-43],[0,-51],[7,-43],[0,-33]],'#ffeea7');
   for(let d of [-1,1]){
     ellipse(g,d*23,-12,10,sleep?2:14,'#102941');if(!sleep)ellipse(g,d*23-2,-18,4,5,'white');
     ellipse(g,d*39,3,7,4,'#ffa595');ellipse(g,d*30,62,18,10,body);
   }
   g.beginPath();g.arc(0,0,9,.2,Math.PI-.2);g.strokeStyle='#173944';g.lineWidth=3;g.stroke();g.restore();
 }
 $('buddy').onclick=()=>{if(moving)for(let i=0;i<8;i++){
    let star=document.createElement('span');star.className='wish';star.textContent=i%2?'✦':'♥';star.style.left=(15+i*10)+'%';star.style.animationDelay=i*.052+'s';$('buddy').appendChild(star);setTimeout(()=>star.remove(),1500);}
   petUntil=Date.now()+2400;pet();};
 function pet(){
   let g=$('sprite').getContext('2d'),now=Date.now(),t=moving?now/1000:0,happy=petUntil>now,mail=mailUntil>now,hot=cpu>=90,sleep=!happy&&!mail&&!hot&&now-activity>180000;
   g.clearRect(0,0,430,210);
   const wet=weather&&Date.now()-weather.ts<5400000&&weather.weather_code>=51&&!(weather.weather_code>=71&&weather.weather_code<80)&&weather.weather_code!==85&&weather.weather_code!==86;
   if(wet){g.strokeStyle='#97daff';g.lineWidth=2;for(let i=0;i<38;i++){let x=i*109%430,y=(i*37+t*135)%210;g.beginPath();g.moveTo(x,y);g.lineTo(x-3,y+10);g.stroke()}}ellipse(g,215,188,77,8,'#0004');dragon(g,215,108+Math.sin(t*3)*5-(happy?15:0),1,t,sleep,hot);
   g.fillStyle='#ffe0b0';g.font='bold 34px sans-serif';g.fillText(happy?'♥':mail?'✉':hot?'!':wet?'☂':sleep?'Zz':'✦',300,56);
   companion.hidden=!root.hidden||(!mail&&!hot);if(!companion.hidden){let pg=portrait.getContext('2d');pg.clearRect(0,0,215,105);pg.drawImage($('sprite'),0,0,215,105);}
   $('mood').textContent=happy?tr('Ancora una carezza!','Again!'):mail?tr('Posta in arrivo','New alert'):hot?'CPU ≥ 90%':wet?tr('Che pioggia!','Rainy day!'):sleep?'Zzz…':tr('Toccami','Tap me');
 }
 let scene=null,fishX=.75,fishY=.5;
 this.scene=c=>{
   let k=$('theme').value;scene=['space','fantasy','cyber','aqua','oled'].includes(k)?c:null;
   if(scene){draw();return true;}return false;
 };
 let spark=0,aim=.77;
 function night(g,w,h,t,landscape=false){
   let x=w*.78,y=h*.36;
   const sky=g.createLinearGradient(0,0,0,h);
   ['#17143e','#473780','#c270a1','#ffa976'].forEach((v,i)=>sky.addColorStop(i/3,v));
   g.fillStyle=sky;g.fillRect(0,0,w,h);
   let glow=g.createRadialGradient(x,y,5,x,y,115);
   glow.addColorStop(0,'#ffdea4aa');glow.addColorStop(1,'#ff956700');
   g.fillStyle=glow;g.fillRect(0,0,w,h);
   for(let i=1;i<125;i++){
     let a=i*129.78%w,b=i*i*11.31%(h*.62);
     g.globalAlpha=.6+.35*Math.sin(t*1.7+i);ellipse(g,a,b,i%5*.26+.2,i%5*.26+.2,'#fff6dd');
     if(i%13===0){g.fillStyle='#ffeaca';g.fillRect(a-3,b,6,.8);g.fillRect(a,b-3,.8,6);}
   }
   g.globalAlpha=1;
   ellipse(g,x,y,36,36,'#ffe9b6');
   for(let i=0;i<8;i++){
     let a=((i*267+t*(2+i%3))%(w+210))-110,b=46+(i*29)%80;
     ellipse(g,a,b,58,2,'#ffddf137');ellipse(g,a+9,b-2,24,3,'#ffddf124');
   }
   for(let layer=0;layer<3;layer++){
     let pts=[[0,h]];
     for(let i=0;i<=w+7;i+=7)pts.push([i,h*(.59+layer*.095)+17*Math.sin(i*.022+layer*7)+9*Math.cos(i*.066+layer)+4*Math.sin(i*.3)]);
     pts.push([w,h]);poly(g,pts,['#705291','#483968','#27244e'][layer]);
   }
   let base=h*.75;
   poly(g,[[x-90,h],[x-57,base],[x+42,base-10],[x+117,h]],'#181635');
   for(let d of [-43,41,-21,23,0]){
     let a=x+d,b=base-64+Math.abs(d)*.8;
     g.fillStyle='#201939';g.fillRect(a-10,b,21,base-b+9);g.fillStyle='#3e2852';g.fillRect(a-10,b,6,base-b);
     poly(g,[[a-14,b],[a,b-29],[a+14,b]],'#171532');poly(g,[[a-14,b],[a,b-29],[a-5,b]],'#844675');
     g.fillStyle='#f9c57e';g.fillRect(a,b-39,1,13);poly(g,[[a,b-40],[a+14,b-37+Math.sin(t*3+d)*2],[a,b-33]],'#ff9899');
     for(let j=0;j<3;j++)for(let m=-1;m<=1;m+=2)if(b+j*14<base-4){
       g.globalAlpha=.78+.2*Math.sin(t*3+d+j);g.fillStyle='#ffcf80';g.fillRect(a+m*4-1,b+5+j*14,2.6,6);
     }g.globalAlpha=1;
   }
   for(let i=0;i<w+16;i+=9){
     let tall=18+12*Math.sin(i*8)+35*Math.pow(Math.abs(i/w-.58)*1.6,2);
     for(let j=0;j<4;j++)poly(g,[[i,h-tall+j*tall*.18],[i-6-j*2,h-tall+j*tall*.18+tall*.55],[i+6+j*2,h-tall+j*tall*.18+tall*.55]],'#100f2b');
   }
   for(let i=0;i<27;i++)ellipse(g,(i*133.7+Math.sin(t+i)*9)%w,h-12-(i*17)%47+Math.cos(i+t)*7,1.3,1.3,'#ffd28d');
   if(landscape)return;let u=moving?Math.min(1,(Date.now()-spark)/1800):1;
   let px=w*(.58+.048*Math.cos(t*.8))+(aim-.58)*w*Math.sin(u*Math.PI);
   let py=h*.35+11*Math.sin(t*1.8)-20*Math.sin(u*Math.PI);
   dragon(g,px,py,Math.min(.47,w/950)+.1*Math.sin(u*Math.PI),t,false,false);
   if(u<1)for(let i=0;i<20;i++)ellipse(g,aim*w+Math.cos(i*2.4)*u*85,h*.38+Math.sin(i*2.4)*u*85,2*(1-u),2*(1-u),'#ffe090');
 }
 function draw(){
   if(!scene||!scene.clientWidth)return;
   let g=scene.getContext('2d'),w=scene.width/2,h=scene.height/2,k=$('theme').value,t=moving?Date.now()/1000:1;
   g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
   if(k==='oled')return;
   for(let i=1;i<110;i++)ellipse(g,(i*137.1)%w,(i*i*17.4)%h,1,1,'#ffffff90');
   let x=w*.81,y=h*.49;
   if(k==='space'){
     y+=6*Math.cos(t);let grad=g.createLinearGradient(x-40,y-35,x+38,y+40);grad.addColorStop(0,'#ffb689');grad.addColorStop(.52,'#9656de');grad.addColorStop(1,'#211342');
     ellipse(g,x,y,45,45,grad);g.save();g.translate(x,y);g.rotate(-.29);g.strokeStyle='#eed1ff';g.lineWidth=4;g.beginPath();g.ellipse(0,0,79,15,0,-.96,4.1);g.stroke();g.restore();
     let a=t%5;g.strokeStyle='#bcdeff';g.lineWidth=1.5;g.beginPath();g.moveTo(w*.8-a*180,a*90);g.lineTo(w*.8-a*180+65,a*90-32);g.stroke();
   }else if(k==='fantasy'){
     night(g,w,h,t);
   }else if(k==='cyber'){
     for(let i=0;i<w/28;i++){let b=25+Math.abs(Math.sin(i*8))*70;g.fillStyle='#151434';g.fillRect(i*28,b,26,h);g.fillStyle=i%2?'#ea66da':'#41e9ff';g.fillRect(i*28,b,23,2);for(let j=b+9;j<h;j+=12)g.fillRect(i*28+6,j,8,2);}
     g.fillStyle='#bcf3ff88';for(let i=0;i<80;i++)g.fillRect(i*121%w,(t*115+i*93)%h,1,13);
   }else if(k==='aqua'){
     for(let i=0;i<18;i++)ellipse(g,i*121%w,h-(t*15+i*39)%h,3,3,'#9bffff88');
     for(let i=0;i<5;i++){let a=fishX*w+Math.sin(t+i*4)*w*.12,b=fishY*h+Math.sin(t*.8+i)*36,c=['#ff9770','#ffe479','#93eab9'][i%3];poly(g,[[a-10,b],[a-24,b-9],[a-24,b+9]],c);ellipse(g,a,b,15,8,c);ellipse(g,a+9,b-2,2,2,'#142234');}
   }
 }
 document.querySelector('.sky').onpointerdown=e=>{let r=e.currentTarget.getBoundingClientRect();if(moving){let wave=document.createElement('i');wave.className='wave';wave.style.left=(e.clientX-r.left)+'px';wave.style.top=(e.clientY-r.top)+'px';e.currentTarget.appendChild(wave);setTimeout(()=>wave.remove(),900);}spark=Date.now();aim=Math.max(.5,Math.min(.9,(e.clientX-r.left)/r.width));fishX=Math.min(.87,Math.max(.13,(e.clientX-r.left)/r.width));fishY=Math.min(.7,Math.max(.3,(e.clientY-r.top)/r.height));draw();};
 function paint(){pet();draw();}
 this.paint=paint;
 night($('horizon').getContext('2d'),800,340,2,true);
 setInterval(update,1000);setInterval(()=>{if(moving&&!document.hidden&&!$('dashboard').hidden){if(!root.hidden||!companion.hidden)pet();if(root.hidden)draw();}},40);
}
