// Smoke de produção com usuários/banco SQLite temporários. Nunca usa o Supabase real.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'node:net';
import sharp from 'sharp';
const directory=mkdtempSync(join(tmpdir(),'erp-http-performance-'));
Object.assign(process.env,{NODE_ENV:'test',DATABASE_URL:'',ALLOW_LOCAL_SQLITE:'true',AUTH_DB_PATH:join(directory,'auth.sqlite'),ERP_DB_PATH:join(directory,'erp.sqlite'),WHATSAPP_DB_PATH:join(directory,'whatsapp.sqlite'),MEDIA_STORAGE_DRIVER:'database',ERP_ADMIN_EMAILS:'smoke@example.test',AUTH_ORIGIN:'https://erp.example.test',AUTH_REQUIRE_LOGIN:'true'});
const {createUser,hashPassword,createSession}=await import('../src/lib/auth/core.ts');
const {erpDB,initializeERP}=await import('../src/lib/erp/core.ts');
const {closeDatabases}=await import('../src/lib/database.ts');
await createUser('smoke@example.test','Gestora de teste',await hashPassword('SenhaSintetica!123'),'smoke-user');
const cookie=`__Host-mk_session=${await createSession('smoke-user')}`;
await createUser('equipe@example.test', 'Pessoa da equipe', await hashPassword('SenhaSintetica!456'), 'smoke-member');
const memberCookie = `__Host-mk_session=${await createSession('smoke-member')}`;
await initializeERP();const database=erpDB();
await database.transaction(async()=>{for(let index=0;index<125;index++){const id=`http-${String(index).padStart(4,'0')}`,created=Date.now()-index*1000,lead={id,name:index===120?'Cliente distante':'Cliente '+index,phone:'85999999999',budget:10,tags:[],funnelId:'vendas',stage:'novo',createdAt:new Date(created).toISOString()},details={owner:{name:'Gestora',seed:'smoke-user'},source:'Teste',links:[],attachments:[],history:[]};await database.prepare('INSERT INTO leads VALUES (?,?,?,?,?,?,?,?,?,NULL)').run(id,'vendas','novo',JSON.stringify(lead),JSON.stringify(details),'open',1,created,created);}});
const port=await new Promise(resolve=>{const server=createServer();server.listen(0,'127.0.0.1',()=>{const port=server.address().port;server.close(()=>resolve(port));});});
const origin=`http://localhost:${port}`;
let output='';const child=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--port',String(port)],{env:{...process.env,NODE_ENV:'production',VERCEL:'0',NEXT_DIST_DIR:process.env.NEXT_DIST_DIR||'.next-performance'},stdio:['ignore','pipe','pipe']});
child.stdout.on('data',chunk=>{output+=chunk;});child.stderr.on('data',chunk=>{output+=chunk;});
const request=(path,init={})=>fetch(origin+path,{...init,headers:{cookie,origin:process.env.AUTH_ORIGIN,...init.headers},redirect:'manual'});
try{
 let ready=false;for(let attempt=0;attempt<80;attempt++){if(child.exitCode!==null)throw new Error('Servidor de teste não iniciou.');try{const response=await fetch(origin+'/login');if(response.ok){ready=true;break;}}catch{}await new Promise(resolve=>setTimeout(resolve,250));}assert.ok(ready,'servidor precisa iniciar');
 const anonymous=await fetch(origin+'/api/erp/media');assert.equal(anonymous.status,401);
 for(const page of ['/','/leads','/leads?visao=tabela&categoria=cliente','/relatorios','/configuracoes/midia'])assert.equal((await request(page)).status,200,page);
 for (const path of ['/agenda', '/orcamentos']) assert.equal((await request(path)).status, 200, path);
 for (const path of ['/pedidos', '/catalogo', '/producao', '/estoque', '/estoque/movimentacoes', '/financeiro', '/financeiro/fluxo-de-caixa', '/ajuda', '/conta/novidades']) {
  assert.equal((await request(path)).status, 200, path);
 }
 for (const path of ['/api/erp/records/financeiro', '/api/erp/reports']) {
  assert.equal((await request(path, {headers: {cookie: memberCookie}})).status, 403, path);
  assert.equal((await request(path)).status, 200, path);
 }
 assert.equal((await request('/api/erp/records/pedidos', {headers: {cookie: memberCookie}})).status, 200);
 {const antiga=await request('/clientes');assert.equal(antiga.status,307,'/clientes vai para a tabela de leads e clientes');assert.match(antiga.headers.get('location'),/\/leads\?visao=tabela&categoria=cliente$/);}
 const createRecord = async (resource, record) => {
  const response = await request(`/api/erp/records/${resource}`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({record})});
  assert.equal(response.status, 200, resource);
  return (await response.json()).record;
 };
 const task = await createRecord('agenda', {title: 'Costura de teste', kind: 'task', startAt: '2026-12-11T09:00:00-03:00'});
 assert.equal(task.kind, 'task');
 const taskList = await (await request('/api/erp/records/agenda')).json();
 assert.ok(taskList.records.some(record => record.id === task.id));
 const completed = await request(`/api/erp/records/agenda/${task.id}`, {
  method: 'PATCH', headers: {'content-type': 'application/json'},
  body: JSON.stringify({revision: task.revision, record: {status: 'completed'}}),
 });
 assert.equal(completed.status, 200);
 assert.equal((await completed.json()).record.status, 'completed');
 const quote = await createRecord('orcamentos', {title: 'Proposta de teste', leadId: 'http-0000', validUntil: '2026-12-18', items: [{description: 'Paninho de teste', quantity: 2, unitPrice: 50}], discount: 10});
 assert.equal(quote.total, 90);
 const proposal = await request(`/orcamentos/${quote.id}/imprimir`);
 assert.equal(proposal.status, 200);
 assert.match(await proposal.text(), /Proposta de teste/);
 const first=await request('/api/erp/leads?summary=1&limit=50');assert.equal(first.status,200);assert.match(first.headers.get('cache-control'),/private|no-store/);const page=await first.json();assert.equal(page.leads.length,50);assert.equal(page.pagination.total,125);
 const next=await(await request('/api/erp/leads?summary=1&limit=50&totals=0&cursor='+encodeURIComponent(page.pagination.nextCursor))).json();assert.equal(next.leads[0].id,'http-0050');assert.equal(next.pagination.total,null);
 const search=await(await request('/api/erp/leads?summary=1&filter='+encodeURIComponent(JSON.stringify({q:'distante'})))).json();assert.equal(search.leads[0].id,'http-0120');
 assert.equal((await(await request('/api/erp/dashboard?offset=180')).json()).total,125);
 assert.equal((await(await request('/api/erp/reports')).json()).leads.total,125);
 const image=await sharp({create:{width:500,height:300,channels:3,background:'#80aa90'}}).png().toBuffer(),form=new FormData();form.set('file',new File([image],'perfil.png',{type:'image/png'}));
 const saved=await request('/api/erp/profile/photo',{method:'POST',body:form});assert.equal(saved.status,200);const url=(await saved.json()).currentUser.avatarUrl;
 const avif=await request(url,{headers:{accept:'image/avif,image/webp'}});assert.equal(avif.headers.get('content-type'),'image/avif');assert.equal((await sharp(Buffer.from(await avif.arrayBuffer())).metadata()).compression,'av1');assert.match(avif.headers.get('vary'),/Accept/);
 const webp=await request(url+'&formato=webp');assert.equal(webp.headers.get('content-type'),'image/webp');assert.equal((await sharp(Buffer.from(await webp.arrayBuffer())).metadata()).format,'webp');
 console.log('OK: HTTP isolado verificou autorização, agenda, orçamento, paginação, busca, indicadores e foto de perfil.');
}finally{
 child.kill('SIGTERM');await new Promise(resolve=>{if(child.exitCode!==null)return resolve();const timeout=setTimeout(()=>{child.kill('SIGKILL');resolve();},5000);child.once('exit',()=>{clearTimeout(timeout);resolve();});});
 await closeDatabases();rmSync(directory,{recursive:true,force:true});
}
