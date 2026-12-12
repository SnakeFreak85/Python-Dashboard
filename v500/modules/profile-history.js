(function(){
'use strict';

const P=window.NGTProfileInternal;

if(!P){
 throw new Error(
  'NGTProfileInternal fehlt. profile-core.js muss vor profile-history.js geladen werden.'
 );
}

function shedForm(animal){
 return `
  <div class="subcard tc2SubCard">
   <h3>Häutung eintragen</h3>

   <input
    id="shedDate"
    aria-label="Datum"
    type="date"
    value="${NGT500.today()}"
   >

   ${NGTCareUI.spider(animal)?`
    <label><input id="shedComplete" type="checkbox" checked> Vollständig</label>
    ${NGTCareUI.shedFields(animal)}
   `:''}

   <button onclick="NGTProfile.addShed()">
    Häutung speichern
   </button>
  </div>
 `;
}

function weightForm(){
 return `
  <div class="subcard tc2SubCard">
   <h3>Gewicht eintragen</h3>

   <input
    id="weightDate"
    aria-label="Datum"
    type="date"
    value="${NGT500.today()}"
   >

   <input
    id="weightValue"
    aria-label="Gewicht in g"
    type="number"
    min="0"
    step="0.1"
    placeholder="Gewicht in g"
   >

   <button onclick="NGTProfile.addWeight()">
    Gewicht speichern
   </button>
  </div>
 `;
}

function shedList(animal){
 const rows=AnimalEngine
  .indexedHistory(
   animal.sheds,
   'desc'
  )
  .map(function(item){
   return P.row(
    item.entry.date,
    'Häutung',
    "NGTProfile.deleteEntry('sheds',"+
     item.index+
     ")"
   );
  })
  .join('');

 return `
  <div class="subcard tc2SubCard">
   <h3>Häutungen</h3>
   ${
    rows||
    '<p class="muted">Keine Häutungen.</p>'
   }
  </div>
 `;
}

function weightList(animal){
 const rows=AnimalEngine
  .indexedHistory(
   animal.weights,
   'desc'
  )
  .map(function(item){
   return P.row(
    item.entry.date,
    item.entry.weight+' g',
    "NGTProfile.deleteEntry('weights',"+
     item.index+
     ")"
   );
  })
  .join('');

 return `
  <div class="subcard tc2SubCard">
   <h3>Gewichte</h3>
   ${
    rows||
    '<p class="muted">Keine Gewichte.</p>'
   }
  </div>
 `;
}

async function addShed(){
 const animal=P.current();
 const date=document.getElementById(
  'shedDate'
 );

 if(!animal){
  return;
 }

 const context=P.getContext();
 const field=id=>document.getElementById(id);
 const complete=field('shedComplete')?.checked!==false;
 const length=field('shedSpiderLength')?.value||'';
 const measurement=AnimalEngine.spiderMeasurement({
  bodyLengthMm:length,
  stage:complete?field('shedSpiderStage')?.value:'',
  phase:complete?field('shedSpiderPhase')?.value:''
 });
 if(length&&!measurement.bodyLengthMm){
  NGT500.toast('Bitte gib eine gültige Körperlänge ein.','warn');
  return;
 }

 const eventDate=date?.value||NGT500.today();
 const file=field('shedPhoto')?.files?.[0];
 let photo='';
 if(file){
  const button=document.querySelector('[onclick="NGTProfile.addShed()"]');
  if(button?.disabled)return;
  if(button)button.disabled=true;
  try{
   photo=(await NGTPhotoStorage.prepareEmbeddedFile(file,true)).data;
  }catch(error){
   NGT500.toast(error.message,'danger');
   return;
  }finally{
   if(button)button.disabled=false;
  }
  if(P.getContext()!==context)return;
 }
 const result=NGTStore.recordShed(context,{
  ...measurement,date:eventDate,complete,source:'profile',...(photo?{photo}:{})
 });

 if(result){
  NGTProfile.finishCare('shed',result.event);
 }
}

function addWeight(){
 const animal=P.current();
 const value=document.getElementById(
  'weightValue'
 );
 const date=document.getElementById(
  'weightDate'
 );
 const weight=Number(
  value&&value.value
 );

 if(!animal){
  return;
 }

 if(
  !Number.isFinite(weight)||
  weight<=0
 ){
  window.alert(
   'Bitte ein gültiges Gewicht eingeben.'
  );
  return;
 }

 const result=NGTStore.recordWeight(
  P.getContext(),
  {
   date:
    date&&date.value||
    NGT500.today(),
   weight:weight,
   source:'profile'
  }
 );

 if(result){
  NGTProfile.finishCare('weight',result.event);
 }
}

function deleteEntry(kind,index){
 const removed=
  NGTStore.deleteHistoryEntry(
   P.getContext(),
   kind,
   index
  );

 if(removed){
  P.setTab(P.getTab());
 }
}

function charts(animal){
 return `
  <div class="subcard tc2SubCard">
   <h3>Gewicht</h3>
   <p class="muted">
    ${(animal.weights||[]).length}
    Einträge
   </p>
  </div>

  <div class="subcard tc2SubCard">
   <h3>Fütterungen</h3>
   <p class="muted">
    ${(animal.feeds||[]).length}
    Einträge
   </p>
  </div>
 `;
}

P.history={
 shedForm:shedForm,
 shedList:shedList,
 addShed:addShed,
 weightForm:weightForm,
 weightList:weightList,
 addWeight:addWeight,
 deleteEntry:deleteEntry,
 charts:charts
};

/*
 * Kompatible interne Namen für bestehende Erweiterungen.
 */
P.shedForm=shedForm;
P.shedList=shedList;
P.addShed=addShed;
P.weightForm=weightForm;
P.weightList=weightList;
P.addWeight=addWeight;
P.deleteEntry=deleteEntry;
P.charts=charts;

})();
