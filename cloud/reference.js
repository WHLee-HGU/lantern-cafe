import { referencePages } from "../docs/academy/pages.js";

// Never forward a request or its credentials to the asset service. The
// binding contains ciphertext only, with each file bound to its page ID.
export async function reference(request,env,origin) {
  const headers={
    "Cache-Control":"private, no-store", "Vary":"Origin",
    "X-Content-Type-Options":"nosniff", "Access-Control-Allow-Origin":origin,
    "Access-Control-Allow-Headers":"Authorization","Access-Control-Allow-Methods":"GET, OPTIONS",
    "Access-Control-Max-Age":"600"
  };
  const empty=status=>new Response(null,{status,headers});
  const url=new URL(request.url);
  const page=/^\/page\/(\d{1,2})\/(\d{1,2})$/.exec(url.pathname);
  if (!page || url.search || !referencePages[+page[1]]?.includes(+page[2])) return empty(404);
  if (request.method==="OPTIONS") return empty(204);
  if (request.method!=="GET") return empty(405);
  const bearer=/^Bearer ([a-f0-9]{32}\.[a-f0-9]{64})$/.exec(request.headers.get("Authorization")||"");
  if (!bearer) return empty(401);
  const unit=+page[1], slide=+page[2];
  try {
    const room=env.ACADEMY.get(env.ACADEMY.idFromName("academy-v1"));
    if (!await room.verifyAccess(bearer[1],unit,slide)) return empty(403);
    const name=unit+"-"+slide+".bin";
    const asset=await env.PAGES.fetch(new Request("https://assets.internal/"+name));
    if (asset.status!==200) return empty(503);
    const data=new Uint8Array(await asset.arrayBuffer());
    const raw=Uint8Array.from(atob(env.ACADEMY_PAGES_KEY),ch=>ch.charCodeAt(0));
    const key=await crypto.subtle.importKey("raw",raw,"AES-GCM",false,["decrypt"]);
    const body=await crypto.subtle.decrypt({name:"AES-GCM",iv:data.subarray(0,12),
      additionalData:new TextEncoder().encode(name)},key,data.subarray(12));
    return new Response(body,{headers:{...headers,"Content-Type":"image/jpeg"}});
  } catch {
    return empty(503);
  }
}
