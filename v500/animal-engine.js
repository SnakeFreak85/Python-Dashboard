(function () {
"use strict";

function text(v){
    return String(v ?? "").trim();
}

function number(v){
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
}

function normalizedStatus(status){
    return text(status).toLowerCase();
}

function canonicalStatus(status){
    const value=normalizedStatus(status);
    const labels={
        bestand:"Bestand",
        nachzucht:"Nachzucht",
        reserviert:"Reserviert",
        archiv:"Archiv",
        archiviert:"Archiv",
        verkauft:"Verkauft",
        abgegeben:"Abgegeben",
        verstorben:"Verstorben"
    };

    return labels[value]||text(status);
}

function isInactiveStatus(status){
    return [
        "reserviert",
        "archiv",
        "archiviert",
        "verkauft",
        "abgegeben",
        "verstorben"
    ].includes(
        normalizedStatus(status)
    );
}

function isActiveAnimal(animal){
    return !isInactiveStatus(
        animal&&animal.status
    );
}

function isOffspringAnimal(animal){
    animal=animal||{};

    const status=normalizedStatus(
        animal.status
    );
    const collection=text(
        animal.collection
    ).toLowerCase();
    const publicId=text(
        animal.publicId||
        animal.displayId
    ).toUpperCase();

    /*
     * Eine ausdrückliche Zuordnung hat Vorrang vor dem historischen
     * NZ-Nummernkreis. So behält eine in den Bestand übernommene
     * Nachzucht ihre nachvollziehbare Nummer, ohne weiter im
     * Nachzuchtenbereich zu erscheinen.
     */
    if(collection==="stock"){
        return false;
    }

    if(
        collection==="offspring"||
        collection==="nachzucht"||
        collection==="nachzuchten"
    ){
        return true;
    }

    if(status){
        return status==="nachzucht";
    }

    return (
        publicId.includes("-NZ")
    );
}

function getName(animal){
    return text(animal && animal.name);
}

function getScientificName(animal){
    animal=animal||{};

    return [
        text(animal.genus),
        text(animal.species)
    ].filter(Boolean).join(" ") ||
    text(animal.animalGroup);
}

function getDisplayName(animal){
    return getName(animal) || getScientificName(animal);
}

function getBirthDate(animal){
    animal=animal||{};

    return (
        animal.birthDate ||
        animal.birth ||
        ""
    );
}

function getAgeDays(animal,now){

    const birth = getBirthDate(animal);

    if(!birth) return null;

    const b = new Date(birth);
    const t = now ? new Date(now) : new Date();

    if(
        Number.isNaN(b.getTime()) ||
        Number.isNaN(t.getTime())
    ){
        return null;
    }

    b.setHours(0,0,0,0);
    t.setHours(0,0,0,0);

    return Math.floor(
        (t-b)/86400000
    );
}

function getAgeText(animal,now){

    const d = getAgeDays(animal,now);

    if(d===null) return "";

    if(d<30)
        return d+" Tage";

    if(d<365){

        const months=Math.floor(d/30);

        return months+" Monate";
    }

    const years=Math.floor(d/365);
    const months=Math.floor(
        (d%365)/30
    );

    if(months===0)
        return years+" Jahre";

    return years+
        " Jahre "+
        months+
        " Monate";
}

function getAgeYearsText(animal,now){
    const d=getAgeDays(animal,now);

    if(d===null) return "-";

    const years=Math.floor(d/365.25);

    return years>0
        ?years+" Jahre"
        :"< 1 Jahr";
}

function latest(list){
    return sortHistory(list,"desc")[0]||null;
}

function historyDate(entry){
    return String(
        (
            entry&&(
                entry.date||
                entry.d
            )
        )||
        ""
    );
}

function sortHistory(list,direction){
    const factor=direction==="asc"
        ?1
        :-1;

    return (Array.isArray(list)?list:[])
        .slice()
        .sort(function(a,b){
            return historyDate(a)
                .localeCompare(
                    historyDate(b)
                )*
                factor;
        });
}

function indexedHistory(list,direction){
    return sortHistory(
        (Array.isArray(list)?list:[])
            .map(function(entry,index){
                return {
                    entry:entry,
                    index:index,
                    date:historyDate(entry)
                };
            }),
        direction
    );
}

function daysSince(value,now){
    const date=Date.parse(value||"");
    const today=now ? Date.parse(now) : Date.now();

    if(
        !Number.isFinite(date) ||
        !Number.isFinite(today)
    ){
        return null;
    }

    return Math.floor((today-date)/86400000);
}

function daysSinceOr(value,fallback,now){
    const days=daysSince(value,now);

    return days===null
        ?fallback
        :days;
}

function ensureHistories(animal){
    animal=animal||{};

    [
        "health",
        "photos",
        "feeds",
        "sheds",
        "weights"
    ].forEach(function(key){
        if(!Array.isArray(animal[key])){
            animal[key]=[];
        }
    });

    return animal;
}

function photoSource(photo,preferThumbnail){
    if(!photo){
        return "";
    }

    if(
        preferThumbnail&&
        (
            photo.thumbUrl||
            photo.thumbnailUrl
        )
    ){
        return (
            photo.thumbUrl||
            photo.thumbnailUrl
        );
    }

    return (
        photo.url||
        photo.thumbUrl||
        photo.thumbnailUrl||
        photo.data||
        ""
    );
}

function usablePhotos(animal){
    return (
        animal&&
        Array.isArray(animal.photos)
            ?animal.photos
            :[]
    ).filter(function(photo){
        return !!photoSource(
            photo,
            true
        );
    });
}

function coverPhoto(animal){
    const photos=usablePhotos(animal);

    return (
        photos.find(function(photo){
            return photo.cover;
        })||
        photos[0]||
        null
    );
}

function positiveNumber(value){
    const result=number(value);

    return result!==null&&result>0
        ?result
        :null;
}

function gramsFromText(value){
    const match=text(value).match(
        /(\d+(?:[,.]\d+)?)\s*(?:g|gramm|gr)\b/i
    );

    return match
        ?Number(match[1].replace(",","."))
        :null;
}

function normalizeFeedEvent(entry){
    const source=entry||{};
    const condition=text(
        source.condition||
        source.state
    );
    const prey=text(
        source.prey||
        source.itemName||
        source.type
    );
    const unit=text(source.unit)||"Stück";
    const storedVariant=text(
        source.variantLabel||
        source.variant||
        source.size
    );
    const storedLabel=text(
        source.displayLabel||
        source.label
    );
    const legacyAmount=positiveNumber(
        source.amount
    );
    const variantWeight=
        gramsFromText(storedVariant)||
        gramsFromText(storedLabel);

    let preyWeightGrams=positiveNumber(
        source.preyWeightGrams ??
        source.weightGrams ??
        source.grams
    );

    if(preyWeightGrams===null){
        preyWeightGrams=variantWeight;
    }

    const amountLooksLikeQuantity=
        /st(ü|ue)ck/i.test(unit)&&
        legacyAmount!==null&&
        (
            (
                !!storedVariant&&
                legacyAmount<=20
            )||
            (
                !storedVariant&&
                /heimchen|schabe|insekt|grille/i.test(prey)&&
                legacyAmount<=50
            )
        );

    let quantity=positiveNumber(
        source.quantity
    );

    if(quantity===null){
        quantity=amountLooksLikeQuantity
            ?legacyAmount
            :1;
    }

    if(
        preyWeightGrams===null&&
        legacyAmount!==null&&
        !amountLooksLikeQuantity
    ){
        preyWeightGrams=legacyAmount;
    }

    const variantLabel=
        storedVariant||
        (
            preyWeightGrams!==null
                ?preyWeightGrams+" g"
                :""
        );

    const displayLabel=
        storedLabel||
        [
            condition,
            prey,
            variantLabel
        ].filter(Boolean).join(" ");

    return {
        ...source,
        id:text(source.id),
        date:text(source.date),
        accepted:source.accepted!==false,
        foodInventoryId:text(
            source.foodInventoryId
        ),
        prey:prey,
        condition:condition,
        state:condition,
        variantLabel:variantLabel,
        variant:variantLabel,
        size:variantLabel,
        preyWeightGrams:preyWeightGrams,
        quantity:quantity,
        unit:unit,
        displayLabel:displayLabel,
        label:displayLabel,
        source:text(source.source),
        note:text(source.note),

        /*
         * Kompatibilitätsfeld für ältere Leser. `amount` bezeichnet
         * künftig niemals mehr die Stückzahl.
         */
        amount:preyWeightGrams||0
    };
}

function createFeedEvent(input){
    const event=normalizeFeedEvent(input);

    delete event.deductStock;
    delete event.inventoryLabel;

    return event;
}

function createWeightEvent(input){
    const source=input||{};
    const weight=positiveNumber(
        source.weight ??
        source.grams ??
        source.value
    );

    if(weight===null){
        return null;
    }

    return {
        ...source,
        id:text(source.id),
        date:text(source.date),
        weight:weight,
        source:text(source.source),
        note:text(source.note)
    };
}

function createShedEvent(input){
    const source=input||{};

    return {
        ...source,
        id:text(source.id),
        date:text(source.date),
        complete:source.complete!==false,
        source:text(source.source),
        note:text(source.note)
    };
}

function createHealthEvent(input){
    const source=input||{};

    return {
        ...source,
        id:text(source.id),
        date:text(source.date),
        type:text(source.type)||"Gesundheit",
        title:text(source.title),
        medication:text(source.medication),
        dose:text(source.dose),
        duration:text(source.duration),
        status:text(source.status)||"offen",
        source:text(source.source),
        note:text(source.note)
    };
}

function feedLabel(entry){
    return normalizeFeedEvent(entry).displayLabel;
}

function formatFeedEvent(entry,options){
    const event=normalizeFeedEvent(entry);
    const settings=options||{};
    const quantity=
        event.quantity>1
            ?event.quantity+" × "
            :"";
    const label=
        quantity+
        (
            event.displayLabel||
            "Futtertier"
        );

    if(settings.includeStatus===false){
        return label;
    }

    return (
        event.accepted
            ?"Gefressen "
            :"Verweigert "
    )+label;
}

function historyEvents(animal,options){
    animal=animal||{};

    const settings=options||{};
    const types=Array.isArray(settings.types)
        ?settings.types
        :[
            "milestone",
            "feed",
            "shed",
            "weight",
            "health",
            "care",
            "photo"
        ];

    const rows=[];

    function enabled(type){
        return types.includes(type);
    }

    function add(
        kind,
        date,
        title,
        textValue,
        icon,
        entry
    ){
        rows.push({
            kind:kind,
            d:text(date),
            date:text(date),
            title:title,
            txt:textValue,
            icon:icon,
            entry:entry||null
        });
    }

    if(
        settings.includeMilestones!==false&&
        enabled("milestone")
    ){
        if(animal.birth){
            add(
                "birth",
                animal.birth,
                "Schlupf",
                "Schlupf",
                "🐣"
            );
        }

        if(animal.acquiredDate){
            add(
                "acquired",
                animal.acquiredDate,
                "Erworben",
                "Erworben",
                "📥"
            );
        }
    }

    if(enabled("feed")){
        (animal.feeds||[])
            .forEach(function(entry){
                add(
                    "feed",
                    entry.date,
                    "Fütterung",
                    formatFeedEvent(entry),
                    "🍽",
                    entry
                );
            });
    }

    if(enabled("shed")){
        (animal.sheds||[])
            .forEach(function(entry){
                add(
                    "shed",
                    entry.date,
                    "Häutung",
                    "Häutung",
                    "🧤",
                    entry
                );
            });
    }

    if(enabled("weight")){
        (animal.weights||[])
            .forEach(function(entry){
                add(
                    "weight",
                    entry.date,
                    "Gewicht",
                    "Gewicht "+entry.weight+"g",
                    "⚖",
                    entry
                );
            });
    }

    if(enabled("health")){
        (animal.health||[])
            .forEach(function(entry){
                add(
                    "health",
                    entry.date,
                    "Gesundheit",
                    (
                        "Gesundheit "+
                        [
                            entry.type,
                            entry.title,
                            entry.status
                        ].filter(Boolean).join(" ")
                    ),
                    "🩺",
                    entry
                );
            });
    }

    if(enabled("care")){
        (Array.isArray(animal.careLogs)?animal.careLogs:[]).forEach(function(entry){
            add("care",entry.date,"Pflegeaufgabe",entry.title,"✓",entry);
        });
    }

    if(enabled("photo")){
        (animal.photos||[])
            .forEach(function(entry){
                add(
                    "photo",
                    entry.date,
                    "Foto",
                    (
                        "Foto "+
                        (entry.type||"")+
                        " "+
                        (entry.note||"")
                    ),
                    "📷",
                    entry
                );
            });
    }

    return sortHistory(rows,"desc");
}

const specialTypes=Object.freeze({
    refusal:"Futterverweigerung",
    shedding:"Häutungsphase",
    quarantine:"Quarantäne",
    treatment:"Behandlung",
    custom:"Individuell"
});

function specialDate(value){
    const date=text(value);
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return "";
    const time=Date.parse(date);
    return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===date
        ?date
        :"";
}

function careTasks(animal){
    return Array.isArray(animal?.careTasks)
        ?animal.careTasks.filter(task=>task&&task.id)
        :[];
}

function createCareTask(input,id){
    const title=text(input.title).slice(0,100);
    const interval=Number(input.intervalDays);
    const firstDue=specialDate(input.firstDue);
    if(!title||!firstDue||!Number.isSafeInteger(interval)||interval<1||interval>3650){
        return null;
    }
    return {id,title,intervalDays:interval,firstDue,enabled:input.enabled!==false};
}

function nextCareDate(animal,task){
    const history=Array.isArray(animal.careLogs)?animal.careLogs:[];
    const last=latest(history.filter(entry=>entry.taskId===task.id));
    if(!last)return task.firstDue;
    const time=Date.parse(specialDate(last.date))+task.intervalDays*86400000;
    return Number.isFinite(time)?new Date(time).toISOString().slice(0,10):task.firstDue;
}

const spiderPhases=Object.freeze({
    sling:"Sling",
    juvenile:"Juvenil",
    subadult:"Subadult",
    adult:"Adult"
});

function spiderMeasurement(input){
    const stage=text(input?.stage).slice(0,32);
    const legacyPhase=Object.keys(spiderPhases).find(key=>spiderPhases[key].toLowerCase()===stage.toLowerCase());
    const phase=Object.hasOwn(spiderPhases,input?.phase)?input.phase:"";
    return {
        bodyLengthMm:positiveNumber(input?.bodyLengthMm),
        stage:legacyPhase?"":stage,
        phase:phase||legacyPhase||""
    };
}

function spiderHistory(animal){
    const baseline=animal?.spiderBaseline;
    const first=baseline&&specialDate(baseline.date)
        ?[{...spiderMeasurement(baseline),date:baseline.date}]
        :[];
    const sheds=Array.isArray(animal?.sheds)?animal.sheds:[];
    const measurements=sheds.filter(entry=>entry.bodyLengthMm||entry.stage||entry.phase||entry.photo)
        .map(function(entry){
            const values=spiderMeasurement(entry);
            if(entry.complete===false){
                values.stage="";
                values.phase="";
            }
            return {...values,date:entry.date,photo:entry.photo};
        });
    return sortHistory(measurements.concat(first),"desc");
}

function nextSpiderPhase(animal,date){
    const day=specialDate(date);
    const current=day&&spiderHistory(animal).find(entry=>entry.phase&&entry.date<=day);
    if(!current)return "";
    const phases=Object.keys(spiderPhases);
    return phases[phases.indexOf(current.phase)+1]||"";
}

function nextSpiderStage(animal,date){
    const known=spiderHistory(animal).find(entry=>entry.stage&&entry.date<=date);
    const match=known?.stage.match(/^(FH|L)\s*(\d+)$/i);
    if(!match)return "";
    const intervening=(animal.sheds||[]).filter(entry=>
        entry.complete!==false&&entry.date>known.date&&entry.date<date
    ).length;
    return match[1].toUpperCase()+" "+(Number(match[2])+intervening+1);
}

function specialEntries(animal){
    const entries=animal&&animal.specialConditions;
    return Array.isArray(entries)
        ?entries.filter(entry=>entry&&entry.id)
        :[];
}

function activeSpecialConditions(animal){
    return specialEntries(animal).filter(entry=>!entry.endedOn);
}

function specialConditionLabel(entry){
    return entry.type==="custom"
        ?entry.title
        :specialTypes[entry.type]||entry.title;
}

function createSpecialCondition(input,id,startedOn){
    const type=text(input.type);
    const title=text(input.title);
    const retryOn=specialDate(input.retryOn);
    if(
        !Object.hasOwn(specialTypes,type)||
        (type==="custom"&&!title)||
        (input.retryOn&&!retryOn)
    ){
        return null;
    }

    return {
        id,
        type,
        title:type==="custom"?title.slice(0,100):"",
        note:text(input.note).slice(0,1000),
        pauseFeeding:input.pauseFeeding===true,
        retryOn,
        startedOn,
        endedOn:"",
        endReason:""
    };
}

function endSpecialCondition(entry,date,reason){
    return {...entry,endedOn:date,endReason:reason};
}

function resolveSpecialConditions(animal,event,reason){
    const date=specialDate(event.date);
    const type=reason==="feeding"?"refusal":"shedding";
    const success=reason==="feeding"?event.accepted:event.complete;
    if(!date)return;

    const active=activeSpecialConditions(animal);
    if(!active.length)return;

    animal.specialConditions=animal.specialConditions.map(entry=>{
        if(!active.includes(entry)||entry.startedOn>date)return entry;
        if(success&&entry.type===type){
            return {...endSpecialCondition(entry,date,reason),endEventId:event.id};
        }
        if(reason==="feeding"&&entry.retryOn&&entry.retryOn<=date){
            return {...entry,retryOn:"",usedRetryOn:entry.retryOn,retryEventId:event.id};
        }
        return entry;
    });
}

function specialFeedingSchedule(animal){
    const active=activeSpecialConditions(animal);
    const retryOn=active.map(entry=>specialDate(entry.retryOn)).filter(Boolean).sort()[0]||"";
    return {
        retryOn,
        paused:active.some(entry=>entry.pauseFeeding===true)
    };
}

function getFeedInterval(animal){
    animal=animal||{};

    if(
        window.CareRulesEngine&&
        CareRulesEngine.feedInterval
    ){
        return CareRulesEngine.feedInterval(
            animal
        );
    }

    if(
        animal.feedIntervalEnabled===false
    ){
        return null;
    }

    const interval=number(
        animal.feedIntervalDays ??
        animal.feedInterval ??
        animal.feedingInterval
    );

    return interval!==null&&interval>=1
        ?Math.round(interval)
        :null;
}

function getWeightInterval(animal){
    animal=animal||{};

    if(
        window.CareRulesEngine&&
        CareRulesEngine.weightInterval
    ){
        return CareRulesEngine.weightInterval(
            animal
        );
    }

    if(
        animal.weightIntervalEnabled===false
    ){
        return null;
    }

    const interval=number(
        animal.weightIntervalDays ??
        animal.weightInterval
    );

    return interval!==null&&interval>=1
        ?Math.round(interval)
        :null;
}

function feedEnabled(animal){
    return getFeedInterval(animal)!==null;
}

function weightEnabled(animal){
    return getWeightInterval(animal)!==null;
}

window.AnimalEngine={

    normalizedStatus,

    canonicalStatus,

    isInactiveStatus,

    isActiveAnimal,

    isOffspringAnimal,

    getName,

    getDisplayName,

    getScientificName,

    getBirthDate,

    getAgeDays,

    getAgeText,

    getAgeYearsText,

    latest,

    sortHistory,

    indexedHistory,

    historyEvents,

    daysSince,

    daysSinceOr,

    ensureHistories,

    photoSource,

    usablePhotos,

    coverPhoto,

    normalizeFeedEvent,

    createFeedEvent,

    createWeightEvent,

    createShedEvent,

    createHealthEvent,

    feedLabel,

    formatFeedEvent,

    specialDate,

    careTasks,

    createCareTask,

    nextCareDate,

    spiderPhases,

    nextSpiderPhase,

    spiderMeasurement,

    spiderHistory,

    nextSpiderStage,

    specialTypes,

    specialEntries,

    activeSpecialConditions,

    specialConditionLabel,

    createSpecialCondition,

    endSpecialCondition,

    resolveSpecialConditions,

    specialFeedingSchedule,

    getFeedInterval,

    getWeightInterval,

    feedEnabled,

    weightEnabled
};

})();
