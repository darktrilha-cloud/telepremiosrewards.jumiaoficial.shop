'use strict';
(() => {
 const panels=[...document.querySelectorAll('[data-panel]')];
 const names=panels.map(p=>p.dataset.panel);
 let active=0,drawTimer=null,chosenNumber=null,drawAttempts=0,drawWon=false;
 let vturbPlayerRequested=false;
 const funnelName='tele-premio';
 function trackPixel(event,parameters={}){
  if(typeof window.fbq==='function')window.fbq('track',event,parameters);
 }
 function trackCustom(event,parameters={}){
  if(typeof window.fbq==='function')window.fbq('trackCustom',event,parameters);
 }
 function trackStepView(index){
  const stepName=names[index];
  trackPixel('ViewContent',{content_name:stepName,content_category:funnelName});
  trackCustom('FunnelStepView',{funnel_name:funnelName,step_name:stepName,step_number:index+1});
  if(stepName==='pagamento')trackPixel('InitiateCheckout',{content_name:stepName,content_category:funnelName});
 }
 function by(name){return panels[names.indexOf(name)];}
 function loadVturbPlayer(){
  if(vturbPlayerRequested)return;
  vturbPlayerRequested=true;
  const script=document.createElement('script');
  script.type='text/javascript';
  script.src='https://scripts.converteai.net/064bb9f0-d7e5-4317-8158-c058ac403edd/players/6b33063a5b72ff333cb69762/v4/player.js';
  script.async=true;
  script.addEventListener('error',()=>{
   vturbPlayerRequested=false;
   console.error('Não foi possível carregar o player VTurb.');
  },{once:true});
  document.head.appendChild(script);
 }
 function show(index,force=false){
  if(!Number.isInteger(index)||index<0||index>=panels.length||(!force&&index!==active+1))return;
  if(drawTimer){clearTimeout(drawTimer);drawTimer=null;}
  active=index;
  panels.forEach((panel,i)=>{panel.hidden=i!==index;panel.inert=i!==index;});
  document.body.dataset.page=names[index];
  if(names[index]==='video-obrigatorio')loadVturbPlayer();
  const heading=panels[index].querySelector('h2,h1');
  document.title=heading?.textContent.trim()||'Tele Prémio';
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  trackStepView(index);
 }
 trackStepView(active);
 function next(){
  trackCustom('FunnelStepComplete',{funnel_name:funnelName,step_name:names[active],step_number:active+1});
  show(active+1);
 }
 const reg=by('cadastro').querySelector('form');
 const startedForms=new WeakSet();
 document.querySelectorAll('[data-panel] form').forEach(form=>{
  form.addEventListener('focusin',()=>{
   if(startedForms.has(form))return;
   startedForms.add(form);
   const panel=form.closest('[data-panel]');
   if(panel)trackCustom('FunnelFormStart',{funnel_name:funnelName,step_name:panel.dataset.panel});
  });
 });
 reg.addEventListener('submit',e=>{
  e.preventDefault();if(active!==0||!reg.reportValidity())return;
  const [name,phone,age]=reg.querySelectorAll('input');
  if(!name.value.trim()||phone.value.replace(/\D/g,'').length<9||Number(age.value)<18){by('cadastro').querySelector('#feedback').textContent='Verifique os dados informados e a idade (18+).';return;}
  by('cadastro').querySelector('#feedback').textContent='';
  trackPixel('CompleteRegistration',{content_name:'cadastro_sorteio',content_category:funnelName});
  reg.reset();next();
 });
 by('premios').querySelector('button').addEventListener('click',()=>{if(active===1)next();});
 const draw=by('sorteio'),
       card=draw.querySelector('.draw-card'),
       start=draw.querySelector('#draw-start'),
       value=draw.querySelector('#draw-value'),
       msg=draw.querySelector('#draw-message'),
       drawNext=draw.querySelector('#draw-next'),
       progressBar=draw.querySelector('#draw-progress-bar'),
       targetBadge=draw.querySelector('#draw-target-badge'),
       attemptBadge=draw.querySelector('#draw-attempt-badge');

 function updateDrawUI(){
  if(targetBadge)targetBadge.textContent='Seu número: '+(Number.isInteger(chosenNumber)?String(chosenNumber).padStart(3,'0'):'—');
  if(attemptBadge)attemptBadge.textContent='Tentativa '+Math.min(drawAttempts+(drawWon?0:1),3)+'/3';
 }

 const lucky=by('numero-sorte').querySelector('form');
 lucky.addEventListener('submit',e=>{
  e.preventDefault();
  if(active===2&&lucky.reportValidity()){
   chosenNumber=Number(lucky.querySelector('#luckyNumber').value);
   drawAttempts=0;
   drawWon=false;
   if(progressBar)progressBar.style.width='0%';
   value.textContent='000';
   value.classList.remove('is-spinning','is-hit','is-miss');
   card?.classList.remove('is-drawing','is-won');
   msg.classList.remove('is-win','is-miss');
   msg.textContent='Clique abaixo para iniciar o sorteio.';
   start.textContent='Iniciar sorteio';
   start.disabled=false;
   drawNext.hidden=true;
   updateDrawUI();
   lucky.reset();
   next();
  }
 });

 const loadingMessages=['A ligar ao servidor do sorteio…','A validar o seu bilhete…','A misturar os números…','Quase lá…'];
 start.addEventListener('click',()=>{
  if(active!==3||drawTimer||drawWon)return;
  start.disabled=true;
  start.textContent='A carregar sorteio…';
  drawNext.hidden=true;
  value.classList.remove('is-hit','is-miss');
  value.classList.add('is-spinning');
  card?.classList.remove('is-won');
  card?.classList.add('is-drawing');
  msg.classList.remove('is-win','is-miss');
  if(progressBar)progressBar.style.width='0%';

  const totalSteps=28;
  let step=0;

  function tick(){
   step++;
   const pct=Math.min(100,Math.round((step/totalSteps)*100));
   if(progressBar)progressBar.style.width=pct+'%';
   const msgIndex=Math.min(loadingMessages.length-1,Math.floor((step/totalSteps)*loadingMessages.length));
   msg.textContent=loadingMessages[msgIndex]+' ('+pct+'%)';
   value.textContent=String(Math.ceil(Math.random()*1000)).padStart(3,'0');

   if(step<totalSteps){
    // Gradual deceleration for dramatic suspense near the end
    const delay=step<16?65:step<23?115:190;
    drawTimer=setTimeout(tick,delay);
   }else{
    drawTimer=null;
    drawAttempts++;
    trackCustom('DrawAttempt',{funnel_name:funnelName,attempt_number:drawAttempts,result:drawAttempts<3?'retry':'completion'});
    value.classList.remove('is-spinning');
    card?.classList.remove('is-drawing');
    const target=Number.isInteger(chosenNumber)?chosenNumber:Math.ceil(Math.random()*1000);
    if(drawAttempts<3){
     let wrong=Math.ceil(Math.random()*1000);
     if(wrong===target)wrong=(target%1000)+1;
     value.textContent=String(wrong).padStart(3,'0');
     value.classList.add('is-miss');
     msg.classList.add('is-miss');
     msg.textContent='Não foi desta vez! Tente novamente ('+drawAttempts+'/3).';
     start.textContent='Tentar novamente';
     start.disabled=false;
     updateDrawUI();
    }else{
     trackCustom('DrawCompleted',{funnel_name:funnelName,attempts:drawAttempts});
     value.textContent=String(target).padStart(3,'0');
     value.classList.add('is-hit');
     card?.classList.add('is-won');
     msg.classList.add('is-win');
     msg.textContent='Parabéns! Você ganhou o sorteio!';
     drawWon=true;
     start.textContent='Sorteio concluído';
     start.disabled=true;
     drawNext.hidden=false;
     updateDrawUI();
    }
   }
  }
  tick();
 });
 draw.querySelector('#draw-continue').addEventListener('click',()=>{if(active===3&&!drawNext.hidden)next();});
 const pay=by('pagamento').querySelector('form');
 const methods=[...pay.querySelectorAll('button[type="button"]')];
 const phoneLabel=pay.querySelector('label[for="phone"]');
 function selectMethod(chosen){methods.forEach(c=>{const selected=c===chosen;c.setAttribute('aria-pressed',String(selected));c.classList.toggle('border-primary',selected);c.classList.toggle('bg-primary/5',selected);c.classList.toggle('shadow-md',selected);c.classList.toggle('border-border',!selected);c.querySelector('span').classList.toggle('bg-primary',selected);c.querySelector('span').classList.toggle('border-primary',selected);c.querySelector('span').classList.toggle('border-border',!selected);});phoneLabel.textContent='Número de '+chosen.textContent.trim();}
 methods.forEach(b=>b.addEventListener('click',()=>{
  if(active!==4)return;
  const changed=b.getAttribute('aria-pressed')!=='true';
  selectMethod(b);
  if(changed)trackCustom('PaymentMethodSelected',{funnel_name:funnelName,payment_method:b.textContent.trim()});
 }));
 function resetPayment(){pay.reset();selectMethod(methods[0]);}
 selectMethod(methods[0]);
 pay.addEventListener('submit',e=>{
  e.preventDefault();
  if(active!==4||!pay.reportValidity())return;
  const phoneVal=pay.querySelector('#phone').value.replace(/\D/g,'');
  const holderVal=pay.querySelector('#holder').value.trim();
  if(phoneVal.length<9||!holderVal)return;
  const selectedMethod=methods.find(method=>method.getAttribute('aria-pressed')==='true');
  trackPixel('AddPaymentInfo',{content_name:'pagamento',content_category:funnelName,payment_method:selectedMethod?.textContent.trim()||'unknown'});
  next();
 });
 document.querySelectorAll('[data-restart]').forEach(b=>b.addEventListener('click',e=>{
  e.preventDefault();trackCustom('FunnelRestart',{funnel_name:funnelName,from_step:names[active]});reg.reset();lucky.reset();resetPayment();chosenNumber=null;drawAttempts=0;drawWon=false;drawNext.hidden=true;value.textContent='000';value.classList.remove('is-spinning','is-hit','is-miss');card?.classList.remove('is-drawing','is-won');if(progressBar)progressBar.style.width='0%';msg.classList.remove('is-win','is-miss');msg.textContent='Clique abaixo para iniciar o sorteio.';start.textContent='Iniciar sorteio';start.disabled=false;updateDrawUI();show(0,true);
 }));

 // Facebook-style comment like toggle
 document.querySelectorAll('[data-fb-like]').forEach(btn=>{
  btn.addEventListener('click',()=>{
   const liked=btn.classList.toggle('is-liked');
   btn.textContent=liked?'Gostaste':'Gostar';
  });
 });
})();
