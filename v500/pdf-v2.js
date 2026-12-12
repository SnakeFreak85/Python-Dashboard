(function(){
'use strict';
function id(x){return document.getElementById(x)}
function esc(s){return String(s||'').replace(/[&<>"']/g,function(m){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]})}
function safe(s){return String(s||'').replace(/[|\n\r]/g,' ').trim().slice(0,80)}
function seller(){try{return NGTStore.sellerProfile()}catch(e){return {}}}
function saveSeller(){var s={name:id('sName').value,street:id('sStreet').value,address:id('sStreet').value,city:id('sCity').value,contact:id('sContact').value};NGTStore.saveSellerProfile(s);msg('Verkäufer gespeichert.');renderDoc()}
function loadSeller(){var s=seller();id('sName').value=s.name||'';id('sStreet').value=s.street||'';id('sCity').value=s.city||'';id('sContact').value=s.contact||''}
function allAnimals(){try{return NGTStore.allAnimals().filter(function(x){return !x.a.status||x.a.status!=='Archiv'})}catch(e){return []}}
function animalId(a){return String((a&&a.uuid)||(a&&a.id)||(a&&a.uid)||'')}
function pickFromUrl(){var u=new URLSearchParams(location.search);return {id:u.get('id'),t:u.get('t'),i:u.get('i')}}
function fillAnimals(){var list=allAnimals();var html='';for(var n=0;n<list.length;n++){var x=list[n];var uid=animalId(x.a)||('idx:'+n);html+='<option value="'+esc(uid)+'">'+esc(x.a.name||'Tier')+' · '+esc(uid)+'</option>'}id('animalSel').innerHTML=html;var p=pickFromUrl();if(p.id){id('animalSel').value=p.id}else if(p.t&&p.i!==null){var old=NGTStore.animal(p.t,Number(p.i));if(old)id('animalSel').value=animalId(old)}}
function currentAnimal(){var uid=id('animalSel').value;if(!uid)return null;var list=allAnimals();for(var n=0;n<list.length;n++){if(animalId(list[n].a)===uid)return list[n].a}return null}
function val(x){return id(x).value||''}
function field(a,names){for(var i=0;i<names.length;i++){if(a&&a[names[i]])return a[names[i]]}return ''}
function origin(a){return field(a,['originType','origin','herkunft','nachzucht','proof'])||'ENZ/FNZ nicht hinterlegt'}
function parents(a){return {father:field(a,['father','vater','sire','dad','parentFather'])||'-',mother:field(a,['mother','mutter','dam','mom','parentMother'])||'-'}}
function dateDE(){return new Date().toLocaleDateString('de-DE')}
function row2(k,v){return '<div class="kv"><span>'+esc(k)+'</span><b>'+esc(v||'-')+'</b></div>'}
function cleanNote(v){v=String(v||'').trim();if(/^KI Phase/i.test(v))return '';if(/^KI Chat/i.test(v))return '';if(/^Manuell$/i.test(v))return '';return v}
function sorted(list){return AnimalEngine.sortHistory(list,'desc')}
function historyBox(title,category,rows,describe){
 const entries=rows.map(function(entry){
  const date=entry.date||entry.d||'–';
  return '<div class="histItem"><b>'+esc(category)+' · '+esc(date)+'</b>'+
   esc(describe(entry))+'</div>';
 }).join('');

 return '<div class="box historyBox"><h3>'+esc(title)+'</h3>'+
  (entries?'<div class="history">'+entries+'</div>':'<p class="empty">Keine Daten vorhanden.</p>')+
  '</div>';
}
function msg(t){var m=id('msg');if(m)m.innerHTML=t?'<div class="tc2StandaloneStatus"><span aria-hidden="true">●</span><span>'+esc(t)+'</span></div>':''}
function firstPhoto(a){return AnimalEngine.photoSource(AnimalEngine.coverPhoto(a),false)}
function docNo(a){var y=new Date().getFullYear();var u=animalId(a).replace(/[^a-zA-Z0-9]/g,'').slice(-6).toUpperCase()||'000001';return 'TC-'+y+'-'+u}
function qrText(a){var p=parents(a);var birth=a.birth||a.hatchDate||a.schlupf||'';var full=['TC1',docNo(a),animalId(a),a.name||'',a.morph||'',a.sex||'',birth,origin(a),p.father,p.mother,a.defaultFeeder||a.futterStandard||''].map(safe).join('|');if(full.length>900)return ['TC1',docNo(a),animalId(a),a.name||'',a.morph||'',a.sex||'',birth].map(safe).join('|');return full}
function drawQr(a){var box=document.getElementById('animalQr');if(!box||!window.QRCode)return;box.innerHTML='';try{new QRCode(box,{text:qrText(a),width:118,height:118,correctLevel:QRCode.CorrectLevel.L})}catch(e){box.innerHTML='';new QRCode(box,{text:['TC1',docNo(a),animalId(a)].map(safe).join('|'),width:118,height:118,correctLevel:QRCode.CorrectLevel.L})}}
function renderDoc(){try{var a=currentAnimal();if(!a){id('doc').innerHTML='<div class="printPage"><h1>Kein Tier ausgewählt</h1><p>Bitte wähle ein Tier aus der Liste oder öffne die PDF-Funktion über den PDF-Button einer Tierkarte.</p></div>';return}var s=seller();var p=parents(a);var feeds=sorted(a.feeds),sheds=sorted(a.sheds),weights=sorted(a.weights);var uuid=animalId(a)||'-';var birth=a.birth||a.hatchDate||a.schlupf||'-';var sex=a.sex||'-';var morph=a.morph||'-';var note=val('remarks')||cleanNote(a.note)||'-';var photo=firstPhoto(a);var dno=docNo(a);var buyer={name:val('bName'),street:val('bStreet'),city:val('bCity'),contact:val('bContact')};var page1='';page1+='<section class="printPage">';page1+='<div class="pdfTop"><div><div class="brand">TerraControl</div><div class="sub">Tier-Abgabenachweis</div></div><div class="docBadge"><span>Dokument</span><b>'+esc(dno)+'</b><span>'+esc(dateDE())+'</span></div></div>';page1+='<div class="hero"><div>'+(photo?'<img class="animalPhoto" src="'+photo+'">':'<div class="animalPhoto"></div>')+'<div class="badges"><span class="miniBadge">'+esc(morph)+'</span><span class="miniBadge">'+esc(sex)+'</span><span class="miniBadge">'+esc(origin(a))+'</span><span class="miniBadge">Schlupf '+esc(birth)+'</span></div></div><div class="box qrPanel"><h3>Digitaler Tierpass</h3><div id="animalQr"></div><p class="tiny">Stammdaten zur späteren Übernahme in TerraControl.</p></div></div>';page1+='<div class="two"><div class="box"><h3>Verkäufer</h3>'+esc(s.name)+'<br>'+esc(s.street)+'<br>'+esc(s.city)+'<br>'+esc(s.contact)+'</div><div class="box"><h3>Käufer</h3>'+esc(buyer.name)+'<br>'+esc(buyer.street)+'<br>'+esc(buyer.city)+'<br>'+esc(buyer.contact)+'</div></div>';page1+='<div class="box"><h3>Tierdaten</h3>'+row2('Name',a.name)+row2('ID',uuid)+row2('Schlupf',birth)+row2('Geschlecht',sex)+row2('Morph',morph)+row2('ENZ/FNZ',origin(a))+row2('Vater',p.father)+row2('Mutter',p.mother)+'</div>';page1+='<div class="box compactText"><b>Erklärung</b><br>Der Verkäufer bestätigt die ordnungsgemäße Übergabe des beschriebenen Tieres einschließlich der dokumentierten Stammdaten und Pflegehistorie.</div>';page1+='<div class="two signs"><div><div></div>Ort, Datum / Verkäufer</div><div><div></div>Ort, Datum / Käufer</div></div>';page1+='</section>';var page2='';page2+='<section class="printPage pageBreak">';page2+='<div class="pdfTop"><div><div class="brand">Tierakte</div><div class="sub">'+esc(a.name||'Tier')+' · '+esc(morph)+'</div></div><div class="docBadge"><span>Dokument</span><b>'+esc(dno)+'</b></div></div>';page2+='<div class="two"><div class="box"><h3>Stammdaten</h3>'+row2('Name',a.name)+row2('ID',uuid)+row2('Schlupf',birth)+row2('Morph',morph)+'</div><div class="box"><h3>Bemerkungen</h3><p>'+esc(note)+'</p></div></div>';
page2+=historyBox('Gewichtshistorie','Gewicht',weights,function(entry){
 return entry.weight==null||entry.weight===''?'–':entry.weight+' g';
});
page2+=historyBox('Fütterungshistorie','Fütterung',feeds,AnimalEngine.formatFeedEvent);
page2+=historyBox('Häutungshistorie','Häutung',sheds,function(entry){
 return entry.complete===false?'unvollständig':'vollständig';
});
page2+='<p class="empty">Erstellt mit TerraControl – Terraristik Dashboard</p>';page2+='</section>';id('doc').innerHTML=page1+page2;drawQr(a);msg('Vorschau erstellt.')}catch(e){id('doc').innerHTML='<div class="printPage"><h1>Fehler beim Erstellen</h1><p>'+esc(e.message)+'</p></div>';msg('Fehler: '+e.message)}}
function init(){loadSeller();fillAnimals();id('animalSel').onchange=renderDoc;['bName','bStreet','bCity','bContact','remarks'].forEach(function(x){id(x).addEventListener('input',renderDoc)});id('saveSeller').onclick=saveSeller;id('previewBtn').onclick=renderDoc;id('printBtn').onclick=function(){renderDoc();setTimeout(function(){window.print()},350)};renderDoc()}
window.NGTPdfV2={renderDoc:renderDoc,saveSeller:saveSeller,qrText:qrText};document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();
})();
