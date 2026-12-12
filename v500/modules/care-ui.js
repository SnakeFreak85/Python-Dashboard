(function(){
'use strict';

const esc=NGT500.esc;
const historyKinds={feed:'feeds',weight:'weights',shed:'sheds',health:'health',care:'careLogs'};

function spider(animal){
 return !!animal&&window.NGTTaxonomyUI?.classify(
  [animal.genus,animal.species].filter(Boolean).join(' '),animal.animalGroup
 )==='spider';
}

function measurementFields(prefix,input){
 const values=AnimalEngine.spiderMeasurement(input);
 const options=Object.entries(AnimalEngine.spiderPhases).map(([key,label])=>
  `<option value="${key}" ${key===values.phase?'selected':''}>${label}</option>`
 ).join('');
 return `<label><span>Körperlänge (KL) in mm</span>
  <input id="${prefix}Length" name="bodyLengthMm" type="number" step="0.1" min="0.1" value="${esc(values.bodyLengthMm??'')}">
 </label>
 <label><span>Entwicklungsphase</span>
  <select id="${prefix}Phase" name="phase">
   <option value="">Unbekannt / keine Angabe</option>
   ${options}
  </select>
 </label>
 <label><span>Nummeriertes Häutungsstadium</span>
  <input id="${prefix}Stage" name="stage" maxlength="32" placeholder="FH 3" value="${esc(values.stage||'')}">
 </label>`;
}

function editorFields(animal){
 const baseline=animal.spiderBaseline||{};
 return `<div id="edSpider" class="tc2AnimalEditorBlock" ${spider(animal)?'':'hidden'}>
  <h4>Entwicklung der Spinne</h4>
  <div class="tc2AnimalFields">
   ${measurementFields('edSpider',baseline)}
   <label><span>Bezugsdatum</span><input id="edSpiderDate" type="date" value="${esc(baseline.date||NGT500.today())}"></label>
  </div>
 </div>`;
}

function toggleSpiderFields(){
 const field=document.getElementById('edSpider');
 if(!field)return;
 const value=id=>document.getElementById(id)?.value;
 field.hidden=!spider({animalGroup:value('edAnimalGroup'),genus:value('edGenus'),species:value('edSpecies')});
}

function readSpiderBaseline(animal){
 if(!document.getElementById('edSpider')||!spider(animal))return true;
 const val=id=>document.getElementById(id).value;
 const length=val('edSpiderLength');
 const values=AnimalEngine.spiderMeasurement({bodyLengthMm:length,stage:val('edSpiderStage'),phase:val('edSpiderPhase')});
 const date=AnimalEngine.specialDate(val('edSpiderDate'));
 if((length&&!values.bodyLengthMm)||((length||values.stage||values.phase)&&!date)){
  NGT500.toast('Bitte prüfe Körperlänge und Bezugsdatum.','warn');
  return false;
 }
 animal.spiderBaseline=values.bodyLengthMm||values.stage||values.phase?{...values,date}:null;
 return true;
}

document.addEventListener('input',function(event){
 if(['edAnimalGroup','edGenus','edSpecies'].includes(event.target.id))toggleSpiderFields();
});
NGT500.on('route',toggleSpiderFields);

function shedFields(animal){
 if(!spider(animal))return '';
 return `<div class="tc2CareForm">
  ${measurementFields('shedSpider')}
  <button type="button" onclick="NGTCareUI.suggestStage()">Nächstes Stadium vorschlagen</button>
  <button type="button" onclick="NGTCareUI.suggestPhase()">Nächste Entwicklungsphase vorschlagen</button>
  <label><span>Foto der Häutung</span><input id="shedPhoto" type="file" accept="image/*"></label>
 </div>`;
}

function suggestPhase(){
 if(!document.getElementById('shedComplete')?.checked){
  NGT500.toast('Eine neue Entwicklungsphase setzt eine vollständige Häutung voraus.','warn');
  return;
 }
 const phase=AnimalEngine.nextSpiderPhase(NGTProfileInternal.current(),document.getElementById('shedDate').value);
 if(phase){
  document.getElementById('shedSpiderPhase').value=phase;
 }else{
  NGT500.toast('Für dieses Datum gibt es keine nächste Entwicklungsphase.','warn');
 }
}

function suggestStage(){
 const context=window.NGTProfileInternal;
 const stage=AnimalEngine.nextSpiderStage(context.current(),document.getElementById('shedDate').value);
 if(!stage){
  NGT500.toast('Für dieses Datum ist kein zählbares Ausgangsstadium bekannt.','warn');
  return;
 }
 document.getElementById('shedSpiderStage').value=stage;
}

function photo(photo){
 return typeof photo==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(photo)
  ?`<img class="tc2ShedPhoto" src="${esc(photo)}" alt="Foto der Häutung" loading="lazy">`
  :'';
}

function spiderOverview(animal){
 if(!spider(animal))return '';
 const history=AnimalEngine.spiderHistory(animal);
 const current=history.find(entry=>entry.stage);
 const phase=history.find(entry=>entry.phase);
 const length=history.find(entry=>entry.bodyLengthMm);
 return `<section class="tc2SubCard">
  <h3>Entwicklung der Spinne</h3>
  <p><span>Entwicklungsphase</span> · ${phase?esc(AnimalEngine.spiderPhases[phase.phase]):'Unbekannt'}</p>
  <p>${current?`<strong>${esc(current.stage)}</strong> · ${esc(NGT500.formatDate(current.date))}`:'Stadium unbekannt'}</p>
  ${length?`<p><span>Körperlänge (KL) in mm</span> · ${esc(length.bodyLengthMm)}</p>`:''}
  <p><span>Dokumentierte Häutungen</span> · ${(animal.sheds||[]).length}</p>
  ${history.length?`<ul class="tc2SpiderGrowth">${history.map(entry=>`<li>
   <time datetime="${esc(entry.date)}">${esc(NGT500.formatDate(entry.date))}</time>
   ${entry.phase?`<span>${esc(AnimalEngine.spiderPhases[entry.phase])}</span>`:''}
   ${entry.stage?`<span>${esc(entry.stage)}</span>`:''}
   ${entry.bodyLengthMm?`<span>${esc(entry.bodyLengthMm)} mm</span>`:''}
   ${photo(entry.photo)}
  </li>`).join('')}</ul>`:''}
 </section>`;
}

function historyRow(row){
 const kind=historyKinds[row.kind];
 const entry=row.entry;
 const measurement=row.kind==='shed'?AnimalEngine.spiderMeasurement(entry):null;
 return `<article class="tc2CareHistoryRow">
  <div>${NGTUI.list([row])}
   ${row.kind==='shed'&&entry?`
    <small>${entry.complete===false?'Unvollständig':'Vollständig'}${entry.complete!==false&&measurement.phase?' · '+esc(AnimalEngine.spiderPhases[measurement.phase]):''}${entry.complete!==false&&measurement.stage?' · '+esc(measurement.stage):''}${entry.bodyLengthMm?' · '+esc(entry.bodyLengthMm)+' mm':''}</small>
    ${photo(entry.photo)}
   `:''}
  </div>
  ${kind&&entry?.id?`<button type="button" data-kind="${kind}" data-id="${esc(entry.id)}"
   onclick="NGTCareUI.openHistory(this.dataset.kind,this.dataset.id)">Bearbeiten</button>`:''}
 </article>`;
}

function field(title,name,value,type='text',extra=''){
 return `<label><span>${title}</span><input name="${name}" type="${type}" value="${esc(value??'')}" ${extra}></label>`;
}

function openHistory(kind,id){
 if(!Object.values(historyKinds).includes(kind))return;
 const animal=NGTProfileInternal.current();
 const entry=animal?.[kind]?.find(row=>row.id===id);
 if(!entry)return;
 const event=kind==='feeds'?AnimalEngine.normalizeFeedEvent(entry):entry;
 let details='';
 if(kind==='feeds'){
  details=`<p>${esc(AnimalEngine.formatFeedEvent(event))}</p>
   ${field('Anzahl Futtertiere','quantity',event.quantity,'number','min="1" step="1" required')}
   <label><span>Ergebnis</span><select name="accepted">
    <option value="yes" ${event.accepted?'selected':''}>Gefressen</option>
    <option value="no" ${event.accepted?'':'selected'}>Verweigert</option>
   </select></label>
   ${typeof entry.stockQuantity==='number'?'':field(
    'Ursprünglich abgebuchte Futtertiere (bei Mengenänderung)','previousStockQuantity','','number','min="0" step="1"'
   )}`;
 }
 if(kind==='weights')details=field('Gewicht in g','weight',entry.weight,'number','min="0.1" step="0.1" required');
 if(kind==='sheds'){
  details=`<label><input name="complete" type="checkbox" ${entry.complete===false?'':'checked'}> Vollständig</label>
   ${spider(animal)?measurementFields('editShed',entry):''}`;
 }
 if(kind==='health'){
  details=field('Titel','title',entry.title)+field('Status','status',entry.status);
 }
 NGT500.modal(`<form class="tc2CareForm" data-kind="${kind}" data-id="${esc(id)}"
  onsubmit="return NGTCareUI.saveHistory(this)">
  <h3>Eintrag bearbeiten</h3>
  ${field('Datum','date',entry.date||entry.d,'date','required')}
  ${details}
  <label><span>Notiz</span><textarea name="note">${esc(entry.note||'')}</textarea></label>
  <button type="submit">Änderungen speichern</button>
 </form>`,{label:'Eintrag bearbeiten'});
}

function saveHistory(form){
 const kind=form.dataset.kind;
 const values=Object.fromEntries(new FormData(form));
 const {accepted,complete,...input}=values;
 if(kind==='feeds')input.accepted=accepted==='yes';
 if(kind==='sheds')input.complete=complete==='on';

 const result=NGTStore.updateHistoryEntry(NGTProfileInternal.getContext(),kind,form.dataset.id,input);
 if(result?.event){
  NGT500.closeModal(true);
  const filter=Object.keys(historyKinds).find(key=>historyKinds[key]===kind);
  NGTProfile.finishCare(filter,result.event);
 }else{
  NGT500.toast(result?.error||'Der Eintrag konnte nicht gespeichert werden.','danger');
 }
 return false;
}

function careSchedule(animal){
 const today=NGT500.today();
 return `<section class="tc2SubCard">
  <h3>Pflegeaufgaben</h3>
  <button type="button" onclick="NGTCareUI.openTask()">Pflegeaufgabe anlegen</button>
  ${AnimalEngine.careTasks(animal).map(task=>{
   const due=AnimalEngine.nextCareDate(animal,task);
   return `<article class="tc2CareHistoryRow">
    <div><strong data-tc-i18n-skip>${esc(task.title)}</strong>
     <small>${task.enabled===false?'Pausiert':esc(NGT500.formatDate(due))}</small>
    </div>
    ${task.enabled!==false&&due<=today&&AnimalEngine.isActiveAnimal(animal)
     ?`<button type="button" data-id="${esc(task.id)}" onclick="NGTCareUI.complete(this.dataset.id)">Erledigt</button>`:''}
    <button type="button" data-id="${esc(task.id)}" onclick="NGTCareUI.openTask(this.dataset.id)">Bearbeiten</button>
   </article>`;
  }).join('')}
 </section>`;
}

function openTask(id){
 const task=AnimalEngine.careTasks(NGTProfileInternal.current()).find(entry=>entry.id===id);
 NGT500.modal(`<form class="tc2CareForm" data-id="${esc(id||'')}" onsubmit="return NGTCareUI.saveTask(this)">
  <h3>${task?'Pflegeaufgabe bearbeiten':'Pflegeaufgabe anlegen'}</h3>
  ${field('Bezeichnung','title',task?.title,'text','required maxlength="100" placeholder="Wasser auffüllen"')}
  ${field('Erstmals fällig am','firstDue',task?.firstDue||NGT500.today(),'date','required')}
  ${field('Wiederholen alle (Tage)','intervalDays',task?.intervalDays||7,'number','required min="1" max="3650" step="1"')}
  <label><input type="checkbox" name="enabled" ${task?.enabled===false?'':'checked'}> Aktiv</label>
  <button type="submit">Speichern</button>
 </form>`,{label:'Pflegeaufgaben'});
}

function saveTask(form){
 const values=Object.fromEntries(new FormData(form));
 const task=NGTStore.saveCareTask(NGTProfileInternal.getContext(),{
  ...values,id:form.dataset.id,enabled:form.elements.enabled.checked
 });
 if(task){
  NGT500.closeModal(true);
  NGTProfile.setTab('care');
 }else{
  NGT500.toast('Bitte prüfe Bezeichnung, Datum und Intervall.','warn');
 }
 return false;
}

function complete(id){
 const event=NGTStore.completeCareTask(NGTProfileInternal.getContext(),id);
 if(event)NGTProfile.finishCare('care',event);
 else NGT500.toast('Die Pflegeaufgabe ist nicht mehr fällig.','warn');
}

window.NGTCareUI={
 spider,editorFields,toggleSpiderFields,readSpiderBaseline,shedFields,suggestStage,suggestPhase,
 spiderOverview,historyRow,openHistory,saveHistory,careSchedule,openTask,saveTask,complete
};

})();
