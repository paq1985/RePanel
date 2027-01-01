const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync('src/RePanel.Host/wwwroot/studio.js','utf8');
const code = source.slice(source.indexOf(' const rotate='),source.indexOf(" $('motion').onclick"));
async function test(mode){
  const button={setAttribute(){}},hint={};
  let unlocked=0;
  const document={
    fullscreenEnabled:true,
    addEventListener(name,fn){this[name]=fn},
    documentElement:{async requestFullscreen(){document.fullscreenElement=this}},
    async exitFullscreen(){this.fullscreenElement=null;this.fullscreenchange()}
  };
  const orientation={
    async lock(direction){
      assert.equal(direction,'landscape');
      if(mode==='denied')throw Error();
    },
    unlock(){unlocked++}
  };
  const window={screen:mode==='missing'?{}:{orientation},addEventListener(){}};
  vm.runInNewContext(code,{document,window,tr:a=>a,$:id=>id==='landscape'?button:hint});
  await button.onclick();
  if(mode==='missing'||mode==='denied')assert.match(hint.textContent,/giralo/);
  else{
    assert.equal(button.textContent,'Rotazione automatica');
    if(mode==='escape')await document.exitFullscreen();
    else await button.onclick();
    assert.equal(unlocked,1);
  }
  assert(!document.fullscreenElement);
  assert(!button.disabled);
  assert.equal(button.textContent,'Orizzontale');
}
Promise.all(['success','escape','denied','missing'].map(test)).then(()=>console.log('4 orientation cases passed'));
