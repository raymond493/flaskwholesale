import Link from "next/link";
import { Fragment } from "react";
import { supportedTumblerLogoMethods } from "@/coffee/lib/tumbler-logo-methods";

export function TumblerLogoLinks({ product, compact = false, uvNote }) {
  const methods = supportedTumblerLogoMethods(product);
  if (!methods.length) return null;
  return <div className={compact ? "flex flex-wrap items-center gap-x-2 gap-y-1" : "mt-3 flex flex-wrap items-center gap-x-3 gap-y-1"}>
    <span aria-label={`Logo options for ${product.modelCode}`} className="inline-flex items-center gap-0.5 text-xs font-semibold text-emerald-800">
      {methods.map((method, index) => <Fragment key={method.id}>
        {index > 0 && <span aria-hidden="true" className="text-slate-400">·</span>}
        <Link href={method.href} prefetch={false} aria-label={`${method.label} options for ${product.modelCode}`} className="inline-flex min-h-8 min-w-6 items-center justify-center px-1 underline decoration-emerald-800/35 underline-offset-4 hover:text-emerald-600">{method.label}</Link>
      </Fragment>)}
    </span>
    {!compact && uvNote && methods.some((method) => method.id === "uv") && <span className="text-xs leading-5 text-slate-600">{uvNote}</span>}
  </div>;
}
