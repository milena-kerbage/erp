import { closeDatabase, pruneRetention } from '../src/lib/whatsapp/core.ts';
import { closeDatabases } from '../src/lib/database.ts';
import { sincronizarOportunidadesWhatsApp } from '../src/lib/whatsapp/origemCrm.ts';

try {
  console.log(JSON.stringify(await pruneRetention(), null, 2));
  const oportunidades = await sincronizarOportunidadesWhatsApp(500);
  console.log(JSON.stringify({ oportunidades }, null, 2));
  if (oportunidades.failed) process.exitCode = 1;
} catch {
  console.error('Não foi possível executar a manutenção. Verifique o acesso ao banco WhatsApp e ao CRM.');
  process.exitCode = 1;
} finally { await closeDatabase(); await closeDatabases(); }
