import { app } from './app.js';
import { env } from './config/env.js';
import { fecharExpedientesPendentes } from './services/fila.service.js';

async function processarFechamentos() {
  try {
    await fecharExpedientesPendentes();
  } catch (erro) {
    console.error('Não foi possível processar o encerramento da fila:', erro.code ?? erro.name);
  } finally {
    setTimeout(processarFechamentos, 60_000).unref();
  }
}

app.listen(env.port, () => {
  console.log(`API nassauTickets na porta ${env.port}`);
  void processarFechamentos();
});
