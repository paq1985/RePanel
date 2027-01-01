const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const s=fs.readFileSync('src/RePanel.Host/wwwroot/studio.js','utf8');
const nodes={},$=id=>nodes[id]??={children:[],appendChild(v){this.children.push(v)},classList:{toggle(){}},close(){this.open=false}};
let now=1000,storage={},requests=[],actions=[];
const c=vm.createContext({$,tr:a=>a,it:true,storage:(k,v)=>v===undefined?storage[k]:storage[k]=v,
 performance:{now:()=>now},update(){},location:{protocol:'https:'},document:{createElement:()=>({})},
 navigator:{geolocation:{getCurrentPosition:cb=>cb({coords:{latitude:40.67891,longitude:14.7559}})}},
 readWeather:(q,cb)=>{requests.push({...q});cb(200,{temperature_2m:18,weather_code:63,ts:123456,name:q.city})},
 cmd:['playPause','previous','next','volumeDown','volumeUp','mute'],wait:false,send:(a,cb)=>{actions.push(a);cb(true)},setInterval(){},setTimeout(){}});
const run=(a,b)=>vm.runInContext(s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a))),c);
run(' const kinds='," $('prefsOpen').onclick");
assert.equal(requests.length,0);
$('autoWx').onclick();
assert.deepEqual(requests[0],{lat:40.68,lon:14.76});
assert.match($('condition').textContent,/Pioggia/);
$('city').value='Salerno';$('lookup').onsubmit({preventDefault(){}});
assert.deepEqual(requests[1],{city:'Salerno'});
$('disableWx').onclick();assert.equal(storage.weatherMode,'');
run(' let end=0',' // Local appointments');
$('timeMode').value='watch';$('minutes').value='25 min';
$('run').onclick();now+=7200;$('run').onclick();now+=1000;
assert.equal(c.watchSeconds(),7);$('restart').onclick();assert.equal(c.watchSeconds(),0);
$('timeMode').value='timer';$('run').onclick();assert(vm.runInContext('end>Date.now()',c));
run(' function command(action',' this.offer=');
c.remote();assert.equal($('mediaPad').children.length,6);
$('mediaPad').children[1].onclick();assert.deepEqual(actions,['playPause']);
c.command('explorer',{});assert.deepEqual(actions,['playPause']);
let check,finish,busy=false,events=[];
const observer={document:{querySelector:()=>busy,documentElement:{}},chrome:{runtime:{onMessage:{addListener(){}},sendMessage:e=>{events.push(e);return Promise.resolve()}}},
 crypto:{randomUUID:()=> 'abcd12345678'},MutationObserver:class{constructor(f){check=f}observe(){}},
 addEventListener(){},setTimeout:f=>(finish=f),clearTimeout:()=>finish=null};
vm.runInNewContext(fs.readFileSync('AI-Browser/observe.js','utf8'),observer);
busy=true;check();check();busy=false;check();busy=true;check();assert.equal(finish,null);
busy=false;check();finish();
assert.deepEqual(events.map(x=>x.state),['running','done']);
assert.deepEqual(Object.keys(events[0]),['id','state']);assert.equal(events[0].id,events[1].id);
console.log('Weather opt-in, city, watch, timer, PC controls and AI events passed');
