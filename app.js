/* ===========================================================================
   famapp · Autoload Prototype — interaction & router
   =========================================================================== */

/* -------- shared demo state -------- */
const state = {
  amount: 500,
  threshold: 100,
  triggerType: 'threshold',     // 'threshold' | 'schedule'
  freqLabel: 'Every week',
  source: { key:'mom', name:'Mom', vpa:'mom@oksbi', initial:'M', color:'#e85d9e' },
  mandate: 'none',              // none | pending | active | paused | cancelled
};

/* which screens belong to the payer's device (changes the top device tag) */
const PAYER_SCREENS = new Set(['wa','upireq','upipin','upiok','predebit']);

/* captions shown under the phone per screen */
const CAPTIONS = {
  home:      "<b>Payee · Riya.</b> Autoload is surfaced as a nudge on Home, Add Money and the low-balance moment.",
  wallet:    "<b>Payee.</b> Autoload also lives permanently in the Wallet menu as its own entry.",
  addmoney:  "<b>Entry point.</b> A promo card appears right where users add money manually today.",
  addpay:    "<b>Highest-intent moment.</b> 31% of users hit insufficient balance mid-payment — perfect time to pitch Autoload.",
  intro:     "<b>Value prop.</b> One screen explains schedule vs threshold, safety, and the one-time ₹1 check.",
  source:    "<b>Step 1.</b> Source-agnostic: self, parent or friend. Any VPA. Riya picks Mom.",
  amount:    "<b>Step 2.</b> Amount (₹100–₹5,000, capped under the BUF fee) and the trigger — threshold or schedule — on one page. Tap 'Custom' for any amount.",
  review:    "<b>Step 3.</b> Final review + plain-English explainer of how the mandate works.",
  pending:   "<b>Request sent.</b> Waiting on the payer's one-time approval + ₹1 validation debit, with a pre-filled WhatsApp nudge.",
  wa:        "<b>Payer · Mom (not a famapp user).</b> She receives the request on WhatsApp.",
  upireq:    "<b>Payer.</b> The UPI Autopay mandate appears in her own UPI app (GPay/PhonePe/Paytm-style).",
  upipin:    "<b>Payer.</b> She approves once with her UPI PIN — Riya never sees it. (Tap any digits.)",
  upiok:     "<b>Payer.</b> Mandate active; the ₹1 verification debit ran. Tap Done to flip back to Riya.",
  active:    "<b>Payee.</b> Push arrives, autoload is live. This is the success state.",
  predebit:  "<b>Payer.</b> Mandatory NPCI 24-hour pre-debit notice before every real load.",
  loaded:    "<b>Payee.</b> Balance dropped, money auto-loaded. Post-transaction credit screen.",
  manage:    "<b>Manage hub.</b> One active mandate (V1): pause, cancel, view history. Editing = cancel + recreate.",
  history:   "<b>History.</b> Every top-up, the ₹1 check, and any failed loads with reasons.",
  paused:    "<b>Paused state.</b> No debits attempted, mandate stays valid. One tap to resume.",
};

/* -------- router -------- */
let current = 'home';
function go(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  const el = document.getElementById('screen-'+id);
  if(!el){ console.warn('no screen',id); return; }
  el.classList.add('active');
  el.scrollTop = 0;
  current = id;
  updateChrome(id);
  // sync nav highlight
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.toggle('active', n.dataset.go===id));
  // close any open sheet when leaving
  if(id!=='manage' && id!=='paused') closeCancel();
}

/* device tag + caption + status bar tint */
function updateChrome(id){
  const tag = document.getElementById('deviceTag');
  const ava = document.getElementById('dtAva');
  const name = document.getElementById('dtName');
  if(PAYER_SCREENS.has(id)){
    ava.textContent='M'; ava.style.background='#4c9aff'; ava.style.color='#fff';
    name.textContent="Payer · Mom's phone";
  } else {
    ava.textContent='R'; ava.style.background='var(--amber)'; ava.style.color='#121212';
    name.textContent="Payee · Riya's phone";
  }
  const cap = document.getElementById('caption');
  cap.innerHTML = CAPTIONS[id] || '';
}

/* -------- entry points -------- */
function startSetup(){ resetSetupChoices(); go('intro'); }
function autoloadEntry(){
  // wallet "Autoload" row: if already set up, go to manage; else intro
  if(state.mandate==='active') go('manage');
  else if(state.mandate==='paused') go('paused');
  else if(state.mandate==='pending') go('pending');
  else go('intro');
}

/* ====================== SETUP FLOW ====================== */

/* source */
function pickSource(elem, key, name, vpa, initial, color){
  document.querySelectorAll('#screen-source .opt').forEach(o=>o.classList.remove('sel'));
  elem.classList.add('sel');
  state.source = { key, name, vpa, initial, color };
  srcChosen = true;
  const sb=document.getElementById('srcBtn'); if(sb) sb.disabled=false;
}

