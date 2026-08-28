import {createServer as httpServer} from 'node:http';
import {createServer as httpsServer} from 'node:https';
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
if(Number(process.versions.node.split('.')[0])<24){console.error('Instale o Node.js 24 ou superior.');process.exit(1)}
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const port=Number(process.env.KEYCONTROL_PORT||4317);
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('KEYCONTROL_PORT inválida.');
const origin=new URL(process.env.KEYCONTROL_PUBLIC_URL||'http://localhost:'+port).origin;
const remote=!['localhost','127.0.0.1'].includes(new URL(origin).hostname);
const tls=!!process.env.KEYCONTROL_TLS_CERT,proxy=process.env.KEYCONTROL_TRUST_PROXY==='1';
if(remote&&(new URL(origin).protocol!=='https:'||(!tls&&!proxy)))throw new Error('Acesso em rede exige HTTPS. Configure certificado TLS ou proxy HTTPS protegido.');
const {createRuntime}=await import('./runtime.mjs');
if(tls&&new URL(origin).protocol!=='https:')throw new Error('Certificado TLS exige KEYCONTROL_PUBLIC_URL com https://.');
if(new URL(origin).protocol==='https:'&&!tls&&!proxy)throw new Error('Configure TLS ou proxy HTTPS.');
const runtime=await createRuntime(root,{origin,dataDirectory:process.env.KEYCONTROL_DATA_DIR});
const create=tls?handler=>httpsServer({cert:readFileSync(process.env.KEYCONTROL_TLS_CERT),key:readFileSync(process.env.KEYCONTROL_TLS_KEY)},handler):httpServer;
const server=create(async(req,res)=>{
 try{
  if(req.headers.host!==new URL(origin).host){res.writeHead(403);res.end('Host não permitido.');return}
  if(remote&&proxy&&!tls&&req.headers['x-forwarded-proto']!=='https'){res.writeHead(403);res.end('HTTPS obrigatório.');return}
  const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>1000000){res.writeHead(413);res.end('Solicitação muito grande.');return}chunks.push(chunk)}
  const url=new URL(req.url||'/',origin);if(url.origin!==origin){res.writeHead(403);res.end('Origem não permitida.');return}
  const request=new Request(url,{method:req.method,headers:req.headers,body:['GET','HEAD'].includes(req.method)?undefined:Buffer.concat(chunks)});
  const response=await runtime.fetch(request,req.socket.remoteAddress);res.writeHead(response.status,Object.fromEntries(response.headers));
  if(req.method==='HEAD'){res.end();return}if(response.body)for await(const chunk of response.body)res.write(Buffer.from(chunk));res.end();
 }catch(error){console.error('Erro:',error.message);if(!res.headersSent)res.writeHead(500);res.end('Não foi possível concluir a solicitação.')}
});
server.requestTimeout=30000;server.headersTimeout=15000;
server.on('error',error=>{console.error(error.message);runtime.close();process.exitCode=1});
server.listen(port,process.env.KEYCONTROL_BIND||(remote&&tls?'0.0.0.0':'127.0.0.1'),()=>{
 console.log('\nKeyControl SENAI — docentes e programação\nAbra: '+origin+'\nBanco: '+resolve(process.env.KEYCONTROL_DATA_DIR||resolve(root,'data'),'keycontrol.sqlite'));
 if(runtime.setupNeeded())console.log('\nCONFIGURAÇÃO INICIAL: use este código na tela de entrada (expira em 30 minutos):\n'+runtime.setupToken+'\nNão compartilhe este código com docentes.');
 console.log('\n'+(remote?'Use somente o endereço HTTPS configurado.':'Este endereço funciona somente neste computador. Para celulares, configure um servidor HTTPS.')+'\nPara encerrar: Ctrl+C.\n');
});
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>server.close(()=>{runtime.close();process.exit(0)}));
