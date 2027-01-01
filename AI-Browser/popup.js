const $=id=>document.getElementById(id);
const tr=(a,b)=>navigator.language.startsWith('it')?a:b;
$('info').textContent=tr('Solo stato di questa scheda. Nessun testo. Incolla la chiave avvisi del PC.','Only status from this tab. No text. Paste the PC alert key.');
$('key').placeholder=tr('Chiave avvisi','Alert key');
$('start').textContent=tr('Attiva su questa scheda','Enable for this tab');
$('stop').textContent=tr('Ferma su tutte le schede','Stop on all tabs');
$('start').onclick=async()=>{
 try{
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const host=new URL(tab.url).hostname,key=$('key').value.trim();
  const okHost=['chatgpt.com','claude.ai','gemini.google.com','antigravity.google'].includes(host)||host.endsWith('.antigravity.google');
  if(!okHost||!tab.url.startsWith('https://')||!/^[a-f0-9]{64}$/i.test(key))throw Error();
  await chrome.storage.session.set({key});
  const result=await chrome.scripting.executeScript({target:{tabId:tab.id},files:['observe.js']});
  $('key').value='';$('state').textContent=result.length?tr('Attivo fino al ricaricamento.','Active until reload.'):'!';
 }catch{$('state').textContent=tr('Controlla sito e chiave.','Check site and key.');}
};
$('stop').onclick=async()=>{
 await chrome.storage.session.clear();
 for(const tab of await chrome.tabs.query({}))chrome.tabs.sendMessage(tab.id,'stop').catch(()=>{});
 $('state').textContent=tr('Fermo','Stopped');
};
