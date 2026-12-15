// Restaura, em PRODUÇÃO, atendimentos específicos cujo conteúdo foi salvo
// antes por recover-stale-read.ts (leitura "stale" de attendances_v2, de
// ANTES de uma exclusão recente). Escreve SÓ os ids passados em --ids,
// nunca a coleção inteira — e recusa sobrescrever um documento que já
// exista em produção agora, a menos que --force seja passado (evita apagar
// por cima algo que tenha sido recriado nesse meio tempo, com o mesmo id).
//
// Uso:
//   npx tsx migrations/restore-attendances.ts --mode=dry-run --snapshot=<arquivo.json> --ids=id1,id2 --confirm=CONFIRMO-PRODUCAO
//   npx tsx migrations/restore-attendances.ts --mode=execute --snapshot=<arquivo.json> --ids=id1,id2 --confirm=CONFIRMO-PRODUCAO
//
// Depois de --mode=execute, os documentos voltam a existir em attendances_v2,
// mas o app só vai mostrá-los depois que uma instância NOVA do Cloud Run
// subir (restoreStoreFromFirestoreIfNeeded só roda quando o disco local do
// container está vazio) — por isso o procedimento manda fazer um
// `gcloud run deploy` logo em seguida, pra forçar isso imediatamente.

import * as fs from 'node:fs';
import { createProductionFirestore } from './productionFirestoreClient.ts';

function arg(name: string): string | undefined {
  const pref = `--${name}=`;
  return process.argv.slice(2).find((a) => a.startsWith(pref))?.slice(pref.length);
}

async function main() {
  const mode = arg('mode');
  const snapshotPath = arg('snapshot');
  const idsArg = arg('ids');
  const confirm = arg('confirm') || '';
  const force = process.argv.includes('--force');
  const projectId = arg('project') || 'gen-lang-client-0378581840';

  if (!mode || !snapshotPath || !idsArg) {
    console.error(
      'Uso: npx tsx migrations/restore-attendances.ts --mode=dry-run|execute --snapshot=<arquivo.json> --ids=id1,id2 --confirm=CONFIRMO-PRODUCAO [--force]'
    );
    process.exit(1);
  }
  if (mode !== 'dry-run' && mode !== 'execute') {
    console.error('--mode precisa ser "dry-run" ou "execute".');
    process.exit(1);
  }

  const ids = idsArg
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (ids.length === 0) {
    console.error('--ids vazio.');
    process.exit(1);
  }

  if (process.env.FIRESTORE_EMULATOR_HOST) {
    console.error(
      `FIRESTORE_EMULATOR_HOST="${process.env.FIRESTORE_EMULATOR_HOST}" está definido — remova antes de rodar isto contra produção.`
    );
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(snapshotPath, 'utf-8')) as {
    readTime?: string;
    attendances: Array<{ id: string; data: Record<string, unknown> }>;
  };
  if (!Array.isArray(raw.attendances)) {
    throw new Error(`"${snapshotPath}" não parece um snapshot válido (campo "attendances" ausente ou não é array).`);
  }

  const byId = new Map(raw.attendances.map((a) => [a.id, a.data]));
  const missing = ids.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    console.error(`Estes ids não estão no snapshot "${snapshotPath}": ${missing.join(', ')}`);
    process.exit(1);
  }

  const db = createProductionFirestore(projectId, confirm);
  const col = db.collection('attendances_v2');

  console.log(`--- Restauração de attendances_v2 (produção) — modo: ${mode} ---`);
  console.log('Snapshot usado:', snapshotPath, raw.readTime ? `(lido em ${raw.readTime})` : '');

  for (const id of ids) {
    const data = byId.get(id)!;
    const attendanceNumber = (data as Record<string, unknown>).attendanceNumber ?? '(sem número)';
    const clientName = (data as Record<string, unknown>).clientName ?? '(sem nome)';
    const currentSnap = await col.doc(id).get();

    if (currentSnap.exists && !force) {
      console.log(
        `  PULADO ${id} (${attendanceNumber} — ${clientName}): já existe em produção agora. Use --force para sobrescrever mesmo assim.`
      );
      continue;
    }

    if (mode === 'dry-run') {
      console.log(
        `  [dry-run] restauraria ${id} — ${attendanceNumber} — ${clientName}` +
          (currentSnap.exists ? ' (SOBRESCREVERIA o que existe hoje — --force ativo)' : '')
      );
      continue;
    }

    await col.doc(id).set(data);
    console.log(`  RESTAURADO ${id} — ${attendanceNumber} — ${clientName}`);
  }

  console.log('Concluído.');
}

main().catch((err) => {
  console.error('Falha na restauração:', err instanceof Error ? err.message : err);
  process.exit(1);
});
