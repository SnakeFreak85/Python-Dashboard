(function(){
'use strict';

const TEST_MODE=
  new URLSearchParams(window.location.search)
    .get('tcTest')==='1';
const KEY=TEST_MODE
  ?'terracontrol_test_data_v1'
  :'spd_v53';
const LAST_SAVE_KEY=TEST_MODE
  ?'terracontrol_test_last_local_save_v1'
  :'terracontrol_last_local_save_v1';
const APP_VERSION='1.0.4-rc.11';
const LEGACY_SETTINGS_KEY=TEST_MODE
  ?'terracontrol_test_settings_v1'
  :'terracontrol_settings_v1';
const LEGACY_SELLER_KEY=TEST_MODE
  ?'terracontrol_test_seller_profile_v1'
  :'ngt_seller_profile_v1';

const LEGACY_TYPES=['koenig','boas','geckos','spinnen'];

const LEGACY_LABELS={
  koenig:'🐍 Königspythons',
  boas:'🐍 Boas',
  geckos:'🦎 Leopardgeckos',
  spinnen:'🕷 Vogelspinnen'
};

const LEGACY_GROUPS={
  koenig:'Königspythons',
  boas:'Boas',
  geckos:'Leopardgeckos',
  spinnen:'Vogelspinnen'
};

const FEEDER_STATES=['Frost','Lebend'];

const FEEDER_SIZES={
  Ratte:['5-9 g','10 g','20 g','30 g','50 g','70 g','90 g','120 g','150 g','200 g','250 g','300 g','350 g','400 g'],
  Maus:['1-2 g','3-4 g','5-6 g','7-10 g','11-14 g','15-19 g','20-24 g','25-29 g','30 g','40 g','50 g'],
  VZM:['1-3 g','4-6 g','7-9 g','10 g','20 g','30 g','40 g','50 g','60 g','70 g','80 g','90 g','100 g']
};

const FEEDER_TYPES=Object.keys(FEEDER_SIZES);
const INSECT_PREY=['Heimchen klein','Heimchen mittel','Heimchen groß','Schabe klein','Schabe mittel','Schabe groß'];
const PREY=FEEDER_STATES.flatMap(state=>FEEDER_TYPES.flatMap(type=>FEEDER_SIZES[type].map(size=>`${state} ${type} ${size}`)));

function base(){
  const d={
    schemaVersion:3,
    animals:[],
    animalGroups:[],
    foodCatalog:[],
    foodInventory:[],
    breedingPlans:[],
    clutches:[],
    sales:[],
    archive:[],
    documents:[],
    settings:{}
  };

  LEGACY_TYPES.forEach(t=>d[t]=[]);
  return d;
}

function byDate(a,b){
  return String(a.date||'').localeCompare(String(b.date||''));
}

function cleanSize(s){
  return String(s||'').replace(/\s+/g,' ').trim().replace(/gramm/ig,'g');
}

function normalizeState(s){
  s=String(s||'').toLowerCase();
  return s.includes('lebend')?'Lebend':'Frost';
}

function normalizeType(s){
  s=String(s||'').toLowerCase();
  if(s.includes('vzm'))return 'VZM';
  if(s.includes('maus')||s.includes('mäus'))return 'Maus';
  if(s.includes('ratte'))return 'Ratte';
  return '';
}

function feederLabel(state,type,size){
  state=state||'Frost';
  type=type||'Ratte';
  size=cleanSize(size||'');
  return [state,type,size].filter(Boolean).join(' ');
}

function parseFeeder(s){
  s=String(s||'').trim();
  if(!s)return {state:'Frost',prey:'',size:'',amount:0,label:''};

  const state=normalizeState(s);
  const prey=normalizeType(s);
  let size='';
  const m=s.match(/(\d+\s*-\s*\d+|\d+)\s*g/i);

  if(m)size=cleanSize(m[1]+' g');

  if(!prey){
    return {state,prey:s,size:'',amount:0,label:s};
  }

  const amount=size&&/^\d+\s*g$/i.test(size)?Number(size.replace(/\D/g,'')):0;
  return {state,prey,size,amount,label:feederLabel(state,prey,size)};
}

function foodKey(s){
  const p=parseFeeder(s);
  if(!p.prey)return String(s||'').toLowerCase().replace(/\s+/g,'');
  return [p.state,p.prey,p.size||p.amount].join('_').toLowerCase().replace(/\s+/g,'');
}

function foodLabel(s){
  const p=parseFeeder(s);
  return p.label||String(s||'');
}

function normalizeFoodItem(f){
  return FoodInventoryEngine.normalizeItem(
    f||{}
  );
}

function inferLegacyTypeFromGroup(group){
  const g=String(group||'').toLowerCase();

  if(g.includes('boa'))return 'boas';
  if(g.includes('gecko'))return 'geckos';
  if(g.includes('spinne')||g.includes('tarantel'))return 'spinnen';
  if(g.includes('python')||g.includes('könig')||g.includes('koenig'))return 'koenig';

  return '';
}

function legacyGroupLabel(t){
  return LEGACY_GROUPS[t]||t||'Bestand';
}

function fallbackEnsureAnimalId(d,a){
  if(a.publicId){
    a.displayId=a.displayId||a.publicId;
    return a.publicId;
  }

  const group=String(a.animalGroup||'TC').trim();
  const code=group.replace(/[^a-zA-Z]/g,'').slice(0,2).toUpperCase()||'TC';
  const nz=String(a.status||'').toLowerCase()==='nachzucht'||String(a.collection||'').toLowerCase()==='offspring';
  const prefix=nz?code+'-NZ':code+'-';
  let max=0;

  (d.animals||[]).forEach(function(x){
    const id=String(x.publicId||'').toUpperCase();
    if(id.startsWith(prefix)){
      const n=Number(id.replace(prefix,''));
      if(n>max)max=n;
    }
  });

  a.publicId=prefix+String(max+1).padStart(3,'0');
  a.displayId=a.publicId;
  return a.publicId;
}

function ensureAnimalPublicId(d,a){
  if(window.NGTIdManager&&NGTIdManager.ensureAnimalId){
    return NGTIdManager.ensureAnimalId(d,a);
  }

  return fallbackEnsureAnimalId(d,a);
}

function repairPublicIds(d){
  if(window.NGTIdManager&&NGTIdManager.repairAnimalIds){
    NGTIdManager.repairAnimalIds(d);
    return;
  }

  (d.animals||[]).forEach(function(a){
    fallbackEnsureAnimalId(d,a);
  });
}

function cleanPhotoData(a){
  if(!a||!Array.isArray(a.photos))return;

  a.photos=a.photos.map(function(p){
    if(!p)return p;

    const x={...p};

    if(x.storagePath||x.url||x.thumbPath||x.thumbUrl){
      delete x.data;
    }

    return x;
  });
}

function cleanAllPhotoData(d){
  if(!d)return d;

  if(Array.isArray(d.animals)){
    d.animals.forEach(cleanPhotoData);
  }

  LEGACY_TYPES.forEach(function(t){
    if(Array.isArray(d[t]))d[t].forEach(cleanPhotoData);
  });

  return d;
}

function normalizePhotos(photos){
  const normalized=(
    Array.isArray(photos)
      ?photos
      :[]
  ).map(function(photo){
    if(
      !photo||
      typeof photo!=='object'
    ){
      return photo;
    }

    return {
      ...photo,
      id:photo.id||NGT500.uid()
    };
  });

  let hasCover=false;

  normalized.forEach(function(photo){
    if(
      !photo||
      typeof photo!=='object'
    ){
      return;
    }

    if(!storedPhotoSource(photo)){
      photo.cover=false;
      return;
    }

    if(photo.cover&&!hasCover){
      hasCover=true;
      photo.cover=true;
      return;
    }

    photo.cover=false;
  });

  if(!hasCover){
    const first=normalized.find(function(photo){
      return storedPhotoSource(photo);
    });

    if(first){
      first.cover=true;
    }
  }

  return normalized;
}

function normalizeAnimal(a,t,i){
  a=a||{};

  const legacyType=a.legacyType||a.type||t||inferLegacyTypeFromGroup(a.animalGroup)||'';
  const group=a.animalGroup||a.group||legacyGroupLabel(legacyType)||'Unsortiert';

  a.uuid=a.uuid||a.uid||NGT500.uid();
  a.uid=a.uid||a.uuid;

  a.legacyType=legacyType;
  a.type=legacyType;
  a.animalGroup=group;

  a.genus=a.genus||a.gattung||a.breed||a.art||'';
  a.species=a.species||a.spezies||a.subspecies||a.unterart||'';

  a.name=a.name||'';
  a.status=
    AnimalEngine.canonicalStatus(
      a.status
    )||
    'Bestand';

  a.feeds=Array.isArray(a.feeds)?a.feeds:[];
  a.sheds=Array.isArray(a.sheds)?a.sheds:[];
  a.weights=Array.isArray(a.weights)?a.weights:[];
  a.health=Array.isArray(a.health)?a.health:[];
  a.photos=normalizePhotos(a.photos);

  cleanPhotoData(a);

  [a.feeds,a.sheds,a.weights,a.health].forEach(function(entries){
    entries.forEach(function(entry){
      if(entry&&typeof entry==='object'&&!entry.id)entry.id=NGT500.uid();
    });
  });

  a.feeds.sort(byDate);
  a.sheds.sort(byDate);
  a.weights.sort(byDate);
  a.health.sort(byDate);

  a.defaultFeeder=a.defaultFeeder||a.futterStandard||a.standardFeed||'';

  const p=parseFeeder(a.defaultFeeder);

  a.defaultFeederState=a.defaultFeederState||p.state||'Frost';
  a.defaultFeederType=a.defaultFeederType||p.prey||'Ratte';
  a.defaultFeederSize=a.defaultFeederSize||p.size||'';

  if(a.defaultFeederType&&a.defaultFeederSize&&!a.defaultFeeder){
    a.defaultFeeder=feederLabel(a.defaultFeederState,a.defaultFeederType,a.defaultFeederSize);
  }

  a.defaultFeederKey=foodKey(a.defaultFeeder);

  a.publicId=a.publicId||a.displayId||'';
  a.displayId=a.displayId||a.publicId||'';

  return a;
}

function animalIndexKey(a){
  return String(a.uuid||a.uid||'').trim();
}

function rebuildLegacyArrays(d){
  LEGACY_TYPES.forEach(t=>d[t]=[]);

  (d.animals||[]).forEach(a=>{
    const t=a.legacyType||a.type||inferLegacyTypeFromGroup(a.animalGroup);
    if(t&&d[t])d[t].push(a);
  });
}

function rebuildGroups(d){
  const map={};

  (d.animals||[]).forEach(a=>{
    const group=a.animalGroup||'Unsortiert';
    const genus=a.genus||'';
    const species=a.species||'';

    if(!map[group]){
      map[group]={id:'group_'+group.toLowerCase().replace(/\s+/g,'_'),label:group,genus:{}};
    }

    if(genus){
      if(!map[group].genus[genus]){
        map[group].genus[genus]={label:genus,species:{}};
      }

      if(species){
        if(!map[group].genus[genus].species[species]){
          map[group].genus[genus].species[species]={label:species,count:0};
        }
        map[group].genus[genus].species[species].count++;
      }
    }
  });

  d.animalGroups=Object.keys(map).map(group=>{
    const g=map[group];
    return {
      id:g.id,
      label:g.label,
      genus:Object.keys(g.genus).map(genus=>({
        label:genus,
        species:Object.keys(g.genus[genus].species).map(species=>g.genus[genus].species[species])
      }))
    };
  });
}

function migrateLegacyAnimals(d){
  const existing={};

  if(Array.isArray(d.animals)){
    d.animals=d.animals.map((a,i)=>{
      const n=normalizeAnimal(a,a.legacyType||a.type,i);
      existing[animalIndexKey(n)]=true;
      return n;
    });
  }else{
    d.animals=[];
  }

  LEGACY_TYPES.forEach(t=>{
    if(!Array.isArray(d[t]))d[t]=[];

    d[t].forEach((a,i)=>{
      const n=normalizeAnimal(a,t,i);
      const key=animalIndexKey(n);

      if(!existing[key]){
        d.animals.push(n);
        existing[key]=true;
      }
    });
  });
}

function normalize(d,options){
  options=options||{};
  d=d||base();

  if(!Array.isArray(d.animals))d.animals=[];
  if(!Array.isArray(d.animalGroups))d.animalGroups=[];
  if(!Array.isArray(d.foodCatalog))d.foodCatalog=[];

  LEGACY_TYPES.forEach(t=>{
    if(!Array.isArray(d[t]))d[t]=[];
  });

  [
    'clutches',
    'sales',
    'archive',
    'documents',
    'foodInventory',
    'breedingPlans'
  ].forEach(k=>{
    if(!Array.isArray(d[k]))d[k]=[];
  });

  d.settings=d.settings||{};
  d.schemaVersion=3;

  /*
   * Legacy-Bestände werden ausschließlich beim Laden oder Importieren
   * eingelesen. Während eines normalen Speichervorgangs ist animals[]
   * die einzige führende Quelle. Andernfalls könnte ein zuvor gelöschtes
   * Tier aus einer noch nicht neu aufgebauten Legacy-Liste zurückkehren.
   */
  if(options.importLegacy){
    migrateLegacyAnimals(d);
  }

  d.animals=d.animals.map((a,i)=>normalizeAnimal(a,a.legacyType||a.type,i));
  d.foodInventory=d.foodInventory.map(normalizeFoodItem);

  repairPublicIds(d);
  cleanAllPhotoData(d);

  rebuildLegacyArrays(d);
  rebuildGroups(d);

  return d;
}

function readJson(k){
  try{
    const v=localStorage.getItem(k);
    return v?JSON.parse(v):null;
  }catch(e){
    return null;
  }
}

function load(){
  const d=readJson(KEY);
  const loaded=d
    ?normalize(d,{importLegacy:true})
    :base();

  const legacySeller=TEST_MODE
    ?null
    :readJson(LEGACY_SELLER_KEY);

  if(
    !loaded.settings.seller&&
    legacySeller&&
    typeof legacySeller==='object'&&
    !Array.isArray(legacySeller)&&
    Object.keys(legacySeller).length
  ){
    loaded.settings.seller={
      ...legacySeller
    };
  }

  return loaded;
}

let db=load();

function save(){
  normalize(db,{importLegacy:false});
  cleanAllPhotoData(db);

  const txt=JSON.stringify(db);
  localStorage.setItem(KEY,txt);

  try{
    localStorage.setItem(LAST_SAVE_KEY,JSON.stringify({
      at:new Date().toISOString(),
      animals:allAnimals().length
    }));
  }catch(e){}

  NGT500.emit('store:changed',db);
}

function clearLocal(){
  db=base();

  localStorage.removeItem(KEY);

  if(!TEST_MODE){
    localStorage.removeItem('ngt_v500_data');
    localStorage.removeItem('terracontrol_data_v1');
    localStorage.removeItem('terracontrol_data_shadow_v1');
    localStorage.removeItem('terracontrol_last_migration_v1');
  }

  save();
}

function data(){
  cleanAllPhotoData(db);
  return db;
}

function detached(value,fallback){
  try{
    return JSON.parse(
      JSON.stringify(value)
    );
  }catch(error){
    return fallback;
  }
}

function foodInventory(){
  return detached(
    db.foodInventory,
    []
  );
}

function documents(){
  return detached(
    db.documents,
    []
  );
}

function breedingPlans(){
  return detached(
    db.breedingPlans,
    []
  );
}

function breedingPlanById(id){
  id=String(id||'').trim();

  if(!id){
    return null;
  }

  const plan=(db.breedingPlans||[]).find(function(item){
    return String(item&&item.id||'')===id;
  });

  return plan
    ?detached(plan,null)
    :null;
}

function saveBreedingPlan(input){
  input=input||{};

  const id=String(
    input.id||
    NGT500.uid()
  ).trim();
  const index=(db.breedingPlans||[]).findIndex(function(item){
    return String(item&&item.id||'')===id;
  });
  const current=index>=0
    ?db.breedingPlans[index]
    :{};
  const now=new Date().toISOString();
  const plan={
    ...current,
    ...detached(input,{}),
    id:id,
    events:Array.isArray(input.events)
      ?detached(input.events,[])
      :Array.isArray(current.events)
       ?detached(current.events,[])
       :[],
    offspringIds:Array.isArray(input.offspringIds)
      ?Array.from(new Set(input.offspringIds.map(String)))
      :Array.isArray(current.offspringIds)
       ?Array.from(new Set(current.offspringIds.map(String)))
       :[],
    createdAt:current.createdAt||input.createdAt||now,
    updatedAt:now
  };

  if(index>=0){
    db.breedingPlans[index]=plan;
  }else{
    db.breedingPlans.push(plan);
  }

  save();

  return detached(plan,null);
}

function deleteBreedingPlan(id){
  id=String(id||'').trim();

  const index=(db.breedingPlans||[]).findIndex(function(item){
    return String(item&&item.id||'')===id;
  });

  if(index<0){
    return null;
  }

  const removed=db.breedingPlans.splice(index,1)[0];
  save();

  return detached(removed,null);
}

function settings(){
  return detached(
    db.settings,
    {}
  );
}

function saveFeederPricePreferences(values){
  db.settings=db.settings||{};
  const allowed=['preferred','fulfilment','kind','species','size','unit','amount'];
  const preferences={};
  allowed.forEach(function(key){
    if(values&&values[key]!=null)preferences[key]=values[key];
  });
  db.settings.feederPriceComparison=preferences;
  save();
  return detached(preferences,{});
}

function sellerProfile(){
  const stored=
    db&&
    db.settings&&
    db.settings.seller;

  return (
    stored&&
    typeof stored==='object'&&
    !Array.isArray(stored)
  )
    ?{...stored}
    :{};
}

function mirrorSellerProfile(profile){
  try{
    localStorage.setItem(
      LEGACY_SELLER_KEY,
      JSON.stringify(profile)
    );

    const legacySettings=
      readJson(LEGACY_SETTINGS_KEY)||
      {};

    legacySettings.seller={
      ...profile
    };

    localStorage.setItem(
      LEGACY_SETTINGS_KEY,
      JSON.stringify(legacySettings)
    );
  }catch(error){
    console.warn(
      'Legacy-Verkäuferdaten konnten nicht gespiegelt werden.',
      error
    );
  }
}

function saveSellerProfile(profile){
  if(
    !profile||
    typeof profile!=='object'||
    Array.isArray(profile)
  ){
    return null;
  }

  db.settings=db.settings||{};
  db.settings.seller={
    ...profile
  };

  /*
   * Globale Pflegeintervalle sind veraltet.
   * Intervalle gehören ausschließlich zum jeweiligen Tier.
   */
  delete db.settings.defaults;

  mirrorSellerProfile(
    db.settings.seller
  );

  save();

  return sellerProfile();
}

function allAnimals(){
  return (db.animals||[]).map((a,i)=>({
    t:a.legacyType||a.type||inferLegacyTypeFromGroup(a.animalGroup)||'',
    i,
    a
  }));
}

function allOffspring(){
  return allAnimals().filter(function(x){
    const a=x.a||{};

    return AnimalEngine.isOffspringAnimal(
      a
    );
  });
}

function animalsByGroup(){
  const map={};

  allAnimals().forEach(x=>{
    const a=x.a;
    const group=a.animalGroup||'Unsortiert';
    const genus=a.genus||'Ohne Gattung';
    const species=a.species||'Ohne Art';

    map[group]=map[group]||{};
    map[group][genus]=map[group][genus]||{};
    map[group][genus][species]=map[group][genus][species]||[];
    map[group][genus][species].push(x);
  });

  return map;
}

function findAnimal(q){
  q=String(q||'').toLowerCase().trim();

  return allAnimals().find(x=>
    String(x.a.publicId||'').toLowerCase()===q ||
    String(x.a.displayId||'').toLowerCase()===q ||
    String(x.a.uuid||'').toLowerCase()===q ||
    String(x.a.uid||'').toLowerCase()===q ||
    String(x.a.name||'').toLowerCase()===q ||
    String(x.a.genus||'').toLowerCase()===q ||
    String(x.a.species||'').toLowerCase()===q
  );
}

function animalId(a){
  return String(
    (a&&a.uuid)||
    (a&&a.uid)||
    ''
  ).trim();
}

function findAnimalById(id){
  id=String(id||'').trim();

  if(!id){
    return null;
  }

  return allAnimals().find(function(row){
    return animalId(row.a)===id;
  })||null;
}

function resolveAnimal(ref){
  ref=ref||{};

  const id=
    typeof ref==='string'
      ?ref
      :ref.animalId||ref.uuid||ref.uid||'';

  if(id){
    return findAnimalById(id);
  }

  const index=Number(
    ref.i!==undefined
      ?ref.i
      :ref.index
  );

  if(
    !Number.isInteger(index)||
    index<0||
    index>=db.animals.length
  ){
    return null;
  }

  const a=db.animals[index];

  return {
    t:
      a.legacyType||
      a.type||
      inferLegacyTypeFromGroup(a.animalGroup)||
      '',
    i:index,
    a:a
  };
}

function getAnimalById(id){
  const row=findAnimalById(id);
  return row?row.a:null;
}

function animal(t,i){
  return (db.animals||[])[Number(i)];
}

function addAnimal(t,a){
  a=a||{};
  a.legacyType=t||a.legacyType||a.type||inferLegacyTypeFromGroup(a.animalGroup)||'';
  a.animalGroup=a.animalGroup||legacyGroupLabel(a.legacyType)||'Unsortiert';

  const n=normalizeAnimal(a,a.legacyType,(db.animals||[]).length);

  ensureAnimalPublicId(db,n);

  db.animals.push(n);
  save();

  return n;
}

function addAnimalsBulk(items){
  const created=[];

  (Array.isArray(items)?items:[]).forEach(function(item){
    item=item||{};
    const type=item.t||item.legacyType||item.type||inferLegacyTypeFromGroup(item.animalGroup)||'';
    const animal={...(item.a||item)};

    delete animal.t;
    animal.legacyType=type||animal.legacyType||animal.type||inferLegacyTypeFromGroup(animal.animalGroup)||'';
    animal.animalGroup=animal.animalGroup||legacyGroupLabel(animal.legacyType)||'Unsortiert';

    const normalized=normalizeAnimal(animal,animal.legacyType,(db.animals||[]).length);
    ensureAnimalPublicId(db,normalized);
    db.animals.push(normalized);
    created.push(normalized);
  });

  if(created.length){
    save();
  }

  return created;
}

function updateAnimal(t,i,a){
  const old=(db.animals||[])[Number(i)]||{};
  a={...old,...(a||{})};

  a.legacyType=a.legacyType||t||old.legacyType||old.type||inferLegacyTypeFromGroup(a.animalGroup)||'';
  a.animalGroup=a.animalGroup||old.animalGroup||legacyGroupLabel(a.legacyType)||'Unsortiert';
  a.publicId=a.publicId||old.publicId||old.displayId||'';
  a.displayId=a.displayId||a.publicId||'';
  a.defaultFeederKey=foodKey(a.defaultFeeder||a.futterStandard||a.standardFeed||'');

  db.animals[Number(i)]=normalizeAnimal(a,a.legacyType,Number(i));

  ensureAnimalPublicId(db,db.animals[Number(i)]);

  save();

  return db.animals[Number(i)];
}

function updateAnimalById(id,a){
  const row=findAnimalById(id);

  if(!row){
    return null;
  }

  return updateAnimal(row.t,row.i,a);
}

function deleteAnimal(t,i){
  const index=Number(i);

  if(!Number.isInteger(index)||index<0||index>=db.animals.length){
    return false;
  }

  db.animals.splice(index,1);
  save();
  return true;
}

function deleteAnimalById(id){
  const row=findAnimalById(id);

  if(!row){
    return false;
  }

  return deleteAnimal(row.t,row.i);
}

function deleteAnimalsByIds(ids){
  const requested=new Set(
    (Array.isArray(ids)?ids:[])
      .map(function(id){return String(id||'').trim();})
      .filter(Boolean)
  );

  if(!requested.size){
    return [];
  }

  const removed=[];

  db.animals=(db.animals||[]).filter(function(animal){
    if(!requested.has(animalId(animal))){
      return true;
    }

    removed.push(animal);
    return false;
  });

  if(removed.length){
    save();
  }

  return removed;
}

function moveOffspringToStock(ids){
  const requested=new Set(
    (Array.isArray(ids)?ids:[])
      .map(function(id){return String(id||'').trim();})
      .filter(Boolean)
  );

  if(!requested.size){
    return [];
  }

  const moved=[];

  (db.animals||[]).forEach(function(animal,index){
    if(
      !requested.has(animalId(animal))||
      !AnimalEngine.isOffspringAnimal(animal)
    ){
      return;
    }

    const promoted=normalizeAnimal({
      ...animal,
      status:'Bestand',
      collection:'stock'
    },animal.legacyType||animal.type,index);

    db.animals[index]=promoted;
    moved.push(promoted);
  });

  if(moved.length){
    save();
  }

  return moved;
}

function storedPhotoSource(photo){
  return AnimalEngine.photoSource(
    photo,
    true
  );
}

function animalPhotoIndex(photos,photoRef){
  if(
    typeof photoRef==='number'&&
    Number.isInteger(photoRef)
  ){
    return photoRef;
  }

  const id=String(
    photoRef&&photoRef.id||
    photoRef||
    ''
  );

  if(!id){
    return -1;
  }

  return photos.findIndex(function(photo){
    return String(photo&&photo.id||'')===id;
  });
}

function addAnimalPhoto(ref,photo){
  const row=resolveAnimal(ref);

  if(!row||!photo||!storedPhotoSource(photo)){
    return null;
  }

  if(!Array.isArray(row.a.photos)){
    row.a.photos=[];
  }

  const entry={
    ...photo,
    id:photo.id||NGT500.uid()
  };

  if(entry.cover){
    row.a.photos.forEach(function(existing){
      if(existing){
        existing.cover=false;
      }
    });
  }

  row.a.photos.push(entry);

  if(
    !row.a.photos.some(function(existing){
      return (
        existing&&
        existing.cover&&
        storedPhotoSource(existing)
      );
    })
  ){
    entry.cover=true;
  }

  save();

  return {
    animal:row.a,
    photo:entry
  };
}

function setAnimalCoverPhoto(ref,photoRef){
  const row=resolveAnimal(ref);
  const photos=
    row&&
    Array.isArray(row.a.photos)
      ?row.a.photos
      :null;

  if(!photos){
    return false;
  }

  const index=animalPhotoIndex(
    photos,
    photoRef
  );
  const selected=photos[index];

  if(
    index<0||
    !selected||
    !storedPhotoSource(selected)
  ){
    return false;
  }

  photos.forEach(function(photo,itemIndex){
    if(photo){
      photo.cover=itemIndex===index;
    }
  });

  save();

  return true;
}

function deleteAnimalPhoto(ref,photoRef){
  const row=resolveAnimal(ref);
  const photos=
    row&&
    Array.isArray(row.a.photos)
      ?row.a.photos
      :null;

  if(!photos){
    return null;
  }

  const index=animalPhotoIndex(
    photos,
    photoRef
  );

  if(index<0||index>=photos.length){
    return null;
  }

  const removed=photos.splice(index,1)[0];

  if(
    photos.length&&
    !photos.some(function(photo){
      return (
        photo&&
        photo.cover&&
        storedPhotoSource(photo)
      );
    })
  ){
    const next=photos.find(function(photo){
      return storedPhotoSource(photo);
    });

    if(next){
      next.cover=true;
    }
  }

  save();

  return {
    animal:row.a,
    photo:removed
  };
}

function replaceAnimalPhotos(ref,photos){
  const row=resolveAnimal(ref);

  if(!row||!Array.isArray(photos)){
    return null;
  }

  row.a.photos=normalizePhotos(photos);

  save();

  return row.a.photos;
}

function setAnimalDefaultFeeder(ref,feeder){
  const row=resolveAnimal(ref);
  const label=String(feeder||'').trim();

  if(!row||!label){
    return null;
  }

  const parsed=parseFeeder(label);
  const inventoryItem=feedInventoryItem(
    {inventoryLabel:label},
    {}
  );

  row.a.defaultFeeder=label;
  row.a.futterStandard=label;
  row.a.standardFeed=label;
  row.a.defaultFeederKey=foodKey(label);
  row.a.defaultFeederId=
    inventoryItem&&inventoryItem.id||'';
  row.a.foodInventoryId=
    inventoryItem&&inventoryItem.id||'';
  row.a.defaultFeederCategory=
    inventoryItem&&inventoryItem.category||'';
  row.a.defaultFeederCondition=parsed.state;
  row.a.defaultFeederState=parsed.state;
  row.a.defaultFeederType=parsed.prey;
  row.a.defaultFeederSize=parsed.size;
  row.a.defaultFeederUnit=
    inventoryItem&&inventoryItem.unit||
    'Stück';

  save();

  return row.a;
}

function saveSpecialCondition(ref,input){
  const row=resolveAnimal(ref);
  if(!row||!input)return null;

  const entries=AnimalEngine.specialEntries(row.a);
  const existing=input.id&&entries.find(entry=>entry.id===input.id&&!entry.endedOn);
  if(input.id&&!existing)return null;

  const entry=AnimalEngine.createSpecialCondition(
    input,
    existing?existing.id:NGT500.uid(),
    existing?existing.startedOn:NGT500.today()
  );
  if(!entry)return null;

  row.a.specialConditions=existing
    ?entries.map(item=>item===existing?entry:item)
    :[...entries,entry];
  save();
  return entry;
}

function endSpecialCondition(ref,id){
  const row=resolveAnimal(ref);
  if(!row)return false;

  const entries=AnimalEngine.specialEntries(row.a);
  const existing=entries.find(entry=>entry.id===id&&!entry.endedOn);
  if(!existing)return false;

  row.a.specialConditions=entries.map(entry=>entry===existing
    ?AnimalEngine.endSpecialCondition(entry,NGT500.today(),'manual')
    :entry
  );
  save();
  return true;
}

function feedInventoryItem(input,event){
  input=input||{};
  event=event||{};

  const id=
    input.foodInventoryId||
    event.foodInventoryId||
    '';

  if(id){
    const byId=db.foodInventory.find(function(item){
      return String(item.id||'')===String(id);
    });

    if(byId){
      return byId;
    }
  }

  const label=
    input.inventoryLabel||
    event.displayLabel||
    event.label||
    '';

  if(!label){
    return null;
  }

  const key=foodKey(label);

  return db.foodInventory.find(function(item){
    return (
      item.key===key||
      foodKey(item.label||item.name)===key
    );
  })||null;
}

function recordFeed(ref,input){
  const row=resolveAnimal(ref);

  if(
    !row||
    !window.AnimalEngine||
    typeof AnimalEngine.createFeedEvent!=='function'
  ){
    return null;
  }

  input=input||{};

  const event=AnimalEngine.createFeedEvent({
    ...input,
    id:input.id||NGT500.uid()
  });

  const inventoryItem=feedInventoryItem(
    input,
    event
  );

  if(inventoryItem){
    event.foodInventoryId=inventoryItem.id||'';
  }

  if(!Array.isArray(row.a.feeds)){
    row.a.feeds=[];
  }

  event.stockQuantity=0;
  row.a.feeds.push(event);
  AnimalEngine.resolveSpecialConditions(row.a,event,'feeding');

  if(
    input.deductStock===true&&
    inventoryItem
  ){
    const available=Math.max(0,Number(inventoryItem.qty)||0);
    event.stockQuantity=Math.min(available,event.quantity);
    inventoryItem.qty=available-event.stockQuantity;
  }

  save();

  return {
    animal:row.a,
    event:event,
    inventoryItem:inventoryItem
  };
}

function recordFeedsBulk(requests){
  if(!Array.isArray(requests)||!requests.length){
    return {ok:false,error:'Keine Tiere ausgewählt.'};
  }

  const prepared=[];
  const totals={};

  for(const request of requests){
    const row=resolveAnimal({animalId:request&&request.animalId});

    if(!row){
      return {ok:false,error:'Mindestens ein ausgewähltes Tier wurde nicht gefunden.'};
    }

    const event=AnimalEngine.createFeedEvent({
      ...(request||{}),
      id:request.id||NGT500.uid()
    });
    const inventoryItem=feedInventoryItem(request,event);

    if(!inventoryItem){
      return {ok:false,error:'Bei mindestens einem Tier fehlt das hinterlegte Standardfutter.'};
    }

    const quantity=Number(event&&event.quantity||0);
    if(!Number.isSafeInteger(quantity)||quantity<1){
      return {ok:false,error:'Die Anzahl der Futtertiere muss je Tier mindestens 1 betragen.'};
    }

    event.foodInventoryId=inventoryItem.id||'';
    prepared.push({row:row,event:event,inventoryItem:inventoryItem});

    const key=String(inventoryItem.id||'');
    totals[key]=totals[key]||{item:inventoryItem,quantity:0};
    totals[key].quantity+=quantity;
  }

  for(const key of Object.keys(totals)){
    const total=totals[key];
    const stock=Number(total.item.qty||0);

    if(total.quantity>stock){
      return {
        ok:false,
        error:(total.item.label||total.item.name||'Futterbestand')+': benötigt '+total.quantity+', vorhanden '+stock+'.'
      };
    }
  }

  prepared.forEach(function(entry){
    entry.event.stockQuantity=entry.event.quantity;
    if(!Array.isArray(entry.row.a.feeds))entry.row.a.feeds=[];
    entry.row.a.feeds.push(entry.event);
    AnimalEngine.resolveSpecialConditions(entry.row.a,entry.event,'feeding');
  });

  Object.keys(totals).forEach(function(key){
    const total=totals[key];
    total.item.qty=Math.max(0,Number(total.item.qty||0)-total.quantity);
  });

  save();

  return {
    ok:true,
    count:prepared.length,
    events:prepared.map(function(entry){return entry.event;}),
    inventory:Object.keys(totals).map(function(key){return totals[key];})
  };
}

function recordWeight(ref,input){
  const row=resolveAnimal(ref);

  if(
    !row||
    !window.AnimalEngine||
    typeof AnimalEngine.createWeightEvent!=='function'
  ){
    return null;
  }

  input=input||{};

  const event=AnimalEngine.createWeightEvent({
    ...input,
    id:input.id||NGT500.uid(),
    date:input.date||NGT500.today()
  });

  if(!event){
    return null;
  }

  if(!Array.isArray(row.a.weights)){
    row.a.weights=[];
  }

  row.a.weights.push(event);
  row.a.weights.sort(byDate);

  const current=AnimalEngine.latest(
    row.a.weights
  );

  row.a.weight=current
    ?current.weight
    :'';

  save();

  return {
    animal:row.a,
    event:event
  };
}

function recordShed(ref,input){
  const row=resolveAnimal(ref);

  if(
    !row||
    !window.AnimalEngine||
    typeof AnimalEngine.createShedEvent!=='function'
  ){
    return null;
  }

  input=input||{};

  const event=AnimalEngine.createShedEvent({
    ...input,
    id:input.id||NGT500.uid(),
    date:input.date||NGT500.today()
  });

  if(!Array.isArray(row.a.sheds)){
    row.a.sheds=[];
  }

  row.a.sheds.push(event);
  row.a.sheds.sort(byDate);
  AnimalEngine.resolveSpecialConditions(row.a,event,'shedding');

  save();

  return {
    animal:row.a,
    event:event
  };
}

function recordHealth(ref,input){
  const row=resolveAnimal(ref);

  if(
    !row||
    !window.AnimalEngine||
    typeof AnimalEngine.createHealthEvent!=='function'
  ){
    return null;
  }

  input=input||{};

  const event=AnimalEngine.createHealthEvent({
    ...input,
    id:input.id||NGT500.uid(),
    date:input.date||NGT500.today()
  });

  if(!Array.isArray(row.a.health)){
    row.a.health=[];
  }

  row.a.health.push(event);
  row.a.health.sort(byDate);

  save();

  return {
    animal:row.a,
    event:event
  };
}

function saveCareTask(ref,input){
  const row=resolveAnimal(ref);
  if(!row||!input)return null;
  const tasks=AnimalEngine.careTasks(row.a);
  const old=input.id?tasks.find(task=>task.id===input.id):null;
  if(input.id&&!old)return null;
  const task=AnimalEngine.createCareTask(input,old?.id||NGT500.uid());
  if(!task)return null;

  row.a.careTasks=old?tasks.map(item=>item===old?task:item):[...tasks,task];
  save();
  return task;
}

function completeCareTask(ref,id){
  const row=resolveAnimal(ref);
  if(!row||!AnimalEngine.isActiveAnimal(row.a))return null;
  const task=AnimalEngine.careTasks(row.a).find(item=>item.id===id&&item.enabled!==false);
  const date=NGT500.today();
  if(!task||AnimalEngine.nextCareDate(row.a,task)>date)return null;

  const history=Array.isArray(row.a.careLogs)?row.a.careLogs:[];
  const event={id:NGT500.uid(),taskId:id,title:task.title,date};
  row.a.careLogs=[...history,event];
  save();
  return event;
}

function correctConditionEffects(animal,kind,old,event){
  if(kind!=='feeds'&&kind!=='sheds')return;
  const reason=kind==='feeds'?'feeding':'shedding';
  const dateChanged=old.date!==event.date;
  const outcomeChanged=kind==='feeds'
    ?(old.accepted!==false)!==(event.accepted!==false)
    :(old.complete!==false)!==(event.complete!==false);
  if(!dateChanged&&!outcomeChanged)return;

  const entries=AnimalEngine.specialEntries(animal);
  if(!entries.length)return;
  const reopened=new Set();
  animal.specialConditions=entries.map(function(entry){
    let revised=entry;
    if(entry.endEventId===old.id){
      reopened.add(entry.id);
      revised={...entry,endedOn:'',endReason:'',endEventId:''};
    }
    if(entry.retryEventId===old.id&&!entry.retryOn){
      reopened.add(entry.id);
      revised={...revised,retryOn:entry.usedRetryOn||'',retryEventId:'',usedRetryOn:''};
    }
    return revised;
  });
  const correctedList=animal[kind];
  if(reopened.size){
    const conditions={specialConditions:animal.specialConditions.filter(entry=>reopened.has(entry.id))};
    const relevant=AnimalEngine.sortHistory(correctedList,'asc')
      .filter(item=>item.date>=old.date||item.id===event.id);
    relevant.forEach(item=>AnimalEngine.resolveSpecialConditions(conditions,item,reason));
    const updated=new Map(conditions.specialConditions.map(entry=>[entry.id,entry]));
    animal.specialConditions=animal.specialConditions.map(entry=>updated.get(entry.id)||entry);
  }
  AnimalEngine.resolveSpecialConditions(animal,event,reason);
}

function adjustFeedBooking(old,event,input){
  const oldQuantity=AnimalEngine.normalizeFeedEvent(old).quantity;
  if(event.quantity===oldQuantity)return null;
  const previous=typeof old.stockQuantity==='number'
    ?old.stockQuantity
    :input.previousStockQuantity===''||input.previousStockQuantity==null
      ?NaN
      :Number(input.previousStockQuantity);
  if(!Number.isFinite(previous)||previous<0||previous>oldQuantity){
    return {error:'Bitte gib an, wie viele Futtertiere ursprünglich abgebucht wurden.'};
  }
  event.stockQuantity=previous>0?event.quantity:0;
  if(!previous)return null;

  const item=db.foodInventory.find(entry=>entry.id===old.foodInventoryId);
  if(!item)return {error:'Die ursprüngliche Futterposition ist nicht mehr vorhanden.'};
  const remaining=Number(item.qty||0)+previous-event.stockQuantity;
  if(!Number.isFinite(remaining)||remaining<0){
    return {error:'Der Futterbestand reicht für die Korrektur nicht aus.'};
  }
  return {item,remaining};
}

function updateHistoryEntry(ref,kind,id,input){
  const creators={
    feeds:AnimalEngine.createFeedEvent,
    sheds:AnimalEngine.createShedEvent,
    weights:AnimalEngine.createWeightEvent,
    health:AnimalEngine.createHealthEvent,
    careLogs:entry=>entry
  };
  if(!Object.hasOwn(creators,kind)||!id||!input)return null;
  const row=resolveAnimal(ref);
  const list=row?.a[kind];
  const index=Array.isArray(list)?list.findIndex(entry=>entry?.id===id):-1;
  if(index<0)return null;

  const old=list[index];
  const date=AnimalEngine.specialDate(input.date);
  if(!date)return {error:'Bitte gib ein gültiges Datum ein.'};
  const changes={date,note:String(input.note||'').trim()};
  if(kind==='feeds'){
    const quantity=Number(input.quantity);
    if(!Number.isSafeInteger(quantity)||quantity<1)return {error:'Bitte gib eine gültige Stückzahl ein.'};
    Object.assign(changes,{quantity,accepted:input.accepted!==false});
  }
  if(kind==='weights')changes.weight=input.weight;
  if(kind==='sheds'){
    const measurement=AnimalEngine.spiderMeasurement(input);
    if(input.bodyLengthMm&&!measurement.bodyLengthMm)return {error:'Bitte gib eine gültige Körperlänge ein.'};
    const complete=input.complete!==false;
    Object.assign(changes,measurement,{complete,stage:complete?measurement.stage:'',phase:complete?measurement.phase:''});
  }
  if(kind==='health'){
    changes.title=String(input.title||'').trim();
    changes.status=String(input.status||'').trim();
  }
  if(kind==='careLogs'&&date>NGT500.today()){
    return {error:'Ein Pflegeabschluss kann nicht in der Zukunft liegen.'};
  }

  const event=creators[kind]({...old,...changes});
  if(!event)return {error:'Bitte prüfe die Eingaben.'};
  const booking=kind==='feeds'?adjustFeedBooking(old,event,input):null;
  if(booking?.error)return booking;

  list[index]=event;
  if(booking)booking.item.qty=booking.remaining;
  if(kind==='weights')row.a.weight=AnimalEngine.latest(list)?.weight||'';
  correctConditionEffects(row.a,kind,old,event);
  save();
  return {event};
}

function deleteHistoryEntry(
  ref,
  kind,
  entryRef
){
  const allowed=[
    'feeds',
    'sheds',
    'weights',
    'health'
  ];

  if(!allowed.includes(kind)){
    return false;
  }

  const row=resolveAnimal(ref);
  const list=
    row&&
    Array.isArray(row.a[kind])
      ?row.a[kind]
      :null;

  if(!list){
    return false;
  }

  let index=-1;

  if(
    typeof entryRef==='number'&&
    Number.isInteger(entryRef)
  ){
    index=entryRef;
  }else{
    const id=String(
      entryRef&&entryRef.id||
      entryRef||
      ''
    );

    index=list.findIndex(function(entry){
      return String(entry&&entry.id||'')===id;
    });
  }

  if(
    index<0||
    index>=list.length
  ){
    return false;
  }

  list.splice(index,1);

  if(kind==='weights'){
    const current=AnimalEngine.latest(list);

    row.a.weight=current
      ?current.weight
      :'';
  }

  save();

  return true;
}

function updateFoodStock(name,change){
  const label=String(name||'').trim();
  const mode=String(change&&change.mode||'');
  const qty=Number(change&&change.qty);

  if(
    !label||
    (mode!=='set'&&mode!=='add')||
    !Number.isFinite(qty)
  ){
    return null;
  }

  const key=foodKey(label);
  let item=db.foodInventory.find(function(candidate){
    return (
      foodKey(candidate.name||candidate.label)===key||
      candidate.key===key
    );
  });

  if(!item){
    item=normalizeFoodItem({
      name:label,
      qty:0
    });
    db.foodInventory.push(item);
  }

  const current=Number(item.qty||0);

  item.qty=
    mode==='set'
      ?Math.max(0,Math.abs(qty))
      :Math.max(0,current+qty);

  save();

  return item;
}

function foodInventoryIndexById(id){
  id=String(id||'').trim();

  if(!id){
    return -1;
  }

  return db.foodInventory.findIndex(function(item){
    return String(
      normalizeFoodItem(item).id
    )===id;
  });
}

function saveFoodInventoryItem(input){
  input=input||{};

  const requestedId=String(
    input.id||''
  ).trim();
  const index=foodInventoryIndexById(
    requestedId
  );
  const current=
    index>=0
      ?db.foodInventory[index]
      :{};
  const itemName=String(
    input.itemName||
    input.prey||
    input.name||
    input.label||
    current.itemName||
    current.prey||
    current.name||
    current.label||
    ''
  ).trim();

  if(!itemName){
    return null;
  }

  const item=normalizeFoodItem({
    ...current,
    ...input,
    id:
      requestedId||
      NGT500.uid()
  });

  if(index>=0){
    db.foodInventory[index]=item;
  }else{
    db.foodInventory.push(item);
  }

  save();

  return item;
}

function adjustFoodInventoryItem(id,amount){
  const index=foodInventoryIndexById(id);
  const change=Number(amount);

  if(index<0||!Number.isFinite(change)){
    return null;
  }

  const item=normalizeFoodItem({
    ...db.foodInventory[index],
    qty:Math.max(
      0,
      Number(db.foodInventory[index].qty||0)+
      change
    )
  });

  db.foodInventory[index]=item;
  save();

  return item;
}

function deleteFoodInventoryItem(id){
  const index=foodInventoryIndexById(id);

  if(index<0){
    return null;
  }

  const removed=db.foodInventory.splice(
    index,
    1
  )[0];

  save();

  return removed;
}

function market(a){
  const buy=Number(a.buyPrice||0);
  const txt=String(a.morph||'').toLowerCase();

  let v=buy||80;

  if(txt.includes('ultramel'))v+=260;
  if(txt.includes('clown'))v+=300;
  if(txt.includes('pied'))v+=250;
  if(txt.includes('desert ghost'))v+=350;
  if(txt.includes('leopard'))v+=60;
  if(txt.includes('pastel'))v+=40;
  if(a.sex==='Weiblich')v*=1.15;

  return Math.round(v);
}

function feederOptions(t){
  if(t==='geckos'||t==='spinnen')return INSECT_PREY.slice();
  return PREY.slice();
}

function exportJson(){
  return JSON.stringify(snapshot(),null,2);
}

function snapshot(){
  cleanAllPhotoData(db);
  return JSON.parse(
    JSON.stringify(db)
  );
}

function exportBackup(){
  return {
    app:'TerraControl',
    type:'local-backup',
    version:APP_VERSION,
    createdAt:new Date().toISOString(),
    data:snapshot()
  };
}

function importJson(txt){
  db=normalize(JSON.parse(txt),{importLegacy:true});
  cleanAllPhotoData(db);
  mirrorSellerProfile(
    db.settings.seller||
    {}
  );
  save();
}

function importBackup(txt){
  const parsed=
    typeof txt==='string'
      ?JSON.parse(txt)
      :txt;
  const isEnvelope=
    parsed&&
    Object.hasOwn(parsed,'data');
  const imported=
    isEnvelope
      ?parsed.data
      :parsed;
  const recognizedKeys=[
    'schemaVersion',
    'animals',
    'animalGroups',
    'foodCatalog',
     'foodInventory',
     'breedingPlans',
     'clutches',
    'sales',
    'archive',
    'documents',
    'settings',
    ...LEGACY_TYPES
  ];

  if(
    !imported||
    typeof imported!=='object'||
    Array.isArray(imported)||
    !recognizedKeys.some(function(key){
      return Object.hasOwn(imported,key);
    })||
    (
      isEnvelope&&
      parsed.app&&
      parsed.app!=='TerraControl'
    )||
    (
      isEnvelope&&
      parsed.type&&
      parsed.type!=='local-backup'
    )
  ){
    throw new Error(
      'Ungültiges Backup-Format'
    );
  }

  importJson(
    JSON.stringify(imported)
  );

  return db;
}

window.NGTStore={
  APP_VERSION,

  TYPES:LEGACY_TYPES,
  LABELS:LEGACY_LABELS,
  PREY,
  FEEDER_STATES,
  FEEDER_TYPES,
  FEEDER_SIZES,
  INSECT_PREY,

  data,
  foodInventory,
  documents,
  breedingPlans,
  breedingPlanById,
  saveBreedingPlan,
  deleteBreedingPlan,
  settings,
  saveFeederPricePreferences,
  save,
  clearLocal,
  sellerProfile,
  saveSellerProfile,

  allAnimals,
  allOffspring,
  animalsByGroup,
  findAnimal,
  animalId,
  findAnimalById,
  resolveAnimal,
  getAnimalById,
  animal,
  addAnimal,
  addAnimalsBulk,
  updateAnimal,
  updateAnimalById,
  deleteAnimal,
  deleteAnimalById,
  deleteAnimalsByIds,
  moveOffspringToStock,
  addAnimalPhoto,
  setAnimalCoverPhoto,
  deleteAnimalPhoto,
  replaceAnimalPhotos,
  setAnimalDefaultFeeder,
  saveSpecialCondition,
  endSpecialCondition,
  recordFeed,
  recordFeedsBulk,
  recordWeight,
  recordShed,
  recordHealth,
  updateHistoryEntry,
  saveCareTask,
  completeCareTask,
  deleteHistoryEntry,

  updateFoodStock,
  saveFoodInventoryItem,
  adjustFoodInventoryItem,
  deleteFoodInventoryItem,

  market,
  parseFeeder,
  foodKey,
  foodLabel,
  feederLabel,
  feederOptions,

  exportJson,
  snapshot,
  importJson,
  exportBackup,
  importBackup
};

})();
