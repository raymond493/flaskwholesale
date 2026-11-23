import { detectLanguage } from "@/lib/site-language";
export function GET(request) {
    const language = detectLanguage(request.headers.get("x-vercel-ip-country") ?? "", request.headers.get("accept-language") ?? "");
    return Response.json({ language }, { headers: { "Cache-Control": "private, no-store" } });
}
