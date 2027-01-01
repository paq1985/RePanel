(()=>{
 if(globalThis.rePanelStop)globalThis.rePanelStop();
 let id='',pending,stopped=false;
 function send(state){
   chrome.runtime.sendMessage({id,state}).catch(stop);
 }
 function check(){
   if(stopped)return;
   const busy=!!document.querySelector('button[data-testid="stop-button"],button[data-testid="stop-response"],button[aria-label="Stop generating"],button[aria-label="Stop response"],button[aria-label="Interrompi generazione"],button[aria-label="Interrompi risposta"],button[aria-label="Interrompi la risposta"],button[aria-label="Ferma risposta"]');
   if(busy){
     clearTimeout(pending);pending=null;
     if(!id){id=crypto.randomUUID().replaceAll('-','').slice(0,12);send('running');}
   }else if(id&&!pending){
     pending=setTimeout(()=>{pending=null;if(!stopped&&id){send('done');id='';}},1600);
   }
 }
 const observer=new MutationObserver(check);
 function stop(){
   stopped=true;clearTimeout(pending);observer.disconnect();
   chrome.runtime.onMessage.removeListener(receive);
 }
 function receive(message){if(message==='stop')stop();}
 globalThis.rePanelStop=stop;
 chrome.runtime.onMessage.addListener(receive);
 addEventListener('pagehide',stop,{once:true});
 observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label','data-testid']});
 check();
})();
