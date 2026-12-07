"use client";
import { T } from "@/coffee/components/tumbler-text";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Send } from "lucide-react";
import { validateRfq } from "@/coffee/lib/rfq";
import { inquiryDraftStorageKey } from "@/coffee/lib/inquiry";
import { useInquiryList } from "@/coffee/components/inquiry-list";
import { productCode } from "@/coffee/lib/catalog";
import { useCurrency } from "@/coffee/components/currency-provider";
import { buildRfqMessage } from "@/coffee/lib/rfq-message";
import { buildTumblerRfqSubmission, rfqProductOptions, rfqRowFromSelection, tumblerSelectionSummary } from "@/coffee/lib/rfq-selection";
import { captureCurrentTumblerAttribution, currentTumblerAttribution } from "@/coffee/lib/inquiry-attribution";
import { rfqAttemptAfterResponse, rfqAttemptForSubmission } from "@/coffee/lib/rfq-attempt";
import { applyExplicitRfqSelection, editRfqSelection, initialRfqSelection, syncRfqConfiguration } from "@/coffee/lib/rfq-form-selection";
import { trackTumblerFunnelEvent, trackTumblerRfqStartOnce } from "@/coffee/lib/tumbler-funnel-analytics";
import { leadAnalyticsPayload, trackAnalyticsEvent } from "@/lib/analytics";

const emptyForm = { name: "", email: "", phone: "", company: "", country: "", state: "", postcode: "", message: "" };
const inputClass = "w-full min-w-0 rounded-md border border-black/15 bg-white px-3 py-3";
const contactEmail = "raymond@flaskwholesale.com";

