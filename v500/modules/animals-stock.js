(function(){
'use strict';

const P=window.NGTAnimalsInternal;

if(!P){
 throw new Error(
  'NGTAnimalsInternal fehlt. '+
  'animals-core.js muss vor animals-stock.js geladen werden.'
 );
}

function backButton(args){
 if(args&&args.view==='archive'){
  if(args.status){
   return `
    <button onclick="NGT500.route('animals',{view:'archive'})">
     ‹ Archiv
    </button>
   `;
  }

  return `
   <button onclick="NGT500.route('animals')">
    ‹ Bestand
   </button>
  `;
 }

 if(args&&args.genus){
  return `
   <button
    data-group="${P.esc(args.group)}"
    onclick="NGT500.route('animals',{group:this.dataset.group})"
   >
    ‹ ${P.esc(args.group)}
   </button>
  `;
 }

 return `
  <button onclick="NGT500.route('dashboard')">
   ‹ Start
  </button>
 `;
}

function viewSwitch(view){
 const archive=view==='archive';

 return `
  <div
   class="tc2AnimalsViewSwitch"
   role="group"
   aria-label="Bestandsansicht"
  >
   <button
    class="${archive?'':'active'}"
    aria-pressed="${archive?'false':'true'}"
    onclick="NGT500.route('animals')"
   >
    Aktiv
   </button>

   <button
    class="${archive?'active':''}"
    aria-pressed="${archive?'true':'false'}"
    onclick="NGT500.route('animals',{view:'archive'})"
   >
    Archiv
   </button>
  </div>
 `;
}

function groups(){
 return P.countBy(P.allActive(),row=>row.a.animalGroup);
}

function groupTile(group,compact){
 const decoration=window.NGTTaxonomyUI?.illustrationFor(group.label,group.label)||NGT500.icon('stock');
 return `<button type="button" class="tc2StockGroup ${compact?'tc2StockGroupCompact':''}"
  data-group="${P.esc(group.label)}"
  onclick="NGT500.route('animals',{group:this.dataset.group})">
  <span class="tc2StockGroupIcon" aria-hidden="true">${decoration}</span>
  <span class="tc2StockGroupName" data-tc-i18n-skip>${P.esc(group.label)}</span>
  <strong>${group.count}</strong>
  ${compact?'':NGT500.icon('arrow')}
 </button>`;
}

function searchBox(){
 return `<div class="tc2StockSearch" role="search">
  ${NGT500.icon('search')}
  <input type="search" aria-label="Tier suchen" placeholder="Name, Tier-ID oder Art"
   oninput="NGTAnimals.search(this)">
 </div>`;
}

function searchableText(value){
 return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
}

function search(input){
 const page=input.closest('.tc2StockBrowse');
 const results=page.querySelector('.tc2StockSearchResults');
 const folders=page.querySelector('.tc2StockFolders');
 const terms=searchableText(input.value).trim().split(/\s+/).filter(Boolean);
 folders.hidden=terms.length>0;
 results.hidden=!terms.length;
 if(!terms.length){
  results.innerHTML='';
  return;
 }

 const archive=page.dataset.view==='archive';
 const rows=(archive?P.allArchived():P.allActive()).filter(function(row){
  const animal=row.a;
  const fields=searchableText([
   animal.name,animal.publicId,animal.displayId,NGTStore.animalId(animal),
   AnimalEngine.getScientificName(animal),animal.animalGroup,animal.genus,animal.species
  ].filter(Boolean).join(' '));
  return terms.every(term=>fields.includes(term));
 });

 results.innerHTML=rows.length
  ?animalIconGrid(rows,{showStatus:archive})
  :'<p class="tc2EmptyState">Keine passenden Tiere gefunden.</p>';
}

function browseHeading(title){
 return `<div class="tc2StockHead">
  <h1>${title}</h1>
  <button type="button" class="tc2StockQr" aria-label="QR-Scanner"
   onclick="NGT500.route('qr')">${NGT500.icon('qr')}</button>
 </div>`;
}

function folderGrid(items,onclick,group){
 if(!items.length){
  return `
   <div class="tc2EmptyState">
    <h3>Noch keine Einträge</h3>

    <p class="muted">
     Lege dein erstes Tier über die Startseite an.
    </p>
   </div>
  `;
 }

 return `
  <div class="tc2TaxGrid">
   ${items.map(function(item){
    return `
     <button
      class="tc2TaxFolder"
      data-animal-group="${P.esc(group||item.label)}"
      onclick="${P.esc(onclick(item))}"
     >
      <span>●●●</span>
      <b>${P.esc(item.label)}</b>

      <small>
       ${item.count}
       ${item.count===1?'Tier':'Tiere'}
      </small>
     </button>
    `;
   }).join('')}
  </div>
 `;
}

function animalIconGrid(rows,options){
 options=options||{};

 if(!rows.length){
  return `
   <div class="tc2EmptyState">
    <h3>Noch keine Tiere</h3>

    <p class="muted">
     In dieser Gattung ist noch kein Tier gespeichert.
    </p>
   </div>
  `;
 }

 return `
  <div class="tc2TaxAnimalGrid">
   ${rows.map(function(row){
    const animal=row.a;
    const photo=P.coverPhoto(animal);
    const source=P.photoSrc(photo,true);

    const image=source
     ?`
      <img
       src="${P.esc(source)}"
       alt="${P.esc(animal.name||'Tierfoto')}"
       loading="lazy"
      >
     `
     :'<span>📷</span>';

    const taxonomy=[
     animal.genus,
     animal.species
    ].filter(Boolean).join(' ');
    const status=options.showStatus
     ?P.archiveStatus(animal)
     :'';

    const conditions=AnimalEngine.activeSpecialConditions(animal);
    const labels=conditions.map(function(entry){
     const label=AnimalEngine.specialConditionLabel(entry);
     return entry.type==='custom'||!window.TCI18n?label:TCI18n.t(label);
    }).join(' · ');

    return `
     <button
      class="tc2TaxAnimal"
      data-animal-group="${P.esc(animal.animalGroup||'')}"
      ${status?`data-status="${P.esc(status)}"`:''}
      data-animal-id="${P.esc(NGTStore.animalId(animal))}"
      onclick="NGT500.route('profile',{animalId:this.dataset.animalId})"
     >
      <div>${image}</div>
      <b>${P.esc(animal.publicId||animal.displayId||'')}</b>
      <strong>${P.esc(animal.name||'Unbenannt')}</strong>
      <small>${P.esc(taxonomy||animal.animalGroup||'')}</small>
      ${conditions.length?`<small title="${P.esc(labels)}"><span>Besonderheiten</span> · <span data-tc-i18n-skip>${P.esc(labels)}</span></small>`:''}
      ${status?`<span class="tc2TaxAnimalStatus" data-status="${P.esc(status)}">${P.esc(status)}</span>`:''}
     </button>
    `;
   }).join('')}
  </div>
 `;
}

function archiveIcon(status){
 const icons={
  Reserviert:'🔒',
  Verkauft:'✓',
  Abgegeben:'↗',
  Verstorben:'🕯',
  Archiv:'▣'
 };

 return icons[status]||'▣';
}

function archiveFolderGrid(items){
 if(!items.length){
  return `
   <div class="tc2EmptyState">
    <h3>Archiv ist leer</h3>

    <p class="muted">
     Sobald ein Tier einen inaktiven Status erhält,
     wird hier automatisch ein passender Ordner angelegt.
    </p>
   </div>
  `;
 }

 return `
  <div class="tc2TaxGrid tc2ArchiveFolderGrid">
   ${items.map(function(item){
    return `
     <button
      class="tc2TaxFolder tc2ArchiveFolder"
      data-status="${P.esc(item.label)}"
      onclick="NGT500.route('animals',{view:'archive',status:'${P.jsArg(item.label)}'})"
     >
      <span>${archiveIcon(item.label)}</span>
      <b>${P.esc(item.label)}</b>

      <small>
       ${item.count}
       ${item.count===1?'Tier':'Tiere'}
      </small>
     </button>
    `;
   }).join('')}
  </div>
 `;
}

function archiveView(args){
 const all=P.allArchived();
 const requested=AnimalEngine.canonicalStatus(
  args.status||''
 );
 const folders=P.archiveStatuses(all);
 const status=folders.some(function(item){
  return item.label===requested;
 })
  ?requested
  :'';
 const rows=status
  ?all.filter(function(row){
   return P.archiveStatus(row.a)===status;
  })
  :all;

 if(!status){
  return `<section class="tc2AnimalsPage tc2AnimalsArchive tc2StockBrowse" data-view="archive">
   ${browseHeading('Bestand')}
   ${searchBox()}
   ${viewSwitch('archive')}
   <div class="tc2StockFolders">${archiveFolderGrid(folders)}</div>
   <div class="tc2StockSearchResults" hidden></div>
  </section>`;
 }

 return `
  <div class="tc2PageCard tc2AnimalsPage tc2AnimalsArchive">
   <div class="tc2PageHead">
    <div>
     ${backButton({view:'archive',status:status})}
     <h2>${P.esc(status)}</h2>
     <p class="muted">${rows.length} ${rows.length===1?'Tier':'Tiere'}</p>
    </div>
   </div>

   ${viewSwitch('archive')}
   ${animalIconGrid(rows,{showStatus:true})}
  </div>
 `;
}

function render(args){
 args=args||{};

 if(args.view==='archive'){
  return archiveView(args);
 }

 const group=args.group||'';
 const genus=args.genus||'';
 const all=P.allActive();

 if(!group){
  const items=groups();
  return `<section class="tc2AnimalsPage tc2StockBrowse">
   ${browseHeading('Bestand')}
   ${searchBox()}
   ${viewSwitch('active')}
   <div class="tc2StockFolders">
    ${items.length?`<div class="tc2StockGroupList">
     ${items.map(group=>groupTile(group,false)).join('')}
    </div>`:'<p class="tc2EmptyState">Noch keine Tiere im Bestand.</p>'}
   </div>
   <div class="tc2StockSearchResults" hidden></div>
  </section>`;
 }

 const groupRows=all.filter(function(row){
  return (
   String(row.a.animalGroup||'Unsortiert')===
   String(group)
  );
 });

 if(
  group&&
  !genus
 ){
  const genusRows=P.countBy(
   groupRows,
   function(row){
    return row.a.genus||'Ohne Gattung';
   }
  );

  return `
   <div class="tc2PageCard tc2AnimalsPage">
    <div class="tc2PageHead">
     <div>
      ${backButton({group:group})}
      <h2>${P.esc(group)}</h2>
      <p class="muted">Wähle eine Gattung.</p>
     </div>
    </div>

    ${viewSwitch('active')}

    ${folderGrid(
     genusRows,
     function(item){
      return (
       "NGT500.route('animals',{group:'"+
       P.jsArg(group)+
       "',genus:'"+
       P.jsArg(item.label)+
       "'})"
      );
     },
     group
    )}
   </div>
  `;
 }

 const animalRows=groupRows.filter(function(row){
  return (
   String(row.a.genus||'Ohne Gattung')===
   String(genus)
  );
 });

 return `
  <div class="tc2PageCard tc2AnimalsPage">
   <div class="tc2PageHead">
    <div>
     ${backButton({
      group:group,
      genus:genus
     })}

     <h2>${P.esc(genus)}</h2>

     <p class="muted">
      ${P.esc(group)} · ${animalRows.length}
      ${animalRows.length===1?'Tier':'Tiere'}
     </p>
    </div>
   </div>

   ${viewSwitch('active')}

   ${animalIconGrid(animalRows)}
  </div>
 `;
}

P.stock={
 render:render,
 archiveView:archiveView,
 groups:groups,
 groupTile:groupTile,
 search:search
};

})();