/* ----- combined Amount + Trigger screen (no defaults; user must choose) -----
   These flags track what the user has ACTIVELY selected on the setup screen.
   state.* keeps sensible values for downstream/teleport, but the UI stays
   unselected until the corresponding flag is true. */
let srcChosen=false, amtChosen=false, trgChosen=false, thrChosen=false, freqChosen=false;
let amtStr='';   // digits typed into the keypad sheet

/* amount bottom sheet */
function openAmtSheet(){
  amtStr = amtChosen ? String(state.amount) : '';
  renderAmtSheet();
  document.getElementById('amtSheet').classList.add('open');
}
function closeAmtSheet(){ document.getElementById('amtSheet').classList.remove('open'); }
function renderAmtSheet(){
  const n=parseInt(amtStr||'0',10);
  document.getElementById('amtSheetVal').textContent = '₹'+(amtStr===''?'0':Number(amtStr).toLocaleString('en-IN'));
  const hint=document.getElementById('amtSheetHint');
  const done=document.getElementById('amtSheetDone');
  const ok = n>=100 && n<=5000;
  if(amtStr!=='' && n<100){ hint.textContent='Minimum is ₹100'; hint.style.color='var(--red)'; }
  else if(n>5000){ hint.textContent='Maximum is ₹5,000'; hint.style.color='var(--red)'; }
  else { hint.textContent='Between ₹100 and ₹5,000'; hint.style.color=''; }
  done.disabled = !ok;
}
function amtKey(k){
  if(k==='del'){ amtStr=amtStr.slice(0,-1); }
  else { if(amtStr.length>=4) return; amtStr=(amtStr==='0'?'':amtStr)+k; }
  renderAmtSheet();
}
function commitAmt(){
  const n=parseInt(amtStr||'0',10);
  if(!(n>=100 && n<=5000)) return;
  state.amount=n; amtChosen=true; closeAmtSheet(); syncSetupUI();
}
/* quick-pick chip */
function setAmt(v){ state.amount=v; amtChosen=true; syncSetupUI(); }

/* trigger type */
function pickTrigger(t){ state.triggerType=t; trgChosen=true; syncSetupUI(); }
function setThr(elem,v){ state.threshold=v; thrChosen=true; syncSetupUI(); }
function pickFreq(elem,label){ state.freqLabel=label; freqChosen=true; syncSetupUI(); }

/* single source of truth for the setup screen's visual + validity state */
function syncSetupUI(){
  // amount display
  const disp=document.getElementById('amtDisplay'); const aHint=document.getElementById('amtHint');
  if(disp){
    if(amtChosen){ disp.textContent='₹'+state.amount.toLocaleString('en-IN'); disp.style.color='var(--amber)';
      if(aHint) aHint.textContent='Tap to change amount'; }
    else { disp.textContent='₹0'; disp.style.color='var(--txt-3)';
      if(aHint) aHint.textContent='Tap an amount, or enter your own'; }
  }
  // amount chips
  document.querySelectorAll('#amtChips .chip').forEach(c=>{
    if(c.id==='amtCustom') return;
    c.classList.toggle('sel', amtChosen && c.textContent.replace(/[₹,]/g,'')===String(state.amount));
  });
  // trigger segmented + panels
  const segT=document.getElementById('seg-thr'), segS=document.getElementById('seg-sch');
  const ph=document.getElementById('trg-placeholder');
  const pT=document.getElementById('trg-threshold'), pS=document.getElementById('trg-schedule');
  if(segT){
    segT.classList.toggle('act', trgChosen && state.triggerType==='threshold');
    segS.classList.toggle('act', trgChosen && state.triggerType==='schedule');
    if(!trgChosen){ ph.style.display='block'; pT.style.display='none'; pS.style.display='none'; }
    else { ph.style.display='none';
      pT.style.display = state.triggerType==='threshold'?'block':'none';
      pS.style.display = state.triggerType==='schedule'?'block':'none';
    }
  }
  // threshold chips
  document.querySelectorAll('#trg-threshold .chip').forEach(c=>c.classList.toggle('sel', thrChosen && c.textContent.replace(/[₹,]/g,'')===String(state.threshold)));
  const tv=document.getElementById('thrVal'); if(tv) tv.textContent = thrChosen ? '₹'+state.threshold : '₹—';
  // freq options
  document.querySelectorAll('#trg-schedule .opt').forEach(o=>o.classList.toggle('sel', freqChosen && o.dataset.freq===(state.freqLabel==='Every week'?'weekly':'monthly')));
  // summary + continue enablement
  const complete = amtChosen && state.amount>=100 && state.amount<=5000 && trgChosen &&
    ((state.triggerType==='threshold' && thrChosen) || (state.triggerType==='schedule' && freqChosen));
  const sum=document.getElementById('planSummary');
  if(sum){
    if(!complete){ sum.innerHTML=''; }
    else {
      const amt='₹'+state.amount.toLocaleString('en-IN');
      sum.innerHTML = (state.triggerType==='threshold')
        ? `<b style="color:var(--txt)">${amt}</b> will be loaded whenever your balance drops below ₹${state.threshold}.`
        : `<b style="color:var(--txt)">${amt}</b> will be loaded ${state.freqLabel.toLowerCase()}.`;
    }
  }
  const btn=document.getElementById('amtBtn'); if(btn) btn.disabled=!complete;
}
/* reset all setup selections (new setup / reset) */
function resetSetupChoices(){
  srcChosen=false; amtChosen=false; trgChosen=false; thrChosen=false; freqChosen=false; amtStr='';
  document.querySelectorAll('#screen-source .opt').forEach(o=>o.classList.remove('sel'));
  const sb=document.getElementById('srcBtn'); if(sb) sb.disabled=true;
  closeAmtSheet();
  syncSetupUI();
}

