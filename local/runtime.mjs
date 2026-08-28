import {createAuth} from './auth.mjs';
import {registerHooks} from 'node:module';
import {Database} from './database.mjs';
import {mkdirSync,existsSync,statSync,readFileSync} from 'node:fs';
import {resolve,relative,sep,extname} from 'node:path';
import {pathToFileURL} from 'node:url';
export async function createRuntime(root,options={}){
 const dataDirectory=resolve(options.dataDirectory||resolve(root,'data'));mkdirSync(dataDirectory,{recursive:true});
 const db=new Database(resolve(dataDirectory,'keycontrol.sqlite'));db.migrate(resolve(root,'drizzle'));
 const origin=options.origin||'http://localhost:4317';
 const origins=new Set([origin,...(origin==='http://localhost:4317'?['http://127.0.0.1:4317']:[])]);
 const auth=createAuth(db,{origin,setupToken:options.setupToken});
 const clientDirectory=resolve(root,'dist/client');
 const types={'.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.ico':'image/x-icon','.woff2':'font/woff2','.json':'application/json; charset=utf-8'};
 function asset(request){
  let path;try{path=decodeURIComponent(new URL(request.url).pathname)}catch{return null}
  const file=resolve(clientDirectory,'.'+path),rel=relative(clientDirectory,file);
  if(rel==='..'||rel.startsWith('..'+sep)||!existsSync(file)||!statSync(file).isFile())return null;
  return new Response(readFileSync(file),{headers:{'Content-Type':types[extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Cache-Control':path.startsWith('/assets/')?'public,max-age=31536000,immutable':'no-cache'}});
 }
 const env={DB:db,ASSETS:{fetch:async request=>asset(request)||new Response('Not found',{status:404})}};
 globalThis.__keycontrolLocalEnv=env;
 const hooks=registerHooks({resolve(specifier,context,next){if(specifier==='cloudflare:workers')return{url:'data:text/javascript,export const env=globalThis.__keycontrolLocalEnv;',shortCircuit:true};return next(specifier,context)}});
 const {default:worker}=await import(pathToFileURL(resolve(root,'dist/server/index.js')).href);
 return {
  setupToken:auth.setupToken,setupNeeded:auth.setupNeeded,
  async fetch(request,peer){
   const url=new URL(request.url);
   if(!origins.has(url.origin))return new Response('Origem não permitida.',{status:403});
   if(url.pathname==='/signout-with-chatgpt'||url.pathname==='/signin-with-chatgpt')return Response.redirect(url.origin+'/',303);
   const file=asset(request);if(file)return file;
   const authResponse=await auth.handle(request.clone(),peer);if(authResponse)return authResponse;
   const me=auth.session(request);
   if(url.pathname.startsWith('/api/')&&!url.pathname.startsWith('/api/v1/verify/')&&(!me||me.must_change_password))return Response.json({error:{code:me?'PASSWORD_CHANGE_REQUIRED':'UNAUTHENTICATED',message:me?'Troque a senha temporária para continuar.':'Entre na sua conta.'}},{status:me?403:401,headers:{'Cache-Control':'no-store'}});
   const headers=new Headers(request.headers);
   for(const key of [...headers.keys()])if(key.startsWith('oai-authenticated-')||key.startsWith('x-keycontrol-'))headers.delete(key);
   headers.set('x-keycontrol-local','1');
   if(me){
    headers.set('oai-authenticated-user-email',me.email);
    headers.set('oai-authenticated-user-full-name',encodeURIComponent(me.name));
    headers.set('oai-authenticated-user-full-name-encoding','percent-encoded-utf-8');
    if(me.must_change_password)headers.set('x-keycontrol-password-change','1');
   }
   const response=await worker.fetch(new Request(request,{headers}),env,{waitUntil(promise){promise.catch(error=>console.error('Tarefa em segundo plano:',error.message))},passThroughOnException(){}});
   const secured=new Response(response.body,response);secured.headers.set('Cache-Control','no-store');secured.headers.set('X-Frame-Options','DENY');secured.headers.set('X-Content-Type-Options','nosniff');secured.headers.set('Referrer-Policy','same-origin');return secured;
  },
  close(){hooks.deregister();db.close();delete globalThis.__keycontrolLocalEnv}
 };
}
