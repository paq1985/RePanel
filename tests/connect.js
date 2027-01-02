const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync('src/RePanel.Host/wwwroot/app.js','utf8');
const links=['https://192.168.1.1:8765/','https://192.168.2.1:8765/'];
const nodes={};
const el=k=>nodes[k]??={setAttribute(k,v){this[k]=v},appendChild(qr){this.qr=qr}};
const c=vm.createContext({el,show:(k,v)=>el(k).visible=v,pairQR:url=>url,localize(){}});
vm.runInContext(src.slice(src.indexOf('  function showConnectionGuide'),src.indexOf('  function start()')),c);
assert(!c.showConnectionGuide([], '#connect-0'));
assert(!c.showConnectionGuide(links, ''));
assert(!c.showConnectionGuide(links, '#connect-https://example.com'));
assert(c.showConnectionGuide(links,'#connect-1'));
assert.equal(el('pairLinks').qr,links[1]);
assert.equal(el('pairForm').visible,false);
assert.equal(el('guideExit').visible,true);
assert(c.showConnectionGuide(links,'#connect-99'));
assert.equal(el('pairLinks').qr,links[0]);
console.log('QR guide passed');
const ticket='A'.repeat(48);
let timer,posted,clean,paired,feedback;
c.setTimeout=(fn,ms)=>{assert.equal(ms,90000);timer=fn};
c.window={history:{replaceState(a,b,url){clean=url}}};
c.location={pathname:'/',search:'',hash:'#connect-1-'+ticket,protocol:'http:'};
c.setPaired=v=>paired=v;
c.setPairFeedback=v=>feedback=v;
c.request=(method,path,body,cb)=>{
 if(method==='GET')return cb(200,{links:c.location.hash.startsWith('#connect-')?links:[],paired:false});
 assert.equal(path,'/api/pair');posted=body.ticket;cb(200,{paired:true});
};
vm.runInContext(src.slice(src.indexOf('  function start()'),src.indexOf("  el('pairForm').addEventListener")),c);
c.start();
assert.equal(clean,'/');
assert.equal(el('pairLinks').qr,links[1]+'#join-'+ticket);
assert(!el('pairLinks').textContent.includes(ticket));
timer();assert.equal(el('pairHelp')['data-i18n'],'quickExpired');
c.location.hash='#join-'+ticket;
c.start();assert.equal(posted,undefined);
c.location.protocol='https:';
c.start();assert.equal(posted,ticket);assert.equal(paired,true);
c.request=(method,path,body,cb)=>method==='GET'?cb(200,{links:[]}):cb(401,{error:'expired'});
c.start();assert.equal(paired,false);assert.equal(feedback,'expired');
console.log('QR scan, HTTPS, URL cleanup, PIN fallback passed');
for(const url of ['http://127.0.0.1:8765/','https://127.0.0.1:8765/','https://localhost:8765/','https://192.168.1.1:8765/?x','http://192.168.1.1:8765/','https://8.8.8.8:8765/']){
 assert.equal(c.showConnectionGuide([url],'#connect-0',ticket),false);
}
assert(c.mobileLink('https://172.31.0.5:8765/'));
assert(c.mobileLink('https://10.2.0.1:8765/'));
assert.equal(c.mobileLink('http://192.168.1.1:8765/'),false);
assert.equal(c.mobileLink('http://192.168.1.1:8765/',true),true);
assert.equal(c.mobileLink('http://127.0.0.1:8765/',true),false);
assert.equal(c.mobileLink('http://8.8.8.8:8765/',true),false);
assert.equal(c.showConnectionGuide(['http://192.168.1.1:8765/'],'#connect-0',ticket,true),true);
console.log('Mobile QR address restrictions passed');
c.language='it';
assert(c.showConnectionGuide(links,'#connect-0',ticket));
assert.equal(el('pairLinks').qr,links[0]+'?lang=it#join-'+ticket);
c.language='en';
assert(c.showConnectionGuide(links,'#connect-1',ticket));
assert.equal(el('pairLinks').qr,links[1]+'?lang=en#join-'+ticket);
for(const lang of ['it','en']){
 const prefs={};
 const x={navigator:{language:'it'},URLSearchParams,location:{search:'?lang='+lang,hash:'#join-'+ticket,pathname:'/'},
   localStorage:{getItem:k=>prefs[k],setItem:(k,v)=>prefs[k]=v},window:{history:{replaceState(a,b,url){assert.equal(url,'/#join-'+ticket)}}},dictionaries:{it:{},en:{}}};
 vm.runInNewContext(src.slice(src.indexOf('  var language ='),src.indexOf('  function t(key)')),x);
 assert.equal(prefs['repanel.language'],lang);assert.equal(x.language,lang);
}
console.log('QR language handoff and preserved ticket passed');