/* trigger-as-text helper used across screens */
function triggerText(){
  if(state.triggerType==='threshold') return 'Balance drops below ₹'+state.threshold;
  return state.freqLabel;
}
function triggerTextLower(){
  if(state.triggerType==='threshold') return 'whenever it drops below ₹'+state.threshold;
  return state.freqLabel.toLowerCase();
}

/* hydrate dynamic fields whenever we land on screens that show state */
function hydrate(){
  const amt = '₹'+state.amount.toLocaleString('en-IN');
  const s = state.source;
  // keep the setup screen's visual state in sync with selections
  syncSetupUI();
  // review
  set('rvAmt',amt); set('rvTrigger',triggerText()); set('rvSource',s.name); set('rvVpa',s.vpa); set('rvWho',s.name);
  document.getElementById('rvSource').innerHTML = s.name+'<small>'+s.vpa+'</small>';
  // share
  set('shWho',s.name); set('shName',s.name); set('shVpa2',s.vpa);
  const sa=document.getElementById('shAva'); if(sa){ sa.textContent=s.initial; sa.style.background=s.color; }
  // pending
  set('pdWho',s.name); set('pdWho2',s.name);
  // active
  set('acWho',s.name); set('acAmt',amt); set('acSrc',s.name+' · '+s.vpa); set('acRule',triggerTextLower());
  // manage
  set('mgAmt',amt);
  const mr=document.getElementById('mgRule'); if(mr) mr.textContent = triggerText()+' · funded by '+s.name;
  const ma=document.getElementById('mgAva'); if(ma){ ma.textContent=s.initial; ma.style.background=s.color; }
  // paused
  set('pzAmt',amt);
  const pr=document.getElementById('pzRule'); if(pr) pr.textContent=triggerText()+' · funded by '+s.name;
  // loaded
  set('ldSrc',s.name); set('ldSrc2',s.name+' · '+s.vpa);
}
function set(id,val){ const e=document.getElementById(id); if(e) e.textContent=val; }

/* confirm setup -> request sent (share + waiting merged) */
function confirmSetup(){ state.mandate='pending'; hydrate(); go('pending'); }

/* 5-minute approval countdown on the "Request sent" screen */
let waitInterval=null;
function startWaitTimer(){
  stopWaitTimer();
  const badge=document.getElementById('waitBadge');
  if(badge){ badge.className='badge amber'; badge.innerHTML='⏳ Waiting for approval · <span id="waitTimer">5:00</span>'; }
  let secs=300;
  const render=()=>{ const el=document.getElementById('waitTimer'); if(el){ const m=Math.floor(secs/60), s=String(secs%60).padStart(2,'0'); el.textContent=m+':'+s; } };
  render();
  waitInterval=setInterval(()=>{
    secs--;
    if(secs<=0){ stopWaitTimer();
      if(badge){ badge.className='badge red'; badge.innerHTML='⌛ Request expired'; }
      return;
    }
    render();
  },1000);
}
function stopWaitTimer(){ if(waitInterval){ clearInterval(waitInterval); waitInterval=null; } }

/* ====================== PAYER SIDE ====================== */
let pinCount=0;
function pinKey(){
  if(pinCount>=6) return;
  pinCount++;
  paintPin();
  if(pinCount===6){ setTimeout(()=>{ go('upiok'); pinCount=0; paintPin(); }, 450); }
}
function pinDel(){ if(pinCount>0){ pinCount--; paintPin(); } }
function paintPin(){
  document.querySelectorAll('#pinDots .pd').forEach((d,i)=> d.classList.toggle('f', i<pinCount));
}
function declineMandate(){
  alert("Demo: Mom declined.\n\nIn the real flow Riya sees a REJECTED state with a 'Resend request' option.");
}

