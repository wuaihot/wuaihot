"use strict";
// Pure source-time diagnostics. An HTTP200/nonempty cached ranking does not
// prove upstream collection; gateway observation time is never a substitute.
const EXPECTED_XHS_VARIANTS=Object.freeze([
  "hot", ...["read","like","collect"].flatMap(kind=>
    ["3d","7d","14d","30d"].map(period=>kind+"-"+period))
]);
const NAME=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_AGE_MS=48*60*60*1000;
const FUTURE_SKEW_MS=5*60*1000;
function xhsVariantsFromCatalog(source){
  if(source?.key!=="xiaohongshu")throw Error("xhs-source-invalid");
  const groups=source.variantGroups;
  if(!Array.isArray(groups)||groups.length<1||groups.length>12)
    throw Error("xhs-variant-catalog-unverifiable");
  const variants=[];
  for(const group of groups){
    if(!Array.isArray(group?.options)||group.options.length>32)
      throw Error("xhs-variant-catalog-unverifiable");
    for(const option of group.options){
      const key=option?.key;
      if(!NAME.test(key||"")||option.runtimeAvailability==="unavailable"||
         option.displayAvailable===false||variants.includes(key))
        throw Error("xhs-variant-catalog-unverifiable");
      variants.push(key);
    }
  }
  if(!EXPECTED_XHS_VARIANTS.every(v=>variants.includes(v))||variants.length>32)
    throw Error("xhs-variant-catalog-incomplete");
  return variants;
}
function xhsVariantHealth(data,requestedVariant,now=Date.now()){
  if(!data||data.profile!=="public-display-v1"||data.source?.key!=="xiaohongshu"||
     !Array.isArray(data.items))return {status:"schema-error",sourceAgeSeconds:null};
  if(data.variant!==requestedVariant)return {status:"variant-mismatch",sourceAgeSeconds:null};
  if(!data.items.length)return {status:"empty",sourceAgeSeconds:null};
  const freshness=sourceFreshness(data.updatedAt,now);
  return {status:freshness.status==="fresh"?"healthy":freshness.status,
    sourceAgeSeconds:freshness.ageSeconds};
}
function sourceFreshness(updatedAt,now=Date.now()){
  if(!Number.isFinite(now)||now<=0)throw Error("invalid-observation-clock");
  if(typeof updatedAt!=="string"||
     !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(updatedAt))
    return {status:"unknown-time",ageSeconds:null};
  const parsed=Date.parse(updatedAt);
  if(!Number.isFinite(parsed)||new Date(parsed).toISOString().slice(0,19)!==updatedAt.slice(0,19))
    return {status:"invalid-time",ageSeconds:null};
  if(parsed>now+FUTURE_SKEW_MS)return {status:"future-time",ageSeconds:null};
  const age=Math.max(0,Math.floor((now-parsed)/1000));
  return {status:now-parsed>MAX_AGE_MS?"stale":"fresh",ageSeconds:age};
}
// Advisory, not a provider SLA. The Catalog interval recommends client refreshes;
// legitimate upstream PGY cadence may differ. Preserve the independent 48h
// hard-stale threshold and allow at least 6h before soft operator warnings.
const XHS_CADENCE_ADVISORY_FLOOR_SECONDS=6*60*60;
function xhsVariantCadenceAdvisory(source,variant,ageSeconds){
  const unknown={status:"unverifiable",recommendedRefreshIntervalSeconds:null,
    advisoryGraceSeconds:null};
  if(!Number.isSafeInteger(ageSeconds)||ageSeconds<0)return unknown;
  const groups=source?.variantGroups;
  if(!Array.isArray(groups))return unknown;
  const matching=groups.flatMap(group=>Array.isArray(group?.options)?group.options:[])
    .filter(option=>option?.key===variant);
  if(matching.length!==1)return unknown;
  const seconds=matching[0].recommendedRefreshIntervalSeconds;
  if(!Number.isSafeInteger(seconds)||seconds<60||seconds>48*60*60)return unknown;
  const grace=Math.max(XHS_CADENCE_ADVISORY_FLOOR_SECONDS,seconds*3);
  return {status:ageSeconds>grace?"overdue":"within-grace",
    recommendedRefreshIntervalSeconds:seconds,advisoryGraceSeconds:grace};
}
module.exports={EXPECTED_XHS_VARIANTS,xhsVariantsFromCatalog,sourceFreshness,xhsVariantHealth,xhsVariantCadenceAdvisory,
  XHS_CADENCE_ADVISORY_FLOOR_SECONDS,MAX_AGE_MS,FUTURE_SKEW_MS};
