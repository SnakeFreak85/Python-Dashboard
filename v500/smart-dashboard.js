(function(){
'use strict';

function esc(value){
 return NGT500.esc(value||'');
}

function jsArg(value){
 return String(value||'')
  .replace(/\\/g,'\\\\')
  .replace(/'/g,"\\'");
}

function dateLabel(value){
 return window.NGTDateDisplay?NGTDateDisplay.format(value||''):String(value||'');
}

function profileRouteArgs(row){
 const tab=row.care?'care':row.type==='Gewicht'?'weights':'feeds';
 const target=row.animalId
  ?{animalId:row.animalId,tab}
  :{t:row.t,i:row.i,tab};
 return esc(JSON.stringify(target));
}

function feedEnabled(animal){
 return CareRulesEngine.feedEnabled(
  animal
 );
}

function weightEnabled(animal){
 return CareRulesEngine.weightEnabled(
  animal
 );
}

function feedInterval(animal){
 return CareRulesEngine.feedInterval(
  animal
 );
}

function weightInterval(animal){
 return CareRulesEngine.weightInterval(
  animal
 );
}

function donutStyle(
 groups,
 total
){
 if(!total){
  return '';
 }

 const colors=[
  '#63d93f',
  '#2f86e8',
  '#8b3bd6',
  '#ff9500'
 ];

 let start=0;

 const parts=
  groups.map(function(group,index){
   const degrees=
    (
     group.count/
     total
    )*
    360;

   const part=
    colors[
     index%
     colors.length
    ]+
    ' '+
    start+
    'deg '+
    (
     start+
     degrees
    )+
    'deg';

   start+=degrees;

   return part;
  });

 return (
  'style="background:conic-gradient('+
  parts.join(',')+
  ')"'
 );
}

function kpi(
 icon,
 number,
 label,
 sub,
 className,
 action
){
 const tag=action?'button':'div';

 return `
  <${tag}
   class="tc2SDkpi ${className||''} ${action?'tc2SDkpiAction':''}"
   ${
    action
     ?`type="button" onclick="${action}" aria-label="${esc(label)} öffnen"`
     :''
   }
  >
   <span>${icon}</span>
   <b>${number}</b>
   <small>${esc(label)}</small>
   ${sub?`<em>${esc(sub)}</em>`:''}
  </${tag}>
 `;
}

function taskRow(
 row,
 index,
 closeModal
){
 return `
  <button
   class="tc2SDtask"
   onclick="${
    closeModal
     ?'NGT500.closeModal(false);'
     :''
   }NGT500.route('profile',${profileRouteArgs(row)})"
  >
   <span>
    ${
     index%3===0
      ?'🟣'
      :index%3===1
       ?'🟢'
       :'⚡'
    }
   </span>

   <div>
    <b>${esc(row.name)}</b>
    <small ${row.care?'data-tc-i18n-skip':''}>${esc(row.type)}</small>
   </div>

   <em>heute</em>
   <i>›</i>
  </button>
 `;
}

function dueTasks(){
 return [
  ...NGTDashboardData.plannedFeeds(0),
  ...NGTDashboardData.plannedWeights(0),
  ...NGTDashboardData.plannedCare()
 ];
}

function openDueTasks(){
 const today=dueTasks();

 NGT500.modal(
  `
   <div class="tc2SDdueDialog">
    <h2>Heute fällig</h2>
    <p>
     ${
      today.length
       ?today.length+
        (
         today.length===1
          ?' Aufgabe benötigt heute deine Aufmerksamkeit.'
          :' Aufgaben benötigen heute deine Aufmerksamkeit.'
        )
       :'Heute ist keine Aufgabe fällig.'
     }
    </p>

    <div class="tc2SDdueList">
     ${
      today.length
       ?today.map(function(row,index){
        return taskRow(row,index,true);
       }).join('')
       :`
        <div class="tc2SDempty">
         Heute nichts fällig.
        </div>
       `
     }
    </div>

    <button
     class="tc2SDdueClose tc2ModalInitial"
     type="button"
     onclick="NGT500.closeModal(false)"
    >
     Schließen
    </button>
   </div>
  `,
  {
   label:'Heute fällige Aufgaben',
   className:'tc2SDdueModal'
  }
 );
}

function foodRow(item){
 const normalized=
  FoodInventoryEngine
   .normalizeItem(item);
 const quantity=
  FoodInventoryEngine
   .quantity(normalized);
 const stockStatus=
  FoodInventoryEngine
   .status(normalized);

 return `
  <button
   class="tc2SDfood"
   onclick="NGT500.route('food',{view:'restock'})"
  >
   <div class="tc2SDfoodImg">
    🥩
   </div>

   <div>
    <b>
     ${esc(
      item.label||
      item.name
     )}
    </b>

    <small>
     Bestand: ${quantity} ${esc(normalized.unit)}
    </small>
   </div>

   <em class="${stockStatus.needsRestock?'warn':''}">
    ${stockStatus.text.toUpperCase()}
   </em>

   <i>›</i>
  </button>
 `;
}

function specialConditionsCard(animals){
 const rows=animals.flatMap(function(row){
  const animalId=NGTStore.animalId(row.a);
  const action=esc(JSON.stringify({animalId}));
  return AnimalEngine.activeSpecialConditions(row.a).map(function(entry){
   return `<button type="button" class="tc2SDtask" onclick="NGT500.route('specialConditions',${action})">
    <span aria-hidden="true">⚑</span>
    <div>
     <b data-tc-i18n-skip>${esc(AnimalEngine.getName(row.a))}</b>
     <small ${entry.type==='custom'?'data-tc-i18n-skip':''}>${esc(AnimalEngine.specialConditionLabel(entry))}</small>
     ${entry.retryOn?`<small><span>Nächster Fütterungsversuch</span> · ${esc(dateLabel(entry.retryOn))}</small>`:''}
     ${entry.pauseFeeding?'<small>Erinnerungen ausgesetzt</small>':''}
    </div>
    <i>›</i>
   </button>`;
  });
 });
 return rows.length?`
  <section class="tc2SDcard tc2SDactionCard">
   <div class="tc2SDcardHead"><h3>Aktive Besonderheiten</h3></div>
   ${rows.join('')}
  </section>`:'';
}

function render(){
 const all=
  NGTDashboardData.activeAnimals();
 const docs=
  NGTDashboardData.documents();
 const groups=
  NGTDashboardData.groupRows();

 const today=dueTasks();

 const low=
  NGTDashboardData.lowFood();
 const activities=
  NGTDashboardData.recentActivities();
 const breeding=
  NGTDashboardData.breedingProjects?NGTDashboardData.breedingProjects():[];

 const total=all.length;

 return `
  <section class="tc2SD">
   <h1>Aufgaben</h1>

   <div class="tc2SDkpis">
    ${kpi(
     '●●●',
     total,
     'Tiere',
     '',
     'green'
    )}

    ${kpi(
     '▣',
     today.length,
     'Heute fällig',
     today.length
      ?today.length+' Aufgaben'
      :'',
     'orange',
     'NGTSmartDashboard.openDueTasks()'
    )}

    ${kpi(
     '⌂',
     low.length,
     'Nachkaufen',
     low.length
      ?low.length+' Bestände'
      :'Alles ausreichend',
     low.length?'orange':'green'
    )}

    ${kpi(
     '▱',
     docs.length,
     'Dokumente',
     '',
     'blue'
    )}
   </div>

   <section class="tc2SDcard tc2SDactionCard tc2SDtasksCard">
    <div class="tc2SDcardHead">
     <h3>Heute fällig</h3>

     ${
      today.length
       ?`
        <button onclick="NGTSmartDashboard.openDueTasks()">
         Alle anzeigen ›
        </button>
       `
       :''
     }
    </div>
    ${NGTDashboardData.plannedFeeds(0).length?`<button type="button" class="tc2DueBulk"
     onclick="NGTDashboard.openDueFeedSupplies()">Benötigte Futtertiere</button>
     <button type="button" class="tc2DueBulk"
     onclick="NGT500.route('bulkFeed',{due:true})">Fällige Fütterungen erfassen</button>`:''}

    ${
     today.length
      ?today
       .slice(0,3)
       .map((row,index)=>taskRow(row,index,false))
       .join('')+
       (
        today.length>3
         ?`
          <button
           class="tc2SDmore"
           onclick="NGTSmartDashboard.openDueTasks()"
          >
           + ${today.length-3} weitere anzeigen
          </button>
         `
         :''
       )
      :`
       <div class="tc2SDempty">
        Heute nichts fällig.
       </div>
      `
    }
   </section>

   ${specialConditionsCard(all)}

   ${breeding.length?`
   <section class="tc2SDcard tc2SDbreedingCard">
    <div class="tc2SDcardHead">
     <h3>Zuchtprojekte</h3>
     <button onclick="NGT500.route('breeding')">Alle anzeigen ›</button>
    </div>
    <div class="tc2SDbreedingRows">
     ${breeding.slice(0,3).map(function(plan){
      const detail=plan.offspringRemaining
       ?plan.offspringRemaining+' Nachzuchten noch anzulegen'
       :(plan.expectedDate?'Erwartet: '+dateLabel(plan.expectedDate):plan.statusLabel);
      return `<button onclick="NGT500.route('breeding',{id:'${jsArg(plan.id)}'})">
       <span>⚭</span>
       <div><b>${esc(plan.title)}</b><small>${esc(detail)}</small></div>
       <em>${esc(plan.statusLabel)}</em><i>›</i>
      </button>`;
     }).join('')}
    </div>
   </section>`:''}

   <section class="tc2SDcard tc2SDactionCard tc2SDfoodCard">
    <div class="tc2SDcardHead">
     <h3>Futter nachkaufen</h3>

     <button onclick="NGT500.route('food',{view:'restock'})">
      Alle anzeigen ›
     </button>
    </div>

    ${
     low.length
      ?low
       .slice(0,3)
       .map(foodRow)
       .join('')
      :`
       <div class="tc2SDempty">
        Alle Futterbestände sind ausreichend.
       </div>
      `
   }
   </section>

   <section class="tc2SDcard tc2SDactivityCard">
    <div class="tc2SDcardHead">
     <h3>Aktivitäten</h3>
    </div>

    ${
     activities.length
      ?activities.map(function(activity){
       return `
        <div class="tc2SDactivity">
         <span>${activity.icon}</span>

         <div>
          <b>${esc(activity.title)}</b>
          <small>${esc(activity.sub)}</small>
         </div>
        </div>
       `;
      }).join('')
      :`
       <div class="tc2SDempty">
        Noch keine Aktivitäten vorhanden.
       </div>
      `
   }
   </section>

   <section class="tc2SDcard tc2SDstockCard">
    <div class="tc2SDcardHead">
     <h3>Bestand nach Tierart</h3>

     <button onclick="NGT500.route('animals')">
      Alle anzeigen ›
     </button>
    </div>

    ${
     groups.length
      ?`
       <div class="tc2SDdonutRow">
        <div
         class="tc2SDdonut"
         ${donutStyle(groups,total)}
        >
         <div>
          <b>${total}</b>
          <span>Gesamt</span>
         </div>
        </div>

        <div class="tc2SDlegend">
         ${groups.map(function(group,index){
          return `
           <button
            onclick="NGT500.route('animals',{group:'${String(group.label).replace(/\\/g,'\\\\').replace(/'/g,"\\'")}'})"
           >
            <i class="c${index%4}"></i>
            <span>${esc(group.label)}</span>
            <b>${group.count}</b>
           </button>
          `;
         }).join('')}
        </div>
       </div>
      `
      :`
       <div class="tc2SDempty">
        Noch keine Tiere im Bestand.
       </div>
      `
    }
   </section>

  </section>
 `;
}

function foodDemandGroupCard(group){
 return `<button class="tc2FoodDemandGroup" onclick="NGT500.route('foodDemand',{group:'${jsArg(group.label)}'})">
  <span>🥩</span>
  <div>
   <b>${esc(group.label)}</b>
   <small>${group.animalCount} ${group.animalCount===1?'Tier':'Tiere'} · ${group.items.length} ${group.items.length===1?'Futterart':'Futterarten'}</small>
  </div>
  <strong>${group.totalQuantity} Stück</strong>
  <i>›</i>
 </button>`;
}

function foodDemandItemRow(item){
 return `<article class="tc2FoodDemandItem">
  <div>
   <b>${esc(item.label)}</b>
   <small>${item.animalCount} ${item.animalCount===1?'Tier':'Tiere'} mit diesem Standardfutter</small>
  </div>
  <div>
   <strong>${item.quantity} ${esc(item.unit)}</strong>
   <small>pro Fütterungsrunde</small>
  </div>
  <em>${item.stock===null?'Nicht im Futterbestand':'Bestand: '+item.stock+' '+esc(item.unit)}</em>
 </article>`;
}

function renderFoodDemand(args){
 args=args||{};

 const groupName=String(args.group||'');
 const groups=NGTDashboardData.foodDemandRows();

 if(!groupName){
  const missing=groups.reduce(function(total,group){
   return total+group.missingCount;
  },0);

  return `<section class="tc2PageCard tc2FoodDemandPage">
   <div class="tc2FoodDemandHero">
    <span>🥩</span>
    <div>
     <h2>Futterbedarf</h2>
     <p>Benötigte Futtertiere pro Fütterungsrunde, automatisch aus dem Standardfutter deiner aktiven Tiere berechnet.</p>
    </div>
   </div>

   ${missing?`<div class="tc2FoodDemandWarning">⚠ ${missing} ${missing===1?'Tier hat':'Tiere haben'} kein Standardfutter hinterlegt.</div>`:''}

   <div class="tc2FoodDemandGroups">
    ${groups.length
     ?groups.map(foodDemandGroupCard).join('')
     :'<div class="tc2SDempty">Noch keine aktiven Tiere vorhanden.</div>'}
   </div>
  </section>`;
 }

 const group=groups.find(function(row){
  return row.label===groupName;
 });

 if(!group){
  return `<section class="tc2PageCard tc2FoodDemandPage">
   <div class="tc2SDempty">Tiergruppe nicht gefunden.</div>
  </section>`;
 }

 return `<section class="tc2PageCard tc2FoodDemandPage">
  <div class="tc2FoodDemandHero compact">
   <span>🥩</span>
   <div>
    <h2>${esc(group.label)}</h2>
    <p>Futterbedarf pro Fütterungsrunde</p>
   </div>
   <strong>${group.totalQuantity} Stück</strong>
  </div>

  ${group.missingCount?`<div class="tc2FoodDemandWarning">⚠ ${group.missingCount} ${group.missingCount===1?'Tier hat':'Tiere haben'} kein Standardfutter hinterlegt.</div>`:''}

  <div class="tc2FoodDemandItems">
   ${group.items.length
    ?group.items.map(foodDemandItemRow).join('')
    :'<div class="tc2SDempty">Für diese Tiergruppe ist noch kein Standardfutter hinterlegt.</div>'}
  </div>
 </section>`;
}

window.NGTSmartDashboard={
 render:render,
 renderFoodDemand:renderFoodDemand,
 dueTasks:dueTasks,
 openDueTasks:openDueTasks,
 feedEnabled:feedEnabled,
 weightEnabled:weightEnabled,
 feedInterval:feedInterval,
 weightInterval:weightInterval
};

if(window.NGT500){
 NGT500.register(
  'smartDashboard',
  {
   render:render
  }
 );

 NGT500.register(
  'foodDemand',
  {
   render:renderFoodDemand
  }
 );
}

})();
