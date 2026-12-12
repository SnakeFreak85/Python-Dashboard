(function(){
'use strict';

const esc=NGT500.esc;

function dateLabel(date){
 return window.NGTDateDisplay?NGTDateDisplay.format(date):date;
}

function form(animalId,entry){
 const editing=!!entry;
 entry=entry||{};
 const options=Object.entries(AnimalEngine.specialTypes).map(([type,label])=>
  `<option value="${type}" ${entry.type===type?'selected':''}>${esc(label)}</option>`
 ).join('');

 return `<form class="tc2SubCard tc2FormGrid" id="specialConditionForm"
  data-animal-id="${esc(animalId)}" data-entry-id="${esc(entry.id||'')}"
  onsubmit="return NGTSpecialConditions.save(this)">
  <h3>${editing?'Besonderheit bearbeiten':'Besonderheit hinzufügen'}</h3>
  <label>
   <span>Art der Besonderheit</span>
   <select name="type" onchange="NGTSpecialConditions.updateTitle(this.form)">${options}</select>
  </label>
  <label ${entry.type==='custom'?'':'hidden'}>
   <span>Bezeichnung</span>
   <input name="title" value="${esc(entry.title||'')}" maxlength="100" ${entry.type==='custom'?'required':'disabled'}>
  </label>
  <label>
   <span>Notiz</span>
   <textarea name="note" rows="3" maxlength="1000">${esc(entry.note||'')}</textarea>
  </label>
  <label>
   <span>Nächster Fütterungsversuch</span>
   <input name="retryOn" type="date" value="${esc(entry.retryOn||'')}" aria-describedby="specialRetryHint">
   <small id="specialRetryHint">Der früheste geplante Versuch ersetzt die reguläre Erinnerung.</small>
  </label>
  <label class="tc2SpecialPause">
   <input name="pauseFeeding" type="checkbox" ${entry.pauseFeeding?'checked':''}>
   <span>Reguläre Fütterungserinnerungen aussetzen</span>
  </label>
  <button type="submit">${editing?'Änderungen speichern':'Besonderheit speichern'}</button>
  ${editing?`<button type="button" onclick="NGTSpecialConditions.open(this.form.dataset.animalId)">Abbrechen</button>`:''}
 </form>`;
}

function entryRow(entry){
 const active=!entry.endedOn;
 const reasons={
  manual:'Manuell beendet',
  feeding:'Durch erfolgreiche Fütterung beendet',
  shedding:'Durch vollständige Häutung beendet'
 };

 return `<article class="tc2SubCard">
  <h4 ${entry.type==='custom'?'data-tc-i18n-skip':''}>${esc(AnimalEngine.specialConditionLabel(entry))}</h4>
  <p><span>Beginn</span> · ${esc(dateLabel(entry.startedOn))}</p>
  ${entry.note?`<p data-tc-i18n-skip>${esc(entry.note)}</p>`:''}
  ${entry.pauseFeeding?'<p>Reguläre Fütterungserinnerungen ausgesetzt</p>':''}
  ${entry.retryOn?`<p><span>Nächster Fütterungsversuch</span> · ${esc(dateLabel(entry.retryOn))}</p>`:''}
  ${active?`
   <button type="button" data-id="${esc(entry.id)}" onclick="NGTSpecialConditions.edit(this.dataset.id)">Bearbeiten</button>
   <button type="button" data-id="${esc(entry.id)}" onclick="NGTSpecialConditions.end(this.dataset.id)">Beenden</button>
  `:`<p><span>${esc(reasons[entry.endReason]||'Beendet')}</span> · ${esc(dateLabel(entry.endedOn))}</p>`}
 </article>`;
}

function render(args){
 const animal=NGTStore.getAnimalById(args.animalId);
 if(!animal)return '<div class="tc2PageCard tc2EmptyState">Tier nicht gefunden.</div>';

 const entries=AnimalEngine.specialEntries(animal);
 const active=AnimalEngine.activeSpecialConditions(animal).reverse();
 const history=entries.filter(entry=>entry.endedOn)
  .sort((a,b)=>b.endedOn.localeCompare(a.endedOn));
 const editing=active.find(entry=>entry.id===args.editId);

 return `<div class="tc2PageCard tc2SpecialPage">
  <h2>Besonderheiten</h2>
  <p data-tc-i18n-skip>${esc(AnimalEngine.getName(animal))}</p>
  <section>
   <h3>Aktive Besonderheiten</h3>
   ${active.length?active.map(entryRow).join(''):'<p class="muted">Keine aktiven Besonderheiten.</p>'}
  </section>
  ${form(NGTStore.animalId(animal),editing)}
  <section>
   <h3>Historie</h3>
   ${history.length?history.map(entryRow).join(''):'<p class="muted">Keine beendeten Besonderheiten.</p>'}
  </section>
 </div>`;
}

function open(animalId,editId){
 NGT500.route('specialConditions',{animalId,editId},{replace:true,noHistory:true});
}

function updateTitle(form){
 const custom=form.elements.type.value==='custom';
 const title=form.elements.title;
 title.closest('label').hidden=!custom;
 title.disabled=!custom;
 title.required=custom;
}

function edit(id){
 const form=document.getElementById('specialConditionForm');
 open(form.dataset.animalId,id);
 document.querySelector('#specialConditionForm select')?.focus();
}

function save(form){
 const data=Object.fromEntries(new FormData(form));
 const {animalId,entryId}=form.dataset;
 const entry=NGTStore.saveSpecialCondition({animalId},{
  ...data,
  id:entryId,
  pauseFeeding:form.elements.pauseFeeding.checked
 });
 if(entry){
  open(animalId);
 }else{
  NGT500.toast('Die Besonderheit konnte nicht gespeichert werden.','danger');
 }
 return false;
}

function end(id){
 const form=document.getElementById('specialConditionForm');
 const {animalId,entryId}=form.dataset;
 if(NGTStore.endSpecialCondition({animalId},id)){
  open(animalId,entryId===id?'':entryId);
 }else{
  NGT500.toast('Die Besonderheit konnte nicht beendet werden.','danger');
 }
}

window.NGTSpecialConditions={open,updateTitle,edit,save,end};
NGT500.register('specialConditions',{render});

})();
