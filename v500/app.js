(function(){
'use strict';

const V='1.0.4-rc.11';
const MODULE_REVISION='household-1';

function loadScriptOnce(moduleName,path,routeName,args,options){
 if(NGT500.modules[moduleName]){
  NGT500.route(routeName,args||{},options||{});
  return;
 }
 const existing=document.querySelector('script[data-tc-module="'+moduleName+'"]');
 if(existing){
  existing.addEventListener('load',function(){NGT500.route(routeName,args||{},options||{});},{once:true});
  return;
 }
 const s=document.createElement('script');
 s.src=path+'?v='+V+'&r='+MODULE_REVISION;
 s.dataset.tcModule=moduleName;
 s.onload=function(){NGT500.route(routeName,args||{},options||{});};
 s.onerror=function(){
  console.error('Modul konnte nicht geladen werden:',moduleName,path);
  if(NGT500.toast){NGT500.toast('Ansicht konnte nicht geladen werden.','danger');}
 };
 document.head.appendChild(s);
}

function loadAnalytics(args,options){loadScriptOnce('analytics','./v500/modules/analytics.js','analytics',args,options);}
function loadSettings(args,options){loadScriptOnce('settings','./v500/modules/settings.js','settings',args,options);}
function loadReleaseTest(args,options){loadScriptOnce('releaseTest','./v500/modules/release-test.js','releaseTest',args,options);}
function loadAccount(args,options){loadScriptOnce('account','./v500/modules/account.js','account',args,options);}

function openMissingRoute(event){
 if(!event||!event.name)return;
 const options=Object.assign({},event.options||{});
 switch(event.name){
  case 'analytics':loadAnalytics(event.args,options);break;
  case 'settings':loadSettings(event.args,options);break;
  case 'releaseTest':loadReleaseTest(event.args,options);break;
  case 'account':loadAccount(event.args,options);break;
  default:NGT500.route('dashboard',{},options);
 }
}

function moreSection(title,items){
 return `<section class="tc2MoreSection">
  <h2>${title}</h2>
  ${items.map(function([label,icon,route,href]){
   const content=`${NGT500.icon(icon)}<span>${label}</span>${NGT500.icon('arrow')}`;
   return href
    ?`<a href="${href}">${content}</a>`
    :`<button type="button" onclick="NGT500.route('${route}')">${content}</button>`;
  }).join('')}
 </section>`;
}

function moreView(){
 return `<section class="tc2MorePage">
  <h1>Mehr</h1>
  ${moreSection('Zucht und Dokumente',[
   ['Verpaarungsplanung','breeding','breeding'],
   ['Nachzuchten','egg','offspring'],
   ['Abgabenachweise','document',null,'./abgabe.html']
  ])}
  ${moreSection('Verwaltung',[
   ['Konto und Synchronisation','account','account'],
   ['Backup','backup','backup'],
   ['Einstellungen','settings','settings']
  ])}
  ${moreSection('Hilfe',[
   ['Support','help','support'],
   ['Mitteilungen','bell','announcements'],
   ['TerraControl KI','chat','chat']
  ])}
 </section>`;
}

function init(){
 NGT500.register('more',{render:moreView});
 NGT500.on('route-missing',openMissingRoute);
 const restored=NGT500.restoreRoute();
 if(!restored){NGT500.route('dashboard',{}, {replace:true,noHistory:true});}
}

window.NGTApp={
 loadAnalytics:loadAnalytics,
 loadSettings:loadSettings,
 loadReleaseTest:loadReleaseTest,
 loadAccount:loadAccount
};

document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
