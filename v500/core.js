(function(){
'use strict';

const modules={};
const listeners={};

const CURRENT_ROUTE_KEY='terracontrol_current_route_v1';
const ROUTE_STACK_KEY='terracontrol_route_stack_v1';
const BROWSER_ROUTE_MARKER='terracontrol-route-v1';

let currentRoute=null;
let pendingRoute=null;
let isGoingBack=false;
let browserDepth=0;
let modalResolve=null;
let modalPreviousFocus=null;
let modalKeyHandler=null;

function $(id){
 return document.getElementById(id);
}

function esc(s){
 return String(s??'').replace(
  /[&<>"']/g,
  function(c){
   return {
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
   }[c];
  }
 );
}

function uid(){
 return 'tc-'+
  Date.now().toString(36)+'-'+
  Math.random().toString(36).slice(2,8);
}

function today(){
 return new Date().toISOString().slice(0,10);
}

function money(n){
 return Number(n||0).toLocaleString(
  'de-DE',
  {
   minimumFractionDigits:2,
   maximumFractionDigits:2
  }
 )+' €';
}

function on(type,fn){
 (listeners[type]=listeners[type]||[]).push(fn);
}

function emit(type,payload){
 (listeners[type]||[]).forEach(function(fn){
  try{
   fn(payload);
  }catch(e){
   console.error(e);
  }
 });
}

function safeArgs(args){
 try{
  return JSON.parse(
   JSON.stringify(args||{})
  );
 }catch(e){
  return {};
 }
}

function normalizeRoute(record){
 if(!record||typeof record!=='object'){
  return null;
 }

 const name=String(record.name||'').trim();

 if(!name){
  return null;
 }

 return {
  name:name,
  args:safeArgs(record.args)
 };
}

function sameRoute(a,b){
 if(!a||!b){
  return false;
 }

 if(a.name!==b.name){
  return false;
 }

 try{
  return JSON.stringify(a.args||{})===
   JSON.stringify(b.args||{});
 }catch(e){
  return false;
 }
}

function loadStoredRoute(){
 try{
  return normalizeRoute(
   JSON.parse(
    sessionStorage.getItem(CURRENT_ROUTE_KEY)||'null'
   )
  );
 }catch(e){
  return null;
 }
}

function saveStoredRoute(record){
 const normalized=normalizeRoute(record);

 if(!normalized){
  return;
 }

 try{
  sessionStorage.setItem(
   CURRENT_ROUTE_KEY,
   JSON.stringify(normalized)
  );
 }catch(e){}
}

function loadStack(){
 try{
  const parsed=JSON.parse(
   sessionStorage.getItem(ROUTE_STACK_KEY)||'[]'
  );

  if(!Array.isArray(parsed)){
   return [];
  }

  return parsed
   .map(normalizeRoute)
   .filter(Boolean);
 }catch(e){
  return [];
 }
}

function saveStack(stack){
 try{
  sessionStorage.setItem(
   ROUTE_STACK_KEY,
   JSON.stringify(stack||[])
  );
 }catch(e){}
}

function pushHistory(record){
 const normalized=normalizeRoute(record);

 if(!normalized){
  return;
 }

 const stack=loadStack();
 const last=stack[stack.length-1];

 if(last&&sameRoute(last,normalized)){
  return;
 }

 stack.push(normalized);

 /*
  * Verhindert unbegrenzt wachsenden Verlauf.
  */
 if(stack.length>60){
  stack.splice(0,stack.length-60);
 }

 saveStack(stack);
}

function popHistory(){
 const stack=loadStack();

 while(stack.length){
  const record=normalizeRoute(stack.pop());

  saveStack(stack);

  if(record){
   return record;
  }
 }

 saveStack([]);
 return null;
}

function clearHistory(){
 saveStack([]);
}

function browserHistory(){
 return window&&window.history&&
  typeof window.history.pushState==='function'&&
  typeof window.history.replaceState==='function'
   ?window.history
   :null;
}

function browserRouteState(state){
 if(
  !state||
  state.terraControl!==BROWSER_ROUTE_MARKER||
  !state.route
 ){
  return null;
 }

 return {
  route:normalizeRoute(state.route),
  depth:
   Number.isInteger(state.depth)&&state.depth>=0
    ?state.depth
    :0
 };
}

function makeBrowserState(record,depth){
 return {
  terraControl:BROWSER_ROUTE_MARKER,
  route:normalizeRoute(record),
  depth:Math.max(0,Number(depth)||0)
 };
}

function replaceBrowserRoute(record,depth){
 const history=browserHistory();

 if(!history){
  return false;
 }

 browserDepth=Math.max(0,Number(depth)||0);

 try{
  history.replaceState(
   makeBrowserState(record,browserDepth),
   ''
  );
  return true;
 }catch(e){
  console.warn(
   '[TerraControl] Browser-Verlauf konnte nicht ersetzt werden.',
   e
  );
  return false;
 }
}

function pushBrowserRoute(record){
 const history=browserHistory();

 if(!history){
  return false;
 }

 const nextDepth=browserDepth+1;

 try{
  history.pushState(
   makeBrowserState(record,nextDepth),
   ''
  );
  browserDepth=nextDepth;
  return true;
 }catch(e){
  console.warn(
   '[TerraControl] Browser-Verlauf konnte nicht erweitert werden.',
   e
  );
  return false;
 }
}

function syncBrowserRoute(record,previous,options){
 const opts=options||{};

 if(opts.fromBrowserHistory){
  return;
 }

 const history=browserHistory();

 if(!history){
  return;
 }

 const activeState=browserRouteState(history.state);

 if(!activeState){
  replaceBrowserRoute(record,0);
  return;
 }

 browserDepth=activeState.depth;

 if(
  previous&&
  !sameRoute(previous,record)&&
  !opts.replace&&
  !opts.noHistory&&
  !isGoingBack
 ){
  pushBrowserRoute(record);
  return;
 }

 replaceBrowserRoute(record,browserDepth);
}

function routeLabel(name){
 const labels={
  dashboard:'Startseite',
  smartDashboard:'Aufgaben',
  more:'Mehr',
  breeding:'Verpaarungsplanung',
  feederPrices:'Futterpreisvergleich',
  feederPriceResults:'Vergleichsergebnisse',
  animals:'Bestand',
  offspring:'Nachzuchten',
  profile:'Tierprofil',
  specialConditions:'Besonderheiten',
  food:'Futterbestand',
  foodDemand:'Futterbedarf',
  qr:'QR / Tierpass',
  backup:'Backup',
  support:'Support',
  announcements:'Mitteilungen',
  assistant:'Schnelleingabe',
  bulkFeed:'Sammelfütterung',
  chat:'TerraControl KI',
  settings:'Einstellungen',
  account:'Konto',
  analytics:'Analytics',
  releaseTest:'Release-Test'
 };

 return labels[name]||'Zurück';
}

function shouldShowBack(name,args){
 if(name==='animals')return !!(args.group||args.status||args.create||args.hkn||args.edit!==undefined||args.editId);
 return !['dashboard','smartDashboard','more','profile'].includes(name);
}

const iconPaths={
 home:'m3 10 9-7 9 7v10H3z M9 20v-6h6v6',
 tasks:'M8 5H5v16h14V5h-3 M8 3h8v4H8z M8 13l3 3 5-6',
 stock:'m3 7 9-4 9 4-9 4z M3 12l9 4 9-4 M3 17l9 4 9-4',
 food:'M5 10h14l3 8c0 3-20 3-20 0z M8 10l1-4m3 4V4m3 6-1-4',
 more:'M5 12h.01M12 12h.01M19 12h.01',
 qr:'M3 3h6v6H3z M15 3h6v6h-6z M3 15h6v6H3z M15 15h3v3h3v3m-6 0v-3m6-6v2',
 search:'M16 16l5 5 M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0',
 arrow:'m9 6 6 6-6 6',
 breeding:'M12 14a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm10-4a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM7 19v3m-2-1h4m9-14 3-4m-3 0h3v3',
 egg:'M12 3C8.5 3 5 9.5 5 14a7 7 0 1 0 14 0c0-4.5-3.5-11-7-11Z',
 document:'M5 3h9l5 5v13H5z M14 3v6h5 M8 13h8m-8 4h6',
 account:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0z',
 backup:'M20 6c0 2-4 3-8 3s-8-1-8-3 4-3 8-3 8 1 8 3ZM4 6v12c0 2 4 3 8 3s8-1 8-3V6M4 12c0 2 4 3 8 3s8-1 8-3',
 settings:'M9 3h6l1 3 3 1 2 4-2 2v3l-4 3-3-1-3 1-4-3v-3l-2-2 2-4 3-1z M15 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9.5 8a2.5 2.5 0 1 1 4.6 1.4c-.5.8-2.1 1.3-2.1 3.1m0 4h.01',
 bell:'M5 17h14c-2-2-2-5-2-8A5 5 0 0 0 7 9c0 3 0 6-2 8Zm5 3a2 2 0 0 0 4 0',
 chat:'M3 4h18v13H9l-6 4z M7 9h10m-10 4h7'
};

function icon(name){
 return `<svg class="tc2NavIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="${name==='more'?3:1.75}" stroke-linecap="round" stroke-linejoin="round"
  aria-hidden="true" focusable="false"><path d="${iconPaths[name]}"/></svg>`;
}

function appTop(){
 return `<header class="tc2BrandHeader">
  <svg class="tc2BrandGecko" viewBox="0 0 72 35" aria-hidden="true" focusable="false">
   <path fill="currentColor" d="M66 4c4 0 6 3 3 6l-9 4c-4 1-6 2-9 5-6 5-15 6-25 5C14 23 7 27 3 34c-2-10 9-16 20-16 10 0 14-7 24-9l7-1c4-3 8-5 12-4Z"/>
   <path d="m31 21-4 7 6 2m4-13-4-6-5 1m16 9 2 6 7 1m-6-14 6 2 4 6"
    fill="none" stroke="currentColor" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>
   <circle cx="64" cy="7" r="1" fill="#15230d"/>
  </svg>
  <span>TerraControl</span>
 </header>`;
}

function backBar(name,args){
 if(!shouldShowBack(name,args)){
  return '';
 }

 return `
  <nav class="tc2GlobalBackBar">
   <button
    type="button"
    class="tc2GlobalBackButton"
    onclick="NGT500.back()"
    aria-label="Zur vorherigen Seite"
   >
    <span>‹</span>
    <b>Zurück</b>
   </button>

   <small>${esc(routeLabel(name))}</small>
  </nav>
 `;
}

function primaryNavigation(name){
 const entries=[
  {route:'dashboard',icon:'home',label:'Start'},
  {route:'smartDashboard',icon:'tasks',label:'Aufgaben'},
  {route:'animals',icon:'stock',label:'Bestand',related:['profile','qr','specialConditions']},
  {route:'food',icon:'food',label:'Futter',related:['foodDemand','feederPrices','feederPriceResults']},
  {route:'more',icon:'more',label:'Mehr',related:['offspring','breeding','announcements',
   'settings','account','backup','support','chat','analytics','releaseTest']}
 ];

 return `<nav class="tc2SDnav tc2GlobalBottomNav" aria-label="Hauptnavigation">
  ${entries.map(function(entry){
   const active=name===entry.route||entry.related?.includes(name);
   return `<button type="button" class="${active?'on':''}"
    ${active?`aria-current="${name===entry.route?'page':'true'}"`:''}
    onclick="NGT500.route('${entry.route}')">
    ${icon(entry.icon)}<span>${entry.label}</span>
   </button>`;
  }).join('')}
 </nav>`;
}

function rememberProfileOrigin(previous){
 if(!previous||!['animals','offspring','smartDashboard'].includes(previous.name)){
  return null;
 }

 const capture=modules[previous.name]?.captureProfileOrigin;
 const viewState=capture?capture():{};
 if(viewState===null)return null;

 const origin={
  ...previous,
  args:{...previous.args,...viewState,scrollTop:window.scrollY}
 };
 saveStoredRoute(origin);
 syncBrowserRoute(origin,previous,{replace:true});
 return origin;
}

function renderRoute(record,options){
 const normalized=normalizeRoute(record);

 if(!normalized){
  return false;
 }

 const opts=options||{};
 const mod=modules[normalized.name];

 if(!mod||typeof mod.render!=='function'){
  pendingRoute={
   record:normalized,
   options:opts
  };

  emit(
   'route-missing',
   {
    name:normalized.name,
    args:normalized.args,
    options:opts
   }
  );

  return false;
 }

 let previous=currentRoute
  ?normalizeRoute(currentRoute)
  :null;

 if(normalized.name==='profile'&&!opts.fromBrowserHistory&&!opts.replace&&!opts.noHistory){
  const origin=rememberProfileOrigin(previous);
  if(origin){
   previous=origin;
   normalized.args.returnTo=origin;
  }
 }

 if(
  previous&&
  !sameRoute(previous,normalized)&&
  !opts.replace&&
  !opts.noHistory&&
  !isGoingBack
 ){
  pushHistory(previous);
 }

 currentRoute=normalized;
 pendingRoute=null;

 saveStoredRoute(normalized);
 syncBrowserRoute(normalized,previous,opts);

 document
  .querySelectorAll('.drawer button')
  .forEach(function(button){
   button.classList.remove('ok');
  });

 const app=$('app');

 if(!app){
  return false;
 }

 let html='';

 try{
  html=mod.render(normalized.args||{})||'';
 }catch(e){
  console.error(
   'Route konnte nicht gerendert werden:',
   normalized.name,
   e
  );

  html=`
   <section class="tc2RouteError">
    <h2>Ansicht konnte nicht geladen werden</h2>
    <p>${esc(e&&e.message?e.message:String(e))}</p>
    <button onclick="NGT500.route('dashboard')">
     Zur Startseite
    </button>
   </section>
  `;
 }

 app.innerHTML=
  appTop()+
  backBar(normalized.name,normalized.args)+
  html+
  primaryNavigation(normalized.name);

 if(typeof mod.afterRender==='function'){
  try{
   mod.afterRender(normalized.args||{});
  }catch(e){
   console.error(
    'afterRender fehlgeschlagen:',
    normalized.name,
    e
   );
  }
 }

 closeMenu();

 emit(
  'route',
  {
   name:normalized.name,
   args:normalized.args
  }
 );

 window.scrollTo({
  top:Number.isFinite(normalized.args.scrollTop)?Math.max(0,normalized.args.scrollTop):0,
  left:0,
  behavior:'instant'
 });

 return true;
}

function register(name,mod){
 modules[name]=mod;

 if(
  pendingRoute&&
  pendingRoute.record&&
  pendingRoute.record.name===name
 ){
  const waiting=pendingRoute;

  pendingRoute=null;

  setTimeout(function(){
   renderRoute(
    waiting.record,
    Object.assign(
     {},
     waiting.options||{},
     {
      replace:true,
      noHistory:true
     }
    )
   );
  },0);
 }
}

function route(name,args,options){
 return renderRoute(
  {
   name:name,
   args:args||{}
  },
  options||{}
 );
}

function back(){
 const history=browserHistory();
 const activeState=history
  ?browserRouteState(history.state)
  :null;

 if(
  history&&
  activeState&&
  activeState.depth>0&&
  typeof history.back==='function'
 ){
  history.back();
  return;
 }

 const previous=popHistory();

 if(!previous){
  route(
   'dashboard',
   {},
   {
    replace:true,
    noHistory:true
   }
  );
  return;
 }

 isGoingBack=true;

 const rendered=renderRoute(
  previous,
  {
   replace:true,
   noHistory:true
  }
 );

 isGoingBack=false;

 if(!rendered){
  /*
   * Bei dynamisch geladenen Modulen wird die Route
   * nach dem Laden durch register() fortgesetzt.
   */
  pendingRoute={
   record:previous,
   options:{
    replace:true,
    noHistory:true
   }
  };
 }
}

function backTo(record){
 const stack=loadStack();
 if(sameRoute(stack[stack.length-1],record)){
  back();
  return;
 }

 route(record.name,record.args,{replace:true,noHistory:true});
}

function restoreRoute(){
 const stored=loadStoredRoute();

 if(!stored){
  return false;
 }

 const history=browserHistory();
 const activeState=history
  ?browserRouteState(history.state)
  :null;

 if(activeState&&sameRoute(activeState.route,stored)){
  browserDepth=activeState.depth;
  renderRoute(
   stored,
   {
    replace:true,
    noHistory:true,
    fromBrowserHistory:true
   }
  );
  return true;
 }

 /*
 * Wird die App auf einer Unterseite neu geöffnet,
 * bleibt die Startseite als erstes Zurück-Ziel erhalten.
  */
 if(stored.name!=='dashboard'){
  const dashboard={
   name:'dashboard',
   args:{}
  };

  clearHistory();
  currentRoute=dashboard;
  replaceBrowserRoute(dashboard,0);
  pushHistory(dashboard);
  pushBrowserRoute(stored);

  renderRoute(
   stored,
   {
    replace:true,
    noHistory:true,
    fromBrowserHistory:true
   }
  );
  return true;
 }

 /*
  * Beim Neuladen darf die wiederhergestellte Route
  * nicht erneut in den Verlauf geschrieben werden.
  */
 renderRoute(
  stored,
  {
   replace:true,
   noHistory:true
  }
 );

 return true;
}

function resetNavigation(){
 currentRoute=null;
 pendingRoute=null;
 browserDepth=0;

 try{
  sessionStorage.removeItem(CURRENT_ROUTE_KEY);
  sessionStorage.removeItem(ROUTE_STACK_KEY);
 }catch(e){}
}

function onBrowserBack(event){
 const targetState=browserRouteState(
  event&&event.state
 );

 if(!targetState){
  return;
 }

 const previousDepth=browserDepth;

 if(targetState.depth<previousDepth){
  for(
   let depth=targetState.depth;
   depth<previousDepth;
   depth+=1
  ){
   popHistory();
  }
 }else if(
  targetState.depth>previousDepth&&
  currentRoute
 ){
  pushHistory(currentRoute);
 }

 browserDepth=targetState.depth;
 isGoingBack=true;

 try{
  renderRoute(
   targetState.route,
   {
    replace:true,
    noHistory:true,
    fromBrowserHistory:true
   }
  );
 }finally{
  isGoingBack=false;
 }
}

function current(){
 return currentRoute
  ?normalizeRoute(currentRoute)
  :null;
}

function modal(html,options){
 options=options||{};

 const root=$('modalRoot');

 if(!root){
  return;
 }

 if(root.innerHTML){
  closeModal(false);
 }

 modalPreviousFocus=document.activeElement;
 modalResolve=
  typeof options.resolve==='function'
   ?options.resolve
   :null;

 root.innerHTML=
  '<div class="modal tc2ModalBackdrop">'+
   '<section '+
    'class="modalBox tc2ModalBox '+
     esc(options.className||'')+'" '+
    'role="dialog" '+
    'aria-modal="true" '+
    'aria-label="'+esc(options.label||'Dialog')+'" '+
    'tabindex="-1"'+
   '>'+
    (
     options.showClose===false
      ?''
      :'<button '+
        'class="tc2ModalClose" '+
        'type="button" '+
        'aria-label="Dialog schließen" '+
        'onclick="NGT500.closeModal(false)"'+
       '>×</button>'
    )+
    html+
   '</section>'+
  '</div>';

 document.body.classList.add('tc2ModalOpen');

 const backdrop=root.querySelector('.tc2ModalBackdrop');
 const dialog=root.querySelector('.tc2ModalBox');

 if(backdrop&&options.dismissible!==false){
  backdrop.addEventListener(
   'click',
   function(event){
    if(event.target===backdrop){
     closeModal(false);
    }
   }
  );
 }

 modalKeyHandler=function(event){
  if(event.key==='Escape'&&options.dismissible!==false){
   event.preventDefault();
   closeModal(false);
  }

  if(event.key==='Tab'&&dialog){
   const focusable=Array.from(
    dialog.querySelectorAll(
     'button:not([disabled]),'+
     'input:not([disabled]),'+
     'select:not([disabled]),'+
     'textarea:not([disabled]),'+
     'a[href],'+
     '[tabindex]:not([tabindex="-1"])'
    )
   ).filter(function(element){
    return element.offsetParent!==null;
   });

   if(!focusable.length){
    event.preventDefault();
    dialog.focus();
    return;
   }

   const first=focusable[0];
   const last=focusable[focusable.length-1];

   if(event.shiftKey&&document.activeElement===first){
    event.preventDefault();
    last.focus();
   }else if(!event.shiftKey&&document.activeElement===last){
    event.preventDefault();
    first.focus();
   }
  }
 };

 document.addEventListener('keydown',modalKeyHandler);

 requestAnimationFrame(function(){
  const initial=root.querySelector(
   '.tc2ModalInitial,'+
   'button:not([disabled]),'+
   'input:not([disabled]),'+
   'select:not([disabled]),'+
   'textarea:not([disabled]),'+
   'a[href]'
  );

  (initial||dialog)?.focus();
 });
}

function closeModal(result){
 const root=$('modalRoot');

 if(root){
  root.innerHTML='';
 }

 document.body.classList.remove('tc2ModalOpen');

 if(modalKeyHandler){
  document.removeEventListener('keydown',modalKeyHandler);
  modalKeyHandler=null;
 }

 const resolve=modalResolve;
 modalResolve=null;

 if(resolve){
  resolve(result===true);
 }

 const previous=modalPreviousFocus;
 modalPreviousFocus=null;

 if(previous&&typeof previous.focus==='function'){
  requestAnimationFrame(function(){
   if(document.contains(previous)){
    previous.focus();
   }
  });
 }
}

function confirmAction(message,options){
 options=options||{};

 return new Promise(function(resolve){
  modal(
   '<div class="tc2Dialog '+esc(options.type||'warn')+'">'+
    '<div class="tc2DialogIcon" aria-hidden="true">'+
     esc(options.icon||'!')+
    '</div>'+
    '<div class="tc2DialogCopy">'+
     '<h2>'+esc(options.title||'Bitte bestätigen')+'</h2>'+
     '<p>'+esc(message).replace(/\n/g,'<br>')+'</p>'+
    '</div>'+
    '<div class="tc2DialogActions">'+
     '<button '+
      'class="tc2DialogCancel tc2ModalInitial" '+
      'type="button" '+
      'onclick="NGT500.closeModal(false)"'+
     '>'+esc(options.cancelText||'Abbrechen')+'</button>'+
     '<button '+
      'class="tc2DialogConfirm '+
       (options.danger?'danger':'')+'" '+
      'type="button" '+
      'onclick="NGT500.closeModal(true)"'+
     '>'+esc(options.confirmText||'Bestätigen')+'</button>'+
    '</div>'+
   '</div>',
   {
    label:options.title||'Bitte bestätigen',
    showClose:false,
    dismissible:true,
    className:'tc2ConfirmDialog',
    resolve:resolve
   }
  );
 });
}

function notice(message,options){
 options=options||{};

 return new Promise(function(resolve){
  modal(
   '<div class="tc2Dialog '+esc(options.type||'ok')+'">'+
    '<div class="tc2DialogIcon" aria-hidden="true">'+
     esc(options.icon||(options.type==='danger'?'!':'✓'))+
    '</div>'+
    '<div class="tc2DialogCopy">'+
     '<h2>'+esc(options.title||'TerraControl')+'</h2>'+
     '<p>'+esc(message).replace(/\n/g,'<br>')+'</p>'+
    '</div>'+
    '<div class="tc2DialogActions single">'+
     '<button '+
      'class="tc2DialogConfirm tc2ModalInitial" '+
      'type="button" '+
      'onclick="NGT500.closeModal(true)"'+
     '>'+esc(options.confirmText||'OK')+'</button>'+
    '</div>'+
   '</div>',
   {
    label:options.title||'TerraControl',
    showClose:false,
    dismissible:false,
    className:'tc2NoticeDialog',
    resolve:resolve
   }
  );
 });
}

function openMenu(){
 route('more');
}

function closeMenu(){
 $('drawer')?.classList.remove('open');
 $('overlay')?.classList.remove('show');
}

function toast(msg,type){
 type=type||'ok';

 let root=document.getElementById('toastRoot');

 if(!root){
  root=document.createElement('div');
  root.id='toastRoot';
  root.className='tc2ToastRoot';
  root.setAttribute('aria-live','polite');
  root.setAttribute('aria-atomic','true');

  document.body.appendChild(root);
 }

 const el=document.createElement('div');

 el.className='tcToast '+type;
 el.setAttribute(
  'role',
  type==='danger'?'alert':'status'
 );

 el.textContent=msg;
 root.appendChild(el);

 requestAnimationFrame(function(){
  el.classList.add('show');
 });

 setTimeout(function(){
  el.classList.remove('show');

  setTimeout(function(){
   el.remove();
  },260);
 },3200);
}

window.NGT500={
 modules:modules,
 register:register,
 route:route,
 back:back,
 backTo:backTo,
 restoreRoute:restoreRoute,
 resetNavigation:resetNavigation,
 clearHistory:clearHistory,
 current:current,
 on:on,
 emit:emit,
 $:$,
 esc:esc,
 uid:uid,
 today:today,
 money:money,
 modal:modal,
 closeModal:closeModal,
 confirmAction:confirmAction,
 notice:notice,
 icon:icon,
 openMenu:openMenu,
 closeMenu:closeMenu,
 toast:toast
};

if(window&&typeof window.addEventListener==='function'){
 window.addEventListener('popstate',onBrowserBack);
}

})();
