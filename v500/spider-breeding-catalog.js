(function(){
'use strict';

const day=86400000;
const spiderVersicolorReport='https://tomsbigspiders.com/tag/c-versicolor-breeding/';
const spiderBreedingReports='https://fearnottarantulas.com/pages/tarantula-breeding-projects';
const spiderReference={
 'heteropoda venatoria':{
  cocoon:{days:[12,14],from:'pairing',url:'https://docslib.org/doc/181565/the-life-cycle-of-heteropoda-venatoria-linnaeus-araneae-heteropodidae-i-by-john-ross-3-david-b',label:'Laborstudie (Ross et al., 1982)'},
  hatch:{days:[8,14],from:'cocoon',url:'https://docslib.org/doc/181565/the-life-cycle-of-heteropoda-venatoria-linnaeus-araneae-heteropodidae-i-by-john-ross-3-david-b',label:'Laborstudie (Ross et al., 1982)'}
 },
 'phidippus regius':{
  cocoon:{days:[21,35],from:'pairing',url:'https://thetarantulacollective.com/care-sheets-2/phidippus-regius',label:'Haltungsbericht'},
  hatch:{days:[21,28],from:'cocoon',url:'https://thetarantulacollective.com/care-sheets-2/phidippus-regius',label:'Haltungsbericht'}
 },
 'poecilotheria metallica':{
  hatch:{days:[42,56],from:'cocoon',url:'https://encyclopedia.pub/entry/59202',label:'Artenporträt'}
 },
 'caribena versicolor':{
  cocoon:{days:[89,153],from:'pairing',url:'https://thetarantulacollective.com/caresheets/caribena-versicolor',label:'Haltungsbericht'},
  // Hatch had already occurred by the first observed emergence on day 52.
  hatch:{days:[0,52],from:'cocoon',url:spiderVersicolorReport,label:'Einzelbericht (Schlupf zwischen Kokonbau und Austritt)'},
  emergence:{days:[52,55],from:'cocoon',url:spiderVersicolorReport,label:'Einzelbericht'}
 },
 'psalmopoeus reduncus':{
  // January 2016 pairing; sac found March 9; hatch had occurred by April 3.
  cocoon:{days:[38,68],from:'pairing',url:spiderBreedingReports,label:'Einzelbericht (Funddatum)'},
  hatch:{days:[0,25],from:'cocoon',url:spiderBreedingReports,label:'Einzelbericht (Schlupf bis zur Kontrolle)'}
 }
};
// Captive-care guides describe the first sac after a successful pairing.
const careGuideCocoonDays={
 'acanthoscurria geniculata':[28,92],
 'aphonopelma chalcodes':[120,184],
 'brachypelma boehmei':[120,184],
 'brachypelma emilia':[120,184],
 'brachypelma hamorii':[120,184],
 'caribena laeta':[89,153],
 'chromatopelma cyaneopubescens':[28,42],
 'cyriopagopus lividus':[42,56],
 'davus pentaloris':[28,42],
 'grammostola pulchra':[120,184],
 'grammostola pulchripes':[120,184],
 'harpactira pulchripes':[42,70],
 'lasiodora parahybana':[28,56],
 'monocentropus balfouri':[28,56],
 'poecilotheria metallica':[59,92],
 'poecilotheria regalis':[28,56],
 'psalmopoeus irminia':[28,56],
 'pterinochilus murinus':[28,56],
 'tliltocatl vagans':[28,56],
 'vitalius chromatus':[28,56]
};
for(const [name,days] of Object.entries(careGuideCocoonDays)){
 const slug=name==='vitalius chromatus'?'nhandu-chromatus':name.replace(' ','-');
 (spiderReference[name]||={}).cocoon={
  days,from:'pairing',url:'https://thetarantulacollective.com/caresheets/'+slug,label:'Haltungsbericht'
 };
}

const aliases={
 'avicularia versicolor':'caribena versicolor',
 'brachypelma albopilosum':'tliltocatl albopilosum',
 'brachypelma vagans':'tliltocatl vagans',
 'brachypelma verdezi':'tliltocatl verdezi',
 'haplopelma lividum':'cyriopagopus lividus',
 'nhandu chromatus':'vitalius chromatus',
 'haplopelma aureotibiale':'ornithoctonus aureotibialis',
 'holothele incei':'neoholothele incei',
 'lampropelma violaceopes':'omothymus violaceopes',
 'orphnaecus philippinus':'selenobrachys philippinus',
 'xenestis immanis':'xenesthis immanis'
};

// Dates are observations, usually with month precision. “By” rows only
// establish an upper bound because development was already complete at inspection.
const breedingObservations={
 'acanthoscurria geniculata':[
  ['pairing','cocoon','2020-10','2021-01'],['cocoon','hatch','2016-03-09','2016-04-03','by']
 ],
 'aphonopelma burica':[
  ['pairing','cocoon','2022-03','2022-08'],['pairing','cocoon','2023-06','2023-10']
 ],
 'avicularia avicularia':[['pairing','cocoon','2022-10','2022-12']],
 'avicularia juruensis':[
  ['pairing','cocoon','2019-03','2019-05'],['pairing','cocoon','2019-05','2019-08']
 ],
 'avicularia purpurea':[['pairing','cocoon','2020-05','2020-06']],
 'barylestis variatus':[['pairing','emergence','2020-03','2020-05','by']],
 'brachypelma boehmei':[
  ['pairing','cocoon','2018-11','2019-08'],['cocoon','hatch','2019-08','2019-08','by']
 ],
 'bumba horrida':[
  ['pairing','hatch','2020-09','2020-11','by'],['pairing','hatch','2020-12','2021-03','by'],
  ['pairing','cocoon','2023-09','2023-10']
 ],
 'cardiopelma mascatum':[
  ['pairing','cocoon','2021-11','2021-12'],['pairing','cocoon','2022-08','2022-10'],
  ['pairing','cocoon','2022-10','2022-12']
 ],
 'ceratogyrus marshalli':[['pairing','cocoon','2021-02','2021-04']],
 'chaetopelma olivaceum':[
  ['pairing','hatch','2018-08','2019-02','by'],['pairing','cocoon','2021-06','2021-08']
 ],
 'chromatopelma cyaneopubescens':[
  ['pairing','cocoon','2021-04','2021-07'],['pairing','cocoon','2021-05','2021-07'],
  ['pairing','cocoon','2022-05','2022-07']
 ],
 'cupiennius salei':[
  ['pairing','cocoon','2020-10','2020-12'],['pairing','cocoon','2021-04','2021-06']
 ],
 'cyriocosmus elegans':[
  ['pairing','cocoon','2018-07','2018-08'],['pairing','cocoon','2023-01','2023-02'],
  ['pairing','cocoon','2023-07','2023-08']
 ],
 'cyriopagopus sp. hati hati':[['pairing','cocoon','2025-12','2026-03']],
 'diplura sanguinea':[['pairing','emergence','2022-10','2022-12','by']],
 'dolichothele diamantinensis':[
  ['pairing','cocoon','2016-07','2016-10'],['pairing','cocoon','2016-09','2016-10'],
  ['cocoon','hatch','2016-10','2016-11'],['pairing','emergence','2017-07','2017-09','by']
 ],
 'ephebopus cyanognathus':[
  ['pairing','cocoon','2016-10','2017-01'],['pairing','cocoon','2022-10','2022-12']
 ],
 'euthycaelus colonica':[
  ['pairing','cocoon','2022-03','2022-04'],['pairing','cocoon','2024-07','2024-09'],
  ['pairing','cocoon','2026-04','2026-05']
 ],
 'grammostola iheringi':[['cocoon','hatch','2018-06','2018-07','by']],
 'grammostola rosea':[['pairing','hatch','2017-04','2017-11','by']],
 'hapalopus formosus':[
  ['pairing','cocoon','2018-01','2018-02'],['pairing','cocoon','2021-02','2021-03'],
  ['pairing','cocoon','2022-02','2022-04'],['pairing','cocoon','2022-04','2022-05']
 ],
 'harpactira pulchripes':[
  ['pairing','cocoon','2024-01','2024-03'],['pairing','cocoon','2024-09','2024-09'],
  ['pairing','cocoon','2024-11','2024-11'],['pairing','cocoon','2025-02','2025-02'],
  ['pairing','cocoon','2025-05','2025-05']
 ],
 'heteropoda davidbowie':[['cocoon','hatch','2018-06','2018-07','by']],
 'heteroscodra maculata':[
  ['pairing','cocoon','2019-03','2019-05'],['cocoon','hatch','2019-05','2019-06','by'],
  ['pairing','cocoon','2021-02','2021-05'],['pairing','cocoon','2022-02','2022-04']
 ],
 'heterothele villosella':[
  ['pairing','cocoon','2016-01','2016-02'],['cocoon','emergence','2016-02','2016-03','by'],
  ['pairing','cocoon','2016-11','2017-02'],['pairing','hatch','2022-03','2022-04','by']
 ],
 'hysterocrates gigas':[['cocoon','hatch','2018-06-20','2018-08','by']],
 'lasiodora klugi':[['pairing','cocoon','2022-05','2022-07']],
 'lasiodora parahybana':[
  ['pairing','hatch','2018-09','2019-03','by'],['pairing','hatch','2020-09','2021-01','by'],
  ['pairing','cocoon','2022-10','2023-02']
 ],
 'holothele longipes':[
  ['pairing','cocoon','2019-02','2019-04'],['cocoon','hatch','2019-04','2019-05','by']
 ],
 'kochiana brunnipes':[
  ['pairing','cocoon','2017-12','2018-01'],['cocoon','hatch','2018-01','2018-02','by'],
  ['pairing','cocoon','2019-01','2019-03'],['pairing','cocoon','2021-02','2021-04']
 ],
 'linothele sericata':[
  ['pairing','emergence','2017-12','2018-06'],['pairing','emergence','2018-04','2018-06']
 ],
 'megaphobema robustum':[
  ['pairing','hatch','2016-07','2016-11','by'],['pairing','cocoon','2019-02','2019-06']
 ],
 'monocentropus balfouri':[
  ['pairing','cocoon','2021-01','2021-04'],['cocoon','emergence','2022-02','2022-03','by'],
  ['pairing','cocoon','2025-02','2025-03']
 ],
 'neoholothele incei':[['pairing','cocoon','2024-01','2024-08']],
 'ornithoctonus aureotibialis':[['pairing','cocoon','2021-10','2022-03']],
 'pamphobeteus solaris':[['pairing','cocoon','2022-10','2023-04-01']],
 'pamphobeteus ultramarinus':[['pairing','cocoon','2017-03','2017-07']],
 'poecilotheria regalis':[
  ['pairing','cocoon','2015-08','2016-01'],['cocoon','hatch','2016-01','2016-02','by']
 ],
 'poecilotheria vittata':[
  ['pairing','cocoon','2016-01','2016-04'],['cocoon','hatch','2016-04','2016-06','by']
 ],
 'psalmopoeus cambridgei':[
  ['pairing','cocoon','2017-11','2018-01'],['cocoon','hatch','2018-01','2018-02','by']
 ],
 'psalmopoeus irminia':[
  ['pairing','cocoon','2019-02','2019-03'],['pairing','cocoon','2020-01','2020-03'],
  ['pairing','cocoon','2022-03','2022-07'],['pairing','cocoon','2022-10','2022-11']
 ],
 'pterinochilus murinus':[
  ['pairing','cocoon','2022-05','2022-06'],['pairing','cocoon','2023-06','2023-08'],
  ['pairing','cocoon','2023-07','2023-08']
 ],
 'scopelobates sericeus':[['pairing','hatch','2019-02','2019-05','by']],
 'sericopelma generala':[
  ['pairing','cocoon','2018-11','2019-02'],['cocoon','hatch','2019-02','2019-03','by']
 ],
 'tapinauchenius violaceus':[
  ['pairing','cocoon','2020-05','2020-06'],['pairing','cocoon','2022-06','2022-07']
 ],
 'theraphosa apophysis':[['pairing','cocoon','2022-05','2022-08']],
 'theraphosa blondi':[['pairing','cocoon','2020-01','2020-07']],
 'theraphosa stirmi':[['cocoon','hatch','2019-06','2019-08','by']],
 'tliltocatl albopilosum':[
  ['pairing','hatch','2016-03','2016-07','by'],['pairing','hatch','2020-03','2020-06','by']
 ],
 'tliltocatl vagans':[
  ['pairing','cocoon','2016-09','2017-03'],['pairing','cocoon','2021-11','2022-01'],
  ['pairing','cocoon','2022-10','2023-03']
 ],
 'xenesthis immanis':[['pairing','cocoon','2023-06','2023-10']],
 'ybyrapora diversipes':[['pairing','cocoon','2022-03','2022-05']]
};

function dateBounds(value){
 if(value.length===10){
  const time=Date.parse(value);
  return [time,time];
 }
 const [year,month]=value.split('-').map(Number);
 return [Date.UTC(year,month-1,1),Date.UTC(year,month,0)];
}

function applyObservations(name,rows){
 const stages=spiderReference[name]||={};
 for(const [from,stage,start,end,kind] of rows){
  const [firstStart,lastStart]=dateBounds(start);
  const [firstEnd,lastEnd]=dateBounds(end);
  const days=[kind==='by'?0:Math.max(0,(firstEnd-lastStart)/day),(lastEnd-firstStart)/day];
  const choices=stages[stage]||=[];
  const match=choices.find(entry=>entry.from===from&&entry.kind===kind);
  if(match){
   match.days=[Math.min(match.days[0],days[0]),Math.max(match.days[1],days[1])];
  }else{
   const detail=kind==='by'?'bis zur Kontrolle':
    stage==='cocoon'?'Kokonfund':'Beobachtung';
   choices.push({from,days,kind,url:spiderBreedingReports,label:'Zuchtprotokoll ('+detail+')'});
  }
 }
}

for(const stages of Object.values(spiderReference)){
 for(const [stage,estimate] of Object.entries(stages))stages[stage]=[{...estimate,kind:'reference'}];
}
for(const [name,rows] of Object.entries(breedingObservations))applyObservations(name,rows);

function taxon(genus,species){
 genus=String(genus||'').trim().toLowerCase();
 species=String(species||'').trim().toLowerCase().replace(/\s+/g,' ');
 if(!/^[a-z-]+$/.test(genus))return '';
 const name=!species?genus:species.startsWith(genus+' ')?species:genus+' '+species;
 return aliases[name]||name;
}

function estimates(name,stage){
 const exact=Object.hasOwn(spiderReference,name)?spiderReference[name][stage]||[]:[];
 const genus=name.split(' ')[0];
 const related=Object.entries(spiderReference)
  .filter(([other])=>other!==name&&other.startsWith(genus+' '))
  .flatMap(([,stages])=>stages[stage]||[]);
 const fallback=['hatch','cocoon','pairing'].flatMap(from=>{
  const options=related.filter(entry=>entry.from===from);
  if(!options.length)return [];
  return [{
   from,days:[Math.min(...options.map(entry=>entry.days[0])),Math.max(...options.map(entry=>entry.days[1]))],
   label:'Grober Gattungsrichtwert aus anderen Arten ('+displayName(genus)+')',
   links:[...new Set(options.map(entry=>entry.url))]
  }];
 });
 return [...exact,...fallback];
}

function displayName(name){
 return name.charAt(0).toUpperCase()+name.slice(1);
}

const genera=new Set([...Object.keys(spiderReference),...Object.keys(aliases)].map(name=>name.split(' ')[0]));
function hasGenus(name){
 return genera.has(String(name||'').trim().toLowerCase().split(/\s+/)[0]);
}

window.NGTSpiderBreedingCatalog={taxon,estimates,displayName,hasGenus};
})();
