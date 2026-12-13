(function(){
'use strict';

let dataRefreshTimer=null;
let announcement=null;
let announcementUnsubscribe=null;
let announcementListening=false;
let announcementRevision=0;

const ANNOUNCEMENT_SEEN_KEY=
 'terracontrol_announcement_seen_v1';

function tc2(on){
 document.body.classList.toggle(
  'tc2RefMode',
  !!on
 );
}

function installRouteGuard(){
 if(
  !window.NGT500||
  NGT500.__tc2RouteGuardInstalled
 ){
  return;
 }

 NGT500.__tc2RouteGuardInstalled=true;

 tc2(true);

 const originalRoute=NGT500.route;

 NGT500.route=function(name,args,options){
  tc2(true);

  return originalRoute.call(
   NGT500,
   name,
   args,
   options
  );
 };

 if(NGT500.on){
  NGT500.on(
   'route',
   function(event){
    tc2(true);
   }
  );
 }
}

installRouteGuard();

function esc(value){
 return NGT500.esc(value||'');
}

function userName(){
 const keys=[
  'tc_user_profile',
  'terracontrol_user',
  'ngt_user',
  'ngt_google_user'
 ];

 for(const key of keys){
  try{
   const user=JSON.parse(
    localStorage.getItem(key)||'{}'
   );

   if(user.given_name){
    return user.given_name;
   }

   if(user.name){
    return String(user.name).split(' ')[0];
   }

   if(user.displayName){
    return String(user.displayName).split(' ')[0];
   }

  }catch(error){}
 }

 return '';
}

function announcementKey(value){
 if(!value){
  return '';
 }

 return String(
  value.publishedAtMs||
  ''
 );
}

function announcementSeen(value){
 try{
  return (
   announcementKey(value)&&
   localStorage.getItem(
    ANNOUNCEMENT_SEEN_KEY
   )===announcementKey(value)
  );
 }catch(error){
  return false;
 }
}

function renderAnnouncement(){
 if(
  !announcement||
  announcementSeen(announcement)
 ){
  return '';
 }

 return `
  <section class="tc2AnnouncementCard tc2StartAnnouncement ${announcement.important?'important':''}">
   <span class="tc2AnnouncementIcon">${announcement.important?'!':'i'}</span>

   <div>
    <small>${announcement.important?'Wichtige Mitteilung':'Mitteilung'}</small>
    <h3>${esc(announcement.title)}</h3>
    <p>${esc(announcement.message).replace(/\n/g,'<br>')}</p>
   </div>

   <button
    type="button"
    onclick="NGTDashboard.acknowledgeAnnouncement()"
    aria-label="Mitteilung als gelesen markieren"
   >
    Gelesen
   </button>
  </section>
 `;
}

function stopAnnouncementListener(){
 announcementRevision++;

 if(announcementUnsubscribe){
  try{
   announcementUnsubscribe();
  }catch(error){}
 }

 announcementUnsubscribe=null;
 announcementListening=false;
 announcement=null;
}

async function startAnnouncementListener(){
 if(
  announcementListening||
  announcementUnsubscribe||
  !window.NGTAnnouncementService||
  !window.NGTFirebaseSync||
  !NGTFirebaseSync.currentUser||
  !NGTFirebaseSync.currentUser()
 ){
  return;
 }

 const revision=++announcementRevision;
 announcementListening=true;

 try{
  const listener=
   await NGTAnnouncementService.listenCurrent(
    function(value){
     if(revision!==announcementRevision){
      return;
     }

     announcement=value;

     const current=
      NGT500.current&&
      NGT500.current();

     if(
      current&&
      current.name==='dashboard'
     ){
      NGT500.route(
       'dashboard',
       {},
       {
        replace:true,
        noHistory:true
       }
      );
     }
    },
    function(message,error){
     console.warn(
      message,
      error||''
     );
    }
   );

  if(revision===announcementRevision){
   announcementUnsubscribe=listener;
   announcementListening=false;
  }else if(listener){
   listener();
  }
 }catch(error){
  if(revision===announcementRevision){
   announcementListening=false;
  }

  console.warn(
   'Mitteilungen konnten nicht geladen werden.',
   error
  );
 }
}

function acknowledgeAnnouncement(){
 if(!announcement){
  return;
 }

 try{
  localStorage.setItem(
   ANNOUNCEMENT_SEEN_KEY,
   announcementKey(announcement)
  );
 }catch(error){}

 NGT500.route(
  'dashboard',
  {},
  {
   replace:true,
   noHistory:true
  }
 );
}

function refreshVisibleDashboard(){
 if(
  !window.NGT500||
  !NGT500.current
 ){
  return;
 }

 const current=NGT500.current();

 if(
  !current||
  (
   current.name!=='dashboard'&&
   current.name!=='smartDashboard'
  )
 ){
  return;
 }

 NGT500.route(
  current.name,
  current.args||{},
  {
   replace:true,
   noHistory:true
  }
 );
}

function scheduleDataRefresh(){
 clearTimeout(dataRefreshTimer);

 dataRefreshTimer=setTimeout(
  refreshVisibleDashboard,
  0
 );
}

function manualAnimal(){
 NGT500.route(
  'animals',
  {create:1}
 );
}

function manualOffspring(){
 NGT500.route(
  'offspring',
  {create:1}
 );
}

/*
 * Bleiben aus Kompatibilitätsgründen erhalten.
 * Auf der neuen Startseite werden die Bereiche
 * nicht mehr aufgeklappt.
 */
function toggleBestand(){
 NGT500.route('animals',{});
}

function toggleOffspring(){
 NGT500.route('offspring',{});
}

function openSmartDashboard(){
 NGT500.route('smartDashboard');
}

function legacyPhotoCount(){
 try{
  if(
   !window.NGTPhotoStorage||
   !NGTPhotoStorage.hasLegacyPhotos
  ){
   return 0;
  }

  return NGTStore
   .allAnimals()
   .reduce(function(total,row){
    const animal=row.a||{};

    if(
     !NGTPhotoStorage.hasLegacyPhotos(animal)
    ){
     return total;
    }

    return total+(
     animal.photos||[]
    ).filter(function(photo){
     return (
      photo&&
      photo.data&&
      String(photo.data).startsWith(
       'data:image'
      )&&
      !photo.storagePath&&
      !photo.url
     );
    }).length;
   },0);

 }catch(error){
  return 0;
 }
}

async function migrateAllPhotos(){
 if(
  !window.NGTPhotoStorage||
  !NGTPhotoStorage.migrateAll
 ){
  NGT500.toast(
   'Foto-Migration ist noch nicht geladen.',
   'warn'
  );

  return;
 }

 const count=legacyPhotoCount();

 if(!count){
  NGT500.toast(
   'Keine alten Base64-Fotos zum Migrieren gefunden.',
   'ok'
  );

  return;
 }

 if(!await NGT500.confirmAction(
  count+
  ' alte Foto(s) in den dauerhaften Foto-Speicher migrieren? Bitte währenddessen nicht schließen.',
  {
   title:'Alte Fotos migrieren',
   confirmText:'Migration starten'
  }
 )){
  return;
 }

 const element=document.getElementById(
  'photoMigrationStatusGlobal'
 );

 if(element){
  element.textContent=
   'Migration läuft... 0 / '+count;
 }

 try{
  const result=await NGTPhotoStorage.migrateAll(
   function(info){
    const current=
     info&&info.count
      ?info.count
      :0;

    const statusElement=
     document.getElementById(
      'photoMigrationStatusGlobal'
     );

    if(statusElement){
     statusElement.textContent=
      'Migration läuft... '+
      current+
      ' / '+
      count;
    }
   }
  );

  if(
   window.NGTFirebaseSync&&
   NGTFirebaseSync.saveCloud
  ){
   await NGTFirebaseSync.saveCloud();
  }

  NGT500.toast(
   (result.count||0)+
   ' Foto(s) migriert.',
   'ok'
  );

  NGT500.route('dashboard');

 }catch(error){
  console.error(error);

  NGT500.toast(
   error&&error.message
    ?error.message
    :'Foto-Migration fehlgeschlagen.',
   'danger'
  );
 }
}

function stockShortcuts(){
 const groups=NGTAnimalsInternal.stock.groups()
  .sort((a,b)=>b.count-a.count).slice(0,2);
 return `<section class="tc21StartStock">
  <h2>Mein Bestand</h2>
  ${groups.length?`<div class="tc21StartGroupGrid">
   ${groups.map(group=>NGTAnimalsInternal.stock.groupTile(group,true)).join('')}
  </div>`:'<p class="muted">Noch keine Tiere im Bestand.</p>'}
  <button type="button" class="tc21AllAnimals" onclick="NGT500.route('animals')">
   <span>Alle Tiere</span>${NGT500.icon('arrow')}
  </button>
 </section>`;
}

function quickAction(
 iconPath,
 title,
 action
){
 return `
  <button
   type="button"
   class="tc21StartQuick"
   onclick="${action}"
  >
   <span aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
     stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
     <path d="${iconPath}"/>
    </svg>
   </span>
   <b>${esc(title)}</b>
  </button>
 `;
}

function bulkFoodInventory(){
 return FoodInventoryEngine.sortInventory(NGTStore.foodInventory());
}

function bulkFoodById(id){
 return FoodInventoryEngine.findById(NGTStore.foodInventory(),id);
}

function bulkDefaultFood(animal){
 const stored=String(animal.defaultFeederId||animal.foodInventoryId||'').trim();
 if(stored&&bulkFoodById(stored))return bulkFoodById(stored);

 const legacy=String(animal.defaultFeeder||animal.futterStandard||animal.standardFeed||'').trim();
 if(!legacy)return null;

 const matches=bulkFoodInventory().filter(function(item){
  return FoodInventoryEngine.itemLabel(item)===legacy||
   String(item.label||item.name||'').trim()===legacy;
 });
 return matches.length===1?matches[0]:null;
}

function bulkAnimalLabel(animal){
 const publicId=String(animal.publicId||animal.displayId||'').trim();
 const name=String(AnimalEngine.getDisplayName(animal)||'Unbenannt').trim();
 return publicId&&publicId!==name?publicId+' · '+name:name;
}

function bulkFeedAnimals(){
 return NGTStore.allAnimals().filter(function(row){
  return AnimalEngine.isActiveAnimal(row.a);
 }).sort(function(a,b){
  return bulkAnimalLabel(a.a).localeCompare(bulkAnimalLabel(b.a),'de');
 });
}

function dueBulkFeedIds(){
 return new Set(NGTDashboardData.plannedFeeds(0).map(row=>row.animalId));
}

function openDueFeedSupplies(){
 const due=dueBulkFeedIds();
 const groups=new Map();
 const missing=[];

 for(const {a:animal} of bulkFeedAnimals()){
  if(!due.has(NGTStore.animalId(animal)))continue;
  const name=AnimalEngine.getDisplayName(animal)||'Unbenannt';
  const food=bulkDefaultFood(animal);
  if(!food){
   missing.push(name);
   continue;
  }

  const label=FoodInventoryEngine.itemLabel(food);
  const unit=food.unit||'Stück';
  const key=JSON.stringify([label.toLowerCase(),unit.toLowerCase()]);
  if(!groups.has(key))groups.set(key,{label,unit,names:[]});
  groups.get(key).names.push(name);
 }

 const supplies=[...groups.values()].sort((a,b)=>a.label.localeCompare(b.label,'de',{numeric:true}));
 NGT500.modal(`
  <div class="tc2SDdueDialog">
   <h2>Benötigte Futtertiere</h2>
   <div class="tc2SDdueList">
    ${supplies.map(({label,unit,names})=>`
     <section class="tc2SubCard">
      <h3>${names.length} ${unit==='Stück'?'×':esc(unit)} ${esc(label)}</h3>
      <p data-tc-i18n-skip>${esc(names.sort((a,b)=>a.localeCompare(b,'de')).join(', '))}</p>
     </section>`).join('')}
    ${missing.length?`<section class="tc2SubCard">
      <h3>Fällige Tiere ohne Standardfutter</h3>
      <p data-tc-i18n-skip>${esc(missing.sort((a,b)=>a.localeCompare(b,'de')).join(', '))}</p>
     </section>`:''}
    ${due.size?'':'<p>Keine Fütterungen fällig.</p>'}
   </div>
   <button type="button" class="tc2SDdueClose tc2ModalInitial" onclick="NGT500.closeModal(false)">Schließen</button>
  </div>`,{label:'Benötigte Futtertiere',className:'tc2SDdueModal'});
}

function bulkFeedRow(row,selected){
 const animal=row.a;
 const animalId=NGTStore.animalId(animal);
 const food=bulkDefaultFood(animal);
 const foodId=food&&food.id||'';
 const foodLabel=food?FoodInventoryEngine.itemLabel(food):'Kein Standardfutter hinterlegt';
 const stock=food?FoodInventoryEngine.quantity(food):0;

 return `<div class="tc2BulkFeedAnimal ${food?'':'is-missing'}" data-animal-id="${esc(animalId)}" data-food-id="${esc(foodId)}">
  <label class="tc2BulkFeedPick">
   <input type="checkbox" class="tc2BulkFeedCheck" value="${esc(animalId)}" ${food?(selected?'checked':''):'disabled'} onchange="NGTDashboard.updateBulkFeedSelection()">
   <span><b>${esc(bulkAnimalLabel(animal))}</b><small>${esc(animal.animalGroup||'Unsortiert')}</small></span>
  </label>
  <div class="tc2BulkFeedFood"><b>${esc(foodLabel)}</b>${food?`<small>${stock} ${esc(food.unit||'Stück')} vorhanden</small>`:'<small>Im Tierprofil zuerst ein Standardfutter auswählen.</small>'}</div>
  ${food?`<label><span>Anzahl</span><input class="tc2BulkFeedQuantity" type="number" inputmode="numeric" min="1" step="1" value="1"></label><label><span>Ergebnis</span><select class="tc2BulkFeedStatus"><option value="ok">Gefressen</option><option value="no">Verweigert</option></select></label>`:''}
 </div>`;
}

function renderBulkFeed(args={}){
 const rows=bulkFeedAnimals();
 const due=args.due?dueBulkFeedIds():new Set();
 const missing=args.due?rows.filter(row=>due.has(NGTStore.animalId(row.a))&&!bulkDefaultFood(row.a)):[];
 const available=missing.length?rows.filter(row=>!missing.includes(row)):rows;

 return `<section class="tc2PageCard tc2BulkFeedPage">
  <div class="tc2BulkFeedHero"><span>🍽️</span><div><h2>Sammelfütterung</h2><p>Mehrere Tiere mit ihrem hinterlegten Standardfutter erfassen.</p></div></div>
  <div class="tc2BulkFeedNotice">Auch bei „Verweigert“ wird die bereitgestellte Menge vom Futterbestand abgezogen.</div>
  <label class="tc2BulkFeedDate"><span>Datum</span><input id="bulkFeedDate" type="date" value="${NGT500.today()}"></label>
  <div class="tc2BulkFeedToolbar"><b id="bulkFeedSelectionCount">0 Tiere ausgewählt</b><button type="button" onclick="NGTDashboard.toggleAllBulkFeed(true)">Alle mit Standardfutter</button><button type="button" onclick="NGTDashboard.toggleAllBulkFeed(false)">Auswahl aufheben</button></div>
  ${missing.length?`<section class="tc2SubCard"><h3>Fällige Tiere ohne Standardfutter</h3><ul>${missing.map(row=>`<li>${esc(bulkAnimalLabel(row.a))}</li>`).join('')}</ul></section>`:''}
  <div class="tc2BulkFeedRows">${available.map(row=>bulkFeedRow(row,due.has(NGTStore.animalId(row.a)))).join('')||'<p class="muted">Keine aktiven Tiere vorhanden.</p>'}</div>
  <div class="tc2BulkFeedActions"><button type="button" onclick="NGT500.back()">Abbrechen</button><button type="button" id="bulkFeedSave" disabled onclick="NGTDashboard.saveBulkFeed()">Fütterungen speichern</button></div>
 </section>`;
}

function selectedBulkFeedRequests(){
 const dateField=document.getElementById('bulkFeedDate');
 const date=dateField&&dateField.value||NGT500.today();
 const requests=[];

 document.querySelectorAll('.tc2BulkFeedCheck:checked').forEach(function(check){
  const row=check.closest('.tc2BulkFeedAnimal');
  const quantityField=row&&row.querySelector('.tc2BulkFeedQuantity');
  const statusField=row&&row.querySelector('.tc2BulkFeedStatus');
  const quantity=Number(quantityField&&quantityField.value);
  const food=bulkFoodById(row&&row.dataset.foodId);

  requests.push({
   animalId:check.value,
   date:date,
   foodInventoryId:food&&food.id||'',
   category:food&&food.category||'',
   condition:food&&food.condition||'',
   prey:food&&food.itemName||'',
   variantLabel:food&&food.variant||'',
   unit:food&&food.unit||'Stück',
   quantity:quantity,
   displayLabel:food?FoodInventoryEngine.itemLabel(food):'',
   accepted:!statusField||statusField.value!=='no',
   source:'bulk'
  });
 });

 return requests;
}

function updateBulkFeedSelection(){
 const count=document.querySelectorAll('.tc2BulkFeedCheck:checked').length;
 const label=document.getElementById('bulkFeedSelectionCount');
 const save=document.getElementById('bulkFeedSave');
 if(label)label.textContent=count+' Tier'+(count===1?'':'e')+' ausgewählt';
 if(save)save.disabled=count===0;
}

function toggleAllBulkFeed(checked){
 document.querySelectorAll('.tc2BulkFeedCheck:not(:disabled)').forEach(function(input){input.checked=checked;});
 updateBulkFeedSelection();
}

async function saveBulkFeed(){
 const requests=selectedBulkFeedRequests();
 if(!requests.length)return;

 if(requests.some(function(row){return !Number.isSafeInteger(row.quantity)||row.quantity<1;})){
  NGT500.toast('Bitte für jedes ausgewählte Tier eine ganze Anzahl ab 1 eintragen.','warn');
  return;
 }

 const totals={};
 requests.forEach(function(row){totals[row.foodInventoryId]=(totals[row.foodInventoryId]||0)+row.quantity;});
 for(const foodId of Object.keys(totals)){
  const food=bulkFoodById(foodId);
  const stock=food?FoodInventoryEngine.quantity(food):0;
  if(!food||totals[foodId]>stock){
   NGT500.toast((food?FoodInventoryEngine.itemLabel(food):'Futterbestand')+': benötigt '+totals[foodId]+', vorhanden '+stock+'.','danger');
   return;
  }
 }

 if(!await NGT500.confirmAction(
  requests.length+' Fütterung'+(requests.length===1?'':'en')+' speichern und alle bereitgestellten Futtertiere vom Bestand abziehen?',
  {title:'Sammelfütterung speichern',confirmText:'Fütterungen speichern'}
 ))return;

 const result=NGTStore.recordFeedsBulk(requests);
 if(!result||!result.ok){
  NGT500.toast(result&&result.error||'Die Sammelfütterung konnte nicht gespeichert werden.','danger');
  return;
 }

 NGT500.toast(result.count+' Fütterung'+(result.count===1?' wurde':'en wurden')+' gespeichert.','success');
 NGT500.backTo({name:NGT500.current()?.args.due?'smartDashboard':'dashboard',args:{}});
}

function renderPhotoMigrationCard(){
 const count=legacyPhotoCount();

 if(!count){
  return '';
 }

 return `
  <section class="tc21StartMigration">
   <span>📷</span>

   <div>
    <b>Alte Fotos migrieren</b>

    <small>
     ${count} Foto(s) warten auf Firebase Storage
    </small>

    <small id="photoMigrationStatusGlobal"></small>
   </div>

   <button
    type="button"
    onclick="NGTDashboard.migrateAllPhotos()"
   >
    Starten
   </button>
  </section>
 `;
}

function render(){
 tc2(true);

 const name=userName();

 const tasks=NGTSmartDashboard.dueTasks().length;

 return `
  <section class="tc2Screen tc2Start tc21Start">

   <section class="tc21StartToday">
    <h1>Hallo${name?' '+esc(name):''}</h1>
    <button type="button" class="tc21DueAction" onclick="NGT500.route('smartDashboard')">
     ${NGT500.icon('tasks')}
     <span>${tasks} ${tasks===1?'fällige Aufgabe':'fällige Aufgaben'}</span>
     ${NGT500.icon('arrow')}
    </button>
   </section>

   ${renderAnnouncement()}

   ${renderPhotoMigrationCard()}

   <section class="tc21StartQuickSection">
    <div class="tc21StartSectionHead">
     <h2>Schnell erfassen</h2>
    </div>

    <div class="tc21StartQuickGrid">
     ${quickAction(
      'M12 5v14M5 12h14',
      'Tier anlegen',
      'NGTDashboard.manualAnimal()'
     )}

     ${quickAction(
      'M12 3C8.5 3 5 9.5 5 14a7 7 0 1 0 14 0c0-4.5-3.5-11-7-11Z',
      'Nachzucht',
      'NGTDashboard.manualOffspring()'
     )}

     ${quickAction(
      'm13 2-9 12h7l-1 8 10-12h-7l1-8Z',
      'Schnelleingabe',
      "NGT500.route('assistant')"
     )}

     ${quickAction(
      'M3 3v6a3 3 0 0 0 6 0V3M6 3v18M17 3c-3 2-4 5-4 9h4m0-9v18',
      'Sammelfütterung',
      "NGT500.route('bulkFeed')"
     )}

    </div>
   </section>

   ${stockShortcuts()}

  </section>
 `;
}

function smartDashboardProxy(){
 if(
  window.NGTSmartDashboard&&
  NGTSmartDashboard.render
 ){
  return NGTSmartDashboard.render();
 }

 return `
  <div class="tc2PageCard tc2EmptyState">
   <h2>Smart Dashboard</h2>

   <p class="muted">
    Smart Dashboard lädt noch.
   </p>
  </div>
 `;
}

function afterRender(){
 tc2(true);
 startAnnouncementListener();
}

window.NGTDashboard={
 manualAnimal:manualAnimal,
 manualOffspring:manualOffspring,
 toggleBestand:toggleBestand,
 toggleOffspring:toggleOffspring,
 openSmartDashboard:openSmartDashboard,
 migrateAllPhotos:migrateAllPhotos,
 acknowledgeAnnouncement:
  acknowledgeAnnouncement,
 openDueFeedSupplies:openDueFeedSupplies,
 updateBulkFeedSelection:updateBulkFeedSelection,
 toggleAllBulkFeed:toggleAllBulkFeed,
 saveBulkFeed:saveBulkFeed
};

NGT500.register(
 'dashboard',
 {
  render:render,
  afterRender:afterRender
 }
);

NGT500.register(
 'smartDashboard',
 {
  render:smartDashboardProxy
 }
);

NGT500.register(
 'bulkFeed',
 {render:renderBulkFeed,afterRender:updateBulkFeedSelection}
);

if(NGT500.on){
 NGT500.on(
  'store:changed',
  scheduleDataRefresh
 );

 NGT500.on(
  'firebase:auth',
  function(event){
   if(
    !event||
    !event.signedIn
   ){
    stopAnnouncementListener();
    return;
   }

   startAnnouncementListener();
  }
 );
}

})();
