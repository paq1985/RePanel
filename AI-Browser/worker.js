chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 const map={'https://chatgpt.com':'ChatGPT','https://claude.ai':'Claude','https://gemini.google.com':'Gemini','https://antigravity.google':'Antigravity'};
 const source=map[sender.origin]||(/^https:\/\/[a-z0-9.-]+\.antigravity\.google$/i.test(sender.origin)?'Antigravity':'');
 if(!source||sender.id!==chrome.runtime.id||sender.frameId!==0||!/^[0-9a-f]{12}$/.test(msg.id)||!['running','done'].includes(msg.state))return;
 (async()=>{
  const {key}=await chrome.storage.session.get('key');
  if(!key)return false;
  const r=await fetch('http://127.0.0.1:8765/api/ai-event',{method:'POST',redirect:'error',credentials:'omit',
   headers:{'Content-Type':'application/json','X-RePanel-Request':'1','X-RePanel-Notify-Key':key},
   body:JSON.stringify({source,id:msg.id,state:msg.state})});
  return r.ok;
 })().then(ok=>{chrome.action.setBadgeText({tabId:sender.tab.id,text:ok?(msg.state==='running'?'…':'✓'):'!'});respond(ok);}).catch(()=>{chrome.action.setBadgeText({tabId:sender.tab.id,text:'!'});respond(false);});
 return true;
});
