(function(){
'use strict';

const P=window.NGTProfileInternal;

if(!P){
 throw new Error(
  'NGTProfileInternal fehlt. '+
  'profile-core.js muss vor profile.js geladen werden.'
 );
}

const requiredModules=[
 'history',
 'food',
 'health',
 'passport',
 'photos'
];

requiredModules.forEach(function(name){
 if(!P[name]){
  throw new Error(
   'Profil-Modul fehlt: '+name
  );
 }
});

function feedingRecommendationCard(
 recommendation,
 schedule
){
 const value=
  recommendation||{
   available:false,
   state:'incomplete',
   icon:'🍽️',
   heading:'Futterempfehlung',
   primary:'Noch nicht sicher berechenbar',
   intervalText:
    'Tierart, Gewicht oder Schlupfdatum ergänzen',
   nextLabel:'Nächste Fütterung',
   nextText:'Noch nicht berechenbar',
   basis:
    'Erforderliche Tierdaten ergänzen.',
   note:
    'Orientierung ersetzt keine individuelle tierärztliche Beratung.'
  };

 return `
  <section
   class="
    tc2FeedingRecommendation
    ${P.esc(value.state||'incomplete')}
   "
  >
   <div
    class="tc2FeedingRecommendationIcon"
    aria-hidden="true"
   >
    ${P.esc(value.icon||'🍽️')}
   </div>

   <div class="tc2FeedingRecommendationMain">
    <h3>
     ${P.esc(
      value.heading||
      'Futterempfehlung'
     )}
    </h3>

    <div class="tc2FeedingRecommendationWarning" role="note">
     Hinweis: Diese Empfehlung ersetzt nicht die individuellen Futtergewohnheiten deines Tieres.
    </div>

    <strong class="tc2FeedingRecommendationPrimary">
     ${P.esc(value.primary||'-')}
    </strong>

    <span class="tc2FeedingRecommendationInterval">
     ${P.esc(value.intervalText||'-')}
    </span>

    ${
     value.detail
      ?`<small class="tc2FeedingRecommendationDetail">${P.esc(value.detail)}</small>`
      :''
    }
   </div>

   <div class="tc2FeedingRecommendationMeta">
    <div class="tc2FeedingRecommendationNext">
     <span aria-hidden="true">🗓️</span>

     <span>
      ${P.esc(
       (schedule.retryOn?'Nächster Fütterungsversuch':'')||
       value.nextLabel||
       'Nächste Fütterung'
      )}:
     </span>

     <b>
      ${P.esc(schedule.retryOn
       ?NGT500.formatDate(schedule.retryOn)
       :schedule.paused?'Erinnerungen ausgesetzt':value.nextText||'-')}
     </b>
    </div>

    <small class="tc2FeedingRecommendationBasis">
     ${P.esc(value.basis||'')}
    </small>

    ${
     value.note
      ?`<small class="tc2FeedingRecommendationNote">${P.esc(value.note)}</small>`
      :''
    }
   </div>
  </section>
 `;
}

const careTabs={
 feeds:{label:'Füttern',icon:'🍽️'},
 sheds:{label:'Häutung',icon:'🦴'},
 weights:{label:'Wiegen',icon:'⚖️'}
};

function careActions(tab){
 return `<div class="tc2ProfileQuickCare" role="group" aria-label="Pflege erfassen">
  ${Object.entries(careTabs).map(([key,action])=>`
   <button type="button" aria-pressed="${tab===key}" onclick="NGTProfile.setTab('${key}')">
    <span aria-hidden="true">${action.icon}</span><span>${action.label}</span>
   </button>
  `).join('')}
 </div>`;
}

function activeConditions(animal){
 const entries=AnimalEngine.activeSpecialConditions(animal);
 if(!entries.length)return '';
 const schedule=AnimalEngine.specialFeedingSchedule(animal);
 const labels=entries.map(function(entry){
  const label=AnimalEngine.specialConditionLabel(entry);
  return entry.type==='custom'||!window.TCI18n?label:TCI18n.t(label);
 });
 const target=P.esc(JSON.stringify({animalId:NGTStore.animalId(animal)}));
 return `<button type="button" class="tc2ProfileConditions"
  onclick="NGT500.route('specialConditions',${target})">
  <span data-tc-i18n-skip>${P.esc(labels.join(' · '))}</span>
  ${schedule.retryOn?`<small><span>Nächster Fütterungsversuch</span> · ${P.esc(NGT500.formatDate(schedule.retryOn))}</small>`:
   schedule.paused?'<small>Erinnerungen ausgesetzt</small>':''}
  ${NGT500.icon('arrow')}
 </button>`;
}

function profileSections(tab){
 return `<div class="tc2ProfileSections" role="group" aria-label="Profilansicht">
  <button type="button" aria-pressed="${tab==='overview'}" onclick="NGTProfile.setTab('overview')">Übersicht</button>
  <button type="button" aria-pressed="${tab==='life'}" onclick="NGTProfile.setTab('life')">Chronik</button>
 </div>`;
}

function profileHistory(animal){
 const filters={feed:'Fütterung',shed:'Häutung',weight:'Gewicht',health:'Gesundheit',care:'Pflegeaufgaben'};
 const requested=P.getContext().kind;
 const kind=Object.hasOwn(filters,requested)?requested:'';
 const events=AnimalEngine.historyEvents(animal,kind?{types:[kind]}:undefined);
 const savedId=P.getContext().savedId;
 const saved=savedId?events.find(row=>row.entry?.id===savedId):null;
 return `<section class="tc2SubCard tc2ProfileChronicle">
  <h3>Chronik</h3>
  ${saved?`<div class="tc2ProfileSaved" role="status">
   <div><strong>Gerade gespeichert</strong>${NGTCareUI.historyRow(saved)}</div>
   ${P.getContext().returnTo?.name==='smartDashboard'
    ?'<button type="button" onclick="NGTProfile.goBack()">Zu den Aufgaben</button>':''}
  </div>`:''}
  <label><span>Einträge filtern</span>
   <select onchange="NGTProfile.setTab('life',this.value)">
    <option value="">Alle Einträge</option>
    ${Object.entries(filters).map(([key,label])=>
     `<option value="${key}" ${key===kind?'selected':''}>${label}</option>`).join('')}
   </select>
  </label>
  ${events.length?(saved?events.filter(row=>row!==saved):events).map(NGTCareUI.historyRow).join(''):
   '<p class="muted">Keine Einträge.</p>'}
 </section>`;
}

function render(args){
 P.photos.closePhotoViewer();
 P.setContext(args);

 const animal=P.current();

 if(!animal){
  return (
   '<div class="tc2PageCard tc2EmptyState">'+
    'Tier nicht gefunden.'+
    '<button type="button" onclick="NGTProfile.goBack()">Zum Bestand</button>'+
   '</div>'
  );
 }

 P.ensure(animal);

 const context=P.getContext();
 const editRoute=
  window.NGTIdManager&&
  NGTIdManager.isOffspring&&
  NGTIdManager.isOffspring(animal)
   ?'offspring'
   :'animals';

 const tab=P.getTab();
 const healthStatus=P.health.healthStatus(animal);

 const id=
  animal.publicId||
  animal.displayId||
  animal.uuid||
  '-';

 const scientificName=
  P.scientificName(animal);
 const inactive=!AnimalEngine.isActiveAnimal(animal);
 const backLabel=P.returnLabel(P.returnRoute(animal,context));

 return `
  <div
   class="
    tc2PageCard
    tc2ProfilePage
    tc2ProfileV4
   "
  >
   <div class="tc2ProfileTopBar">
    <button
     class="tc2ProfileTopBack"
     type="button"
     onclick="NGTProfile.goBack()"
    >
     <span aria-hidden="true">‹</span> ${backLabel}
    </button>

    <div
     class="
      tc2ProfileTopStatus
      ${healthStatus.cls}
     "
    >
     ${healthStatus.icon}
     ${P.esc(healthStatus.txt)}
    </div>
   </div>

   <section class="tc2ProfileIdentity">
    <b class="tc2ProfilePublicId">
     ${P.esc(id)}
    </b>

    ${
     animal.name
      ?`<h2>${P.esc(animal.name)}</h2>`
      :''
    }

    <h3>
     ${P.esc(P.sexCode(animal.sex))}
    </h3>

    <h3 class="tc2ProfileScientific">
     ${P.esc(scientificName)}
    </h3>

    ${
     animal.morph
      ?`<p>${P.esc(animal.morph)}</p>`
      :''
    }

    <small>
     ${P.esc(
      animal.animalGroup||
      'Unsortiert'
     )}
    </small>
   </section>

   ${
    inactive
     ?`
      <div
       class="tc2ProfileArchiveNotice"
       data-status="${P.esc(AnimalEngine.canonicalStatus(animal.status))}"
      >
       <span>Archiviert</span>

       <div>
        <b>${P.esc(AnimalEngine.canonicalStatus(animal.status))}</b>
        <small>
         Das Profil und alle bisherigen Einträge bleiben erhalten.
        </small>
       </div>
      </div>
     `
     :''
   }

   ${activeConditions(animal)}
   ${NGTBreeding.spiderProfile(animal)}
   ${careActions(tab)}
   ${profileSections(tab)}

   <div class="tc2ProfileBody" id="tc2ProfileContent">
    ${body(animal)}
   </div>

   <details class="tc2ProfileMore" ${['docs','photos','health','qr','analysis','charts','care'].includes(tab)?'open':''}>
    <summary>Mehr zum Tier</summary>
    <section class="tc2ProfileActionGrid tc2ProfileMenuList">
     ${P.action(
      '✏️',
      'Bearbeiten',
      context.animalId
       ?`NGT500.route('${editRoute}',{editId:'${P.jsArg(context.animalId)}'})`
       :`NGT500.route('${editRoute}',{edit:${context.i}})`
     )}

     ${P.action(
      '📷',
      'Fotos',
      "NGTProfile.setTab('photos')"
     )}

     ${P.action(
      '🩺',
      'Gesundheit',
      "NGTProfile.setTab('health')"
     )}

     ${P.action('✓','Pflegeaufgaben',"NGTProfile.setTab('care')")}
     ${NGTCareUI.spider(animal)&&!inactive&&!/männ|maenn|^male$/i.test(animal.sex||'')
      ?P.action('⚭','Verpaarung',
       `NGT500.route('breeding',${P.esc(JSON.stringify({spiderProjects:NGTStore.animalId(animal)}))})`)
      :''}
     ${P.managementActions(animal)}
    </section>

   </details>

   ${!inactive?feedingRecommendationCard(
    window.FeedingRecommendationEngine
     ?FeedingRecommendationEngine.recommendation(animal,NGTStore.foodInventory())
     :null,
    AnimalEngine.specialFeedingSchedule(animal)
   ):''}
  </div>
 `;
}

function body(animal){
 const tab=P.getTab();

 if(tab==='overview'){
  return overview(animal);
 }

 if(tab==='life'){
  return profileHistory(animal);
 }

 if(tab==='docs'){
  return P.passport.docs(animal);
 }

 if(tab==='care'){
  return NGTCareUI.careSchedule(animal);
 }

 if(tab==='feeds'){
  return (
   P.food.feedForm(animal)+
   P.food.feedList(animal)
  );
 }

 if(tab==='sheds'){
  return (
   P.history.shedForm(animal)+
   P.history.shedList(animal)
  );
 }

 if(tab==='weights'){
  return (
   P.history.weightForm()+
   P.history.weightList(animal)
  );
 }

 if(tab==='photos'){
  return P.photos.photos(animal);
 }

 if(tab==='health'){
  return P.health.health(animal);
 }

 if(tab==='charts'){
  return P.history.charts(animal);
 }

 if(tab==='analysis'){
  return analysis(animal);
 }

 if(tab==='qr'){
  return P.passport.qrView(animal);
 }

 return '';
}

function overview(animal){
 const feed=P.latest(animal.feeds);
 const shed=P.latest(animal.sheds);
 const weight=P.latest(animal.weights);
 const cover=P.photos.photoSrc(P.photos.profilePhoto(animal),true);
 const date=entry=>entry?NGT500.formatDate(entry.date||entry.d):'';
 return `<section class="tc2SubCard">
  <h3>Übersicht</h3>
  <dl class="tc2ProfileCareSummary">
   <dt>Letzte Fütterung</dt>
   <dd>${feed?`${P.esc(date(feed))} · ${P.esc(AnimalEngine.formatFeedEvent(feed))}`:'–'}</dd>
   <dt>Letzte Häutung</dt>
   <dd>${shed?P.esc(date(shed)):'–'}</dd>
   <dt>Gewicht</dt>
   <dd>${weight?`${P.esc(weight.weight)} g · ${P.esc(date(weight))}`:animal.weight?`${P.esc(animal.weight)} g`:'–'}</dd>
   <dt>Alter</dt>
   <dd>${P.esc(P.age(animal.birth))}</dd>
   <dt>Status</dt>
   <dd>${P.esc(animal.status==='Bestand'?'Im Bestand':(animal.status||'–'))}</dd>
   ${animal.note?`<dt>Notizen</dt><dd data-tc-i18n-skip>${P.esc(animal.note)}</dd>`:''}
  </dl>
 </section>
 ${NGTCareUI.spiderOverview(animal)}
 ${cover?`<button type="button" class="tc2ProfileHero" aria-label="Tierfoto öffnen" onclick="NGTProfile.openCoverPhoto()">
  <img class="tc2ProfileHeroImage" src="${P.esc(cover)}" alt="">
 </button>`:''}`;
}

function analysis(animal){
 const refused=
  (animal.feeds||[])
   .filter(function(feed){
    return feed.accepted===false;
   })
   .length;

 const accepted=
  (animal.feeds||[])
   .filter(function(feed){
    return feed.accepted!==false;
   })
   .length;

 const sortedWeights=
  AnimalEngine.sortHistory(
   animal.weights,
   'asc'
  );

 const firstWeight=
  sortedWeights[0];

 const lastWeight=
  sortedWeights[
   sortedWeights.length-1
  ];

 let difference='-';

 if(
  firstWeight&&
  lastWeight&&
  firstWeight!==lastWeight
 ){
  difference=(
   Number(lastWeight.weight)-
   Number(firstWeight.weight)
  )+'g';
 }

 return `
  <div class="tc2SubCard">
   <h3>Analyse</h3>

   <div class="tc2InfoRows">
    <div>
     <b>Gefressen</b>
     <span>${accepted}</span>
    </div>

    <div>
     <b>Verweigert</b>
     <span>${refused}</span>
    </div>

    <div>
     <b>Gewichtsveränderung</b>

     <span>
      ${P.esc(difference)}
     </span>
    </div>

    <div>
     <b>Status</b>

     <span>
      ${P.esc(
       P.health
        .healthStatus(animal)
        .txt
      )}
     </span>
    </div>
   </div>
  </div>
 `;
}

function setTab(tab,kind,savedId){
 P.setTab(tab,kind,savedId);
 if(tab!=='overview'){
  document.getElementById('tc2ProfileContent')?.scrollIntoView({block:'start'});
 }
}

function goBack(){
 NGT500.backTo(P.returnRoute(P.current(),P.getContext()));
}

function finishCare(kind,event){
 setTab('life',kind,event?.id);
}

function afterRender(){
 const animal=P.current();
 const tab=P.getTab();

 if(tab==='feeds'){
  P.food.updateFeedStockStatus();
 }

 P.passport.afterRender(animal);
}

window.NGTProfile={
 setTab:setTab,
 goBack:goBack,
 finishCare:finishCare,

 addPhoto:
  P.photos.addPhoto,

 migratePhotos:
  P.photos.migratePhotos,

 setCover:
  P.photos.setCover,

 deletePhoto:
  P.photos.deletePhoto,

 openCoverPhoto:
  P.photos.openCoverPhoto,

 openPhoto:
  P.photos.openPhoto,

 previousPhoto:
  P.photos.previousPhoto,

 nextPhoto:
  P.photos.nextPhoto,

 closePhotoViewer:
  P.photos.closePhotoViewer,

 addFeed:
  P.food.addFeed,

 addShed:
  P.history.addShed,

 addWeight:
  P.history.addWeight,

 addHealth:
  P.health.addHealth,

 deleteEntry:
  P.history.deleteEntry,

 updateFeedStockStatus:
  P.food.updateFeedStockStatus
};

NGT500.register('profile',{
 render:render,
 afterRender:afterRender
});

})();
