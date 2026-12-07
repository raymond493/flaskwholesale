"use client";

import {useEffect,useRef,useState} from "react";
import {rfqAttemptAfterResponse,rfqAttemptForSubmission} from "@/coffee/lib/rfq-attempt";
import {captureCurrentTumblerAttribution,currentTumblerAttribution} from "@/coffee/lib/inquiry-attribution";
import {trackTumblerFunnelEvent,trackTumblerRfqStartOnce} from "@/coffee/lib/tumbler-funnel-analytics";
import {leadAnalyticsPayload,trackAnalyticsEvent} from "@/lib/analytics";
import {useCurrency} from "@/coffee/components/currency-provider";
export default function QuoteForm() {
  const [ready,setReady]=useState(false),[status,setStatus]=useState("idle"),[notice,setNotice]=useState("");
  const attempt=useRef(null),busy=useRef(false);
  const {currency}=useCurrency();
  const locked=status==="sent"||status==="sending"||Boolean(attempt.current);
  const started=useRef(false),id=useRef(null),references=useRef(new Set());
  function submissionId(){return id.current ||= crypto.randomUUID();}
  function context(extra={}){return {inquiry_reference:"FW-"+submissionId().toUpperCase(),...extra};}
  function start(){trackTumblerRfqStartOnce(started,undefined,context());}
  useEffect(()=>{fetch("/api/rfq").then(r=>r.json()).then(d=>setReady(d.configured===true)).catch(()=>{});},[]);
  async function submit(event) {
    event.preventDefault();
    if(busy.current||status==="sent")return;
    const data = new FormData(event.currentTarget);
    if(ready){
      captureCurrentTumblerAttribution();
      let attribution;try{attribution=currentTumblerAttribution(window.localStorage,location.href);}catch{}
      attempt.current=rfqAttemptForSubmission(attempt.current,{...Object.fromEntries(data),generalInquiry:true,displayCurrency:currency,pageUrl:location.origin+location.pathname,...(attribution?{tumblerAttribution:attribution}:{})},submissionId);
      busy.current=true;setStatus("sending");setNotice("");
      let responseStatus;
      try{const r=await fetch("/api/rfq",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(attempt.current)});responseStatus=r.status;const d=await r.json();attempt.current=rfqAttemptAfterResponse(attempt.current,r.status,d);if(!r.ok||!d.ok||!d.reference)throw Error(d.error||"Unable to confirm delivery.");if(!references.current.has(d.reference)){references.current.add(d.reference);trackAnalyticsEvent("generate_lead",leadAnalyticsPayload({reference:d.reference,models:d.modelSummary,category:"drinkware",currency:attempt.current.displayCurrency}));}setStatus("sent");setNotice("Inquiry submitted. Reference: "+d.reference+". We will reply to your email.");}
      catch(error){trackTumblerFunnelEvent("rfq_error",context({stage:responseStatus?"server":"network",http_status:responseStatus}));setStatus("error");setNotice(error.message+" Your details are preserved.");}finally{busy.current=false;}
      return;
    }
    const lines = ["Hello FlaskWholesale, I would like a quote.", `Reference: ${context().inquiry_reference}`, `Name: ${data.get("name") || "-"}`, `Email: ${data.get("email") || "-"}`, `Company: ${data.get("company") || "-"}`, `Quantity: ${data.get("quantity") || "-"}`, `Requirements: ${data.get("message") || "-"}`, `Page: ${location.origin+location.pathname}`];
    trackAnalyticsEvent("whatsapp_click",{method:"whatsapp"});
    location.href = `https://wa.me/8613267102135?text=${encodeURIComponent(lines.join("\n"))}`;
  }
  return <div className="quote-box"><h2>Tell us what you need</h2><p>{ready?"Send your requirements by email. We will reply to your email address.":"Submit the details below and continue the conversation in WhatsApp."}</p><form className="quote-form" onSubmit={submit} onChangeCapture={start} onInvalidCapture={()=>trackTumblerFunnelEvent("rfq_error",context({stage:"validation"}))}>
    <input disabled={locked} name="name" aria-label="Your name" placeholder="Your name" required />
    <input disabled={locked} name="email" aria-label="Email" type="email" placeholder="Email" required />
    <input disabled={locked} name="company" aria-label="Company" placeholder="Company" />
    <input disabled={locked} name="country" aria-label="Country" placeholder="Country" required />
    <input disabled={locked} name="quantity" aria-label="Estimated quantity" type="number" min="1" step="1" placeholder="Estimated quantity" required />
    <div hidden aria-hidden="true"><input disabled={locked} name="website" tabIndex={-1} autoComplete="off"/></div>
    <textarea disabled={locked} className="full" name="message" aria-label="Product requirements" rows="5" placeholder="Product, size, colour, logo and packaging requirements" required />
    <button className="button full" type="submit" disabled={status==="sending"||status==="sent"}>{status==="sending"?"Sending...":status==="sent"?"Inquiry sent":attempt.current?"Retry original inquiry":ready?"Send email inquiry":"Continue on WhatsApp"}</button>
    {ready?<a className="text-link full" href="https://wa.me/8613267102135" target="_blank" rel="noopener noreferrer">Prefer WhatsApp?</a>:null}
    {notice?<p className="full" role={status==="error"?"alert":"status"}>{notice}</p>:null}
  </form></div>;
}
