import fs from 'node:fs/promises';
import path from 'node:path';
import {createClient} from '@sanity/client';
import {productCode,catalogVariants} from '../coffee/lib/catalog.js';
import {getReviewedCM04ColourFields,getReviewedTumblerSummary} from '../coffee/lib/tumbler-summaries.js';
import {recentWork} from '../lib/recent-work.js';
import {productMessages} from '../lib/product-messages.js';
const root=process.cwd(),out=path.resolve(root,'../flask-sanity-20261204');
const readJson=async f=>JSON.parse(await fs.readFile(path.join(root,f),'utf8'));
await fs.mkdir(out,{recursive:true});
const prices=await readJson('coffee/lib/tumbler-delivery-estimates.json');
const details=await readJson('coffee/lib/tumbler-projects.json');
const summaryMessages=await readJson('coffee/lib/tumbler-summary-messages.json');
const detailMessages=await readJson('lib/product-detail-messages.json');
const archived=JSON.parse(await fs.readFile(path.join(out,'migration-payload.json'),'utf8'));
const deliveryMarkets=Object.fromEntries(archived.storefrontDoc.deliveryMarkets.map(({currency,title,timing})=>[currency,{title,timing}]));
const client=createClient({projectId:'12npkiv4',dataset:'production',apiVersion:'2026-10-13',useCdn:false});
const products=await client.fetch('*[_type=="coffeeProduct"]');
await fs.writeFile(path.join(out,'coffee-products-before.json'),JSON.stringify(products,null,2));
const coffeeProductPatches=products.map(p=>{
 const model=productCode(p.slug);
 const approvedSummary=getReviewedTumblerSummary(p.slug,p.shortDescription);
 const localizedContent=productMessages[model]?Object.fromEntries(Object.entries(productMessages[model]).map(([language,[title,summary]])=>[language,{title,summary:summaryMessages[approvedSummary]?.[{es:0,de:1,fr:2}[language]] || summary}])):undefined;
 const deliveredPricing=prices[model]?{referenceQuantity:100,productionWorkingDays:5,airWorkingDays:7,markets:Object.entries(deliveryMarkets).map(([currency,market])=>({_key:currency,currency,...market,seaWorkingDaysText:({AUD:'25',USD:'18–25',CAD:'around 28',GBP:'around 35',EUR:'38'})[currency],variants:prices[model].filter(size=>size[currency]).map((size,i)=>({_key:`size-${i}`,oz:size.oz,ml:size.ml,lowMinorUnits:size[currency][0],highMinorUnits:size[currency][1]}))}))}:undefined;
 return {id:p._id,slug:p.slug,set:{...(model?{modelCode:model}:{}),shortDescription:getReviewedTumblerSummary(p.slug,p.shortDescription),...getReviewedCM04ColourFields(p),variants:catalogVariants(p),...(deliveredPricing?{deliveredPricing}:{}),...(localizedContent?{localizedContent}:{})}};
});
const projects=recentWork.map(p=>({_key:p.id,...p,...details.find(d=>d.id===p.id)}));
const translations={...detailMessages,...summaryMessages};
const storefrontDoc={_id:'coffee-storefront',_type:'coffeeStorefront',title:'Product content and case studies',contentVersion:1,
 deliveryMarkets:Object.entries(deliveryMarkets).map(([currency,v])=>({_key:currency,currency,...v})),projects,
 modelMappings:products.map(p=>({_key:p._id.replace(/[^a-zA-Z0-9_-]/g,'-'),slug:p.slug,model:productCode(p.slug)})).filter(p=>p.model),
 productTextTranslations:Object.entries(translations).map(([source,values],i)=>({_key:`text-${i}`,source,es:values[0],de:values[1],fr:values[2]})),
 featuredVideos:[{_key:'black-wolf',name:'Black Wolf Coffee',caption:'Black Wolf Coffee · Toronto',poster:'/recent-work/black-wolf-packaging-20261125.webp',src:'/recent-work/black-wolf-20261125.mp4'}]};
const localMedia=[];
for(const project of [...projects,...storefrontDoc.featuredVideos])for(const key of ['image','extraImage','brandImage','video','poster','src']){
 const value=project[key];if(value&&!/^https?:\/\//.test(value)){const url=value.startsWith('/')?value:`/recent-work/${value}`;localMedia.push({id:project.id||project._key,field:key,url,file:path.join(root,'public',url)});}
}
const result={projectId:'12npkiv4',dataset:'production',coffeeProductPatches,storefrontDoc,localMedia};
await fs.writeFile(path.join(out,'migration-payload.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({products:products.length,productPatches:coffeeProductPatches.length,models:coffeeProductPatches.filter(p=>p.set.modelCode).length,deliveredRanges:coffeeProductPatches.reduce((n,p)=>n+(p.set.deliveredPricing?.markets.reduce((m,market)=>m+market.variants.length,0)||0),0),markets:storefrontDoc.deliveryMarkets.length,projects:projects.length,localizedTextRows:storefrontDoc.productTextTranslations.length,localMediaReferences:localMedia.length,payload:path.join(out,'migration-payload.json')}));