export function RfqForm({ products, defaultProduct, restoreInquiryDraft = false, category = "tumblers" }) {
  // Eligibility comes from the server catalog, not a CM-only model prefix.
  const quoteProducts = useMemo(() => products.filter((product) => product.id && product.slug), [products]);
  const [rowSelection, setRowSelection] = useState(() => initialRfqSelection(defaultProduct, quoteProducts));
  const rows = rowSelection.rows;
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState("idle");
  const [receipt, setReceipt] = useState(null);
  const [errors, setErrors] = useState({});
  const [emailReady, setEmailReady] = useState(false);
  const [sendError, setSendError] = useState("");
  const [readingArtwork, setReadingArtwork] = useState(false);
  const sending = useRef(false);
  const attempt = useRef(null);
  const trackedReferences = useRef(new Set());
  const started = useRef(false);
  const inquiryId = useRef(null);
  function submissionId() { return inquiryId.current ||= crypto.randomUUID(); }
  function eventContext(extra = {}) { return { inquiry_reference: "FW-" + submissionId().toUpperCase(), ...extra }; }
  const nativeValidationQueued = useRef(false);
  const { completeSubmittedItems, productSelection } = useInquiryList();
  const { currency } = useCurrency();
  const selectionScope = restoreInquiryDraft ? "inquiry-list" : defaultProduct?.slug || "general";

  useEffect(() => {
    let active = true;
    fetch("/api/rfq").then((response) => response.json()).then((data) => { if (active) setEmailReady(data.configured === true); }).catch(() => {});
    try {
      captureCurrentTumblerAttribution();
    } catch {}
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let draftItems = [];
    if (restoreInquiryDraft) {
      try { draftItems = JSON.parse(window.localStorage.getItem(inquiryDraftStorageKey) || "[]"); } catch {}
    }
    // Only a page/source change resets rows; ordinary catalog/context renders
    // must not overwrite manual edits or pull an old list into a product page.
    setRowSelection(initialRfqSelection(defaultProduct, quoteProducts, { restoreDraft: restoreInquiryDraft, draftItems }));
  }, [selectionScope]);

  useEffect(() => {
    setRowSelection((current) => syncRfqConfiguration(current, productSelection, defaultProduct?.slug, quoteProducts, status === "sending" || status === "sent" || Boolean(attempt.current)));
  }, [productSelection, defaultProduct?.slug, quoteProducts, status]);

  useEffect(() => {
    function applySelection(event) {
      const blocked = sending.current || status === "sent" || Boolean(attempt.current);
      setRowSelection((current) => applyExplicitRfqSelection(current, event.detail || {}, quoteProducts, blocked));
    }
    document.addEventListener("flaskwholesale:quote-selection", applySelection);
    return () => document.removeEventListener("flaskwholesale:quote-selection", applySelection);
  }, [quoteProducts, status]);

  const selection = buildTumblerRfqSubmission(form, rows, quoteProducts);
  const selectionSummary = selection.ok ? tumblerSelectionSummary(selection.submission.inquiryItems) : [];
  function trackStart() { trackTumblerRfqStartOnce(started, undefined, eventContext()); }
  function trackNativeInvalid() {
    // Native required/number validation can emit once for each invalid input.
    // Count the validation attempt once without collecting field contents.
    if (nativeValidationQueued.current) return;
    nativeValidationQueued.current = true;
    trackTumblerFunnelEvent("rfq_error", eventContext({ stage: "validation" }));
    setTimeout(() => { nativeValidationQueued.current = false; }, 0);
  }
  function setRows(update) { trackStart(); setRowSelection((current) => editRfqSelection(current, update)); }
  function updateField(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  function changeRow(index, patch) { setRows((current) => current.map((row, item) => item === index ? { ...row, ...patch } : row)); }

  function currentSubmission() {
    const current = buildTumblerRfqSubmission(form, rows, quoteProducts);
    if (!current.ok) { trackTumblerFunnelEvent("rfq_error", eventContext({ stage: "validation" })); setErrors({ productName: current.error }); return undefined; }
    let attribution;
    try { attribution = currentTumblerAttribution(window.localStorage, window.location.href); } catch {}
    return { ...current.submission, displayCurrency: currency, pageUrl: window.location.origin + window.location.pathname, ...(attribution ? { tumblerAttribution: attribution } : {}) };
  }

  function continueWhatsApp(submission) {
    const current = submission || attempt.current || currentSubmission();
    if (!current) return;
    const reference = "FW-" + (current.submissionId || submissionId()).toUpperCase();
    const message = buildRfqMessage(current, quoteProducts, { reference });
    window.open("https://wa.me/8613267102135?text=" + encodeURIComponent(message.text), "_blank", "noopener,noreferrer");
    trackAnalyticsEvent("whatsapp_click", { method: "whatsapp" });
  }

  async function submit(event) {
    event.preventDefault();
    if (sending.current || status === "sent" || readingArtwork) return;
    const submission = currentSubmission();
    if (!submission) return;
    const validation = validateRfq(submission);
    setErrors(validation.errors);
    if (!validation.ok) { trackTumblerFunnelEvent("rfq_error", eventContext({ stage: "validation" })); return; }
    if (!emailReady) { continueWhatsApp(submission); return; }
    sending.current = true;
    setStatus("sending");
    setSendError("");
    attempt.current = rfqAttemptForSubmission(attempt.current, submission, submissionId);
    let responseStatus;
    try {
      const response = await fetch("/api/rfq", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(attempt.current) });
      responseStatus = response.status;
      const data = await response.json();
      attempt.current = rfqAttemptAfterResponse(attempt.current, response.status, data);
      if (!response.ok || !data.ok || !data.reference) throw Error(data.error || "Unable to confirm delivery.");
      if (!trackedReferences.current.has(data.reference)) {
        trackedReferences.current.add(data.reference);
        trackAnalyticsEvent("generate_lead", leadAnalyticsPayload({ reference: data.reference, models: data.modelSummary, category, currency: attempt.current.displayCurrency }));
      }
      setReceipt({ reference: data.reference, modelSummary: data.modelSummary, items: attempt.current.inquiryItems || [], product: attempt.current.productName, quantity: attempt.current.quantity });
      setStatus("sent");
      completeSubmittedItems(attempt.current.inquiryItems || []);
    } catch (error) {
      trackTumblerFunnelEvent("rfq_error", eventContext({ stage: responseStatus ? "server" : "network", http_status: responseStatus }));
      setStatus("error");
      setSendError(error.message || "Unable to confirm delivery. Your details are preserved.");
    } finally { sending.current = false; }
  }

  async function attachArtwork(file) {
    if (!file) { setForm((current) => ({ ...current, artwork: undefined })); setErrors((current) => ({ ...current, artwork: undefined })); return; }
    if (file.size > 2 * 1024 * 1024) { trackTumblerFunnelEvent("rfq_error", eventContext({ stage: "validation" })); setForm((current) => ({ ...current, artwork: undefined })); setErrors((current) => ({ ...current, artwork: "Artwork must be 2 MB or smaller." })); return; }
    setReadingArtwork(true);
    try {
      const content = await fileToBase64(file);
      setForm((current) => ({ ...current, artwork: { name: file.name.replace(/[^\w .()-]/g, "_"), type: file.type || "application/octet-stream", content } }));
      setErrors((current) => ({ ...current, artwork: undefined }));
    } catch { trackTumblerFunnelEvent("rfq_error", eventContext({ stage: "validation" })); setErrors((current) => ({ ...current, artwork: "Could not read artwork. Please select it again." })); }
    finally { setReadingArtwork(false); }
  }

  const locked = status === "sending" || status === "sent";
  return <form id="rfq-form" onSubmit={submit} onChangeCapture={trackStart} onInvalidCapture={trackNativeInvalid} className="scroll-mt-28 rounded-lg border border-black/10 bg-cream p-5 shadow-soft sm:p-8">
    <div className="mb-6">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-eucalyptus"><T>Custom quote</T></p>
      <h2 className="mt-2 text-3xl font-bold"><T>Request custom pricing</T></h2>
      <p className="mt-2 text-sm leading-6 text-ink/70"><T>Start with your name, email and country. Add product details when you are ready.</T></p>
    </div>
    <fieldset disabled={locked || Boolean(attempt.current)}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" error={errors.name}><input name="name" autoComplete="name" required value={form.name} onChange={(event) => updateField("name", event.target.value)} className={inputClass} /></Field>
        <Field label="Email" error={errors.email}><input name="email" type="email" autoComplete="email" required value={form.email} onChange={(event) => updateField("email", event.target.value)} className={inputClass} /></Field>
        <Field label="Country" error={errors.country}><input name="country" autoComplete="country-name" required value={form.country} onChange={(event) => updateField("country", event.target.value)} className={inputClass} /></Field>
        <Field label="Phone / WhatsApp (optional)"><input name="phone" type="tel" autoComplete="tel" maxLength={80} value={form.phone} onChange={(event) => updateField("phone", event.target.value)} className={inputClass} /></Field>
      </div>
      <p className="mt-3 text-sm leading-6 text-ink/70"><T>We can reply by email or WhatsApp. For WhatsApp, include your country code.</T>{" "}<T>You can also email us directly at</T>{" "}<a className="font-semibold text-eucalyptus underline" href={`mailto:${contactEmail}`}>{contactEmail}</a>.</p>

      {selectionSummary.length ? <div className="mt-5 rounded-lg border border-emerald-800/15 bg-white px-4 py-3"><p className="text-xs font-bold uppercase tracking-wider text-eucalyptus"><T>Your selected products</T></p><ul className="mt-2 space-y-1 text-sm text-ink/80">{selectionSummary.map((summary, index) => <li key={index}>{summary}</li>)}</ul></div> : null}
      <details className="group mt-4 rounded-lg border border-black/15 bg-white">
        <DisclosureSummary><T>Products & sizes (optional)</T></DisclosureSummary>
        <div className="space-y-3 border-t border-black/10 p-4">
          <p className="text-sm leading-6 text-slate-600"><T>Each size has its own minimum order. You can mix colours within that size.</T></p>
          {rows.map((row, index) => {
            const product = quoteProducts.find((item) => item.id === row.product);
            const options = rfqProductOptions(product);
            return <div key={index} className="space-y-3 rounded-lg border border-black/10 bg-cream p-3">
              <Field label="Product"><select value={row.product} onChange={(event) => {
                const next = rfqRowFromSelection({ productId: event.target.value }, quoteProducts);
                changeRow(index, next ? { ...next, quantity: row.quantity } : { product: "", option: "", color: "" });
              }} className={inputClass}><option value=""><T>Choose a product</T></option>{quoteProducts.map((item) => <option key={item.id} value={item.id}>{productCode(item)} · {item.name}</option>)}</select></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Size / lid option"><select value={row.option} onChange={(event) => changeRow(index, { option: event.target.value })} className={inputClass}><option value=""><T>Choose an option</T></option>{row.option && !options.includes(row.option) ? <option value={row.option}>{row.option}</option> : null}{options.map((option) => <option key={option} value={option}>{option}</option>)}</select></Field>
                <Field label="Quantity"><input type="number" min="1" step="1" value={row.quantity} onChange={(event) => changeRow(index, { quantity: event.target.value })} className={inputClass} /></Field>
              </div>
              {row.color ? <p className="text-sm text-slate-600"><T>Colour:</T>{" "}{row.color}</p> : null}
              {rows.length > 1 ? <button type="button" onClick={() => setRows((current) => current.filter((_, item) => item !== index))} className="text-sm font-semibold text-red-700"><T>Remove</T></button> : null}
            </div>;
          })}
          <button type="button" onClick={() => setRows((current) => [...current, { product: "", option: "", color: "", quantity: "1" }])} className="rounded-full border border-eucalyptus px-4 py-2 text-sm font-semibold text-eucalyptus"><T>+ Add another product / size</T></button>
        </div>
      </details>
      {errors.productName ? <p role="alert" className="mt-2 text-sm text-red-700">{errors.productName}</p> : null}

      <Field label="Message" className="mt-4"><textarea name="message" value={form.message} onChange={(event) => updateField("message", event.target.value)} rows={3} placeholder="Logo, colours, delivery requirements or a question about this product." className={inputClass} /></Field>
      <details className="group mt-4 rounded-lg border border-black/15 bg-white"><DisclosureSummary><T>Company & delivery details (optional)</T></DisclosureSummary><div className="grid gap-4 border-t border-black/10 p-4 sm:grid-cols-2">
        <Field label="Company"><input name="company" autoComplete="organization" value={form.company} onChange={(event) => updateField("company", event.target.value)} className={inputClass} /></Field>
        <Field label="State / Province / Region"><input name="state" autoComplete="address-level1" value={form.state} onChange={(event) => updateField("state", event.target.value)} className={inputClass} /></Field>
        <Field label="Postal / ZIP code"><input name="postcode" autoComplete="postal-code" value={form.postcode} onChange={(event) => updateField("postcode", event.target.value)} className={inputClass} /></Field>
      </div></details>
      <details className="group mt-4 rounded-lg border border-black/15 bg-white"><DisclosureSummary><T>Logo / artwork (optional)</T></DisclosureSummary><div className="border-t border-black/10 p-4">
        <Field label="Logo / artwork (optional)"><input type="file" accept=".ai,.eps,.pdf,.svg,.png,.jpg,.jpeg" onChange={(event) => void attachArtwork(event.target.files?.[0])} className="w-full min-w-0 rounded-md border border-dashed border-black/20 px-3 py-3 file:mr-3 file:rounded-md file:border-0 file:bg-emerald-50 file:px-3 file:py-2 file:font-semibold file:text-emerald-800" /></Field>
        <p className="mt-2 text-xs leading-5 text-slate-500"><T>{readingArtwork ? "Reading artwork..." : emailReady ? "Artwork is included with your email inquiry. Up to 2 MB." : "Attach your artwork in WhatsApp. Up to 2 MB."}</T></p>
        {form.artwork ? <p className="mt-2 break-words text-sm text-eucalyptus">{form.artwork.name}</p> : null}
      </div></details>
      {errors.artwork ? <p role="alert" className="mt-2 text-sm text-red-700">{errors.artwork}</p> : null}
      <div className="hidden" aria-hidden="true"><label><T>Leave empty</T><input tabIndex={-1} autoComplete="off" value={form.website || ""} onChange={(event) => updateField("website", event.target.value)} /></label></div>
    </fieldset>

    <button type="submit" disabled={locked || readingArtwork || Boolean(errors.artwork)} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-eucalyptus px-5 py-3 font-semibold text-white disabled:opacity-60"><Send size={18} /><T>{status === "sending" ? "Sending..." : status === "sent" ? "Inquiry sent" : status === "error" && attempt.current ? "Retry original inquiry" : emailReady ? "Send email inquiry" : "Continue on WhatsApp"}</T></button>
    {emailReady && status !== "sent" ? <button type="button" disabled={status === "sending" || readingArtwork} onClick={() => continueWhatsApp()} className="ml-4 mt-5 min-h-11 text-sm font-semibold text-eucalyptus underline"><T>Prefer WhatsApp?</T></button> : null}
    {status === "sent" && receipt ? <div role="status" className="mt-5 rounded-xl bg-white p-5"><p className="font-semibold text-eucalyptus"><T>Your email inquiry has been submitted. We will reply to your email.</T></p><p className="mt-2 text-sm"><T>Reference:</T>{" "}{receipt.reference}<br /><T>Model / SKU:</T>{" "}{receipt.modelSummary}</p>{receipt.items.length ? <ul className="mt-3 space-y-2 text-sm">{receipt.items.map((item) => <li key={item.id}>{[productCode(item.productSlug), item.productName, item.selectedOption, `${item.quantity} units`].filter(Boolean).join(" · ")}</li>)}</ul> : null}</div> : null}
    {status === "error" ? <p role="alert" className="mt-4 text-sm leading-6 text-red-700">{sendError}{" "}<T>Your form has not been cleared.</T></p> : null}
  </form>;
}

function DisclosureSummary({ children }) {
  return <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-4 py-3 font-semibold text-eucalyptus marker:hidden">{children}<ChevronDown aria-hidden="true" size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary>;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result).split(",")[1] || ""); reader.onerror = reject; reader.readAsDataURL(file); });
}

function Field({ label, error, className = "", children }) {
  return <label className={`block ${className}`}><span className="mb-1 block text-sm font-semibold"><T>{label}</T></span>{children}{error ? <span role="alert" className="mt-1 block text-sm font-semibold text-red-700">{error}</span> : null}</label>;
}
