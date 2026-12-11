import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { localPreviewAllowed, readOutdoorPreview } from "../lib/outdoor-preview.mjs";
import { localRfqPreview } from "../lib/local-rfq-preview.js";
import { prepareRfq, createRfqHandler } from "../coffee/lib/rfq-server.js";
import { analyticsPage, analyticsContext, trackAnalyticsEvent, leadAnalyticsPayload } from "../lib/analytics.js";
import { captureTumblerAttribution } from "../coffee/lib/inquiry-attribution.js";
import { buildTumblerRfqSubmission, remainingInquiryItems, rfqProductOptions, rfqRowFromSelection } from "../coffee/lib/rfq-selection.js";
const file=process.argv[2];if(!file)throw Error("Pass local preview fixture path");
const data=JSON.parse(await readFile(file,"utf8")),env={NODE_ENV:"development",FLASK_OUTDOOR_PREVIEW_FILE:file};
assert.equal(data.products.length,7);
const ob01=data.products.find(p=>p.modelCode==="OB-01");
const otherOutdoorModels=data.products.filter(p=>p!==ob01);
assert.equal(otherOutdoorModels.reduce((n,p)=>n+p.variants.length,0),10);
if (ob01.priceReferenceQuantity) {
  assert.equal(ob01.priceReferenceQuantity,50);
  assert.deepEqual(ob01.variants.map(v=>v._key),["ob-01-650ml","ob-01-1000ml","ob-01-1200ml"]);
  assert.deepEqual(ob01.variants.map(v=>v.priceUsd),[4.30,4.78,5.02]);
  assert.deepEqual(ob01.lidOptions.map(l=>l.id),["spout","loop"]);
  const product={...ob01,id:ob01._id.replace(/^drafts\./,"")};
  const choices=rfqProductOptions(product);
  assert.equal(choices.length,6);
  for (const lid of product.lidOptions) {
    assert.ok(product.colorOptions.some(c=>c.lidId===lid.id && c.label==="Black" && c.imageUrl));
    const option="32oz (1000ml) / "+lid.label;
    assert.ok(choices.includes(option));
    const row=rfqRowFromSelection({productId:product.id,selectedOption:option,color:"Black",quantity:50},[product]);
    assert.equal(row.option,option);
    const message=buildTumblerRfqSubmission({},[row],[product]);
    assert.equal(message.submission.inquiryItems[0].selectedOption,option+" · Black");
  }
} else {
  assert.equal(ob01.variants.length,4);
}
const ob07=data.products.find(p=>p.modelCode==="OB-07");assert.equal(ob07.sourcePublishedId,"outdoor-ob-01");assert.equal(ob07.slug,"outdoor-drinkware");
for(const hostname of ["public.example","flaskwholesale.com","localhost.evil.example"])assert.equal(localPreviewAllowed(env,hostname),false);
for(const mode of [{...env,NODE_ENV:"production"},{...env,VERCEL:"1"}])assert.equal(await readOutdoorPreview(mode,"localhost"),null);
assert.equal((await readOutdoorPreview(env,"127.0.0.1")).length,7);
for(const [url,host] of [["http://public.example/","localhost"],["http://localhost/","public.example"]])assert.equal(localRfqPreview(new Request(url,{headers:{host}}),env),false);
assert.equal(localRfqPreview(new Request("http://localhost:3100/api/rfq",{headers:{host:"127.0.0.1:3100"}}),env),true);
const catalog=data.products.map(p=>({...p,id:p._id}));
const chosen=[catalog[0],catalog[3]];const submission=buildTumblerRfqSubmission({name:"Local buyer",email:"test@example.invalid",country:"Australia"},chosen.map((p,i)=>({product:p.id,option:p.variants[0].name,color:p.colors[0],quantity:String(i+12)})),catalog);
assert.equal(submission.ok,true);const prepared=prepareRfq(submission.submission,catalog);assert.deepEqual(prepared.input.inquiryItems.map(p=>p.model),["OB-01","OB-04"]);
assert.deepEqual(remainingInquiryItems([{id:"old-outdoor",productSlug:catalog[0].slug,selectedOption:"18oz (580ml)",color:"Black",quantity:12}],[{productSlug:catalog[0].slug,selectedOption:"18oz (580ml) · Black",quantity:12,sourceItem:{id:"old-outdoor",productSlug:catalog[0].slug,selectedOption:"18oz (580ml) · Black",quantity:12}}]),[]);
let sends=0,received;const handler=createRfqHandler({env:{RESEND_API_KEY:"fake",RFQ_FROM_EMAIL:"mock@example.invalid",RFQ_NOTIFY_EMAIL:"mock@example.invalid"},loadCatalog:async()=>catalog,send:async(_url,options)=>{sends++;received=JSON.parse(options.body);return Response.json({id:"fake-receipt"});}});
const id="11111111-1111-4111-8111-111111111111";
const response=await handler(new Request("http://localhost:3100/api/rfq",{method:"POST",headers:{"content-type":"application/json",origin:"http://127.0.0.1:3100",host:"127.0.0.1:3100"},body:JSON.stringify({...submission.submission,submissionId:id})}));
assert.equal(response.status,200);const receipt=await response.json();assert.equal(receipt.modelSummary,"OB-01, OB-04");assert.equal(sends,1);assert.ok(received.text.includes("OB-04"));assert.ok(!received.text.includes("Ecopak"));
const origin="https://www.flaskwholesale.com",store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
captureTumblerAttribution(storage,origin+"/?utm_source=instantly&utm_medium=email&utm_campaign=outdoor-202612","https://www.google.com/search?q=private");
captureTumblerAttribution(storage,origin+"/outdoor-drinkware/quote","");
const calls=[],runtime={location:{hostname:"www.flaskwholesale.com",href:origin+"/outdoor-drinkware/quote?email=private@example.com&phone=555-123-4567&utm_campaign=outdoor-202612"},localStorage:storage,document:{referrer:origin+"/contact/private%40example.com"},__flaskAnalyticsPage:{referrer:origin+"/contact/private%40example.com"},gtag:(...args)=>calls.push(args)};
trackAnalyticsEvent("generate_lead",{...leadAnalyticsPayload({reference:receipt.reference,models:receipt.modelSummary,currency:"AUD"}),email:"private@example.com",phone:"555-123-4567",error:"private free text"},runtime);
assert.equal(calls.length,1);assert.equal(calls[0][2].page_referrer,origin);assert.equal(calls[0][2].source_referrer_origin,"https://www.google.com");assert.equal(calls[0][2].source_campaign,"outdoor-202612");assert.ok(!JSON.stringify(calls).includes("private"));assert.ok(!JSON.stringify(calls).includes("555"));
runtime.location.href=origin+"/private%40example.com";assert.equal(trackAnalyticsEvent("page_view",{},runtime),false);assert.equal(calls.length,1);
runtime.location.href=origin+"/coffee-mug";trackAnalyticsEvent("page_view",{},runtime);assert.equal(calls.at(-1)[2].page_referrer,origin);
for(const hostname of ["localhost","127.0.0.1","preview.vercel.app"]){assert.equal(trackAnalyticsEvent("generate_lead",{}, {...runtime,location:{...runtime.location,hostname}}),false);}
assert.doesNotThrow(()=>trackAnalyticsEvent("view_item",{items:{}},runtime));
assert.equal(analyticsPage(origin+"/coffee-mug?utm_campaign=promo&utm_term=555-123-4567&email=x"),origin+"/coffee-mug?utm_campaign=promo");
console.log("PASS outdoor integration, including OB-01 sizes, OB-07 identity, preview isolation, inquiry submission and analytics.");