/* payer finished -> flip to payee with a push + active */
function payerApproved(){
  state.mandate='active';
  hydrate();
  showPush('🔁','famapp','Autoload is active!', "Mom approved your request. Your wallet will now top up automatically.", ()=>go('active'));
  go('active');
}

/* ====================== ACTIVE / MANAGE LIFECYCLE ====================== */
function pauseAutoload(){
  state.mandate='paused'; hydrate(); go('paused');
}
function unpauseAutoload(){
  state.mandate='active'; hydrate();
  showPush('🔁','famapp','Autoload resumed',"Your wallet will top up automatically again.",()=>go('manage'));
  go('manage');
}
function openCancel(){
  // ensure we're on a screen that hosts the sheet
  if(current!=='manage' && current!=='paused'){ go('manage'); }
  // sheet lives inside #screen-manage; if on paused, move to manage first
  if(current==='paused') go('manage');
  document.getElementById('cancelSheet').classList.add('open');
}
function closeCancel(){ const s=document.getElementById('cancelSheet'); if(s) s.classList.remove('open'); }
function cancelAutoload(){
  state.mandate='none'; closeCancel();
  showPush('🔁','famapp','Autoload cancelled',"Your autoload has ended. Mom has been notified.",()=>go('wallet'));
  go('wallet');
}

/* a real load fires (from pre-debit demo) */
function triggerLoad(){
  showPush('🔁','famapp','Wallet auto-loaded · +₹'+state.amount.toLocaleString('en-IN'), "Your balance was low, so Autoload topped you up from "+state.source.name+".", ()=>go('loaded'));
  go('loaded');
}

/* ====================== PUSH NOTIFICATION ====================== */
let pushTimer=null;
function showPush(icon, app, title, body, onTap){
  const slot=document.getElementById('pushSlot');
  slot.innerHTML = '';
  const el=document.createElement('div');
  el.className='push';
  el.innerHTML = `<div class="pu-ic">${icon}</div><div style="flex:1"><div class="pu-app">${app}</div><div class="pu-t">${title}</div><div class="pu-b">${body}</div></div><div class="pu-time">now</div>`;
  el.onclick=()=>{ slot.innerHTML=''; if(onTap) onTap(); };
  slot.appendChild(el);
  clearTimeout(pushTimer);
  pushTimer=setTimeout(()=>{ if(slot.firstChild) slot.firstChild.style.opacity='0'; setTimeout(()=>slot.innerHTML='',300); }, 4200);
}

/* ====================== NAV PANEL WIRING ====================== */
const NAV_MAP = { home:'home', addpay:'addpay', intro:'intro', source:'source', amount:'amount',
  review:'review', pending:'pending', wa:'wa', upireq:'upireq',
  upipin:'upipin', upiok:'upiok', active:'active', predebit:'predebit', loaded:'loaded',
  manage:'manage', history:'history', paused:'paused' };

document.querySelectorAll('.nav-item').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const id = NAV_MAP[btn.dataset.go] || btn.dataset.go;
    // teleporting to certain screens implies a mandate state so they render sensibly
    if(['active','predebit','loaded','manage','history'].includes(id)) state.mandate='active';
    if(id==='paused') state.mandate='paused';
    if(id==='pending') state.mandate='pending';
    hydrate();
    go(id);
  });
});

/* ====================== RESET ====================== */
function resetDemo(){
  state.amount=500; state.threshold=100; state.triggerType='threshold'; state.freqLabel='Every week';
  state.source={ key:'mom', name:'Mom', vpa:'mom@oksbi', initial:'M', color:'#e85d9e' };
  state.mandate='none';
  pinCount=0; paintPin();
  resetSetupChoices();   // clears all selections + disables Continue buttons
  hydrate();
  go('home');
}

/* re-hydrate on every navigation so screens always reflect latest choices */
const _go = go;
go = function(id){ hydrate(); _go(id); if(id==='pending') startWaitTimer(); else stopWaitTimer(); };

/* ====================== INIT ====================== */
resetSetupChoices();
hydrate();
// optional deep-link: index.html#screenId (handy for demo / screenshots)
function startScreen(){
  const h = (location.hash||'').replace('#','');
  const valid = document.getElementById('screen-'+h);
  if(valid){
    if(['active','predebit','loaded','manage','history'].includes(h)) state.mandate='active';
    if(h==='paused') state.mandate='paused';
    if(h==='pending') state.mandate='pending';
    go(h);
  } else { go('home'); }
}
window.addEventListener('hashchange', startScreen);
startScreen();
