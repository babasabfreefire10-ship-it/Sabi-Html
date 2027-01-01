const JSON_HEADERS={"content-type":"application/json; charset=utf-8"};
function json(data,status=200){return new Response(JSON.stringify(data),{status,headers:JSON_HEADERS});}
function safePath(p){const s=p.replace(/\\/g,"/").replace(/^\/+/,"");if(!s||s.split("/").some(x=>!x||x===".."||x==="."))return null;return s;}
function slugify(s){return String(s||"site").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,45)||"site";}
function authorized(req,env){const h=req.headers.get("authorization")||"";return !!env.ADMIN_PASSWORD&&h==="Bearer "+env.ADMIN_PASSWORD;}
function mime(path){const ext=path.split(".").pop().toLowerCase();return ({html:"text/html; charset=utf-8",htm:"text/html; charset=utf-8",css:"text/css; charset=utf-8",js:"text/javascript; charset=utf-8",mjs:"text/javascript; charset=utf-8",json:"application/json; charset=utf-8",svg:"image/svg+xml",png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",ico:"image/x-icon",txt:"text/plain; charset=utf-8",pdf:"application/pdf",woff:"font/woff",woff2:"font/woff2",ttf:"font/ttf",mp4:"video/mp4",mp3:"audio/mpeg"})[ext]||"application/octet-stream";}
async function deleteSite(env,slug){const prefix=`sites/${slug}/`;let cursor;do{const page=await env.SITES.list({prefix,cursor,limit:1000});if(page.objects.length)await env.SITES.delete(page.objects.map(o=>o.key));cursor=page.truncated?page.cursor:undefined;}while(cursor);}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname;
 if(path.startsWith("/api/")){
  if(!authorized(request,env))return json({error:"Fjalëkalim i pasaktë ose i pakonfiguruar."},401);
  if(path==="/api/publish"&&request.method==="POST"){
   try{
    const form=await request.formData(),name=String(form.get("name")||"Projekti im").slice(0,50),slug=slugify(name),entries=form.getAll("files").filter(x=>x&&typeof x.arrayBuffer==="function");
    if(!entries.length)return json({error:"Nuk u dërguan skedarë."},400);
    if(entries.length>150)return json({error:"Maksimumi 150 skedarë."},400);
    let total=0,files=[];
    for(const f of entries){const raw=String(f.name||"").replace(/\\/g,"/"),clean=safePath(raw);if(!clean)continue;const bytes=await f.arrayBuffer();total+=bytes.byteLength;if(total>25*1024*1024)return json({error:"Projekti kalon limitin 25 MB."},413);files.push({path:clean,bytes,type:f.type||mime(clean)});}
    if(!files.length)return json({error:"Nuk u gjet asnjë skedar i vlefshëm."},400);
    const index=files.find(x=>x.path.toLowerCase()==="index.html")||files.find(x=>x.path.toLowerCase().endsWith("/index.html"));
    if(!index)return json({error:"Projekti duhet të përmbajë index.html."},400);
    if(index.path!=="index.html"){
      const prefix=index.path.slice(0,-"index.html".length);files=files.map(x=>x.path.startsWith(prefix)?{...x,path:x.path.slice(prefix.length)}:x);
    }
    await deleteSite(env,slug);
    const seen=new Set();
    for(const f of files){if(seen.has(f.path))continue;seen.add(f.path);await env.SITES.put(`sites/${slug}/${f.path}`,f.bytes,{httpMetadata:{contentType:f.type||mime(f.path)}});}
    const manifest={name,slug,files:[...seen],createdAt:new Date().toISOString()};
    await env.SITES.put(`sites/${slug}/_manifest.json`,JSON.stringify(manifest),{httpMetadata:{contentType:"application/json"}});
    return json({ok:true,slug,url:`/p/${slug}/`,files:seen.size});
   }catch(e){return json({error:"Gabim gjatë publikimit: "+e.message},500);}
  }
  if(path==="/api/projects"&&request.method==="GET"){
   const listed=await env.SITES.list({prefix:"sites/",delimiter:"/",limit:1000}),projects=[];
   for(const x of listed.delimitedPrefixes||[]){const slug=x.split("/")[1],o=await env.SITES.get(`sites/${slug}/_manifest.json`);if(o){try{const m=await o.json();projects.push({slug,name:m.name,url:`${url.origin}/p/${slug}/`,createdAt:m.createdAt});}catch{}}}
   return json({projects:projects.sort((a,b)=>(b.createdAt||"").localeCompare(a.createdAt||""))});
  }
  if(path.startsWith("/api/delete/")&&request.method==="DELETE"){const slug=path.slice("/api/delete/".length);if(!/^[a-z0-9-]{1,45}$/.test(slug))return json({error:"Slug i pavlefshëm."},400);await deleteSite(env,slug);return json({ok:true});}
  return json({error:"Endpoint nuk u gjet."},404);
 }
 if(path==="/health")return json({ok:true,service:"SABI HTML PUBLISHER"});
 if(path.startsWith("/p/")){
  const parts=path.slice(3).split("/"),slug=parts.shift();if(!/^[a-z0-9-]{1,45}$/.test(slug||""))return new Response("Not found",{status:404});
  let rel=parts.join("/")||"index.html";if(rel.endsWith("/"))rel+="index.html";rel=safePath(rel);if(!rel)return new Response("Not found",{status:404});
  const obj=await env.SITES.get(`sites/${slug}/${rel}`);if(!obj)return new Response("Project file not found",{status:404});
  const headers=new Headers();obj.writeHttpMetadata(headers);headers.set("etag",obj.httpEtag);headers.set("x-content-type-options","nosniff");headers.set("cache-control","public, max-age=300");
  if(rel.endsWith(".html")||rel.endsWith(".htm"))headers.set("content-security-policy","default-src https: data: 'unsafe-inline' 'unsafe-eval'; frame-ancestors 'self' https:");
  return new Response(obj.body,{headers});
 }
 return env.ASSETS.fetch(request);
}};
