const assert = require('node:assert/strict'), fs = require('fs'), vm = require('vm');
process.chdir(__dirname+'/..');
const read = p => fs.readFileSync(p,'utf8');
const root = 'src/RePanel.Host/';
assert.match(read(root+'Program.cs'), /connect-src 'self';/);
assert.match(read('RePanel-Demo.html'), /connect-src 'none'/);
assert.doesNotMatch(read(root+'wwwroot/studio.js')+read('RePanel-Demo.html'), /https?:\/\/[^\s]*open-meteo|graph\.microsoft|class="liteLink"/i);
assert.doesNotMatch(read('mac/build.sh'), /Graph\.swift/);
const nodes={}, requests=[];
let tick;
function element(id){return {id,children:[],focus(){},appendChild(n){this.children.push(n)},
 set textContent(s){this.valueText=s;this.children=[]},get textContent(){return this.valueText}}}
class Request {
 open(method,url){this.method=method;this.url=url}
 setRequestHeader(k,v){this[k]=v}
 send(payload){this.payload=payload;requests.push(this)}
}
function respond(path,status,data={}){
 const req=requests.shift();
 assert.equal(req.url,'/api/'+path);
 assert.equal(req.method,path==='status'?'GET':'POST');
 if(req.method==='POST')assert.equal(req['X-RePanel-Request'],'1');
 req.status=status;req.responseText=JSON.stringify(data);req.onloadend();
}
vm.runInNewContext(read(root+'wwwroot/lite.js'),{navigator:{language:'it'},XMLHttpRequest:Request,
 document:{documentElement:{},getElementById:id=>nodes[id]??=element(id),createElement:element,addEventListener(){}},
 setTimeout(fn){tick=fn},clearTimeout(){}});
respond('status',401);
assert.equal(nodes.login.hidden,false);
nodes.pin.value='01234567';
nodes.login.onsubmit({preventDefault(){}});
assert.equal(JSON.parse(requests[0].payload).code,'01234567');
respond('pair',200,{paired:true});
respond('status',200,{metrics:{host:'PC',cpu:21},notifications:Array(10).fill({source:'App',title:'Test',message:'<b>test</b>'})});
assert.equal(nodes.cpu.textContent,'21%');
assert.equal(nodes.list.children.length,8);
assert.equal(nodes.list.children[0].children[1].textContent,'<b>test</b>');
tick();
nodes.quit.onclick();
const stale=requests.shift();
respond('unpair',200);
stale.status=200;stale.responseText='{"metrics":{"host":"old"}}';stale.onloadend();
assert.equal(nodes.panel.hidden,true);
assert.equal(nodes.list.children.length,0);
assert.equal(nodes.host.textContent,'');
assert.equal(requests.length,0);
console.log('Local mode and Lite session OK');
nodes.lang.onclick();
assert.equal(nodes.go.textContent,'Connect');
nodes.lang.onclick();
assert.equal(nodes.go.textContent,'Collega');
console.log('Lite IT/EN passed');
