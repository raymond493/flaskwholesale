import {getInquiryCatalog as getProducts} from "@/lib/outdoor-products";
import {createRfqHandler,mailConfigured} from "@/coffee/lib/rfq-server";
import {localRfqPreview,mockRfqDelivery,mockRfqEnv} from "@/lib/local-rfq-preview";
import {outdoorPreviewEnabled} from "@/lib/outdoor-preview.mjs";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request){if(outdoorPreviewEnabled(process.env)&&!localRfqPreview(request))return Response.json({configured:false,error:"Local preview host required"},{status:403});return Response.json({configured:localRfqPreview(request)||mailConfigured(process.env),...(localRfqPreview(request)?{preview:true}:{})},{headers:{"Cache-Control":"no-store"}});}
const productionPost=createRfqHandler({env:process.env,loadCatalog:getProducts});
const previewPost=createRfqHandler({env:mockRfqEnv,loadCatalog:getProducts,send:mockRfqDelivery()});
export async function POST(request){if(outdoorPreviewEnabled(process.env)&&!localRfqPreview(request))return Response.json({ok:false,error:"Local preview host required"},{status:403});return localRfqPreview(request)?previewPost(request):productionPost(request);}
