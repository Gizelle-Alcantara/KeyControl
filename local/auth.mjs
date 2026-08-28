import {randomBytes,randomUUID,scrypt as scryptCallback,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback),N=131072,r=8,p=1,maxmem=160*1024*1024;
const sha=value=>createHash('sha256').update(value).digest('hex');
const equal=(a,b)=>{if(typeof a!=='string'||typeof b!=='string')return false;const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)};
let expensive=0;
async function derive(password,salt){if(expensive>=2)throw Object.assign(new Error('Servidor ocupado. Aguarde alguns segundos e tente novamente.'),{status:429});expensive++;try{return await scrypt(password,salt,64,{N,r,p,maxmem})}finally{expensive--}}
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');return `scrypt$${N}$${r}$${p}$${salt}$${(await derive(password,salt)).toString('hex')}`}
export async function verifyPassword(password,encoded){const parts=(encoded||'').split('$');const valid=parts.length===6&&parts[0]==='scrypt'&&Number(parts[1])===N&&Number(parts[2])===r&&Number(parts[3])===p;const actual=await derive(password,valid?parts[4]:'00000000000000000000000000000000');return valid&&equal(actual.toString('hex'),parts[5])}
const safeMember=m=>({id:m.id,email:m.email,name:m.name,role:m.role,active:m.active,report_name:m.report_name,must_change_password:m.must_change_password});
function problem(message,status=400){throw Object.assign(new Error(message),{status})}
function validPassword(value){if(typeof value!=='string'||value.length<12||value.length>128)problem('Use uma senha de 12 a 128 caracteres.');return value}
function account(body){
 if(typeof body.name!=='string'||body.name.trim().length<2||body.name.trim().length>100)problem('Informe o nome completo.');
 if(typeof body.email!=='string'||body.email.length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email))problem('Informe um e-mail válido.');
 if(!['ADMIN','GESTOR','OPERADOR','RESERVANTE','AUDITOR'].includes(body.role)||![0,1].includes(body.active))problem('Perfil ou situação inválida.');
 if(body.report_name!=null&&(typeof body.report_name!=='string'||body.report_name.length>100))problem('Nome da planilha inválido.');
 return {name:body.name.trim(),email:body.email.trim().toLowerCase(),role:body.role,active:body.active,report_name:(body.report_name||'').trim()};
}
export function createAuth(db,{setupToken=randomBytes(24).toString('hex'),origin='http://localhost:4317'}={}){
 const sql=db.sqlite,secure=new URL(origin).protocol==='https:',cookieName=secure?'__Host-keycontrol':'keycontrol_session',setupExpires=Date.now()+30*60000;
 const cookie=(token,age=28800)=>`${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${secure?'; Secure':''}`;
 const response=(data,status=200,headers={})=>Response.json({data},{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
 function setupNeeded(){return !sql.prepare('SELECT 1 FROM members WHERE password_hash IS NOT NULL LIMIT 1').get()}
 function session(req){const token=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1);if(!token||!/^[a-f0-9]{64}$/.test(token))return null;return sql.prepare('SELECT m.*,s.token_hash AS session_hash FROM auth_sessions s JOIN members m ON m.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND m.active=1').get(sha(token),new Date().toISOString())||null}
 function throttle(key,max=10){
  const now=Date.now(),id=sha(key);sql.prepare('DELETE FROM auth_limits WHERE reset_at<?').run(now);
  sql.prepare('INSERT INTO auth_limits(id,attempts,reset_at) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET attempts=attempts+1').run(id,now+15*60000);
  if(sql.prepare('SELECT attempts FROM auth_limits WHERE id=?').get(id).attempts>max)problem('Muitas tentativas. Aguarde 15 minutos e tente novamente.',429);
 }
 function issue(user){const token=randomBytes(32).toString('hex'),now=new Date().toISOString();sql.prepare('DELETE FROM auth_sessions WHERE expires_at<=?').run(now);sql.prepare('INSERT INTO auth_sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)').run(sha(token),user.id,new Date(Date.now()+28800000).toISOString(),now);return response(safeMember(user),200,{'Set-Cookie':cookie(token)})}
 async function handle(req,peer='local'){
  const path=new URL(req.url).pathname,me=session(req),method=req.method;
  if(!path.startsWith('/api/v1/auth/'))return null;
  if(path==='/api/v1/auth/me')return null;
  try{
   if(method==='GET'&&path==='/api/v1/auth/status')return response({setup:setupNeeded(),signed_in:!!me,must_change_password:!!me?.must_change_password});
   if(method!=='POST')problem('Recurso não encontrado.',404);
   if(req.headers.get('origin')&&req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('sec-fetch-site')==='cross-site')problem('Origem não permitida.',403);
   if(!req.headers.get('content-type')?.startsWith('application/json'))problem('Envie JSON.',415);
   const raw=await req.text();if(raw.length>12000)problem('Solicitação muito grande.',413);
   let body;try{body=JSON.parse(raw)}catch{problem('Dados inválidos.')}
   if(!body||typeof body!=='object'||Array.isArray(body))problem('Dados inválidos.');
   if(path==='/api/v1/auth/logout'){if(me)sql.prepare('DELETE FROM auth_sessions WHERE token_hash=?').run(me.session_hash);return response({signed_out:true},200,{'Set-Cookie':cookie('',0)})}
   if(path==='/api/v1/auth/setup'){
    throttle('setup:'+peer,10);
    if(!setupNeeded()||Date.now()>setupExpires||!equal(body.token,setupToken))problem('Código de configuração inválido ou expirado. Consulte o terminal do servidor.',403);
    const b=account({...body,role:'ADMIN',active:1}),encoded=await hashPassword(validPassword(body.password)),now=new Date().toISOString(),requestId=randomUUID();
    // Re-check under a transaction after the expensive password derivation.
    sql.exec('BEGIN IMMEDIATE');let user;
    try{if(!setupNeeded())problem('A configuração já foi concluída.',409);
     const old=sql.prepare("SELECT id FROM members WHERE role='ADMIN' AND active=1 ORDER BY created_at LIMIT 1").get();const id=old?.id||randomUUID();
     if(old)sql.prepare('UPDATE members SET email=?,name=?,password_hash=?,must_change_password=0,updated_at=?,updated_by=?,request_id=? WHERE id=?').run(b.email,b.name,encoded,now,id,requestId,id);
     else sql.prepare("INSERT INTO members(id,email,name,role,active,password_hash,created_at,updated_at,updated_by,request_id) VALUES(?,?,?,'ADMIN',1,?,?,?,?,?)").run(id,b.email,b.name,encoded,now,now,id,requestId);
     user=sql.prepare('SELECT * FROM members WHERE id=?').get(id);sql.exec('COMMIT');
    }catch(e){sql.exec('ROLLBACK');throw e}return issue(user);
   }
   if(path==='/api/v1/auth/login'){
    throttle('login-ip:'+peer,100);
    if(typeof body.email!=='string'||body.email.length>254||typeof body.password!=='string'||body.password.length>128)problem('E-mail ou senha inválidos.',401);
    const email=body.email.trim().toLowerCase();throttle('login-email:'+email,10);
    const user=sql.prepare('SELECT * FROM members WHERE email=?').get(email);
    const valid=await verifyPassword(body.password,user?.password_hash);
    const fresh=user&&sql.prepare('SELECT * FROM members WHERE id=?').get(user.id);
    if(!fresh?.active||!valid||fresh.password_hash!==user.password_hash)problem('E-mail ou senha inválidos.',401);
    sql.prepare('DELETE FROM auth_limits WHERE id=?').run(sha('login-email:'+email));return issue(fresh);
   }
   if(!me)problem('Entre na sua conta.',401);
   if(path==='/api/v1/auth/change-password'){
    throttle('change:'+me.id,10);const password=validPassword(body.password);
    if(typeof body.current_password!=='string'||body.current_password.length>128||!await verifyPassword(body.current_password,me.password_hash))problem('Senha atual incorreta.',400);
    if(password===body.current_password)problem('Escolha uma senha diferente da temporária ou atual.');
    const encoded=await hashPassword(password),now=new Date().toISOString();
    const fresh=session(req);if(!fresh||fresh.password_hash!==me.password_hash)problem('Sua sessão mudou. Entre novamente.',401);
    await db.batch([db.prepare('UPDATE members SET password_hash=?,must_change_password=0,updated_at=?,updated_by=?,request_id=? WHERE id=?').bind(encoded,now,me.id,randomUUID(),me.id),db.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(me.id)]);
    return issue(sql.prepare('SELECT * FROM members WHERE id=?').get(me.id));
   }
   if(me.must_change_password)problem('Troque a senha temporária para continuar.',403);
   if(path==='/api/v1/auth/accounts'){
    if(!['ADMIN','GESTOR'].includes(me.role))problem('Somente o administrativo pode cadastrar contas.',403);
    const b=account(body),existing=body.id?sql.prepare('SELECT * FROM members WHERE id=?').get(body.id):null;
    if(body.id&&!existing)problem('Cadastro não encontrado.',404);
    if(me.role==='GESTOR'&&(b.role!=='RESERVANTE'||existing&&existing.role!=='RESERVANTE'))problem('O gestor só pode gerenciar docentes.',403);
    if(existing&&b.email!==existing.email)problem('O e-mail de acesso não pode ser alterado.');
    let encoded=existing?.password_hash||null;
    if(body.password)encoded=await hashPassword(validPassword(body.password));
    if(!existing&&!encoded)problem('Informe uma senha temporária.');
    const fresh=session(req);if(!fresh||fresh.role!==me.role||fresh.must_change_password)problem('Sua sessão mudou. Entre novamente.',401);
    if(existing){const latest=sql.prepare('SELECT * FROM members WHERE id=?').get(existing.id);if(latest.updated_at!==existing.updated_at||latest.password_hash!==existing.password_hash)problem('Este cadastro mudou. Atualize e tente novamente.',409)}
    const id=existing?.id||randomUUID(),now=new Date().toISOString(),requestId=randomUUID(),statements=[];
    if(existing)statements.push(db.prepare('UPDATE members SET name=?,role=?,active=?,report_name=?,password_hash=?,must_change_password=?,updated_at=?,updated_by=?,request_id=? WHERE id=?').bind(b.name,b.role,b.active,b.report_name,encoded,body.password?1:existing.must_change_password,now,me.id,requestId,id));
    else statements.push(db.prepare('INSERT INTO members(id,email,name,role,active,report_name,password_hash,must_change_password,created_at,updated_at,updated_by,request_id) VALUES(?,?,?,?,?,?,?,1,?,?,?,?)').bind(id,b.email,b.name,b.role,b.active,b.report_name,encoded,now,now,me.id,requestId));
    if(existing&&(body.password||!b.active||b.role!==existing.role))statements.push(db.prepare('DELETE FROM auth_sessions WHERE user_id=?').bind(id));
    await db.batch(statements);return response({id},existing?200:201);
   }
   problem('Recurso não encontrado.',404);
  }catch(error){let status=error.status||500,message=error.message;if(message.includes('UNIQUE constraint')){status=409;message='Já existe uma conta com esse e-mail.'}else if(message.includes('LAST_ADMIN')){status=409;message='Mantenha pelo menos um administrador ativo.'}else if(status===500){console.error('Erro de autenticação:',error.message);message='Não foi possível concluir a solicitação.'}return Response.json({error:{code:'AUTH_ERROR',message}},{status,headers:{'Cache-Control':'no-store',...(status===429?{'Retry-After':'900'}:{})}})}
 }
 return {handle,session,setupNeeded,setupToken};
}
