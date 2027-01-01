const assert = require('node:assert/strict');
const fs = require('fs'), vm = require('vm');
const read = file => fs.readFileSync('src/RePanel.Host/wwwroot/'+file,'utf8');
const app = read('app.js'), html = read('index.html');
const demo = fs.readFileSync('RePanel-Demo.html','utf8');
new vm.Script(demo.split('<script>').pop().split('</script>')[0]);
assert(!demo.includes('/api/command'));
const nodes = {}, prefs = {}, calls = [], buzz = [];
function element(){
  return {children:[],style:{},dataset:{},value:'',classList:{add(){},remove(){}},appendChild(){},
    setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},
    removeAttribute(k){delete this[k]},addEventListener(k,v){this[k]=v}};
}
const el = id => nodes[id] ||= element();
const buttons = [...html.matchAll(/data-command="(\w+)"/g)].map(([,key])=>{
  const button=el(key);
  button['data-command']=key;
  return button;
});
assert.equal(buttons.length,11);
const ctx = vm.createContext({el,document:{visibilityState:'visible',getElementById:el,
  querySelector:el,querySelectorAll:()=>buttons,createElement:element},
  window:element(),navigator:{vibrate:v=>buzz.push(String(v))},
  localStorage:{getItem:k=>prefs[k],setItem:(k,v)=>prefs[k]=v},
  str(){},t:k=>k,connection:'online',last:{commands:['next','mute']},generation:0,
  request:(method,path,body)=>calls.push(body.action),setTimeout(){},clearTimeout(){}});
function init(){
  vm.runInContext(app.slice(app.indexOf('  var editingDeck'),app.indexOf('  function render(data'))+
    app.slice(app.indexOf("  el('controls').addEventListener"),app.indexOf("  window.addEventListener('resize',drawChart)")),ctx);
  ctx.setControls(ctx.last.commands,false);
}
init();
assert(el('teams').hidden);
el('editDeck').onclick();
el('controls').click({target:el('next')});
el('editDeck').onclick();
init();
assert(el('next').hidden);
assert.deepEqual(calls,[]);
el('controls').click({target:el('mute')});
assert.deepEqual(calls,['mute']);
ctx.setControls([],false);
assert(buttons.every(b=>b.disabled && b.hidden));
vm.runInContext(read('center.js'),ctx);
const center=new ctx.Center(()=>{},{register(){},notify(){},offer(){}});
const send=id=>center.receive([{id,source:'Test',title:'Test',at:new Date().toISOString()}]);
send(1);
assert.deepEqual(buzz,[]);
el('vibrate').onclick();
send(2);
el('quiet').onclick();
send(3);
assert.deepEqual(buzz,['45','70,50,70']);
console.log('Wireless controls and vibration passed');
const delivered=[];
let pending;
ctx.setTimeout=(fn,t)=>{if(t===1300)pending=fn};
const ai=new ctx.Center(()=>{},{register(){},notify:n=>delivered.push(n.id),offer(){}});
ai.receive([]);
ai.receive(['done','running'].map((state,i)=>({id:2-i,source:'ChatGPT',title:'RP:'+state+':000000000001',at:new Date().toISOString(),message:''})));
assert.deepEqual(delivered,[1]);pending();assert.deepEqual(delivered,[1,2]);
console.log('Two AI alerts in one update passed');
