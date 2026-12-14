// Leitura "stale" (ponto-no-tempo) de toda a coleção attendances_v2 em
// PRODUÇÃO, usando a janela padrão de retenção de versões do Firestore
// (existe mesmo com Point-in-Time Recovery DESLIGADO — ver o campo
// `earliestVersionTime` que `gcloud firestore databases describe` devolve;
// normalmente cobre a última ~1 hora). SÓ LEITURA — nunca escreve nada no
// Firestore. Serve pra recuperar o conteúdo de documentos apagados há pouco
// tempo, antes de uma restauração de verdade (ver restore-attendances.ts).
//
// Uso:
//   npx tsx migrations/recover-stale-read.ts --readTime=2026-12-14T22:55:00Z --out=/caminho/fora-de-tmp/stale_snapshot.json [--project=gen-lang-client-0378581840]
//
// `--readTime` precisa ser IGUAL OU POSTERIOR ao `earliestVersionTime`
// reportado por `gcloud firestore databases describe` no momento em que
// este script roda (a janela anda pra frente a cada segundo) — e, pra
// recuperar um documento apagado, precisa ser ANTERIOR ao instante real da
// exclusão. Rode o quanto antes: a cada minuto que passa, o início da
// janela avança e reduz a margem disponível.

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import { Timestamp } from 'firebase-admin/firestore';
import { createProductionFirestore, PRODUCTION_CONFIRMATION_PHRASE } from './productionFirestoreClient.ts';

function arg(name: string): string | undefined {
  const pref = `--${name}=`;
  return process.argv.slice(2).find((a) => a.startsWith(pref))?.slice(pref.length);
}

async function main() {
  const readTimeArg = arg('readTime');
  const outArg = arg('out');
  const projectId = arg('project') || 'gen-lang-client-0378581840';

  if (!readTimeArg || !outArg) {
    console.error(
      'Uso: npx tsx migrations/recover-stale-read.ts --readTime=<ISO8601 UTC> --out=<caminho-fora-de-tmp>.json [--project=<id>]'
    );
    process.exit(1);
  }

  const outPath = path.resolve(outArg);
  const forbiddenPrefixes = ['/tmp', os.tmpdir()];
  if (forbiddenPrefixes.some((p) => outPath.startsWith(path.resolve(p)))) {
    console.error(
      `Recusado: "${outPath}" fica num diretório temporário — escolha um caminho durável (ex.: no $HOME do Cloud Shell).`
    );
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  if (process.env.FIRESTORE_EMULATOR_HOST) {
    console.error(
      `FIRESTORE_EMULATOR_HOST="${process.env.FIRESTORE_EMULATOR_HOST}" está definido — remova antes de rodar isto contra produção.`
    );
    process.exit(1);
  }

  const readTimeDate = new Date(readTimeArg);
  if (Number.isNaN(readTimeDate.getTime())) {
    console.error(`readTime inválido: "${readTimeArg}". Use um timestamp ISO8601, ex.: 2026-12-14T22:55:00Z`);
    process.exit(1);
  }

  const db = createProductionFirestore(projectId, PRODUCTION_CONFIRMATION_PHRASE);
  const readTime = Timestamp.fromDate(readTimeDate);

  console.log(`Lendo attendances_v2 como estava em ${readTimeDate.toISOString()}...`);

  const docs = await db.runTransaction(
    async (tx) => {
      const qs = await tx.get(db.collection('attendances_v2'));
      return qs.docs.map((d) => ({ id: d.id, data: d.data() }));
    },
    { readOnly: true, readTime }
  );

  const json = JSON.stringify(
    { readTime: readTimeDate.toISOString(), count: docs.length, attendances: docs },
    null,
    2
  );
  fs.writeFileSync(outPath, json, 'utf-8');

  console.log('--- Leitura stale de attendances_v2 (produção) ---');
  console.log('readTime usado:', readTimeDate.toISOString());
  console.log('Documentos encontrados naquele instante:', docs.length);
  console.log('Salvo em:', outPath);
  console.log('');
  console.log('Lista (id — número — cliente):');
  for (const d of docs) {
    const a = d.data as Record<string, unknown>;
    console.log(`  ${d.id} — ${a.attendanceNumber ?? '(sem número)'} — ${a.clientName ?? '(sem nome)'}`);
  }
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('Falha na leitura stale:', message);
  if (message.includes('INVALID_ARGUMENT') || message.includes('OUT_OF_RANGE') || message.toLowerCase().includes('too old')) {
    console.error(
      'Isso costuma significar que o readTime pedido já caiu fora da janela de retenção disponível agora ' +
        '(ver earliestVersionTime em "gcloud firestore databases describe") — tente um readTime mais recente.'
    );
  }
  process.exit(1);
});
