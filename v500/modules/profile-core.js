(function(){
'use strict';

const P=window.NGTProfileInternal=
 window.NGTProfileInternal||{};

P.state={tab:'overview',ctx:{animalId:'',t:'',i:null},viewerIndex:-1,viewerKeyHandler:null,viewerPreviousFocus:null};
P.esc=function(value){return NGT500.esc(value||'');};
P.currentRow=function(){return NGTStore.resolveAnimal(P.state.ctx);};
P.current=function(){const row=P.currentRow();return row?row.a:null;};
P.ensure=function(animal){return AnimalEngine.ensureHistories(animal);};
P.latest=function(list){return AnimalEngine.latest(list);};
P.daysSince=function(date){return AnimalEngine.daysSinceOr(date,9999);};
P.age=function(birth){return AnimalEngine.getAgeYearsText({birth:birth});};
P.s=function(value,length){return String(value==null?'':value).replace(/[\n\r|]/g,' ').slice(0,length||80);};
P.opt=function(list,currentValue){return (list||[]).map(function(value){const selected=String(currentValue||'')===String(value);return '<option value="'+P.esc(value)+'" '+(selected?'selected':'')+'>'+P.esc(value)+'</option>';}).join('');};
P.jsArg=function(value){return String(value||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'");};
P.text=function(value){return String(value==null?'':value).trim();};
P.sexCode=function(value){value=String(value||'').toLowerCase();if(value.includes('weib'))return '0.1';if(value.includes('männ')||value.includes('maenn'))return '1.0';return '0.0';};
P.scientificName=function(animal){return AnimalEngine.getScientificName(animal)||'-';};
P.action=function(icon,label,onclick,className=''){
 return `<button type="button" class="tc2ProfileAction ${className}" onclick="${onclick}">
  <span class="tc2ProfileActionIcon" aria-hidden="true">${icon}</span>
  <span class="tc2ProfileActionText">${P.esc(label)}</span>
  ${NGT500.icon('arrow')}
 </button>`;
};

P.managementActions=function(animal){
 const animalId=NGTStore.animalId(animal);
 const target=P.esc(JSON.stringify({animalId}));
 const idArg=P.esc(JSON.stringify(animalId));
 const restoreLabel=AnimalEngine.isOffspringAnimal(animal)
  ?'Zurück zu den Nachzuchten'
  :'Zurück in den Bestand';
 const restore=AnimalEngine.isActiveAnimal(animal)
  ?''
  :P.action('↩',restoreLabel,`NGTAnimals.restoreById(${idArg})`,'tc2ProfileRestore');

 return restore+P.action('⚑','Besonderheiten',`NGT500.route('specialConditions',${target})`)+
  `<button type="button" class="tc2ProfileDelete danger" onclick="NGTAnimals.removeById(${idArg})">Tier löschen</button>`;
};

P.returnRoute=function(animal,context){
 const origin=context.returnTo;
 if(origin&&['animals','offspring','smartDashboard'].includes(origin.name)){
  return origin;
 }
 if(animal&&!AnimalEngine.isActiveAnimal(animal)){
  return {name:'animals',args:{view:'archive',status:AnimalEngine.canonicalStatus(animal.status)}};
 }
 if(animal&&AnimalEngine.isOffspringAnimal(animal)){
  return {name:'offspring',args:{group:animal.animalGroup,genus:animal.genus}};
 }
 return {name:'animals',args:animal?{group:animal.animalGroup||'Unsortiert'}:{}};
};

P.returnLabel=function(target){
 if(target.name==='smartDashboard')return 'Zu den Aufgaben';
 if(target.name==='offspring')return 'Zurück zu den Nachzuchten';
 if(target.args?.view==='archive')return 'Zum Archiv';
 return target.args?.group?'Zur Tiergruppe':'Zum Bestand';
};

P.row=function(date,label,deleteAction){return '<div class="tc2ListRowFull"><div><b>'+P.esc(date||'-')+'</b><small>'+P.esc(label||'')+'</small></div><button class="danger" onclick="'+deleteAction+'">Löschen</button></div>';};

P.setContext=function(args){
 const next=args||P.state.ctx||{};
 const row=NGTStore.resolveAnimal(next);
 P.state.ctx=row?{...next,animalId:NGTStore.animalId(row.a),t:row.t,i:row.i}:next;
 P.state.tab=next.tab||'overview';
};
P.getTab=function(){return P.state.tab;};
P.setTab=function(tab,kind,savedId){
 const context=P.state.ctx||{};
 const ref=context.animalId?{animalId:context.animalId}:{t:context.t,i:Number(context.i||0)};
 const args={...ref,tab};
 if(context.returnTo)args.returnTo=context.returnTo;
 if(kind)args.kind=kind;
 if(savedId)args.savedId=savedId;
 NGT500.route('profile',args,{replace:true,noHistory:true});
};
P.getContext=function(){return P.state.ctx;};

})();
