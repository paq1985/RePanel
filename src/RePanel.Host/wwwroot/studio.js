function Studio(send){
 const $=id=>document.getElementById(id),root=$('studio');
 let it=true,cmd=[],cpu=0,activity=Date.now(),mailUntil=0,petUntil=0,wait=false;
 const tr=(a,b)=>it?a:b;
 function storage(k,v){try{if(v===undefined)return localStorage.getItem('studio.'+k);localStorage.setItem('studio.'+k,v);}catch(e){}}
 root.innerHTML=`
 <div class="studioTools"><select id="profile" aria-label="Profile"></select><button id="edit"></button><button id="lock">🔒</button></div>
 <div id="deck"></div>
 <p id="studioStatus" role="status"></p>`;
 const blocks={
 buddy:['Compagno','Companion','<button id="buddy" aria-label="Pet"><canvas id="sprite" width="430" height="210"></canvas></button><div id="mood"></div>'],
 time:['Orologio','Clock','<div id="clock"></div><div id="today"></div><input id="calendar" type="date" aria-label="Calendar">'],
 focus:['Pomodoro','Pomodoro','<div id="countdown"></div><select id="minutes" aria-label="Timer"><option>25 min</option><option>5 min</option><option>15 min</option><option>1 min</option></select><button id="run">▶</button><button id="restart">↺</button>'],
 audio:['Musica locale','Local music','<div id="cover">♫</div><div id="song"></div><label class="picker"><span id="choose"></span><input id="tracks" type="file" accept="audio/*" multiple></label><div><button id="prev">◀◀</button><button id="play">▶</button><button id="next">▶▶</button></div><input id="volume" aria-label="Volume" type="range" min="0" max="100" value="60"><button id="output"></button>'],
 pc:['Computer','Computer','<div id="pcLoad"></div><div id="remote"></div>'],
 prefs:['Schermo e suoni','Display and sound','<label id="dimLabel" for="dim"></label><input id="dim" type="range" min="30" max="100" value="100"><button id="wake"></button><button id="motion"></button><label class="picker"><span id="soundName"></span><input id="sound" type="file" accept="audio/*"></label><button id="silence"></button>']
 };
 const layouts={work:['time','focus','buddy','pc','prefs','audio'],gaming:['buddy','pc','time','audio','focus','prefs'],media:['audio','pc','buddy','time','prefs','focus']};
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
   layout=layouts[profile].slice();widths={[layout[0]]:true};
   try{let old=JSON.parse(storage(profile));if(old&&old[0].slice().sort().join()===layout.slice().sort().join()){layout=old[0];widths=old[1]||{};}}catch(e){}
   arrange();storage('profile',profile);
 }
 load();$('profile').onchange=()=>{profile=$('profile').value;load();};
 $('edit').onclick=()=>{editing=!editing;root.classList.toggle('editing',editing);labels();};
 let startX,startY;
 document.addEventListener('touchstart',e=>{
   startX=null;if(e.target.closest('button,input,select,.note-item,.sky,.picker')||e.touches.length!==1)return;
   startX=e.touches[0].clientX;startY=e.touches[0].clientY;
 },{passive:true});
 document.addEventListener('touchend',e=>{
   if(startX==null||$('dashboard').hidden)return;
   let dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;startX=null;
   if(Math.abs(dx)<85||Math.abs(dy)>52)return;
   let ids=['sys','feed','studioTab'],idx=ids.findIndex(k=>$(k).getAttribute('aria-pressed')==='true');
   $(ids[(idx+(dx<0?1:2))%3]).click();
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
 let wake=null,keep=false,moving=storage('motion')!=='off'&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 async function wakeUp(){
   try{wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null;labels();});}
   catch(e){keep=false;status(tr('Schermo sempre acceso non disponibile.','Wake lock unavailable.'));}labels();
 }
 $('wake').onclick=async()=>{keep=!keep;if(keep)await wakeUp();else if(wake)await wake.release();labels();};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&keep&&!wake)wakeUp();});
 $('motion').onclick=()=>{moving=!moving;storage('motion',moving?'on':'off');labels();paint();};
 let end=0,left=1500;
 $('run').onclick=()=>{if(end){left=Math.max(0,Math.ceil((end-Date.now())/1000));end=0;}else{if(!left)left=parseInt($('minutes').value)*60;end=Date.now()+left*1000;}update();};
 $('restart').onclick=$('minutes').onchange=()=>{end=0;left=parseInt($('minutes').value)*60;update();};
 function update(){
   let now=new Date(),locale=it?'it-IT':'en-GB';
   $('clock').textContent=now.toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'});
   $('today').textContent=now.toLocaleDateString(locale,{weekday:'long',day:'numeric',month:'long'});
   if(end){left=Math.max(0,Math.ceil((end-Date.now())/1000));if(!left){end=0;ring();status(tr('Timer terminato','Timer finished'));$('studioTab').textContent='Studio ✓';}}
   $('run').textContent=end?'Ⅱ':'▶';$('countdown').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
   if(!$('dashboard').hidden)pet();
 }
 let player=new Audio(),chime=new Audio(),songs=[],index=0,soundURL='',trackURL='',coverURL='';
 player.volume=.6;
 function ring(){if(soundURL){chime.currentTime=0;chime.play().catch(()=>{});}}
 $('sound').onchange=e=>{let f=e.target.files[0];if(!f)return;URL.revokeObjectURL(soundURL);soundURL=URL.createObjectURL(f);chime.src=soundURL;ring();labels();};
 $('silence').onclick=()=>{chime.pause();URL.revokeObjectURL(soundURL);soundURL='';$('sound').value='';labels();};
 function play(){player.play().catch(()=>status(tr('Formato audio non supportato.','Unsupported audio format.')));}
 function switchSong(step){
   if(!songs.length){$('tracks').click();return;}
   index=(index+step+songs.length)%songs.length;let f=songs[index];
   URL.revokeObjectURL(trackURL);trackURL=URL.createObjectURL(f);player.src=trackURL;
   $('song').textContent=f.name;play();cover(f);
 }
 async function cover(f){
   let box=$('cover');box.style.backgroundImage='';box.textContent='♫';URL.revokeObjectURL(coverURL);
   if(!f.slice(0,1).arrayBuffer)return;
   let bytes=new Uint8Array(await f.slice(0,4000000).arrayBuffer());
   if(f!==songs[index]||String.fromCharCode(...bytes.slice(0,3))!=='ID3')return;
   let v=bytes[3],pos=10;
   while(pos+10<bytes.length){
     let name=String.fromCharCode(...bytes.slice(pos,pos+4)),len=0;
     for(let j=4;j<8;j++)len=len*(v===4?128:256)+bytes[pos+j];
     pos+=10;if(!len||pos+len>bytes.length)break;
     if(name==='APIC'){
       let a=pos;while(a<pos+len-3&&!(bytes[a]===255&&bytes[a+1]===216&&bytes[a+2]===255)&&!(bytes[a]===137&&bytes[a+1]===80&&bytes[a+2]===78))a++;
       if(a<pos+len-3){coverURL=URL.createObjectURL(new Blob([bytes.slice(a,pos+len)],{type:bytes[a]===255?'image/jpeg':'image/png'}));box.style.backgroundImage='url('+coverURL+')';box.textContent='';}break;
     }pos+=len;
   }
 }
 $('tracks').onchange=e=>{if(e.target.files.length){songs=Array.from(e.target.files);index=0;switchSong(0);}};
 $('prev').onclick=()=>switchSong(-1);$('next').onclick=player.onended=()=>switchSong(1);
 $('play').onclick=()=>!songs.length?$('tracks').click():player.paused?play():player.pause();
 player.onplay=()=>$('play').textContent='Ⅱ';player.onpause=()=>$('play').textContent='▶';
 $('volume').oninput=()=>player.volume=$('volume').value/100;
 $('output').onclick=async()=>{try{let device=await navigator.mediaDevices.selectAudioOutput();await player.setSinkId(device.deviceId);status(device.label);}catch(e){status(tr('Scegli l’uscita dalle impostazioni audio del dispositivo.','Select the output in device audio settings.'));}};
 function command(action,button){
   if(!cmd.includes(action)||wait)return;wait=true;
   send(action,ok=>{wait=false;button.textContent=ok?'✓':'!';setTimeout(()=>{if(button.isConnected)button.textContent=button.title;},1100);});
 }
 function control(parent,name,key){
   let b=document.createElement('button');b.title=b.textContent=name;b.onclick=()=>command(key,b);parent.appendChild(b);
 }
 function remote(){
   let el=$('remote');el.textContent='';
   if(!cmd.length){el.textContent=tr('Sola lettura','Read only');return;}
   for(let [k,n] of Object.entries({previous:'◀◀',playPause:'▶ / Ⅱ',next:'▶▶',volumeDown:'−',volumeUp:'+',mute:'Mute',soundSettings:tr('Uscita audio sul PC','Output on PC')}))if(cmd.includes(k))control(el,n,k);
 }
 this.offer=(parent,source)=>{
   let k=/^(microsoft )?teams( |$)/i.test(source)?'teams':/^(microsoft )?outlook( |$)/i.test(source)?'outlook':'';
   if(k&&cmd.includes(k))control(parent,tr('Apri sul PC','Open on PC'),k);
 };
 this.sample=(m,commands)=>{
   if(cmd.join()!==commands.join()){cmd=commands;remote();}
   cpu=m.cpu||0;activity=Date.now()-(m.idleSeconds||0)*1000;
   $('pcLoad').textContent='CPU '+(m.cpu==null?'—':Math.round(cpu)+'%')+'  ·  RAM '+(m.memory==null?'—':Math.round(m.memory)+'%');
 };
 this.notify=n=>{mailUntil=Date.now()+6000;ring();pet();};
 this.reset=()=>{cmd=[];remote();mailUntil=0;lock.hidden=true;player.pause();chime.pause();if(wake)wake.release();keep=false;};
 function labels(){
   $('profile').textContent='';Object.keys(layouts).forEach((k,i)=>$('profile').add(new Option((it?['Lavoro','Gaming','Multimedia']:['Work','Gaming','Media'])[i],k)));$('profile').value=profile;
   for(let k in blocks)$('widget-'+k).querySelector('b').textContent=blocks[k][it?0:1];
   $('edit').textContent=editing?tr('Fine','Done'):tr('Modifica','Edit');
   $('lock').textContent=tr('Blocca','Lock');lock.textContent=tr('Tieni premuto per sbloccare','Hold to unlock');
   $('dimLabel').textContent=tr('Luminosità pannello','Panel brightness');$('choose').textContent=tr('Scegli brani','Choose tracks');
   $('output').textContent=tr('Uscita audio','Audio output');$('wake').textContent=(wake?'✓ ':'')+tr('Schermo acceso','Stay awake');
   $('motion').textContent=(moving?'✓ ':'')+tr('Animazioni','Motion');$('soundName').textContent=tr('Suono avvisi','Alert sound');$('silence').hidden=!soundURL;$('silence').textContent=tr('Silenzia','Mute');update();remote();
 }
 this.translate=lang=>{it=lang==='it';labels();};
 function ellipse(g,x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();}
 function poly(g,pts,color){g.fillStyle=color;g.beginPath();pts.forEach(p=>g.lineTo(...p));g.closePath();g.fill();}
 function dragon(g,x,y,s,t,sleep,hot){
   g.save();g.translate(x,y);g.scale(s,s);let body=hot?'#ff8b67':'#56dcc4',flap=12*Math.sin(t*5);
   for(let d of [-1,1]){
     g.save();g.scale(d,1);
     poly(g,[[25,12],[71,-26+flap],[106,0+flap],[88,3],[94,23],[74,17],[66,36],[28,29]],'#497e9c');
     poly(g,[[44,12],[71,-17+flap],[82,11],[65,8],[60,26]],'#9ac4ff');
     poly(g,[[16,-43],[46,-76],[42,-31]],'#ffd895');g.restore();
   }
   ellipse(g,0,28,44,43,body);ellipse(g,0,33,29,31,'#fff1c8');
   ellipse(g,0,-12,60,48,body);
   for(let d of [-1,1]){
     ellipse(g,d*23,-12,10,sleep?2:14,'#102941');if(!sleep)ellipse(g,d*23-2,-18,4,5,'white');
     ellipse(g,d*39,3,7,4,'#ffa595');ellipse(g,d*30,62,18,10,body);
   }
   g.beginPath();g.arc(0,0,9,.2,Math.PI-.2);g.strokeStyle='#173944';g.lineWidth=3;g.stroke();g.restore();
 }
 $('buddy').onclick=()=>{petUntil=Date.now()+2400;pet();};
 function pet(){
   let g=$('sprite').getContext('2d'),now=Date.now(),t=moving?now/1000:0,happy=petUntil>now,mail=mailUntil>now,hot=cpu>=90,sleep=!happy&&!mail&&!hot&&now-activity>180000;
   g.clearRect(0,0,430,210);ellipse(g,215,188,77,8,'#0004');dragon(g,215,108+Math.sin(t*3)*5-(happy?15:0),1,t,sleep,hot);
   g.fillStyle='#ffe0b0';g.font='bold 34px sans-serif';g.fillText(happy?'♥':mail?'✉':hot?'!':sleep?'Zz':'✦',300,56);
   companion.hidden=!root.hidden||(!mail&&!hot);if(!companion.hidden){let pg=portrait.getContext('2d');pg.clearRect(0,0,215,105);pg.drawImage($('sprite'),0,0,215,105);}
   $('mood').textContent=happy?tr('Ancora una carezza!','Again!'):mail?tr('Posta in arrivo','New alert'):hot?'CPU ≥ 90%':sleep?'Zzz…':tr('Toccami','Tap me');
 }
 let scene=null,fishX=.75,fishY=.5;
 this.scene=c=>{
   let k=$('theme').value;scene=['space','fantasy','cyber','aqua','oled'].includes(k)?c:null;
   if(scene){draw();return true;}return false;
 };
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
     ellipse(g,x+14,52,36,36,'#ffdfac');
     for(let i=-1;i<w/75+1;i++)poly(g,[[i*75-80,h],[i*75,70+Math.sin(i*9)*20],[i*75+100,h]],'#392548');
     for(let dx of [-41,-21,0,21,41]){let a=x+dx,b=49+Math.abs(dx);g.fillStyle='#18162c';g.fillRect(a-10,b,21,h-b);poly(g,[[a-14,b],[a,b-27],[a+14,b]],'#201835');g.fillStyle='#ffcb6b';g.fillRect(a-2,b+6,4,9);if(Math.abs(dx)===41)ellipse(g,a,123,4,7+2*Math.cos(t*10+dx),'#ff903b');}
     dragon(g,w*.56+Math.cos(t*.7)*22,40+12*Math.sin(t),.27,t,false,false);
   }else if(k==='cyber'){
     for(let i=0;i<w/28;i++){let b=25+Math.abs(Math.sin(i*8))*70;g.fillStyle='#151434';g.fillRect(i*28,b,26,h);g.fillStyle=i%2?'#ea66da':'#41e9ff';g.fillRect(i*28,b,23,2);for(let j=b+9;j<h;j+=12)g.fillRect(i*28+6,j,8,2);}
     g.fillStyle='#bcf3ff88';for(let i=0;i<80;i++)g.fillRect(i*121%w,(t*115+i*93)%h,1,13);
   }else if(k==='aqua'){
     for(let i=0;i<18;i++)ellipse(g,i*121%w,h-(t*15+i*39)%h,3,3,'#9bffff88');
     for(let i=0;i<5;i++){let a=fishX*w+Math.sin(t+i*4)*w*.12,b=fishY*h+Math.sin(t*.8+i)*36,c=['#ff9770','#ffe479','#93eab9'][i%3];poly(g,[[a-10,b],[a-24,b-9],[a-24,b+9]],c);ellipse(g,a,b,15,8,c);ellipse(g,a+9,b-2,2,2,'#142234');}
   }
 }
 document.querySelector('.sky').onpointerdown=e=>{let r=e.currentTarget.getBoundingClientRect();fishX=Math.min(.87,Math.max(.13,(e.clientX-r.left)/r.width));fishY=Math.min(.7,Math.max(.3,(e.clientY-r.top)/r.height));draw();};
 function paint(){pet();draw();}
 this.paint=paint;
 setInterval(update,1000);setInterval(()=>{if(moving&&!document.hidden&&!$('dashboard').hidden){if(!$('dashboard').hidden)pet();else draw();}},80);
}
