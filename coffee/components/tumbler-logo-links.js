import Link from "next/link";
import { Fragment } from "react";
import { supportedTumblerLogoMethods } from "@/coffee/lib/tumbler-logo-methods";
import { T } from "./tumbler-text";

export function TumblerLogoLinks({ product, uvNote }) {
  const methods = supportedTumblerLogoMethods(product);
  if (!methods.length) return null;
  return (
    <div className="mt-2">
      <dl className="flex flex-wrap items-center gap-x-3 text-sm">
        <dt className="font-medium text-slate-700"><T>Logo options</T></dt>
        <dd className="flex flex-wrap items-center gap-x-2">
          {methods.map((method, index) => (
            <Fragment key={method.id}>
              {index > 0 && <span aria-hidden="true" className="text-slate-400">·</span>}
              <Link href={method.href} prefetch={false} className="inline-flex min-h-8 items-center font-semibold text-emerald-800 underline decoration-emerald-800/35 underline-offset-4 hover:text-emerald-600">
                <T>{method.label}</T>
              </Link>
            </Fragment>
          ))}
        </dd>
      </dl>
      {uvNote && methods.some((method) => method.id === "uv") && (
        <p className="text-xs leading-5 text-slate-600"><T>{uvNote}</T></p>
      )}
    </div>
  );
}
