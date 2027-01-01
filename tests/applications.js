const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const demo=fs.readFileSync('RePanel-Demo.html','utf8');
assert(!demo.includes('/api/launch'));
assert(demo.includes('id="programTab"'));
const source=fs.readFileSync('src/RePanel.Host/wwwroot/app.js','utf8');
for(const code of [source,demo]){
 const nodes={},calls=[];
 function node(){
   return {value:'',children:[],setAttribute(){},append(...a){this.children.push(...a)},appendChild(n){this.append(n)},
    set textContent(s){this.text=s;this.children=[]}, get textContent(){return this.text}};
 }
 const el=k=>nodes[k]??=node();
 const ctx=vm.createContext({el,str:(k,s)=>el(k).textContent=s,document:{createElement:node},
   language:'it',connection:'online',paired:true,generation:0,launchProgram:(id,done)=>{calls.push(id);done(true)}});
 assert(code.includes('  var appList='));
 vm.runInContext(code.slice(code.indexOf('  var appList='),code.indexOf('  function numeric')),ctx);
 const names=['Calcolatrice','Chrome','Excel','Outlook','Spotify','Teams','Visual Studio Code','Word'];
 const icons=names.map(name=>ctx.programIcon({name}).src);
 assert.equal(new Set(icons).size,8);
 assert(icons.every(src=>src.startsWith('data:image/svg+xml')));
 const id='a'.repeat(32);
 const native=ctx.programIcon({id,name:'Word',hasIcon:true});
 assert.equal(native.src,'/api/app-icon/'+id);
 native.onerror();assert.equal(native.src,icons[7]);
 assert(ctx.programIcon({id:'../test',name:'Other',hasIcon:true}).src.startsWith('data:'));
 ctx.showPrograms(null);
 assert(el('findProgram').disabled);
 const apps=[{id:'one',name:'Word'},{id:'two',name:'Excel'}];
 ctx.showPrograms(apps);
 assert.equal(el('programList').children.length,2);
 el('findProgram').value='EXC';el('findProgram').oninput();
 assert.equal(el('programList').children.length,1);
 const button=el('programList').children[0];
 button.onclick();
 assert.deepEqual(calls,['two']);
 ctx.showPrograms(null);button.onclick();
 assert.deepEqual(calls,['two']);
}
console.log('Launcher search, selected ID, revoked access, offline demo passed');
