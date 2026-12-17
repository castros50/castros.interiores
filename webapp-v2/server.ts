import express from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { getApps, initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
// Migrado de @google/genai (Gemini) para a API da Anthropic (Claude) — ver getAnthropicApiKey()
// e generateContentWithRetryAndFallback() abaixo. O objeto Type abaixo reproduz os mesmos nomes
// de constante que o SDK do Gemini usava, para não precisar reescrever os ~80 schemas de resposta
// espalhados pelo arquivo — eles continuam descrevendo o formato esperado, só que agora viram uma
// ferramenta (tool) da Claude em vez de um responseSchema do Gemini.
const Type = {
  OBJECT: 'OBJECT',
  STRING: 'STRING',
  ARRAY: 'ARRAY',
  BOOLEAN: 'BOOLEAN',
  INTEGER: 'INTEGER',
  NUMBER: 'NUMBER',
} as const;

type AiTextResponse = { text: string };

type AiSchema = {
  type: string;
  description?: string;
  properties?: Record<string, AiSchema>;
  items?: AiSchema;
  required?: string[];
};

function convertSchemaToJsonSchema(schema: AiSchema): Record<string, unknown> {
  const result: Record<string, unknown> = { type: schema.type.toLowerCase() };
  if (schema.description) result.description = schema.description;
  if (schema.properties) {
    result.properties = Object.fromEntries(
      Object.entries(schema.properties).map(([key, value]) => [key, convertSchemaToJsonSchema(value)])
    );
  }
  if (schema.items) result.items = convertSchemaToJsonSchema(schema.items);
  if (schema.required) result.required = schema.required;
  return result;
}

const firebaseConfig = JSON.parse(fs.readFileSync('./firebase-applet-config.json', 'utf-8'));

// Initialize Firebase Admin
const existingApps = getApps();
const app = existingApps.length > 0
  ? existingApps[0]
  : initializeApp({
      credential: applicationDefault(),
      projectId: firebaseConfig.projectId,
    });
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
// O estado da aplicação (store.json) tem muitos campos opcionais que ficam `undefined`
// em JS — JSON.stringify já os descarta normalmente, mas o Firestore rejeita `undefined`
// por padrão e lançaria erro em quase toda gravação. Isso faz o Firestore se comportar
// como o arquivo local: campos ausentes somem, em vez de quebrar a gravação.
db.settings({ ignoreUndefinedProperties: true });
const storageBucket = getStorage(app).bucket(firebaseConfig.storageBucket);
// Cliente "parecido com Firestore" só para reaproveitar tryClaimWhatsAppMessageId
// (primitivo de reivindicação atômica por .create(), já testado em
// migrations/) — as demais operações de leitura em massa e escrita com merge
// parcial usam `db` diretamente (API nativa do Admin SDK, que suporta
// set(..., {merge:true}), não exposto pela interface mínima da migração).
const firestoreLikeDb: FirestoreLikeClient = new RealFirestoreClient(db);





import { createServer as createViteServer } from 'vite';
import type {
  AttendanceRecord,
  VisitSchedulingStatus,
  MaterialCatalogItem,
  WorkshopSettings,
  DefectFinding,
  ReuseEvaluationItem,
  ReformProposal,
  FeasibilityOpinion,
  CorporateDeviceSession,
  DeviceFormFactor,
  RealtimeSyncEvent,
  JuliaDepartmentData,
  JuliaMarketingPhoto,
  JuliaSmartAdProject,
  SharedOfficeData,
  OrderHandoffEntry,
  ManufacturingProjectData,
  ManufacturingComponent,
  ManufacturingMaterialRequirement,
  ReuseComponentType,
  OrderFinancialData,
  DepartmentId,
  OrderDeskStatus,
  OrderType,
  JuliaTargetChannel,
  JuliaSocialMediaVersions,
  AgentChatMessage,
  AgentActionProposal,
  JuliaVoiceTextMessage,
  FinancialTransaction,
  PurchaseReceipt,
  PurchaseReceiptItem,
  BusinessStrategyRecommendation,
  WeeklyActionPlanItem,
  AssemblyManual,
  AssemblyManualStep,
  ManufacturingCuttingPlan,
  ReformMaterialsList,
  PurchaseRequestPackage,
  ReformComponentDecisionKey,
  ReformMaterialListItem,
  ReformMaterialComponentStatus,
  ProposalTier,
  FixedExpense,
  InitialBalanceRecord,
  CashAccount,
  CashTransfer,
  AttendanceRequestType,
  ComplaintEntry,
  BackgroundTask,
  BackgroundTaskStatus,
  IntegrationConnectionState,
  AgentVoiceConfig,
  PaidAdBudgetProposal,
  PaidAdObjective,
  JuliaCampaignScheduleItem,
  ClientRecord,
  ClientAddress,
  OrderProduct,
  ProductMaterialNeed,
  ProductTechnicalEvaluation,
  ItemizedBudgetEntry,
  ItemizedBudget,
  PaymentMethod,
  OrderPaymentStatus,
  OrderInstallment,
  OrderNegotiation,
  BudgetLineItem,
  BudgetLineCategory,
  FinancialPaymentEntry,
  PaymentStatus,
  InspectionComponentKey,
  InspectionMarking,
  InspectionComponentEntry,
  ManufacturingInspectionEntry,
  InspectionSheet,
  ChecklistFieldReadStatus,
  InspectionFormReadField,
  InspectionFormReadResult,
  TechnicalReassessment,
  ExecutionManualStep,
  ExecutionManual,
  QcResult,
  QcCheckEntry,
  QualityControlInspection,
  InformationOrigin,
  VisitInfoOrigin,
  VisitMeasurement,
  ProductMeasurementSet,
  ArmMeasurement,
  SeatMeasurement,
  BackrestMeasurement,
  LooseCushionMeasurement,
  RecliningModuleMeasurement,
  OtherPartMeasurement,
  VisitComponentEntry,
  TechnicalVisitSheet,
  TechnicalVisitOpinion,
  ExplodedViewComponentLabel,
  ExplodedViewSimulation,
  WhatsAppWebhookLogEntry,
  WhatsAppWebhookSignatureStatus,
  JulianoDepartmentData,
  ReadyMadeProduct,
  ProductSale,
  ProductSaleItem,
  ProductSalePaymentMethod,
  ProductSaleLead,
  HenriqueDepartmentData,
  ProductionOrder,
  ProductionOrderStatus,
  ProductionOrderPriority,
  StockEntryRecord,
  ReadyMadeProductManual,
  ReadyMadeProductManualItem,
  ReadyMadeExplodedView,
  AttendanceClosureRecord,
  AttendanceReopenRecord,
  NegotiationResult,
  ContactAttemptRecord,
} from './src/types.ts';
import {
  deriveAttendanceStage,
  getLiveNegotiationResult,
  deriveFulfillmentStage,
  getAllOrderFinancialTransactions,
  getRealizedCashEventsFor,
  resolveSaleValueCents,
  resolveSaleConfirmationDate,
  computeOrderFinancialSnapshot,
  validateFinalizeInput,
  monthKeyInTimeZone,
  endOfMonthInTimeZone,
  startOfMonthInTimeZone,
  DEFAULT_COMPANY_TIME_ZONE,
  CLOSURE_ONLY_NEGOTIATION_RESULTS,
} from './src/utils/attendanceLifecycle.ts';
import { resolveMaterialCatalogLink, CatalogLinkResolution, computeMaterialsDirectCostCents } from './src/utils/calculations.ts';
import { INSPECTION_COMPONENT_LABELS, INSPECTION_MARKING_LABELS } from './src/types.ts';
import { FURNITURE_AREAS, REUSE_COMPONENTS } from './src/types.ts';
import {
  createDemoSofa2Places,
  createDemoPoltronas4Un,
  createDefaultOfficeData,
} from './src/utils/officeDefaults.ts';
import { estimateFabricConsumption, estimateFoamConsumption } from './src/utils/materialEstimation.ts';
// Coleções novas (attendances_v2, agentChats_v2_*, whatsappMessageDedup) —
// mesmos nomes/lógica já testados em migrations/firestoreCollectionsMigration.ts
// (16/16 contra o emulador oficial) e usados pela migração real
// (migrations/run-production-migration.ts). Reaproveitado aqui, não duplicado:
// os nomes de coleção têm que ser EXATAMENTE os mesmos que a migração grava,
// senão o servidor nunca enxergaria o que foi migrado.
import {
  COLLECTION_ATTENDANCES,
  COLLECTION_CHAT_MESSAGE_PREFIX,
  COLLECTION_WHATSAPP_DEDUP,
  tryClaimWhatsAppMessageId,
  AlreadyExistsError,
  type FirestoreLikeClient,
} from './migrations/firestoreCollectionsMigration.ts';
import { RealFirestoreClient } from './migrations/realFirestoreClient.ts';

dotenv.config();

// Rede de segurança: a sincronização com o Firestore é "fire-and-forget" (não bloqueia
// a resposta HTTP) e tem seu próprio .catch(), mas bibliotecas internas do SDK do
// Firestore/Google Auth podem rejeitar promises por fora desse .catch() quando as
// credenciais do ambiente estão erradas ou ausentes — sem essa rede, isso derrubaria
// o processo inteiro do servidor. Os dados continuam seguros no arquivo local de
// qualquer forma; aqui só evitamos que uma falha de sincronização em segundo plano
// tire o site do ar.
process.on('unhandledRejection', (reason) => {
  console.error('[Servidor] Rejeição de Promise não tratada (processo mantido no ar):', reason);
});

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const PHOTOS_DIR = path.join(DATA_DIR, 'photos');
const STORE_PATH = path.join(DATA_DIR, 'store.json');
const JULIA_STORE_PATH = path.join(DATA_DIR, 'julia_store.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}
if (!fs.existsSync(PHOTOS_DIR)) {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
}

interface PersistentStore {
  nextSequence: number;
  attendances: AttendanceRecord[];
  materials: MaterialCatalogItem[];
  settings: WorkshopSettings;
  juliaData?: JuliaDepartmentData;
  julianoData?: JulianoDepartmentData;
  henriqueData?: HenriqueDepartmentData;
  officeData?: SharedOfficeData;
  agentChats?: Record<string, AgentChatMessage[]>;
  backgroundTasks?: BackgroundTask[];
  clients?: ClientRecord[];
  // Diagnóstico do webhook do WhatsApp — mais recente primeiro, capado (ver
  // recordWhatsAppWebhookEvent). Nunca guarda token/segredo nem o payload bruto.
  whatsappWebhookLog?: WhatsAppWebhookLogEntry[];
}

// Normaliza telefone para comparação (só dígitos) — usado para não cadastrar o mesmo
// cliente duas vezes só porque o telefone foi digitado com formatação diferente.
function normalizePhoneDigits(phone: string | undefined | null): string {
  return (phone || '').replace(/\D/g, '');
}

// Maior sufixo numérico já usado em QUALQUER attendanceNumber existente
// (CI-2026-XXXX ou FAB-2026-XXXX) — usado só pra nunca deixar o contador andar
// pra trás de um número que já esteja em uso de verdade.
function highestUsedAttendanceSequence(store: PersistentStore): number {
  let max = 0;
  for (const a of store.attendances) {
    const match = a.attendanceNumber?.match(/-(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (!Number.isNaN(n) && n > max) max = n;
    }
  }
  return max;
}

// Gerador único de número de atendimento (CI-2026-XXXX / FAB-2026-XXXX) — usa um
// contador persistente, nunca "store.attendances.length + 1". Contar pelo tamanho
// do array dava número duplicado sempre que um atendimento era apagado entre duas
// criações (o array encolhe e o próximo "+1" reaproveita um número já usado por
// outro cliente de verdade — foi exatamente o que gerou três clientes diferentes
// com o mesmo CI-2026-0005). O contador só sobe, nunca reflete exclusões, e nunca
// fica abaixo do maior número já em uso (autocorrige um store.nextSequence antigo
// que ficou defasado por causa do bug anterior).
function nextAttendanceSequence(store: PersistentStore): number {
  const safeFloor = highestUsedAttendanceSequence(store) + 1;
  const current = Math.max(store.nextSequence || 1, safeFloor);
  store.nextSequence = current + 1;
  return current;
}

// Proteção contra vazamento de sintaxe de chamada de ferramenta/parâmetro bruta
// dentro do texto de resposta da IA — mesmo com responseSchema restringindo a
// estrutura (JSON válido), o modelo às vezes "aluciona" esse formato dentro do
// próprio valor de uma string (ex.: "...resposta normal</parameter>\n<parameter
// name=\"hasAgentRelay\">true"). Corta tudo a partir do primeiro sinal desse
// vazamento — nunca mostra esse lixo pro operador nem, pior, pro cliente real
// no WhatsApp.
function sanitizeAiReplyText(text: string): string {
  const match = text.match(/<\/?parameter\b/i);
  return typeof match?.index === 'number' ? text.slice(0, match.index).trim() : text;
}

function findClientByPhoneOrName(
  clients: ClientRecord[],
  phone: string | undefined,
  name: string | undefined
): ClientRecord | undefined {
  const phoneDigits = normalizePhoneDigits(phone);
  if (phoneDigits) {
    const byPhone = clients.find((c) => normalizePhoneDigits(c.phone) === phoneDigits);
    if (byPhone) return byPhone;
  }
  const nameLower = (name || '').trim().toLowerCase();
  if (!nameLower) return undefined;
  return clients.find((c) => c.name.trim().toLowerCase() === nameLower);
}

const DESK_AGENT_NAMES: Record<string, string> = {
  carla_atendimento: 'Carla (Atendimento ao Cliente)',
  pedro_avaliacao: 'Pedro (Avaliação Técnica)',
  lucas_projetos: 'Lucas (Projetos & Fabricação)',
  ana_compras: 'Ana (Compras & Suprimentos)',
  mila_financeiro: 'Mila (Administração Financeira)',
  castro_estrategia: 'Castro (Estratégia & Negócio)',
  julia_marketing: 'Júlia (Marketing & Divulgação)',
  supervisora_geral: 'Helena (Supervisora Geral)',
  tapeceiro_tecnico: 'Tapeceiro Técnico (Produção e Materiais)',
  juliano_vendas: 'Juliano (Vendas de Produtos Prontos)',
  henrique_producao: 'Henrique (Produção e Controle de Estoque)',
};

// Mecanismo genérico de encaminhamento entre mesas: só reatribui currentDesk/deskStatus
// e registra o histórico — nunca inicia trabalho algum na mesa de destino sozinho. Extraído
// de POST /api/orders/transfer para ser reaproveitado por outras rotas (ex.: a Mila
// homologando o orçamento itemizado e encaminhando automaticamente para a Carla).
// Quem chamar é responsável por dar saveStore(store)/broadcastRealtimeEvent depois, exceto
// quando alreadyTransferred=true (nada novo foi criado, não há o que salvar/avisar).
function createOrderHandoff(
  store: PersistentStore,
  order: AttendanceRecord,
  params: {
    fromDesk: DepartmentId;
    toDesk: DepartmentId;
    reason: string;
    completedSummary: string;
    pendingItems?: string[];
    nextActionExpected: string;
    documentVersion?: string;
    deskStatusOverride?: OrderDeskStatus;
  }
): { handoff: OrderHandoffEntry; alreadyTransferred: boolean } {
  const { fromDesk, toDesk, reason, completedSummary, pendingItems, nextActionExpected, documentVersion } = params;

  // Prevenção de duplicidade: se o encaminhamento mais recente já é para a mesma mesa,
  // pela mesma origem, e ainda está pendente de aceite (ninguém mexeu nele ainda), um
  // novo clique repetido não deve empilhar outro registro idêntico no histórico.
  const lastHandoff = order.handoffHistory && order.handoffHistory[0];
  if (
    lastHandoff &&
    lastHandoff.fromDesk === fromDesk &&
    lastHandoff.toDesk === toDesk &&
    (lastHandoff.status || 'pendente_aceite') === 'pendente_aceite'
  ) {
    return { handoff: lastHandoff, alreadyTransferred: true };
  }

  const now = new Date().toISOString();
  const entry: OrderHandoffEntry = {
    id: `hnd-${Date.now()}`,
    orderId: order.id,
    fromDesk,
    toDesk,
    timestamp: now,
    reason: reason || 'Transferência entre mesas operacionais',
    completedSummary: completedSummary || 'Etapa anterior finalizada na mesa.',
    pendingItems: Array.isArray(pendingItems) ? pendingItems : pendingItems ? [pendingItems] : [],
    nextActionExpected: nextActionExpected || 'Análise técnica e continuidade dos trabalhos.',
    documentVersion: documentVersion || order.manufacturingData?.version || 'v1.0',
    status: 'pendente_aceite',
  };

  if (!order.handoffHistory) order.handoffHistory = [];
  order.handoffHistory.unshift(entry);

  order.currentDesk = toDesk;
  order.deskStatus = params.deskStatusOverride || 'transferido';
  order.assignedAgentName = DESK_AGENT_NAMES[toDesk] || toDesk;
  order.updatedAt = now;

  order.auditHistory.unshift({
    id: `aud-${Date.now()}`,
    timestamp: now,
    actor: `${DESK_AGENT_NAMES[fromDesk] || fromDesk} ➔ ${DESK_AGENT_NAMES[toDesk] || toDesk}`,
    stage: 'Transferência de Mesa',
    action: `Pedido transferido de ${fromDesk} para ${toDesk}`,
    details: `Motivo: ${reason}. Próxima ação: ${nextActionExpected}`,
  });

  if (!store.officeData) {
    store.officeData = {
      handoffs: [],
      generalTransactions: [],
      strategyRecommendations: [],
      weeklyStrategyPlans: [],
      weeklyActionPlans: [],
      recommendations: [],
      activeBottlenecks: [],
      workshopCapacityHoursPerWeek: 80,
      currentPlannedHoursWeek: 42,
      lastReconciledAt: now,
    };
  }
  store.officeData.handoffs.unshift(entry);
  store.officeData.lastReconciledAt = now;

  return { handoff: entry, alreadyTransferred: false };
}

// Checagem REAL (nunca confiando só no autorrelato da IA do WhatsApp) de que um
// atendimento já tem o mínimo de dado obrigatório pra sair da mesa da Carla —
// usada tanto pelo case 'responder_whatsapp_com_ia' quanto pela varredura
// periódica em processDueBackgroundTasks, que pega atendimentos criados
// manualmente (sem conversa de WhatsApp) e qualquer caso em que a tarefa de IA
// não tenha disparado o handoff na hora certa. "Obrigatório" aqui é
// propositalmente enxuto: só o que o Pedro/Lucas precisam pra COMEÇAR a
// trabalhar, não tudo que a avaliação completa vai precisar depois.
function isAttendanceReadyForTechnicalHandoff(attendance: AttendanceRecord): {
  ready: boolean;
  missingFields: string[];
} {
  const missingFields: string[] = [];
  const hasFurnitureType = Boolean(attendance.furnitureType && attendance.furnitureType !== 'A definir');
  if (!hasFurnitureType) missingFields.push('tipo de móvel');
  const hasDesiredService = Boolean(attendance.desiredService?.trim());
  if (!hasDesiredService) missingFields.push('serviço desejado');

  // Reforma e fabricação nova: achado real relatado pelo usuário — exigir medidas,
  // foto ou cidade aqui travava o atendimento na Carla e causava desistência, mesmo
  // sem precisar de nada técnico pra agendar a visita. A ficha técnica de verdade
  // (medidas do ambiente, tecido, densidade de espuma, dimensões da peça nova) só é
  // levantada presencialmente, na visita — ver VisitScheduling. Fabricação nova
  // também precisa de visita técnica (medidas reais do ambiente onde a peça vai
  // ficar), não só de reforma — por isso as duas usam o mesmo gate mínimo: tipo de
  // móvel + serviço desejado.
  return { ready: missingFields.length === 0, missingFields };
}

// Abre o agendamento da visita técnica assim que a Carla encaminha uma reforma —
// nunca pula direto pra "ficha pronta": a ficha técnica de verdade (medidas,
// tecido, densidade de espuma) só é levantada presencialmente. Fabricação nova
// não tem visita técnica equivalente, então fica sem este campo.
function initializeVisitSchedulingIfNeeded(attendance: AttendanceRecord): void {
  if (attendance.requestType !== 'reforma' && attendance.requestType !== 'fabricacao_nova') return;
  if (attendance.visitScheduling) return;
  const now = new Date().toISOString();
  attendance.visitScheduling = {
    status: 'aguardando_agendamento',
    history: [{ status: 'aguardando_agendamento', at: now }],
  };
}

// Validação obrigatória de vínculo com o catálogo real — roda no SERVIDOR,
// antes de qualquer pedido de compra (Pedro ou Lucas) ser montado. Uma
// instrução no prompt da IA não basta (a IA já é instruída a nunca inventar
// preço, mas nada no servidor impedia um item sem vínculo real de seguir
// pro pedido de compra mesmo assim). Bloqueia quando o item tem impacto real
// de custo (quantidade a comprar > 0, OU já tem preço definido) mas não tem
// um id real do catálogo — isto cobre tanto um item nunca resolvido quanto
// um preço digitado manualmente sem nunca ter sido vinculado.
interface MaterialLinkCheckItem {
  label: string;
  catalogItemId?: string;
  purchaseQuantity?: number | null;
  unitCostCents?: number | null;
  catalogLinkStatus?: CatalogLinkResolution['status'];
}

function validateMaterialsCatalogLinks(items: MaterialLinkCheckItem[]): string[] {
  const blocking: string[] = [];
  for (const it of items) {
    const hasCostImpact = (it.purchaseQuantity ?? 0) > 0 || it.unitCostCents != null;
    if (!hasCostImpact) continue;
    if (it.catalogItemId) continue; // vínculo real presente — ok
    const reason =
      it.catalogLinkStatus === 'pendente_selecao'
        ? 'aguardando seleção entre itens candidatos do catálogo'
        : 'matéria-prima não cadastrada — revisão da Mila';
    blocking.push(`${it.label}: ${reason}`);
  }
  return blocking;
}

// Registra a pendência de forma visível e encaminha pra Mila (responsável por
// compras e financeiro) — nunca só um erro engolido silenciosamente pela
// varredura automática. Idempotente de verdade: se a pendência já está
// registrada com exatamente os mesmos itens bloqueando, não repete o log nem
// tenta de novo o handoff a cada minuto que a varredura automática rodar —
// só atualiza/registra quando algo realmente mudou (itens bloqueando
// diferentes, ex.: um a mais ou um a menos).
function flagMaterialCatalogPendency(
  store: PersistentStore,
  attendance: AttendanceRecord,
  fromDesk: DepartmentId,
  blockingItems: string[]
): void {
  const alreadyFlaggedSame =
    attendance.materialCatalogPendency &&
    attendance.materialCatalogPendency.blockingItems.join('|') === blockingItems.join('|');
  if (alreadyFlaggedSame) return;

  const now = new Date().toISOString();
  attendance.materialCatalogPendency = {
    reason: 'Matéria-prima não cadastrada — revisão da Mila',
    blockingItems,
    flaggedAt: now,
  };
  attendance.auditHistory.unshift({
    id: `log-${Date.now()}`,
    timestamp: now,
    actor: 'Sistema (validação de catálogo)',
    stage: 'Vínculo com o Catálogo',
    action: 'Pedido de compra bloqueado — matéria-prima sem vínculo real com o catálogo',
    details: blockingItems.join('; '),
  });
  createOrderHandoff(store, attendance, {
    fromDesk,
    toDesk: 'mila_financeiro',
    reason: 'Matéria-prima não cadastrada — revisão da Mila.',
    completedSummary: `${blockingItems.length} item(ns) sem vínculo válido com o catálogo real.`,
    pendingItems: blockingItems,
    nextActionExpected: 'Cadastrar o material no catálogo ou confirmar a correspondência real do item pendente.',
  });
}

// Monta e envia o PurchaseRequestPackage da última lista de materiais pra Ana —
// extraído de POST /api/attendances/:id/purchase-requests pra ser chamado tanto
// pelo clique humano (rota) quanto automaticamente pela varredura em
// processDueBackgroundTasks assim que a lista é marcada "Lista aprovada" pelo
// responsável. Não chama saveStore/broadcastRealtimeEvent — quem chamar decide
// quando persistir.
function createPurchaseRequestForLatestMaterialsList(
  store: PersistentStore,
  attendance: AttendanceRecord,
  params: { sourcingNotes: string; actor: string }
):
  | { ok: true; purchaseRequest: PurchaseRequestPackage; handoff: OrderHandoffEntry; alreadyTransferred: boolean }
  | { ok: false; errorMessage: string } {
  const existingLists = attendance.materialsLists || [];
  const latestList = existingLists[existingLists.length - 1];
  if (!latestList || latestList.items.length === 0) {
    return {
      ok: false,
      errorMessage:
        'Nenhuma lista de materiais preparada ainda. Prepare a lista de materiais antes de enviar o pedido de compra.',
    };
  }

  const blockingItems = validateMaterialsCatalogLinks(
    latestList.items.map((it) => ({
      label: `${it.component} (${it.materialName})`,
      catalogItemId: it.materialCatalogItemId,
      purchaseQuantity: it.purchaseQuantity,
      unitCostCents: it.unitCostCents,
      catalogLinkStatus: it.catalogLinkStatus,
    }))
  );
  if (blockingItems.length > 0) {
    flagMaterialCatalogPendency(store, attendance, 'pedro_avaliacao', blockingItems);
    return {
      ok: false,
      errorMessage: `Pedido de compra bloqueado — matéria-prima não cadastrada ou sem vínculo confirmado com o catálogo: ${blockingItems.join('; ')}`,
    };
  }
  attendance.materialCatalogPendency = undefined;

  const now = new Date().toISOString();
  const pendingQuantities = latestList.items
    .filter((it) => it.quantityStatus !== 'Confirmada')
    .map((it) => `${it.component} (${it.materialName}): ${it.quantityStatus}`);

  const purchaseRequest: PurchaseRequestPackage = {
    id: `pr-${Date.now()}`,
    createdAt: now,
    createdBy: params.actor,
    attendanceId: attendance.id,
    attendanceNumber: attendance.attendanceNumber,
    clientName: attendance.clientName,
    furnitureType: attendance.furnitureType,
    proposalTier: latestList.proposalTier,
    materialsListId: latestList.id,
    materialsListRevision: latestList.revision,
    items: latestList.items.map((it) => ({
      component: it.component,
      materialName: it.materialName,
      specification: it.specification,
      unit: it.purchaseUnit || it.unit,
      purchaseQuantity: it.purchaseQuantity,
      quantityStatus: it.quantityStatus,
    })),
    technicalSummarySnapshot: {
      conclusion: attendance.opinion.conclusion,
      structureStateSummary: attendance.opinion.structureStateSummary,
      damageExtentSummary: attendance.opinion.damageExtentSummary,
      reasons: attendance.opinion.reasons,
    },
    visualReferencePhotoIds: attendance.photos.map((p) => p.id),
    visualBoardPending: true,
    pendingQuantities,
    sourcingNotes: params.sourcingNotes,
    status: 'aguardando_cotacao',
  };

  attendance.purchaseRequests = [...(attendance.purchaseRequests || []), purchaseRequest];

  const { handoff, alreadyTransferred } = createOrderHandoff(store, attendance, {
    fromDesk: 'pedro_avaliacao',
    toDesk: 'ana_compras',
    reason: `Pedido de compra ${purchaseRequest.id} para a lista de materiais ${latestList.listCode}.`,
    completedSummary: `Lista de materiais ${latestList.listCode} (rev. ${latestList.revision}) preparada com ${latestList.items.length} item(ns).`,
    pendingItems: pendingQuantities,
    nextActionExpected: 'Cotar os itens do pedido de compra e devolver o preço total/catálogo à Mila.',
  });

  attendance.auditHistory.unshift({
    id: `log-${Date.now()}`,
    timestamp: now,
    actor: params.actor,
    stage: 'Pedido de Compra',
    action: 'Pedido de compra enviado para Ana (Compras & Suprimentos)',
    details: `Pedido ${purchaseRequest.id} com ${purchaseRequest.items.length} item(ns) da lista ${latestList.listCode}.`,
  });
  attendance.updatedAt = now;

  return { ok: true, purchaseRequest, handoff, alreadyTransferred };
}

// Equivalente a createPurchaseRequestForLatestMaterialsList, mas pra Fabricação
// Nova (Lucas) — a fonte dos itens é attendance.manufacturingData.materialRequirements
// (a própria ficha técnica do Lucas, já cruzada com o catálogo real na geração),
// nunca attendance.materialsLists (isso é só de Reforma). Chamada automaticamente
// quando o Tapeceiro Técnico libera o plano técnico de uma Fabricação (ver rota
// /technical-plan/release) — nunca para Reforma, que já tem seu próprio caminho
// automático via Pedro + "Lista aprovada", pra não mandar duas cotações pro mesmo
// pedido por dois caminhos diferentes.
function createPurchaseRequestForManufacturingProject(
  store: PersistentStore,
  attendance: AttendanceRecord,
  params: { sourcingNotes: string; actor: string }
):
  | { ok: true; purchaseRequest: PurchaseRequestPackage; handoff: OrderHandoffEntry; alreadyTransferred: boolean }
  | { ok: false; errorMessage: string } {
  const plan = attendance.manufacturingData;
  const materials = plan?.materialRequirements || plan?.materials || [];
  if (!plan || materials.length === 0) {
    return { ok: false, errorMessage: 'Nenhum material cadastrado na ficha técnica de fabricação ainda.' };
  }

  const blockingItems = validateMaterialsCatalogLinks(
    materials.map((m) => ({
      label: `${m.code || m.materialCode || m.id} (${m.materialName || m.name || 'material'})`,
      catalogItemId: m.materialId,
      purchaseQuantity: m.toPurchaseQuantity ?? m.totalRequired ?? m.totalOrderRequirement,
      unitCostCents: m.unitCostCents,
      catalogLinkStatus: m.catalogLinkStatus,
    }))
  );
  if (blockingItems.length > 0) {
    flagMaterialCatalogPendency(store, attendance, 'lucas_projetos', blockingItems);
    return {
      ok: false,
      errorMessage: `Pedido de compra bloqueado — matéria-prima não cadastrada ou sem vínculo confirmado com o catálogo: ${blockingItems.join('; ')}`,
    };
  }
  attendance.materialCatalogPendency = undefined;

  const now = new Date().toISOString();
  const pendingQuantities = materials
    .filter((m) => m.toPurchaseQuantity == null && m.totalRequired == null && m.totalOrderRequirement == null)
    .map((m) => `${m.code || m.materialCode || m.id} (${m.materialName || m.name || 'material'}): quantidade pendente`);

  // version (ex.: "v1.2") vira um número crescente só pra efeito de dedup — nunca
  // reenviar pedido de compra pra exatamente a mesma revisão do plano já enviada.
  const versionMatch = (plan.version || 'v1.0').match(/[\d.]+/);
  const planRevisionNumber = versionMatch ? Math.round(parseFloat(versionMatch[0]) * 10) : 10;

  const purchaseRequest: PurchaseRequestPackage = {
    id: `pr-${Date.now()}`,
    createdAt: now,
    createdBy: params.actor,
    attendanceId: attendance.id,
    attendanceNumber: attendance.attendanceNumber,
    clientName: attendance.clientName,
    furnitureType: attendance.furnitureType,
    proposalTier: attendance.selectedProposalTier || 'RECOMENDADA',
    materialsListId: plan.id || `mfg-${attendance.id}`,
    materialsListRevision: planRevisionNumber,
    items: materials.map((m) => ({
      component: m.code || m.materialCode || m.id,
      materialName: m.materialName || m.name || 'Material não identificado',
      specification: m.specification,
      unit: m.purchaseUnit || m.unit || 'un',
      purchaseQuantity: m.toPurchaseQuantity ?? m.totalRequired ?? m.totalOrderRequirement ?? null,
      quantityStatus:
        m.toPurchaseQuantity != null || m.totalRequired != null || m.totalOrderRequirement != null
          ? 'Confirmada'
          : 'Pendente de medição',
    })),
    technicalSummarySnapshot: {
      conclusion: attendance.opinion.conclusion,
      structureStateSummary: attendance.opinion.structureStateSummary,
      damageExtentSummary: attendance.opinion.damageExtentSummary,
      reasons: attendance.opinion.reasons,
    },
    visualReferencePhotoIds: attendance.photos.map((p) => p.id),
    visualBoardPending: true,
    pendingQuantities,
    sourcingNotes: params.sourcingNotes,
    status: 'aguardando_cotacao',
  };

  attendance.purchaseRequests = [...(attendance.purchaseRequests || []), purchaseRequest];

  const { handoff, alreadyTransferred } = createOrderHandoff(store, attendance, {
    fromDesk: 'lucas_projetos',
    toDesk: 'ana_compras',
    reason: `Pedido de compra ${purchaseRequest.id} para a ficha técnica de fabricação (plano ${plan.version}).`,
    completedSummary: `Plano técnico ${plan.version} liberado com ${materials.length} material(is).`,
    pendingItems: pendingQuantities,
    nextActionExpected: 'Cotar os itens do pedido de compra e devolver o preço total/catálogo à Mila.',
  });

  attendance.auditHistory.unshift({
    id: `log-${Date.now()}`,
    timestamp: now,
    actor: params.actor,
    stage: 'Pedido de Compra',
    action: 'Pedido de compra enviado para Ana (Compras & Suprimentos)',
    details: `Pedido ${purchaseRequest.id} com ${purchaseRequest.items.length} item(ns) da ficha técnica de fabricação.`,
  });
  attendance.updatedAt = now;

  return { ok: true, purchaseRequest, handoff, alreadyTransferred };
}

const DEFAULT_MATERIALS: MaterialCatalogItem[] = [
  // 1. ESPUMAS
  {
    id: 'mat-espuma-d28',
    ownerId: 'system',
    code: 'ESP-D28',
    name: 'Espuma D28 Certificada (Bloco/Lâmina 10cm)',
    specification: 'Densidade 28 kg/m³ real certificada para braços, encostos e almofadas',
    category: 'Material',
    rawCategory: 'espumas',
    unit: 'm²',
    consumptionUnit: 'm²',
    purchaseUnit: 'bloco (2,00 x 1,50m = 3m²)',
    purchasePackageQuantity: 3,
    conversionFactor: 3,
    purchasePriceCents: 43500,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 14500,
    calculationMemory: 'Bloco de 3m² a R$ 435,00 = R$ 145,00 por m²',
    lossMarginPercent: 10,
    foamDensity: 'D28 Certificada',
    foamType: 'Bloco',
    dimensionsMm: { length: 2000, width: 1500, thickness: 100 },
    physicalStock: 6,
    reservedStock: 0,
    supplier: 'Espumas Sul Brasil',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  ...([1, 2, 3, 5, 7].map((thicknessCm) => ({
    id: `mat-espuma-d28-${thicknessCm}cm`,
    ownerId: 'system',
    code: `ESP-D28-${String(thicknessCm).padStart(2, '0')}`,
    name: `Espuma D28 Certificada (Lâmina ${thicknessCm}cm)`,
    specification: 'Densidade 28 kg/m³ real certificada',
    category: 'Material' as const,
    rawCategory: 'espumas' as const,
    unit: 'm²',
    consumptionUnit: 'm²',
    purchaseUnit: 'lâmina',
    unitCostCents: 0,
    notes: 'Preço ainda não cadastrado com o fornecedor — confirme antes de usar em orçamento.',
    lossMarginPercent: 10,
    foamDensity: 'D28 Certificada',
    foamType: 'Lâmina' as const,
    dimensionsMm: { length: 2000, width: 1500, thickness: thicknessCm * 10 },
    physicalStock: 0,
    reservedStock: 0,
    supplier: '',
    priceOrigin: 'Estimativa pendente' as const,
    isActive: true,
    createdAt: '2026-11-04T00:00:00.000Z',
    updatedAt: '2026-11-04T00:00:00.000Z',
  }))),
  {
    id: 'mat-espuma-d33',
    ownerId: 'system',
    code: 'ESP-D33',
    name: 'Espuma D33 Alta Resiliência (Assento 12cm)',
    specification: 'Densidade 33 kg/m³ alta resiliência para assentos de uso contínuo',
    category: 'Material',
    rawCategory: 'espumas',
    unit: 'm²',
    consumptionUnit: 'm²',
    purchaseUnit: 'bloco (2,00 x 1,50m = 3m²)',
    purchasePackageQuantity: 3,
    conversionFactor: 3,
    purchasePriceCents: 56700,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 18900,
    calculationMemory: 'Bloco de 3m² a R$ 567,00 = R$ 189,00 por m²',
    lossMarginPercent: 10,
    foamDensity: 'D33 Alta Resiliência',
    foamType: 'Bloco',
    dimensionsMm: { length: 2000, width: 1500, thickness: 120 },
    physicalStock: 9,
    reservedStock: 2,
    supplier: 'Espumas Sul Brasil',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'mat-espuma-d45',
    ownerId: 'system',
    code: 'ESP-D45',
    name: 'Espuma D45 Ortopédica / Alta Densidade (Assento 14cm)',
    specification: 'Densidade 45 kg/m³ para suporte ortopédico e resistência extrema',
    category: 'Material',
    rawCategory: 'espumas',
    unit: 'm²',
    consumptionUnit: 'm²',
    purchaseUnit: 'bloco (2,00 x 1,50m = 3m²)',
    purchasePackageQuantity: 3,
    conversionFactor: 3,
    purchasePriceCents: 73500,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 24500,
    calculationMemory: 'Bloco de 3m² a R$ 735,00 = R$ 245,00 por m²',
    lossMarginPercent: 12,
    foamDensity: 'D45 Ortopédica',
    foamType: 'Bloco',
    dimensionsMm: { length: 2000, width: 1500, thickness: 140 },
    physicalStock: 4,
    reservedStock: 0,
    supplier: 'Espumas Sul Brasil',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },

  // 2. TECIDOS E REVESTIMENTOS
  {
    id: 'mat-linho-misto',
    ownerId: 'system',
    code: 'TEC-LIN-01',
    name: 'Tecido Linho Rústico Impermeabilizado (Larg. 1,40m)',
    specification: 'Composição 65% poliéster e 35% linho natural com acabamento hidro-repelente',
    category: 'Material',
    rawCategory: 'tecidos_revestimentos',
    unit: 'm linear',
    consumptionUnit: 'm linear',
    purchaseUnit: 'rolo (50m lineares)',
    purchasePackageQuantity: 50,
    conversionFactor: 50,
    purchasePriceCents: 390000,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 7800,
    calculationMemory: 'Rolo de 50m a R$ 3.900,00 = R$ 78,00 por metro linear (larg. 1,40m)',
    lossMarginPercent: 15,
    fabricType: 'Linho Rústico',
    color: 'Cru / Fendi',
    usableWidthMeters: 1.4,
    salesUnit: 'Metro linear',
    patternDirection: 'Sentido do rolo',
    physicalStock: 15,
    reservedStock: 0,
    supplier: 'Castros Têxtil',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'mat-veludo-monaco',
    ownerId: 'system',
    code: 'TEC-VEL-02',
    name: 'Tecido Veludo Monaco Toque Macio (Larg. 1,40m)',
    specification: 'Veludo 100% poliéster de alto tráfego com toque aveludado e brilho discreto',
    category: 'Material',
    rawCategory: 'tecidos_revestimentos',
    unit: 'm linear',
    consumptionUnit: 'm linear',
    purchaseUnit: 'rolo (50m lineares)',
    purchasePackageQuantity: 50,
    conversionFactor: 50,
    purchasePriceCents: 445000,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 8900,
    calculationMemory: 'Rolo de 50m a R$ 4.450,00 = R$ 89,00 por metro linear (larg. 1,40m)',
    lossMarginPercent: 15,
    fabricType: 'Veludo',
    color: 'Grafite / Terracota',
    usableWidthMeters: 1.4,
    salesUnit: 'Metro linear',
    patternDirection: 'Sentido do rolo',
    physicalStock: 18,
    reservedStock: 0,
    supplier: 'Castros Têxtil',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'mat-acrilon',
    ownerId: 'system',
    code: 'TEC-ACR-01',
    name: 'Tecido Acrilon',
    specification: 'Tecido usado na oficina para revestimento',
    category: 'Material',
    rawCategory: 'tecidos_revestimentos',
    unit: 'm',
    consumptionUnit: 'm',
    purchaseUnit: 'rolo',
    unitCostCents: 0,
    notes: 'Preço ainda não cadastrado com o fornecedor — confirme antes de usar em orçamento.',
    lossMarginPercent: 15,
    fabricType: 'Acrilon',
    patternDirection: 'Sentido do rolo',
    physicalStock: 0,
    reservedStock: 0,
    supplier: '',
    priceOrigin: 'Estimativa pendente',
    isActive: true,
    createdAt: '2026-11-04T00:00:00.000Z',
    updatedAt: '2026-11-04T00:00:00.000Z',
  },

  // 3. MADEIRAS E CHAPAS
  {
    id: 'mat-madeira-eucalipto',
    ownerId: 'system',
    code: 'MAD-EUC-25',
    name: 'Madeira Eucalipto Tratado e Seco (Seção 70x25mm)',
    specification: 'Sarrafo de eucalipto seco em estufa aparelhado em 4 faces para esqueleto estrutural',
    category: 'Material',
    rawCategory: 'madeira_chapas',
    unit: 'm linear',
    consumptionUnit: 'm linear',
    purchaseUnit: 'feixe (30m lineares)',
    purchasePackageQuantity: 30,
    conversionFactor: 30,
    purchasePriceCents: 55500,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 1850,
    calculationMemory: 'Feixe de 30m lineares a R$ 555,00 = R$ 18,50 por metro linear',
    lossMarginPercent: 10,
    woodSpecies: 'Eucalipto Tratado em Estufa',
    woodSection: '70 x 25 mm',
    woodLengthCm: 300,
    physicalStock: 60,
    reservedStock: 0,
    supplier: 'Madereira São José',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },

  // 4. PERCINTAS E MOLAS
  {
    id: 'mat-percinta-italiana',
    ownerId: 'system',
    code: 'PER-70',
    name: 'Percinta Elástica Italiana 70mm',
    specification: 'Percinta elástica 70mm com 3 fios de borracha vulcanizada de alta durabilidade',
    category: 'Material',
    rawCategory: 'percintas_molas',
    unit: 'm',
    consumptionUnit: 'm',
    purchaseUnit: 'rolo (100m)',
    purchasePackageQuantity: 100,
    conversionFactor: 100,
    purchasePriceCents: 68000,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 680,
    calculationMemory: 'Rolo de 100m a R$ 680,00 = R$ 6,80 por metro linear',
    lossMarginPercent: 5,
    physicalStock: 80,
    reservedStock: 12,
    supplier: 'Casa do Tapeceiro',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },

  // 5. GRAMPOS E FIXADORES
  {
    id: 'mat-grampo-8010',
    ownerId: 'system',
    code: 'GRA-8010',
    name: 'Grampo Pneumático 80/10 (Caixa 5.000 un)',
    specification: 'Grampo galvanizado coroa 12,8mm x perna 10mm para tapeçaria fina',
    category: 'Material',
    rawCategory: 'grampos_fixadores',
    unit: 'unidade',
    consumptionUnit: 'unidade',
    purchaseUnit: 'caixa (5.000 un)',
    purchasePackageQuantity: 5000,
    conversionFactor: 5000,
    purchasePriceCents: 4500,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 1, // R$ 0,009 arredondado para 1 centavo
    calculationMemory: 'Caixa com 5.000 un a R$ 45,00 = R$ 0,009 por grampo',
    lossMarginPercent: 5,
    stapleType: '80/10',
    stapleSize: '10mm',
    stapleCompatibility: 'Grampeadores pneumáticos tipo 80 (Rocama/Pacar)',
    stapleQuantityPerBox: 5000,
    physicalStock: 15000,
    reservedStock: 0,
    supplier: 'Casa do Tapeceiro',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'mat-grampo-8014',
    ownerId: 'system',
    code: 'GRA-8014',
    name: 'Grampo Pneumático 80/14',
    specification: 'Grampo galvanizado coroa 12,8mm x perna 14mm, intermediário entre o 80/10 e o estrutural 14/50',
    category: 'Material',
    rawCategory: 'grampos_fixadores',
    unit: 'unidade',
    consumptionUnit: 'unidade',
    purchaseUnit: 'caixa',
    unitCostCents: 0,
    notes: 'Preço ainda não cadastrado com o fornecedor — confirme antes de usar em orçamento.',
    lossMarginPercent: 5,
    stapleType: '80/14',
    stapleSize: '14mm',
    physicalStock: 0,
    reservedStock: 0,
    supplier: '',
    priceOrigin: 'Estimativa pendente',
    isActive: true,
    createdAt: '2026-11-04T00:00:00.000Z',
    updatedAt: '2026-11-04T00:00:00.000Z',
  },
  {
    id: 'mat-grampo-1450',
    ownerId: 'system',
    code: 'GRA-1450',
    name: 'Grampo Estrutural 14/50 para Armação Pesada',
    specification: 'Grampo de alta fixação perna 50mm para montagem e travamento de esqueleto',
    category: 'Material',
    rawCategory: 'grampos_fixadores',
    unit: 'unidade',
    consumptionUnit: 'unidade',
    purchaseUnit: 'caixa (3.000 un)',
    purchasePackageQuantity: 3000,
    conversionFactor: 3000,
    purchasePriceCents: 7800,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 3,
    calculationMemory: 'Caixa com 3.000 un a R$ 78,00 = R$ 0,026 por grampo',
    lossMarginPercent: 5,
    stapleType: '14/50',
    stapleSize: '50mm',
    stapleCompatibility: 'Grampeadores estruturais pesados tipo 14',
    stapleQuantityPerBox: 3000,
    physicalStock: 6000,
    reservedStock: 0,
    supplier: 'Casa do Tapeceiro',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },

  // 6. COLAS E AUXILIARES
  {
    id: 'mat-cola-contato',
    ownerId: 'system',
    code: 'COL-CON-14',
    name: 'Cola de Contato Expley (Lata 14kg)',
    specification: 'Cola de contato de alta aderência para colagem de espumas e madeira, marca usada na oficina',
    brand: 'Expley',
    category: 'Material',
    rawCategory: 'colas_auxiliares',
    unit: 'kg',
    consumptionUnit: 'kg',
    purchaseUnit: 'lata (14 kg)',
    purchasePackageQuantity: 14,
    conversionFactor: 14,
    purchasePriceCents: 35000,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 2500,
    calculationMemory: 'Lata de 14kg a R$ 350,00 = R$ 25,00 por kg consumido',
    lossMarginPercent: 5,
    physicalStock: 28,
    reservedStock: 2,
    supplier: 'Química Estofados Brasil',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },

  // 7. MANTAS E ENCHIMENTOS
  {
    id: 'mat-manta-acrilica',
    ownerId: 'system',
    code: 'MNT-200',
    name: 'Manta Acrílica Siliconada 200g',
    specification: 'Gramatura 200g/m² siliconada antialérgica para acolchoamento e toque fofo',
    category: 'Material',
    rawCategory: 'mantas_enchimentos',
    unit: 'm',
    consumptionUnit: 'm',
    purchaseUnit: 'rolo (30m)',
    purchasePackageQuantity: 30,
    conversionFactor: 30,
    purchasePriceCents: 72000,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 2400,
    calculationMemory: 'Rolo de 30m a R$ 720,00 = R$ 24,00 por metro',
    lossMarginPercent: 8,
    physicalStock: 25,
    reservedStock: 0,
    supplier: 'Textil Estofados',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },

  // 8. PÉS E FERRAGENS
  {
    id: 'mat-pe-conico-15',
    ownerId: 'system',
    code: 'PE-CON-15',
    name: 'Pé Cônico de Madeira Maciça Torneada 15cm com Sapatilha',
    specification: 'Madeira nobre envernizada tom imbuia com chapa metálica de fixação angular e feltro',
    category: 'Material',
    rawCategory: 'pes_ferragens',
    unit: 'peça',
    consumptionUnit: 'peça',
    purchaseUnit: 'jogo (4 peças)',
    purchasePackageQuantity: 4,
    conversionFactor: 4,
    purchasePriceCents: 12800,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 3200,
    calculationMemory: 'Jogo com 4 pés a R$ 128,00 = R$ 32,00 por pé',
    lossMarginPercent: 0,
    physicalStock: 16,
    reservedStock: 0,
    supplier: 'Torneados Nobres',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },

  // 9. OUTROS MATERIAIS
  {
    id: 'mat-ziper',
    ownerId: 'system',
    code: 'ZIP-METRO',
    name: 'Zíper em Metro (Cadarço)',
    specification: 'Zíper vendido em metro, para abertura de almofadas e revestimentos removíveis',
    category: 'Material',
    rawCategory: 'outros_materiais',
    unit: 'm',
    consumptionUnit: 'm',
    purchaseUnit: 'm',
    unitCostCents: 0,
    notes: 'Preço ainda não cadastrado com o fornecedor — confirme antes de usar em orçamento.',
    lossMarginPercent: 5,
    physicalStock: 0,
    reservedStock: 0,
    supplier: '',
    priceOrigin: 'Estimativa pendente',
    isActive: true,
    createdAt: '2026-11-04T00:00:00.000Z',
    updatedAt: '2026-11-04T00:00:00.000Z',
  },
  {
    id: 'mat-forro-tnt',
    ownerId: 'system',
    code: 'TNT-100',
    name: 'Forro Inferior TNT Gramatura 100g Preto',
    specification: 'TNT preto 100g para acabamento inferior respirável e proteção contra poeira',
    category: 'Material',
    rawCategory: 'outros_materiais',
    unit: 'm',
    consumptionUnit: 'm',
    purchaseUnit: 'rolo (100m)',
    purchasePackageQuantity: 100,
    conversionFactor: 100,
    purchasePriceCents: 95000,
    freightCents: 0,
    discountCents: 0,
    unitCostCents: 950,
    calculationMemory: 'Rolo de 100m a R$ 950,00 = R$ 9,50 por metro',
    lossMarginPercent: 5,
    physicalStock: 45,
    reservedStock: 0,
    supplier: 'Casa do Tapeceiro',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'mat-linha-costura',
    ownerId: 'system',
    code: 'LIN-040-060',
    name: 'Linha de Costura Industrial Bitola 040-060',
    specification: 'Linha para máquina industrial de tapeçaria, bitola 040-060 (a mais usada na oficina)',
    category: 'Material',
    rawCategory: 'outros_materiais',
    unit: 'm',
    consumptionUnit: 'm',
    purchaseUnit: 'cone',
    unitCostCents: 0,
    notes: 'Preço ainda não cadastrado com o fornecedor — confirme antes de usar em orçamento.',
    lossMarginPercent: 5,
    physicalStock: 0,
    reservedStock: 0,
    supplier: '',
    priceOrigin: 'Estimativa pendente',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-11-04T00:00:00.000Z',
  },

  // SERVIÇOS & LOGÍSTICA
  {
    id: 'srv-mao-obra-sofa',
    ownerId: 'system',
    code: 'SRV-TAP-01',
    name: 'Mão de Obra de Tapeçaria e Costura (Sofá 3 Lugares)',
    specification: 'Tapeçaria artesanal de atelier com acabamento rebatido e alinhamento milimétrico',
    category: 'Mão de obra',
    unit: 'serviço',
    consumptionUnit: 'serviço',
    unitCostCents: 85000,
    supplier: 'Oficina Castros Interiores',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'srv-marcenaria-reforco',
    ownerId: 'system',
    code: 'SRV-MAR-01',
    name: 'Reforço Estrutural de Marcenaria e Esquadro',
    specification: 'Esquadrejamento, colagem e travamento de chassi de madeira',
    category: 'Mão de obra',
    unit: 'serviço',
    consumptionUnit: 'serviço',
    unitCostCents: 28000,
    supplier: 'Oficina Castros Interiores',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
  {
    id: 'srv-transporte',
    ownerId: 'system',
    code: 'SRV-TRA-01',
    name: 'Coleta e Entrega Especializada (Ida e Volta)',
    specification: 'Logística com veículo furgão próprio, mantas de proteção acolchoadas e ajudantes',
    category: 'Transporte',
    unit: 'viagem',
    consumptionUnit: 'viagem',
    unitCostCents: 18000,
    supplier: 'Logística Castros Interiores',
    priceDate: '2026-10-20',
    priceOrigin: 'Fornecedor cadastrado',
    isActive: true,
    createdAt: '2026-10-20T10:00:00.000Z',
    updatedAt: '2026-10-20T10:00:00.000Z',
  },
];

const INITIAL_SAMPLE_ATTENDANCE: AttendanceRecord = {
  id: 'att-ci-2026-0001',
  ownerId: 'system',
  attendanceNumber: 'CI-2026-0001',
  status: 'Pronto para análise',
  currentStep: 2,
  clientName: 'Helena Vasconcelos',
  clientPhone: '(91) 98556-9841',
  furnitureType: 'Sofá 3 Lugares Fixo com Almofadas Soltas',
  piecesCount: '1 estrutura principal + 3 almofadas de assento + 3 almofadas de encosto',
  approxMeasurements: '2,20m (largura) x 0,92m (profundidade) x 0,85m (altura)',
  usageTime: '6 anos de uso residencial',
  reportedDefects:
    'Afundamento acentuado na almofada de assento do lado direito, costura rasgada e desgaste intenso no braço direito (arranhaduras e tecido puído), além de sensação de perda de sustentação nas percintas centrais.',
  desiredService:
    'Reforma completa de revestimento, recuperação do conforto dos assentos e revisão das percintas e estrutura interna.',
  previousReforms: 'Nenhuma reforma anterior (revestimento e espumas originais de fábrica).',
  fabricAndComfortPreference:
    'Tecido linho misto bege ou cinza aquecido de fácil limpeza; conforto firme no assento (D33 com manta siliconada).',
  notes: 'Cliente tem interesse em preservar o sofá pois a madeira original é pesada e as medidas são exatas para a sala.',
  createdAt: '2026-10-21T14:00:00.000Z',
  updatedAt: '2026-10-21T14:30:00.000Z',
  photos: [
    {
      id: 'photo-sample-1',
      code: 'F-01',
      attendanceId: 'att-ci-2026-0001',
      furnitureLabel: 'Sofá 3 Lugares Fixo',
      category: 'Frente',
      caption: 'Vista frontal do sofá de 3 lugares mostrando afundamento no assento direito e desgaste severo no braço direito.',
      imageUrl: '/src/assets/images/sofa_desgaste_frente_1792622696230.jpg',
      mimeType: 'image/jpeg',
      uploadStatus: 'saved',
      createdAt: '2026-10-21T14:05:00.000Z',
    },
    {
      id: 'photo-sample-2',
      code: 'F-02',
      attendanceId: 'att-ci-2026-0001',
      furnitureLabel: 'Sofá 3 Lugares Fixo',
      category: 'Detalhes dos defeitos',
      caption: 'Detalhe aproximado do braço com costura aberta, tecido rasgado e espuma interna exposta e amarelada.',
      imageUrl: '/src/assets/images/sofa_detalhe_costura_braco_1792622696712.jpg',
      mimeType: 'image/jpeg',
      uploadStatus: 'saved',
      createdAt: '2026-10-21T14:06:00.000Z',
    },
    {
      id: 'photo-sample-3',
      code: 'F-03',
      attendanceId: 'att-ci-2026-0001',
      furnitureLabel: 'Poltrona / Estrutura de Referência na Oficina',
      category: 'Estrutura interna fotografada pela oficina',
      caption: 'Inspeção em bancada da oficina exibindo madeiramento aparente, percintas elásticas entrelaçadas e camada de espuma.',
      imageUrl: '/src/assets/images/poltrona_estrutura_oficina_1792622698076.jpg',
      mimeType: 'image/jpeg',
      uploadStatus: 'saved',
      createdAt: '2026-10-21T14:08:00.000Z',
    },
  ],
  leftRightReference: 'Olhando o móvel de frente (referência do observador posicionado diante da face frontal do estofado)',
  defectFindings: [],
  analysisLimitations: [],
  requestedAdditionalPhotos: [],
  aiPreliminarySummary: '',
  reviewCompleted: false,
  reviewerName: '',
  reviewerGeneralNotes: '',
  internalInspectionCompleted: false,
  reuseItems: [],
  foamInspection: {
    inspectedByWorkshop: false,
    permanentDeformation: 'Não avaliado',
    compressionReturn: 'Não avaliado',
    crumbling: 'Não avaliado',
    odor: 'Não avaliado',
    moisture: 'Não avaliado',
    workshopNotes: '',
  },
  materialConsumptionAndReworkAnalysis: '',
  proposals: [],
  selectedProposalTier: 'RECOMENDADA',
  budget: {
    items: [
      {
        id: 'bi-1',
        catalogItemId: 'mat-linho-misto',
        category: 'Material',
        name: 'Tecido Linho Misto Impermeabilizado (Larg. 1,40m)',
        unit: 'm',
        quantity: null,
        quantityStatus: 'A levantar (requer medidas e plano de corte)',
        unitCostCents: 7800,
      },
      {
        id: 'bi-2',
        catalogItemId: 'mat-espuma-d33',
        category: 'Material',
        name: 'Espuma D33 Alta Resiliência (Assento 12cm)',
        unit: 'm²',
        quantity: 2,
        quantityStatus: 'Definida',
        unitCostCents: 18900,
      },
      {
        id: 'bi-3',
        catalogItemId: 'mat-percinta-italiana',
        category: 'Material',
        name: 'Percinta Elástica Italiana 70mm',
        unit: 'm',
        quantity: 12,
        quantityStatus: 'Definida',
        unitCostCents: 680,
      },
      {
        id: 'bi-4',
        catalogItemId: 'srv-mao-obra-sofa',
        category: 'Mão de obra',
        name: 'Mão de Obra de Tapeçaria e Costura (Sofá 3 Lugares)',
        unit: 'serviço',
        quantity: 1,
        quantityStatus: 'Definida',
        unitCostCents: 85000,
      },
      {
        id: 'bi-5',
        catalogItemId: 'srv-transporte',
        category: 'Transporte',
        name: 'Coleta e Entrega Especializada (Ida e Volta)',
        unit: 'viagem',
        quantity: 1,
        quantityStatus: 'Definida',
        unitCostCents: 18000,
      },
    ],
    cuttingPlanConfirmed: false,
    sellingPriceCents: null,
    paymentConditions: 'não informado',
    estimatedDeadline: 'não informado',
    confirmedByResponsible: false,
    responsibleName: '',
  },
  opinion: {
    isPreliminary: true,
    structureStateSummary: 'Sujeito à confirmação após desmontagem completa do revestimento na oficina.',
    damageExtentSummary: 'Desgaste severo no revestimento externo, costura aberta no braço e deformação de espuma no assento.',
    possibleRecoverySummary: 'Recuperação plena de conforto e acabamento mediante troca do revestimento, recomposição de espumas e revisão de percintas.',
    reusableMaterialsSummary: 'Madeiramento principal e pés em madeira maciça são candidatos a reaproveitamento mediante inspeção interna.',
    complexityLevel: 'Média',
    expectedResultSummary: 'Renovação estética completa e restabelecimento da ergonomia dos assentos.',
    equivalentNewFurniturePriceCents: 580000,
    clientInterestInKeeping: 'Alto — peça com medidas exatas para o ambiente e estrutura robusta.',
    conclusion: 'Dados insuficientes para concluir',
    reasons: 'Análise e orçamento ainda dependem de revisão pelo responsável e confirmação da metragem no plano de corte.',
    pendingFactors: 'Inspeção interna integral do chassi de madeira e levantamento da metragem exata de tecido.',
    whatCouldChangeConclusion: 'Caso a inspeção na oficina identifique comprometimento severo oculto na estrutura de madeira (ex: trincas extensas ou xilófagos).',
    clientPlainLanguageSummary: 'Pelas fotos enviadas, seu sofá tem bom potencial de recuperação, especialmente por possuir formato clássico e pés de madeira preservados. O orçamento definitivo e a confirmação da estrutura interna dependem da conferência técnica do responsável.',
    recommendedNextStep: 'Executar a análise de fotos com IA, revisar pelo responsável e confirmar o plano de corte do tecido.',
  },
  hiddenDamages: [],
  auditHistory: [
    {
      id: 'log-init-1',
      timestamp: '2026-10-21T14:00:00.000Z',
      actor: 'Recepção Castros Interiores',
      stage: 'Cadastro',
      action: 'Atendimento registrado',
      details: 'Cadastro inicial do atendimento CI-2026-0001 com 3 fotos vinculadas.',
    },
  ],
  staleness: {
    defectsAnalysisNeedsReview: false,
    responsibleReviewNeedsUpdate: false,
    reuseNeedsReview: false,
    proposalNeedsReview: false,
    opinionNeedsReview: false,
  },
};

function stripPhoneFromCtaServer(ctaText: string, phoneNumber?: string): string {
  let cleaned = (ctaText || '').trim();
  if (phoneNumber && phoneNumber.trim()) {
    cleaned = cleaned.split(phoneNumber.trim()).join('');
  }
  cleaned = cleaned
    .replace(/(?:\+?55\s*)?(?:\(?\d{2}\)?\s*)?\d{4,5}[-\s]?\d{4}/g, '')
    .replace(/^whatsapp\s*:\s*/i, '')
    .replace(/[:\-–—\s]+$/, '')
    .trim();
  if (
    !cleaned ||
    /^(falar\s+no\s+whatsapp|fale\s+no\s+whatsapp|fale\s+conosco\s+no\s+whatsapp|whatsapp)$/i.test(
      cleaned
    )
  ) {
    return '';
  }
  return cleaned;
}

function formatSingleWhatsAppBlockServer(
  ctaButtonText: string,
  whatsappDirectNumber: string
): string {
  const cleanPhone = (whatsappDirectNumber || '(91) 98556-9841')
    .replace(/^whatsapp\s*:\s*/i, '')
    .trim();
  const cleanCta = stripPhoneFromCtaServer(ctaButtonText, cleanPhone);
  return cleanCta
    ? `${cleanCta}\nWhatsApp: ${cleanPhone}`
    : `WhatsApp: ${cleanPhone}`;
}

function buildServerFaithfulFeedText(
  headline: string,
  copyText: string,
  ctaButtonText: string,
  whatsappDirectNumber: string,
  hashtags: string
): string {
  const cleanPhone = (whatsappDirectNumber || '(91) 98556-9841')
    .replace(/^whatsapp\s*:\s*/i, '')
    .trim();
  const cleanCopy = (copyText || '')
    .replace(
      new RegExp(
        `Falar no WhatsApp\\s*\\(?\\d{2}\\)?\\s*\\d{4,5}-?\\d{4}\\s*:\\s*\\(?\\d{2}\\)?\\s*\\d{4,5}-?\\d{4}`,
        'gi'
      ),
      `WhatsApp: ${cleanPhone}`
    )
    .trim();
  const contactBlock = formatSingleWhatsAppBlockServer(ctaButtonText, cleanPhone);
  return `${(headline || '').trim()}\n\n${cleanCopy}\n\n${contactBlock}\n\n${(hashtags || '').trim()}`.trim();
}

function buildServerFaithfulStoriesText(
  headline: string,
  copyText: string,
  ctaButtonText: string,
  whatsappDirectNumber: string
): string {
  const cleanPhone = (whatsappDirectNumber || '(91) 98556-9841')
    .replace(/^whatsapp\s*:\s*/i, '')
    .trim();
  const cleanCopy = (copyText || '').trim();
  const contactBlock = formatSingleWhatsAppBlockServer(ctaButtonText, cleanPhone);
  return `${(headline || '').trim()}\n\n${cleanCopy}\n\n${contactBlock}`.trim();
}

function stripHashtagsServer(text: string): string {
  return (text || '')
    .replace(/#[a-zA-Z0-9_\u00C0-\u00FF]+/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n\s*\n+/g, '\n\n')
    .trim();
}

function generateSocialMediaVersionsServer(
  headline: string,
  copyText: string,
  ctaButtonText: string,
  whatsappDirectNumber: string,
  hashtags: string
): JuliaSocialMediaVersions {
  const cleanPhone = (whatsappDirectNumber || '(91) 98556-9841')
    .replace(/^whatsapp\s*:\s*/i, '')
    .trim();
  const cleanHeadline = (headline || '').trim();
  const cleanCopy = (copyText || '').trim();
  const cleanCopyNoHashtags = stripHashtagsServer(cleanCopy);
  const cleanCta = stripPhoneFromCtaServer(ctaButtonText, cleanPhone);
  const now = new Date().toISOString();

  // 1. WhatsApp Message: SEM hashtags, linguagem comercial natural e convidativa, telefone único
  const whatsappMsgLines = [
    cleanHeadline,
    '',
    cleanCopyNoHashtags,
    '',
    cleanCta ? cleanCta : 'Solicite Atendimento Exclusivo',
    `WhatsApp: ${cleanPhone}`,
  ].filter(Boolean);
  const whatsappMessage = whatsappMsgLines.join('\n');

  // WhatsApp Status: Formato vertical rápido e dinâmico, SEM hashtags
  const whatsappStatus = `${cleanHeadline} ✨\n\n${cleanCopyNoHashtags.slice(0, 160)}${cleanCopyNoHashtags.length > 160 ? '...' : ''}\n\nFale conosco no WhatsApp: ${cleanPhone}`;

  // 2. Instagram: Feed com hashtags estratégicas, Stories visual, Reels com gancho dinâmico
  const igHashtags = hashtags && hashtags.trim()
    ? hashtags.trim()
    : '#CastrosInteriores #EstofadosDeAltoPadrao #DesignDeInteriores #DecoracaoElegante #SalaDeEstar #AtelierDeEstofados';
  const instagramFeed = `${cleanHeadline}\n\n${cleanCopy}\n\n${cleanCta ? `${cleanCta}\n` : ''}WhatsApp: ${cleanPhone}\n\n${igHashtags}`;
  const instagramStories = `${cleanHeadline}\n\n${cleanCopy}\n\nToque para falar no WhatsApp: ${cleanPhone}`;
  const instagramReels = `✨ A renovação do seu estofado com padrão de atelier artesanal.\n\n${cleanHeadline}\n\n${cleanCopyNoHashtags.slice(0, 180)}\n\nEnvie a foto do seu móvel pelo WhatsApp: ${cleanPhone}\n\n#CastrosInteriores #ReelsDesign #Estofaria #DesignDeInteriores #Decoracao`;

  // 3. Facebook: Texto comercial objetivo, diferenciais Castros Interiores, poucas hashtags (2 a 3)
  const fbHashtags = '#CastrosInteriores #ReformaDeEstofados';
  const facebook = `Diferenciais Castros Interiores — Alta Estofaria Sob Medida\n\n${cleanHeadline}\n\n${cleanCopyNoHashtags}\n\nPor que escolher o atelier da Castros Interiores?\n✔ Acabamento artesanal com alinhamento e costuras de alta precisão\n✔ Espumas de alta resiliência e densidades adequadas para conforto duradouro\n✔ Acervo selecionado de tecidos nobres, linhos e texturas contemporâneas\n✔ Cuidado minucioso preservando o design e a ergonomia do seu móvel\n\n${cleanCta || 'Solicite um orçamento sem compromisso'}\nWhatsApp: ${cleanPhone}\n\n${fbHashtags}`;

  // 4. Catálogos e Pôsteres: SEM hashtags automaticamente
  const catalogNotes = `Castros Interiores — Catálogo Comercial de Produtos e Alta Estofaria\n${cleanHeadline}\n${cleanCopyNoHashtags}\nAtendimento Comercial: WhatsApp ${cleanPhone}`;
  const posterNotes = `Pôster Promocional Castros Interiores\n${cleanHeadline}\nContato WhatsApp: ${cleanPhone}`;

  return {
    instagramFeed,
    instagramStories,
    instagramReels,
    facebook,
    whatsappMessage,
    whatsappStatus,
    catalogNotes,
    posterNotes,
    updatedAt: now,
  };
}

function createDefaultJuliaProject(id = 'proj-julia-01'): JuliaSmartAdProject {
  const today = new Date().toISOString().slice(0, 10);
  const defaultHeadline = 'Renove Seu Estofado com Qualidade Profissional — Para Casa e Empresa';
  const defaultCopy =
    'Renovamos sofás, poltronas e cadeiras com cuidado em cada detalhe, para a sua casa ou para o seu negócio. Na Castros Interiores, cada costura, alinhamento e textura recebe atenção e qualidade do início ao fim.';
  const defaultCta = 'Peça Seu Orçamento';
  const defaultPhone = '(91) 98556-9841';
  const defaultHashtags =
    '#CastrosInteriores #RenovacaoDeEstofados #EstofadosResidenciaisEComerciais #DecoracaoDeInteriores #SalaDeEstar #ConfortoENovaVida';

  const socialVersions = generateSocialMediaVersionsServer(
    defaultHeadline,
    defaultCopy,
    defaultCta,
    defaultPhone,
    defaultHashtags
  );

  return {
    id,
    name: 'Campanha Renovação de Estofados — Castros Interiores',
    currentStep: 1,
    selectedPhotoIds: [],
    campaignObjective:
      'Divulgar a qualidade, o cuidado e a confiança na renovação de sofás, poltronas e cadeiras da Castros Interiores, para clientes residenciais e comerciais.',
    targetAudience:
      'Famílias, escritórios, comércios e qualquer cliente que queira renovar o estofado em vez de comprar um novo.',
    pieceFormat: 'Anúncio',
    headline: defaultHeadline,
    copyText: defaultCopy,
    adFeedText: socialVersions.instagramFeed,
    adStoriesText: socialVersions.instagramStories,
    adFeedAdaptedByAi: false,
    adStoriesAdaptedByAi: false,
    targetChannel: 'Todas as redes sociais',
    socialMediaVersions: socialVersions,
    posterConfig: {
      headline: defaultHeadline,
      subheadline: 'Reforma e Renovação de Estofados — Residencial e Comercial',
      badgeText: 'QUALIDADE E CONFIANÇA NA RENOVAÇÃO DO SEU ESTOFADO',
      ctaText: 'Peça Seu Orçamento pelo WhatsApp',
      contactLine: '(91) 98556-9841',
      theme: 'noite_ouro',
    },
    carouselSlides: [
      {
        slideNumber: 1,
        title: defaultHeadline,
        body: 'Um estofado de presença transforma toda a atmosfera do ambiente com elegância e acolhimento.',
        theme: 'noite_ouro',
      },
      {
        slideNumber: 2,
        title: 'Qualidade Profissional em Cada Detalhe',
        body: 'Costuras alinhadas, caimento impecável e seleção criteriosa de texturas contemporâneas.',
        theme: 'noite_ouro',
      },
      {
        slideNumber: 3,
        title: 'Conforto e Ergonomia Sob Medida',
        body: 'A sensação de um estofado renovado pensado para os melhores momentos da sua família.',
        theme: 'noite_ouro',
      },
      {
        slideNumber: 4,
        title: 'Personalização para o Seu Estilo',
        body: 'Tons neutros aquecidos, linhos nobres e detalhes que valorizam a arquitetura do seu espaço.',
        theme: 'noite_ouro',
      },
      {
        slideNumber: 5,
        title: 'Fale com a Castros Interiores',
        body: 'Envie uma foto do seu estofado pelo WhatsApp (91) 98556-9841 e receba atendimento personalizado.',
        theme: 'noite_ouro',
      },
    ],
    catalogEntries: [],
    hashtags: defaultHashtags,
    ctaButtonText: defaultCta,
    whatsappDirectNumber: '(91) 98556-9841',
    scheduleChannel: 'Instagram Feed',
    scheduleDate: today,
    scheduleTime: '18:00',
    scheduleMode: 'planejada_manual',
    finalReviewNotes:
      'Campanha revisada e pronta para compartilhamento no Instagram, Status e Lista do WhatsApp.',
    stepStates: {
      1: { saved: true, savedAt: new Date().toISOString() },
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function getDefaultJuliaData(): JuliaDepartmentData {
  const defaultProject = createDefaultJuliaProject();
  const today = new Date().toISOString().slice(0, 10);
  return {
    photos: [],
    projects: [defaultProject],
    activeProjectId: defaultProject.id,
    chatHistory: [
      {
        id: 'msg-julia-welcome',
        sender: 'julia',
        modality: 'texto',
        text: 'Olá! Sou a Júlia, responsável por Marketing, Publicidade e Divulgação da Castros Interiores. Você pode enviar fotos direto do seu celular a qualquer momento (sem precisar de atendimento ativo), percorrer as 12 etapas do Anúncio Inteligente com os botões de Avançar, Voltar, Salvar e Corrigir, criar Anúncios, Pôsteres, Carrosséis e Catálogos, conversar comigo por voz ou texto, programar campanhas e emitir o Relatório Diário.',
        timestamp: new Date().toISOString(),
      },
    ],
    campaigns: [
      {
        id: 'camp-init-1',
        title: 'Vitrine Semanal — Alta Estofaria Castros Interiores',
        format: 'Carrossel',
        channel: 'Instagram Feed',
        scheduledDate: today,
        scheduledTime: '18:00',
        status: 'Programada',
        captionPreview:
          'A Arte de Renovar o Seu Estofado com Acabamento de Atelier. Fale conosco pelo WhatsApp (91) 98556-9841.',
        createdAt: new Date().toISOString(),
      },
    ],
    dailyReports: [
      {
        id: 'rep-init-1',
        date: today,
        summaryText:
          'Departamento Júlia Marketing, Publicidade e Divulgação ativo e sincronizado entre Celular, Tablet e Computador. Fluxo das 12 etapas do Anúncio Inteligente, estúdio de Pôsteres, Carrosséis e Catálogos e recepção direta de fotos do celular prontos para operação.',
        highlights: [
          'Canal direto de fotos do celular habilitado sem depender de atendimento ativo.',
          'Campanha de vitrine semanal estruturada nas 12 etapas do Anúncio Inteligente.',
          'Estúdio de Anúncios, Pôsteres, Carrosséis e Catálogos sincronizado.',
        ],
        nextDayRecommendations: [
          'Fotografar pelo celular um estofado finalizado na iluminação natural para publicar nos Stories e Status do WhatsApp.',
          'Compartilhar o Catálogo Digital com clientes na lista de transmissão do WhatsApp.',
        ],
        metricsSnapshot: {
          photosReceived: 0,
          adsCreated: 1,
          postersCreated: 1,
          carouselsCreated: 1,
          catalogsCreated: 1,
          scheduledCampaigns: 1,
          voiceTextInteractions: 1,
        },
        createdAt: new Date().toISOString(),
      },
    ],
    paidAdProposals: [],
  };
}

function getDefaultJulianoData(): JulianoDepartmentData {
  return {
    products: [],
    sales: [],
    leads: [],
  };
}

// A Carla não tem mesa técnica pra encaminhar quando o cliente quer comprar um
// produto já pronto (o Juliano trabalha com catálogo/venda direta, não com o
// pipeline de atendimento) — isso só registra um aviso acionável pro Juliano
// continuar o contato, nunca abre uma venda sozinha (preço/pagamento exigem
// conferência humana).
function createProductSaleLead(
  store: PersistentStore,
  input: {
    clientName: string;
    clientPhone?: string;
    interestDescription: string;
    sourceAttendanceId?: string;
    sourceAttendanceNumber?: string;
  }
): ProductSaleLead {
  const julianoData = getJulianoData(store);
  if (!Array.isArray(julianoData.leads)) julianoData.leads = [];
  const lead: ProductSaleLead = {
    id: `lead-${Date.now()}`,
    clientName: input.clientName,
    clientPhone: input.clientPhone,
    interestDescription: input.interestDescription,
    sourceAttendanceId: input.sourceAttendanceId,
    sourceAttendanceNumber: input.sourceAttendanceNumber,
    status: 'pendente',
    createdAt: new Date().toISOString(),
  };
  julianoData.leads.unshift(lead);
  return lead;
}

// Garante store.julianoData presente, mesmo padrão defensivo já usado para
// store.juliaData (getDefaultJuliaData) — nunca sobrescreve dados existentes.
// Também migra produtos salvos antes da galeria de fotos existir (campo
// singular "photoUrl") para o formato atual (array "photoUrls"), sem perder
// a foto já cadastrada.
function getJulianoData(store: PersistentStore): JulianoDepartmentData {
  if (!store.julianoData) {
    store.julianoData = getDefaultJulianoData();
  }
  for (const product of store.julianoData.products) {
    if (!Array.isArray(product.photoUrls)) {
      const legacyPhotoUrl = (product as unknown as { photoUrl?: string }).photoUrl;
      product.photoUrls = legacyPhotoUrl ? [legacyPhotoUrl] : [];
    }
  }
  return store.julianoData;
}

function nextProductSaleNumber(store: PersistentStore): string {
  const count = (store.julianoData?.sales.length || 0) + 1;
  return `VP-2026-${String(count).padStart(4, '0')}`;
}

function getDefaultHenriqueData(): HenriqueDepartmentData {
  return {
    productionOrders: [],
    stockEntries: [],
  };
}

// Garante store.henriqueData presente, mesmo padrão defensivo já usado para
// store.julianoData — nunca sobrescreve dados existentes.
function getHenriqueData(store: PersistentStore): HenriqueDepartmentData {
  if (!store.henriqueData) {
    store.henriqueData = getDefaultHenriqueData();
  }
  return store.henriqueData;
}

function nextProductionOrderNumber(store: PersistentStore): string {
  const count = (store.henriqueData?.productionOrders.length || 0) + 1;
  return `OP-2026-${String(count).padStart(4, '0')}`;
}

// Dá baixa da ordem de produção e entrada no estoque — extraído de
// POST /api/henrique/production-orders/:id/complete pra ser reaproveitado pelo
// fechamento automático (ver POST /api/orders/:id/itemized-budget), que fecha
// a ordem sozinha assim que a Mila homologa o custo de uma produção interna,
// sem precisar do clique manual "Concluir" na mesa do Henrique.
function completeProductionOrder(
  store: PersistentStore,
  order: ProductionOrder,
  params: { actualQuantityProduced: number; completedBy: string; notes?: string }
): { ok: true; stockEntry: StockEntryRecord } | { ok: false; error: string } {
  if (order.status === 'Concluída' || order.status === 'Cancelada') {
    return { ok: false, error: `Ordem já está em "${order.status}" — nada a concluir.` };
  }
  if (!params.actualQuantityProduced || params.actualQuantityProduced <= 0) {
    return { ok: false, error: 'Informe a quantidade efetivamente fabricada (maior que zero).' };
  }
  if (!params.completedBy?.trim()) {
    return { ok: false, error: 'Informe quem confirma que o produto está pronto.' };
  }
  const julianoData = getJulianoData(store);
  const henriqueData = getHenriqueData(store);
  const product = julianoData.products.find((p) => p.id === order.productId);
  if (!product) {
    return { ok: false, error: 'Produto do catálogo não encontrado mais — não é possível dar entrada no estoque.' };
  }

  const now = new Date().toISOString();
  order.status = 'Concluída';
  order.completedAt = now;
  order.actualQuantityProduced = params.actualQuantityProduced;
  order.completedBy = params.completedBy.trim();
  order.notes = params.notes?.trim() || order.notes;

  product.stockQuantity += params.actualQuantityProduced;
  product.updatedAt = now;

  const stockEntry: StockEntryRecord = {
    id: `se-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: product.id,
    productName: product.name,
    quantity: params.actualQuantityProduced,
    productionOrderId: order.id,
    enteredAt: now,
    enteredBy: params.completedBy.trim(),
  };
  henriqueData.stockEntries.unshift(stockEntry);

  return { ok: true, stockEntry };
}

// Henrique — verifica se um produto pronto caiu no (ou abaixo do) estoque
// mínimo cadastrado e, se sim, gera uma ordem de produção de reposição —
// mas nunca duplica: se já existe uma ordem Pendente ou Em Fabricação para
// o mesmo produto, não cria outra (a já aberta cobre a necessidade atual).
// Nunca inventa medida/modelo — copia só o que já está cadastrado no produto.
function checkAndCreateReplenishmentOrder(store: PersistentStore, product: ReadyMadeProduct, reasonPrefix: string): void {
  if (product.minStockQuantity == null || product.stockQuantity > product.minStockQuantity) return;

  const henriqueData = getHenriqueData(store);
  const alreadyOpen = henriqueData.productionOrders.some(
    (o) => o.productId === product.id && (o.status === 'Pendente' || o.status === 'Em Fabricação')
  );
  if (alreadyOpen) return;

  const targetLevel = product.targetStockQuantity ?? product.minStockQuantity;
  const quantityToProduce = Math.max(1, targetLevel - product.stockQuantity);
  const now = new Date().toISOString();

  const order: ProductionOrder = {
    id: `po-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderNumber: nextProductionOrderNumber(store),
    productId: product.id,
    productName: product.name,
    productCode: product.code,
    quantityToProduce,
    officialMeasurements:
      product.widthCm || product.heightCm || product.depthCm
        ? { widthCm: product.widthCm, heightCm: product.heightCm, depthCm: product.depthCm }
        : undefined,
    model: product.model,
    reason: `${reasonPrefix} — estoque atual ${product.stockQuantity}, mínimo cadastrado ${product.minStockQuantity}.`,
    priority: 'Normal',
    status: 'Pendente',
    createdAt: now,
    createdBy: 'Sistema (reposição automática)',
  };
  henriqueData.productionOrders.unshift(order);
  handleNewProductionOrderMaterialCheck(store, order);
}

// Checa se o produto pronto tem um manual de execução já APROVADO (status
// 'aprovado' é uma aprovação humana real, não um rascunho da IA) com lista de
// peças — e, se tiver, se o estoque físico disponível (físico - reservado) de
// cada item cobre a necessidade desta ordem. Sem manual aprovado, não há como
// calcular nada: retorna hasApprovedBOM=false, nunca inventa uma lista.
function checkProductionOrderMaterialAvailability(
  store: PersistentStore,
  order: ProductionOrder,
  product: ReadyMadeProduct
): {
  hasApprovedBOM: boolean;
  sufficient: boolean;
  shortfalls: Array<{
    manualItemId: string;
    category: string;
    materialName: string;
    neededQuantity: number;
    availableQuantity: number;
    materialCatalogItemId?: string;
  }>;
} {
  const approvedManual = (product.manuals || [])
    .filter((m) => m.status === 'aprovado')
    .sort((a, b) => b.version - a.version)[0];
  if (!approvedManual) {
    return { hasApprovedBOM: false, sufficient: false, shortfalls: [] };
  }

  const shortfalls: Array<{
    manualItemId: string;
    category: string;
    materialName: string;
    neededQuantity: number;
    availableQuantity: number;
    materialCatalogItemId?: string;
  }> = [];
  for (const item of approvedManual.partsList) {
    const neededQuantity = item.requiredQuantity * order.quantityToProduce;
    const catalogItem = item.materialCatalogItemId
      ? store.materials.find((m) => m.id === item.materialCatalogItemId)
      : undefined;
    const availableQuantity = catalogItem ? (catalogItem.physicalStock || 0) - (catalogItem.reservedStock || 0) : 0;
    if (!catalogItem || availableQuantity < neededQuantity) {
      shortfalls.push({
        manualItemId: item.id,
        category: item.category || 'Matéria-prima',
        materialName: catalogItem?.name || item.name,
        neededQuantity,
        availableQuantity,
        materialCatalogItemId: item.materialCatalogItemId,
      });
    }
  }
  return { hasApprovedBOM: true, sufficient: shortfalls.length === 0, shortfalls };
}

// Cria um atendimento interno só pra tramitar a compra do material faltante
// identificado acima — mesmo padrão já usado por /send-to-lucas (isInternalProduction,
// linkedProductionOrderId), mas indo direto pra Ana (não precisa de ficha técnica do
// Lucas, o material já está definido pelo manual aprovado). Reaproveita o mesmo
// PurchaseRequestPackage/rota de cotação/aprovação já usados por Reforma e Fabricação —
// nenhuma tela nova precisa existir na Ana ou na Mila.
function createPurchaseRequestForStockShortfall(
  store: PersistentStore,
  order: ProductionOrder,
  product: ReadyMadeProduct,
  shortfalls: Array<{
    manualItemId: string;
    category: string;
    materialName: string;
    neededQuantity: number;
    availableQuantity: number;
    materialCatalogItemId?: string;
  }>
): { attendance: AttendanceRecord; purchaseRequest: PurchaseRequestPackage } {
  const now = new Date().toISOString();
  const attendance: AttendanceRecord = {
    id: `att-stock-${Date.now()}`,
    ownerId: 'system',
    attendanceNumber: `EST-${order.orderNumber}`,
    status: 'Rascunho',
    currentStep: 1,
    clientName: `Produção Interna — Reposição de Estoque (${order.orderNumber})`,
    clientPhone: 'não aplicável (produção interna)',
    furnitureType: product.name,
    piecesCount: `${order.quantityToProduce} unidade(s)`,
    approxMeasurements: 'não aplicável (compra de matéria-prima para estoque)',
    usageTime: '',
    reportedDefects: '',
    desiredService: 'Compra de matéria-prima para produção de reposição de estoque',
    previousReforms: '',
    fabricAndComfortPreference: 'não informado',
    notes: `Necessidade de compra gerada automaticamente pela ordem de produção ${order.orderNumber} (reposição de "${product.name}") — material insuficiente no estoque atual, conforme manual de execução aprovado.`,
    createdAt: now,
    updatedAt: now,
    orderType: 'Fabricação',
    isInternalProduction: true,
    linkedProductionOrderId: order.id,
    currentDesk: 'ana_compras',
    deskStatus: 'transferido',
    photos: [],
    leftRightReference: 'Olhando o móvel de frente',
    defectFindings: [],
    analysisLimitations: [],
    requestedAdditionalPhotos: [],
    aiPreliminarySummary: '',
    reviewCompleted: false,
    reviewerName: 'Henrique (Produção e Controle de Estoque)',
    reviewerGeneralNotes: '',
    internalInspectionCompleted: false,
    reuseItems: [],
    foamInspection: {
      inspectedByWorkshop: false,
      permanentDeformation: 'Não avaliado',
      compressionReturn: 'Não avaliado',
      crumbling: 'Não avaliado',
      odor: 'Não avaliado',
      moisture: 'Não avaliado',
      workshopNotes: '',
    },
    materialConsumptionAndReworkAnalysis: '',
    proposals: [],
    selectedProposalTier: 'RECOMENDADA',
    budget: {
      items: [],
      cuttingPlanConfirmed: false,
      sellingPriceCents: null,
      paymentConditions: 'não informado',
      confirmedByResponsible: false,
    },
    opinion: {
      isPreliminary: true,
      structureStateSummary: 'não informado',
      damageExtentSummary: 'não informado',
      possibleRecoverySummary: 'não informado',
      reusableMaterialsSummary: 'não informado',
      complexityLevel: 'A confirmar na oficina',
      expectedResultSummary: 'não informado',
      conclusion: 'Dados insuficientes para concluir',
      reasons: `Compra de reposição de estoque — ordem ${order.orderNumber}, não é avaliação de reforma.`,
      pendingFactors: '',
      whatCouldChangeConclusion: '',
      clientPlainLanguageSummary: '',
      recommendedNextStep: '',
    },
    hiddenDamages: [],
    auditHistory: [
      {
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Henrique (Produção e Controle de Estoque)',
        stage: 'Produção para Estoque',
        action: 'Pedido de compra enviado para Ana (Compras & Suprimentos)',
        details: `Material insuficiente pra ordem ${order.orderNumber}: ${shortfalls.map((s) => s.materialName).join(', ')}.`,
      },
    ],
    staleness: {
      defectsAnalysisNeedsReview: false,
      responsibleReviewNeedsUpdate: false,
      reuseNeedsReview: false,
      proposalNeedsReview: false,
      opinionNeedsReview: false,
    },
    complaints: [],
    materialsLists: [],
    purchaseRequests: [],
    handoffHistory: [],
  };

  const purchaseRequest: PurchaseRequestPackage = {
    id: `pr-${Date.now()}`,
    createdAt: now,
    createdBy: 'Henrique (Produção e Controle de Estoque)',
    attendanceId: attendance.id,
    attendanceNumber: attendance.attendanceNumber,
    clientName: attendance.clientName,
    furnitureType: attendance.furnitureType,
    proposalTier: 'RECOMENDADA',
    materialsListId: `stock-${order.id}`,
    materialsListRevision: 1,
    items: shortfalls.map((s) => ({
      component: s.category,
      materialName: s.materialCatalogItemId ? s.materialName : `${s.materialName} (sem correspondência no catálogo)`,
      unit: 'un',
      purchaseQuantity: Math.max(0, s.neededQuantity - Math.max(0, s.availableQuantity)),
      quantityStatus: 'Confirmada',
    })),
    technicalSummarySnapshot: {
      conclusion: 'Dados insuficientes para concluir',
      structureStateSummary: 'não informado',
      damageExtentSummary: 'não informado',
      reasons: `Reposição de estoque — ordem ${order.orderNumber} (${product.name}, ${order.quantityToProduce} unidade(s)).`,
    },
    visualReferencePhotoIds: [],
    visualBoardPending: true,
    pendingQuantities: shortfalls
      .filter((s) => !s.materialCatalogItemId)
      .map((s) => `${s.materialName}: sem correspondência no catálogo de matéria-prima — cadastrar antes de cotar.`),
    sourcingNotes: `Compra de material faltante para a ordem de produção ${order.orderNumber} (${product.name}, ${order.quantityToProduce} unidade(s)).`,
    status: 'aguardando_cotacao',
  };

  attendance.purchaseRequests = [purchaseRequest];
  store.attendances.push(attendance);

  createOrderHandoff(store, attendance, {
    fromDesk: 'henrique_producao',
    toDesk: 'ana_compras',
    reason: `Falta de material pra ordem de produção ${order.orderNumber} (${product.name}).`,
    completedSummary: `Henrique identificou ${shortfalls.length} item(ns) de matéria-prima insuficiente(s) pra esta ordem, conforme manual de execução aprovado.`,
    pendingItems: shortfalls.map(
      (s) => `${s.materialName}: precisa ${s.neededQuantity}, disponível ${Math.max(0, s.availableQuantity)}`
    ),
    nextActionExpected: 'Cotar os itens faltantes e devolver à Mila para aprovação da compra.',
  });

  return { attendance, purchaseRequest };
}

// Henrique nunca compra matéria-prima por conta própria (regra de segurança
// definida com o usuário) — mas toda ordem de produção nova, automática ou
// manual, precisa de algum jeito de a Mila saber que vai ter que providenciar
// material. Como o produto pronto não tem uma lista de materiais vinculada,
// isso não pode ser uma lista estruturada — é só um aviso honesto na própria
// conversa da Mila, pelo mesmo mecanismo de retransmissão já usado entre
// todas as mesas (sender: 'agent_relay').
function notifyMilaOfProductionOrder(store: PersistentStore, order: ProductionOrder): void {
  if (!store.agentChats) store.agentChats = {};
  if (!store.agentChats['mila_financeiro']) store.agentChats['mila_financeiro'] = [];
  const dims = order.officialMeasurements
    ? [order.officialMeasurements.widthCm, order.officialMeasurements.heightCm, order.officialMeasurements.depthCm]
        .filter((v): v is number => typeof v === 'number')
        .join(' × ')
    : '';
  const text =
    `Nova ordem de produção ${order.orderNumber}: fabricar ${order.quantityToProduce} unidade(s) de ` +
    `"${order.productName}"${order.productCode ? ` [${order.productCode}]` : ''}${dims ? ` (${dims} cm)` : ''}. ` +
    `Motivo: ${order.reason} ` +
    `Por favor, providencie a matéria-prima necessária para esta produção — eu não tenho a lista de materiais ` +
    `deste produto, então não sei dizer exatamente o que precisa comprar.`;
  store.agentChats['mila_financeiro'].push({
    id: `cmsg-henrique-po-${order.id}`,
    deskId: 'mila_financeiro',
    sender: 'agent_relay',
    agentName: 'Henrique',
    fromAgentDeskId: 'henrique_producao',
    text,
    modality: 'texto',
    timestamp: new Date().toISOString(),
  });
}

// Ponto único chamado toda vez que uma ordem de produção nasce (automática ou
// manual) — decide o que fazer com base na disponibilidade REAL de material:
// sem manual aprovado, mantém o único caminho honesto possível (aviso em texto
// pra Mila, como já era); com manual aprovado e material suficiente, não faz
// nada além de marcar o status (ordem segue pra produção sem passar por
// cotação, como pedido); com material insuficiente, abre o pedido de compra
// estruturado pra Ana automaticamente.
function handleNewProductionOrderMaterialCheck(store: PersistentStore, order: ProductionOrder): void {
  const julianoData = getJulianoData(store);
  const product = julianoData.products.find((p) => p.id === order.productId);
  if (!product) return;

  const availability = checkProductionOrderMaterialAvailability(store, order, product);
  order.materialAvailabilityCheckedAt = new Date().toISOString();

  if (!availability.hasApprovedBOM) {
    order.materialAvailabilityStatus = 'sem_bom_cadastrado';
    notifyMilaOfProductionOrder(store, order);
    return;
  }

  if (availability.sufficient) {
    order.materialAvailabilityStatus = 'suficiente';
    return;
  }

  order.materialAvailabilityStatus = 'aguardando_compra';
  const { attendance } = createPurchaseRequestForStockShortfall(store, order, product, availability.shortfalls);
  order.linkedPurchaseAttendanceId = attendance.id;
}

// Decodifica uma data URL (data:<mime>;base64,<...>) e salva como arquivo de
// foto do Juliano, devolvendo a URL pública — ou null se o formato for
// inválido. Reaproveitado pela criação de produto e pela galeria de fotos.
function saveJulianoProductPhoto(dataUrl: string, fallbackMimeType?: string): string | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) return null;
  const detectedMime = match[1] || fallbackMimeType || 'image/jpeg';
  const ext = detectedMime.includes('png') ? '.png' : detectedMime.includes('webp') ? '.webp' : '.jpg';
  const safeFileName = `juliano_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`;
  savePhotoFile(safeFileName, Buffer.from(match[2], 'base64'), detectedMime);
  return `/api/photos/${safeFileName}`;
}

function reconcileJuliaPhotosFromDisk(juliaData: JuliaDepartmentData): boolean {
  let changed = false;
  try {
    if (fs.existsSync(PHOTOS_DIR)) {
      const files = fs
        .readdirSync(PHOTOS_DIR)
        .filter((f) => f.startsWith('julia_') && /\.(jpg|jpeg|png|webp)$/i.test(f))
        .sort();

      for (const fileName of files) {
        const expectedUrl = `/api/photos/${fileName}`;
        const alreadyExists = juliaData.photos.some(
          (p) => p.imageUrl === expectedUrl || fileName.includes(p.id)
        );
        if (!alreadyExists) {
          const rawId = fileName
            .replace(/^julia_/, '')
            .replace(/\.(jpg|jpeg|png|webp)$/i, '');
          const stat = fs.statSync(path.join(PHOTOS_DIR, fileName));
          const ext = path.extname(fileName).toLowerCase();
          const mimeType =
            ext === '.png'
              ? 'image/png'
              : ext === '.webp'
              ? 'image/webp'
              : 'image/jpeg';
          const recoveredPhoto: JuliaMarketingPhoto = {
            id: rawId || `jphoto-${Date.now()}`,
            title: `Fotografia Castros Interiores #${juliaData.photos.length + 1}`,
            caption: 'Fotografia preservada na biblioteca da Castros Interiores.',
            tag: 'Estofado Pronto',
            imageUrl: expectedUrl,
            thumbnailDataUrl: '',
            mimeType,
            sourceDevice: 'Biblioteca Castros Interiores',
            createdAt: stat.mtime.toISOString(),
          };
          juliaData.photos.push(recoveredPhoto);
          changed = true;
        }
      }
    }

    // Ensure active project has selected photos & carousel slide photos linked if photos exist
    const activeProj =
      juliaData.projects.find((p) => p.id === juliaData.activeProjectId) ||
      juliaData.projects[0];
    if (activeProj && juliaData.photos.length > 0) {
      if (activeProj.selectedPhotoIds.length === 0) {
        activeProj.selectedPhotoIds = juliaData.photos.map((p) => p.id);
        changed = true;
      }
      if (!activeProj.posterConfig.photoId) {
        activeProj.posterConfig.photoId = juliaData.photos[0].id;
        changed = true;
      }
      activeProj.carouselSlides = activeProj.carouselSlides.map((slide, idx) => {
        if (!slide.photoId && juliaData.photos.length > 0) {
          changed = true;
          return {
            ...slide,
            photoId: juliaData.photos[idx % juliaData.photos.length].id,
            theme: slide.theme || 'noite_ouro',
          };
        }
        return {
          ...slide,
          theme: slide.theme || 'noite_ouro',
        };
      });
    }

    // CORREÇÃO 1 (FINAL): Eliminar qualquer duplicação do número de WhatsApp nos projetos salvos
    for (const proj of juliaData.projects) {
      const cleanPhone = (proj.whatsappDirectNumber || '(91) 98556-9841')
        .replace(/^whatsapp\s*:\s*/i, '')
        .trim();
      if (proj.whatsappDirectNumber !== cleanPhone) {
        proj.whatsappDirectNumber = cleanPhone;
        changed = true;
      }
      // Se o CTA contém o telefone embutido (ex: "Falar no WhatsApp (91) 98556-9841"), limpamos para evitar duplicação
      const strippedCta = stripPhoneFromCtaServer(proj.ctaButtonText, cleanPhone);
      const nextCta = strippedCta || 'Solicite Atendimento Exclusivo';
      if (proj.ctaButtonText !== nextCta && /\d{4}/.test(proj.ctaButtonText || '')) {
        proj.ctaButtonText = nextCta;
        changed = true;
      }
      if (!proj.adFeedAdaptedByAi) {
        const expectedFeed = buildServerFaithfulFeedText(
          proj.headline,
          proj.copyText,
          proj.ctaButtonText,
          cleanPhone,
          proj.hashtags
        );
        if (proj.adFeedText !== expectedFeed) {
          proj.adFeedText = expectedFeed;
          changed = true;
        }
      } else if (proj.adFeedText) {
        const dedupedFeed = proj.adFeedText.replace(
          /Falar no WhatsApp\s*\(?\d{2}\)?\s*\d{4,5}-?\d{4}\s*:\s*\(?\d{2}\)?\s*\d{4,5}-?\d{4}/gi,
          `WhatsApp: ${cleanPhone}`
        );
        if (dedupedFeed !== proj.adFeedText) {
          proj.adFeedText = dedupedFeed;
          changed = true;
        }
      }
      if (!proj.adStoriesAdaptedByAi) {
        const expectedStories = buildServerFaithfulStoriesText(
          proj.headline,
          proj.copyText,
          proj.ctaButtonText,
          cleanPhone
        );
        if (proj.adStoriesText !== expectedStories) {
          proj.adStoriesText = expectedStories;
          changed = true;
        }
      } else if (proj.adStoriesText) {
        const dedupedStories = proj.adStoriesText.replace(
          /Falar no WhatsApp\s*\(?\d{2}\)?\s*\d{4,5}-?\d{4}\s*:\s*\(?\d{2}\)?\s*\d{4,5}-?\d{4}/gi,
          `WhatsApp: ${cleanPhone}`
        );
        if (dedupedStories !== proj.adStoriesText) {
          proj.adStoriesText = dedupedStories;
          changed = true;
        }
      }

      if (!proj.targetChannel) {
        proj.targetChannel = 'Todas as redes sociais';
        changed = true;
      }
      if (!proj.socialMediaVersions || !proj.socialMediaVersions.whatsappMessage) {
        proj.socialMediaVersions = generateSocialMediaVersionsServer(
          proj.headline,
          proj.copyText,
          proj.ctaButtonText,
          cleanPhone,
          proj.hashtags
        );
        changed = true;
      } else {
        // Garantir que a versão WhatsApp nunca contenha hashtags
        const noHashMsg = stripHashtagsServer(proj.socialMediaVersions.whatsappMessage);
        const noHashStatus = stripHashtagsServer(proj.socialMediaVersions.whatsappStatus);
        if (
          noHashMsg !== proj.socialMediaVersions.whatsappMessage ||
          noHashStatus !== proj.socialMediaVersions.whatsappStatus
        ) {
          proj.socialMediaVersions.whatsappMessage = noHashMsg;
          proj.socialMediaVersions.whatsappStatus = noHashStatus;
          changed = true;
        }
      }
    }
  } catch (err) {
    console.error('Aviso ao reconciliar fotos da Júlia no disco:', err);
  }
  return changed;
}

// Causa raiz encontrada nesta auditoria: data/store.json e data/julia_store.json
// estavam versionados no git (commitados pela última vez em 05/11), então todo
// `gcloud run deploy --source .` grava essa cópia ANTIGA no disco do contêiner
// novo. Isso faz `restoreStoreFromFirestoreIfNeeded()` (que só restaura "se o
// disco local estiver vazio") nunca rodar de verdade — o disco NUNCA está
// vazio, só desatualizado. Toda instância nova (redeploy ou autoscaling)
// reconcilia fotos reais (gravadas num volume/pasta compartilhada) contra essa
// base antiga de poucas fotos, e reconcileJuliaPhotosFromDisk() cria uma
// entrada NOVA pra cada arquivo que a base antiga desconhece — daí a mesma
// foto aparecer várias vezes ("#16" repetido 3x), sempre que uma nova
// instância sobe. A correção definitiva é não versionar mais esses arquivos
// (ver .gitignore) para o restore do Firestore voltar a funcionar; esta
// função aqui é a correção para o dano JÁ CAUSADO em produção: une entradas
// que apontam para o mesmo arquivo físico (imageUrl), mantém a mais antiga
// (preserva a numeração/uso já feito em campanhas) e atualiza toda referência
// a um id removido para o id mantido, em vez de deixar a referência quebrada.
function dedupeJuliaPhotosByImageUrl(store: PersistentStore): boolean {
  const juliaData = store.juliaData;
  if (!juliaData || juliaData.photos.length === 0) return false;

  const canonicalByImageUrl = new Map<string, JuliaMarketingPhoto>();
  const idRemap = new Map<string, string>();
  const orderedSurvivors: JuliaMarketingPhoto[] = [];

  const sortedByAge = [...juliaData.photos].sort((a, b) =>
    (a.createdAt || '').localeCompare(b.createdAt || '')
  );
  for (const photo of sortedByAge) {
    const existing = canonicalByImageUrl.get(photo.imageUrl);
    if (existing) {
      idRemap.set(photo.id, existing.id);
    } else {
      canonicalByImageUrl.set(photo.imageUrl, photo);
    }
  }
  if (idRemap.size === 0) return false;

  const keptIdSet = new Set(Array.from(canonicalByImageUrl.values()).map((p) => p.id));
  for (const photo of juliaData.photos) {
    if (keptIdSet.has(photo.id)) orderedSurvivors.push(photo);
  }
  juliaData.photos = orderedSurvivors;

  const remapOne = (id: string | undefined): string | undefined =>
    id && idRemap.has(id) ? idRemap.get(id) : id;
  const remapMany = (ids: string[] | undefined): string[] | undefined =>
    ids ? Array.from(new Set(ids.map((id) => remapOne(id) as string))) : ids;

  for (const project of juliaData.projects || []) {
    project.selectedPhotoIds = remapMany(project.selectedPhotoIds) || [];
    if (project.posterConfig) project.posterConfig.photoId = remapOne(project.posterConfig.photoId);
    project.carouselSlides = (project.carouselSlides || []).map((slide) => ({
      ...slide,
      photoId: remapOne(slide.photoId),
    }));
    project.catalogEntries = (project.catalogEntries || []).map((entry) => ({
      ...entry,
      photoId: remapOne(entry.photoId),
      photoIds: remapMany(entry.photoIds),
    }));
  }
  for (const campaign of juliaData.campaigns || []) {
    campaign.photoId = remapOne(campaign.photoId);
  }
  // ReadyMadeProduct.juliaPhotoId vive em julianoData, fora de juliaData —
  // mesmo risco de referência quebrada, mesma correção.
  for (const product of store.julianoData?.products || []) {
    if (product.juliaPhotoId) product.juliaPhotoId = remapOne(product.juliaPhotoId);
  }

  console.log(
    `[Júlia Fotos] Removidas ${idRemap.size} entrada(s) duplicada(s) apontando pro mesmo arquivo (mesma imageUrl); referências em projetos/campanhas/catálogo/produtos atualizadas pro id mantido.`
  );
  return true;
}

// Guarda, por objeto `store` devolvido por loadStore(), uma cópia serializada
// de como ele estava no momento da leitura — saveStore() compara contra isto
// para saber EXATAMENTE quais chaves de topo a chamada em questão mudou, e
// só sincroniza essas chaves com o Firestore (ver persistStoreKeysTransac
// tionally). Um `store` nunca antes visto aqui (ex.: construído à mão, ou
// a chamada interna de loadStore() a si mesma durante reconciliação) trata
// TODAS as chaves como alteradas — comportamento seguro por omissão.
const pristineStoreSnapshots = new WeakMap<PersistentStore, string>();

// `attendances` e `agentChats` não são tratados como "mais uma chave de
// topo" — mesmo entre chamadas que mudam a MESMA chave (ex.: duas rotas
// diferentes editando atendimentos distintos, ou o webhook do WhatsApp
// escrevendo uma mensagem enquanto um humano edita OUTRO atendimento), uma
// substituição da chave inteira faria uma das duas gravações vencer por
// completo, perdendo a mutação da outra que não tinha chegado a ela ainda.
// Por isso o diff é calculado por ITEM (por id do atendimento; por id da
// mensagem dentro de cada mesa) — e, dentro de cada atendimento, por CAMPO
// de primeiro nível (ver AttendanceFieldUpdate abaixo): duas chamadas
// editando o MESMO atendimento em campos DIFERENTES (ex.: uma muda
// `reportedDefects`, outra muda `clientName`) agora também sobrevivem as
// duas — só colide de verdade se as duas mudarem exatamente o mesmo campo.
//
// LIMITE DECLARADO (não é resolvido pela migração para coleções por si só
// — ver migrations/README.md): o merge por campo para no PRIMEIRO nível do
// atendimento. Um objeto aninhado (`budget`, `opinion`, `foamInspection`,
// etc.) que mudou é tratado como um bloco só — duas edições concorrentes
// tocando campos DIFERENTES dentro do MESMO objeto aninhado (ex.: uma muda
// `budget.sellingPriceCents`, outra muda `budget.paymentConditions`, no
// mesmo atendimento, ao mesmo tempo) ainda colidem, porque `budget` conta
// como "um campo" nesta camada. Ir mais fundo exigiria merge recursivo
// (inclusive soldando arrays como `budget.items`/`proposals` pelo próprio
// id, recursivamente) — fora do escopo desta correção. Isso é verdade
// independente de o armazenamento ser um documento único ou coleções por
// entidade: só um merge de verdade (campo a campo, dentro de uma
// transação) fecha esse tipo de corrida — migrar para coleções sozinho
// reduz o "raio de alcance" de um `.set()` cego, mas não adiciona
// granularidade de campo a uma escrita que continue substituindo o
// registro inteiro.
interface AttendanceFieldUpdate {
  id: string;
  isNew: boolean;
  fields: Record<string, unknown>; // campos alterados (objeto completo se isNew)
}

interface StoreDiff {
  changedTopLevelKeys: string[]; // todas as outras chaves (settings, juliaData, materials, clients, backgroundTasks, whatsappWebhookLog, officeData) — substituição inteira, ver limitação abaixo
  attendanceUpdates: AttendanceFieldUpdate[];
  attendanceDeletes: string[];
  agentChatNewMessages: Record<string, AgentChatMessage[]>;
}

function computeStoreDiff(store: PersistentStore): StoreDiff {
  const pristineJson = pristineStoreSnapshots.get(store);
  const allKeys = Object.keys(store).filter((k) => k !== 'attendances' && k !== 'agentChats');
  let pristine: Record<string, unknown> | undefined;
  if (pristineJson) {
    try {
      pristine = JSON.parse(pristineJson) as Record<string, unknown>;
    } catch {
      pristine = undefined;
    }
  }
  const hasPristine = pristine !== undefined;

  const changedTopLevelKeys = hasPristine
    ? allKeys.filter((key) => JSON.stringify((store as unknown as Record<string, unknown>)[key]) !== JSON.stringify((pristine as Record<string, unknown>)[key]))
    : allKeys; // sem snapshot registrado — grava tudo, por segurança

  const attendanceUpdates: AttendanceFieldUpdate[] = [];
  const attendanceDeletes: string[] = [];
  const currentAttendances = Array.isArray(store.attendances) ? store.attendances : [];
  if (!hasPristine) {
    for (const a of currentAttendances) {
      attendanceUpdates.push({ id: a.id, isNew: true, fields: a as unknown as Record<string, unknown> });
    }
  } else {
    const pristineAttendances = Array.isArray((pristine as Record<string, unknown>).attendances)
      ? ((pristine as Record<string, unknown>).attendances as AttendanceRecord[])
      : [];
    const pristineById = new Map(pristineAttendances.map((a) => [a.id, a as unknown as Record<string, unknown>]));
    const currentIds = new Set<string>();
    for (const a of currentAttendances) {
      currentIds.add(a.id);
      const before = pristineById.get(a.id);
      const current = a as unknown as Record<string, unknown>;
      if (!before) {
        attendanceUpdates.push({ id: a.id, isNew: true, fields: current });
        continue;
      }
      const changedFields: Record<string, unknown> = {};
      let anyChange = false;
      for (const key of new Set([...Object.keys(current), ...Object.keys(before)])) {
        if (JSON.stringify(current[key]) !== JSON.stringify(before[key])) {
          changedFields[key] = current[key];
          anyChange = true;
        }
      }
      if (anyChange) attendanceUpdates.push({ id: a.id, isNew: false, fields: changedFields });
    }
    for (const before of pristineAttendances) {
      if (!currentIds.has(before.id)) attendanceDeletes.push(before.id);
    }
  }

  // Mensagens nunca são editadas, só acrescentadas — comparar por id já
  // detecta corretamente tudo que é novo desde o snapshot "pristine".
  const agentChatNewMessages: Record<string, AgentChatMessage[]> = {};
  const currentChats = store.agentChats || {};
  const pristineChats = (hasPristine ? (pristine as Record<string, unknown>).agentChats : undefined) as
    | Record<string, AgentChatMessage[]>
    | undefined;
  for (const [deskId, messages] of Object.entries(currentChats)) {
    const pristineIds = new Set(((pristineChats || {})[deskId] || []).map((m) => m.id));
    const newOnes = (messages || []).filter((m) => !pristineIds.has(m.id));
    if (newOnes.length > 0) agentChatNewMessages[deskId] = newOnes;
  }

  return { changedTopLevelKeys, attendanceUpdates, attendanceDeletes, agentChatNewMessages };
}

function loadStore(): PersistentStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as PersistentStore;
      if (parsed && Array.isArray(parsed.attendances) && Array.isArray(parsed.materials)) {
        let storeModified = false;

        // Reconciliar Dados da Júlia
        if (!parsed.juliaData) {
          if (fs.existsSync(JULIA_STORE_PATH)) {
            try {
              parsed.juliaData = JSON.parse(
                fs.readFileSync(JULIA_STORE_PATH, 'utf-8')
              ) as JuliaDepartmentData;
            } catch {
              parsed.juliaData = getDefaultJuliaData();
            }
          } else {
            parsed.juliaData = getDefaultJuliaData();
          }
          reconcileJuliaPhotosFromDisk(parsed.juliaData);
          storeModified = true;
        } else {
          const reconciled = reconcileJuliaPhotosFromDisk(parsed.juliaData);
          if (reconciled) storeModified = true;
        }
        // Limpa duplicatas já existentes (ver causa raiz no comentário da função)
        // — roda sempre, não só quando reconcileJuliaPhotosFromDisk mexeu em algo,
        // porque o dano já estava feito antes desta correção existir.
        if (dedupeJuliaPhotosByImageUrl(parsed)) {
          storeModified = true;
        }

        // Reconciliar Escritório de Agentes Compartilhado
        if (!parsed.officeData) {
          parsed.officeData = createDefaultOfficeData();
          storeModified = true;
        }
        if (!Array.isArray(parsed.officeData.fixedExpenses)) {
          parsed.officeData.fixedExpenses = [];
          storeModified = true;
        }
        if (parsed.officeData.initialBalance === undefined) {
          parsed.officeData.initialBalance = null;
          storeModified = true;
        }
        if (!Array.isArray(parsed.officeData.cashTransfers)) {
          parsed.officeData.cashTransfers = [];
          storeModified = true;
        }
        if (!Array.isArray(parsed.officeData.cashAccounts) || parsed.officeData.cashAccounts.length === 0) {
          const now = new Date().toISOString();
          parsed.officeData.cashAccounts = [
            {
              id: 'acc-caixa',
              name: 'Caixa',
              type: 'caixa',
              active: true,
              createdAt: now,
              updatedAt: now,
            },
          ];
          storeModified = true;
        }
        // Remove lançamentos de demonstração (nunca reais) deixados por uma versão
        // anterior do seed padrão, antes de o financeiro da fábrica passar a exibi-los de fato.
        if (Array.isArray(parsed.officeData.generalTransactions)) {
          const beforeCount = parsed.officeData.generalTransactions.length;
          parsed.officeData.generalTransactions = parsed.officeData.generalTransactions.filter(
            (t) => t.id !== 'gt-01' && t.id !== 'gt-02'
          );
          if (parsed.officeData.generalTransactions.length !== beforeCount) {
            storeModified = true;
          }
        } else {
          parsed.officeData.generalTransactions = [];
          storeModified = true;
        }

        // Reconciliar fila de tarefas em segundo plano (BackgroundTask)
        if (!Array.isArray(parsed.backgroundTasks)) {
          parsed.backgroundTasks = [];
          storeModified = true;
        }

        // Reconciliar configurações novas (integrações oficiais, voz por agente,
        // pausa de automação) sem sobrescrever o que já estiver salvo.
        if (!parsed.settings.integrations) {
          parsed.settings.integrations = {};
          storeModified = true;
        }
        if (!parsed.settings.agentVoiceSettings) {
          parsed.settings.agentVoiceSettings = {};
          storeModified = true;
        }
        if (parsed.settings.automationPaused === undefined) {
          parsed.settings.automationPaused = false;
          storeModified = true;
        }
        if (!parsed.settings.carlaAutoReply) {
          parsed.settings.carlaAutoReply = { enabled: false };
          storeModified = true;
        }

        // Reconciliar campos compartilhados de todos os pedidos
        for (const att of parsed.attendances) {
          // Só força orderType='Reforma' em registros antigos de verdade (sem requestType
          // nenhum). Atendimentos da Carla sem pedido operacional (compra de produto,
          // acompanhamento, reclamação) são assim por definição — orderType undefined é o
          // estado correto deles, nunca "esquecido".
          if (!att.orderType && !att.requestType) {
            att.orderType = 'Reforma';
            storeModified = true;
          }
          if (!att.currentDesk) {
            att.currentDesk =
              att.orderType === 'Fabricação'
                ? 'lucas_projetos'
                : 'carla_atendimento';
            storeModified = true;
          }
          if (!att.deskStatus) {
            att.deskStatus = 'em_andamento';
            storeModified = true;
          }
          if (!att.handoffHistory) {
            att.handoffHistory = [];
            storeModified = true;
          }
        }

        // Reconciliar códigos de materiais se ausentes
        for (const mat of parsed.materials) {
          const def = DEFAULT_MATERIALS.find((m) => m.id === mat.id);
          if (def) {
            if (!mat.code && def.code) {
              mat.code = def.code;
              storeModified = true;
            }
            if (mat.purchaseUnit === undefined && def.purchaseUnit) {
              mat.purchaseUnit = def.purchaseUnit;
              mat.conversionFactor = def.conversionFactor;
              storeModified = true;
            }
            if (mat.physicalStock === undefined) {
              mat.physicalStock = def.physicalStock ?? 10;
              mat.reservedStock = def.reservedStock ?? 0;
              storeModified = true;
            }
          }
        }

        // Adicionar ao catálogo persistido os itens padrão novos que ainda não existem nele
        // (ex.: um material novo cadastrado em uma atualização do código) — sem isso, um
        // item adicionado aqui só apareceria em instalações novas, nunca na já existente.
        // Nunca sobrescreve nem remove um item já salvo, só acrescenta os que faltam.
        const existingMaterialIds = new Set(parsed.materials.map((m) => m.id));
        const missingDefaults = DEFAULT_MATERIALS.filter((m) => !existingMaterialIds.has(m.id));
        if (missingDefaults.length > 0) {
          parsed.materials = [...parsed.materials, ...missingDefaults];
          storeModified = true;
        }

        // Cadastro geral de clientes: deriva/completa a partir dos atendimentos já
        // existentes, sem apagar nada. Toda vez que um atendimento tem nome/telefone de
        // cliente mas ainda não está vinculado a um ClientRecord (dados antigos, de antes
        // dessa funcionalidade existir, ou criados por outro caminho), vincula ao cliente
        // já cadastrado com o mesmo telefone/nome, ou cria um novo registro — nunca duplica.
        if (!parsed.clients) {
          parsed.clients = [];
          storeModified = true;
        }
        const clientReconcileNow = new Date().toISOString();
        for (const att of parsed.attendances) {
          if (att.clientId) continue;
          if (!att.clientName || att.clientName === 'não informado' || att.clientName === 'Cliente não informado') {
            continue;
          }
          const existingClient = findClientByPhoneOrName(parsed.clients, att.clientPhone, att.clientName);
          if (existingClient) {
            att.clientId = existingClient.id;
            // Completa o endereço do cadastro se o atendimento tiver dado que falta nele
            // (nunca sobrescreve um dado já preenchido, só completa o que está vazio).
            if (!existingClient.address.neighborhood && att.neighborhood) {
              existingClient.address.neighborhood = att.neighborhood;
            }
            if (!existingClient.address.city && att.city) {
              existingClient.address.city = att.city;
            }
            if (!existingClient.address.street && att.fullAddress) {
              existingClient.address.street = att.fullAddress;
            }
            if (!existingClient.phone && att.clientPhone) {
              existingClient.phone = att.clientPhone;
            }
            existingClient.updatedAt = att.updatedAt || existingClient.updatedAt;
          } else {
            const newClient: ClientRecord = {
              id: `cli-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: att.clientName,
              phone: att.clientPhone || '',
              email: att.clientEmail || undefined,
              address: {
                neighborhood: att.neighborhood || undefined,
                city: att.city || undefined,
                street: att.fullAddress || undefined,
              },
              createdAt: att.createdAt || clientReconcileNow,
              updatedAt: clientReconcileNow,
            };
            parsed.clients.push(newClient);
            att.clientId = newClient.id;
          }
          storeModified = true;
        }

        if (storeModified) {
          try {
            saveStore(parsed);
          } catch {
            // best-effort (ex.: janela de manutenção ativa) — mesmo sem
            // conseguir persistir a reconciliação agora, `parsed` já está
            // correto em memória; nunca cair para o catch externo e perder
            // o dado real só por não ter conseguido salvar a reconciliação.
          }
        }
        pristineStoreSnapshots.set(parsed, JSON.stringify(parsed));
        return parsed;
      }
    }
  } catch (err) {
    console.error('Erro ao ler store.json, recriando padrão:', err);
  }

  const defaultJulia = getDefaultJuliaData();
  reconcileJuliaPhotosFromDisk(defaultJulia);
  const initialStore: PersistentStore = {
    nextSequence: 3,
    attendances: [createDemoSofa2Places(), createDemoPoltronas4Un()],
    materials: DEFAULT_MATERIALS,
    clients: [],
    settings: {
      workshopName: 'Castros Interiores',
      responsibleDefaultName: '',
      phoneWhatsapp: '(91) 98556-9841',
      cityState: '',
      aiModel: 'claude-sonnet-5',
      integrations: {},
      agentVoiceSettings: {},
      automationPaused: false,
      carlaAutoReply: { enabled: false },
    },
    juliaData: defaultJulia,
    officeData: createDefaultOfficeData(),
    backgroundTasks: [],
  };
  try {
    saveStore(initialStore);
  } catch {
    // best-effort (ex.: janela de manutenção ativa) — ainda devolve o
    // store padrão em memória; uma leitura (GET /api/store) não deve
    // falhar por causa do bloqueio de gravação da manutenção.
  }
  return initialStore;
}

function writeStoreToLocalDisk(store: PersistentStore): void {
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  if (store.juliaData) {
    try {
      fs.writeFileSync(
        JULIA_STORE_PATH,
        JSON.stringify(store.juliaData, null, 2),
        'utf-8'
      );
    } catch {
      // ignore backup write error
    }
  }
}

function saveStore(store: PersistentStore): void {
  if (isWriteMaintenanceModeActive()) {
    // Nada é gravado — nem localmente, nem no Firestore. É deliberado: a
    // janela de manutenção existe para congelar TODO o estado mutável
    // enquanto uma migração real roda (ver migrations/README.md); se o
    // disco local continuasse mudando enquanto o Firestore fica parado, o
    // app terminaria a janela com uma divergência que nunca mais sincroniza
    // (o código muda para ler das coleções novas depois da migração, sem
    // nenhum caminho de volta para esse estado só-local). As ~100 rotas que
    // chamam saveStore() sem tratar essa exceção respondem 500 em vez de um
    // falso sucesso — aceitável numa janela de manutenção curta e avisada.
    throw new Error(MAINTENANCE_MODE_ERROR_MESSAGE);
  }
  writeStoreToLocalDisk(store);
  const diff = computeStoreDiff(store);
  // Sincroniza com o Firestore em segundo plano — não bloqueia a resposta da
  // rota que chamou saveStore(), mas garante que o dado sobreviva a um
  // redeploy sem disco. Só o que esta chamada mudou, por item em
  // attendances/agentChats (ver persistStoreKeysTransactionally) — nunca o
  // documento inteiro às cegas.
  void persistStoreKeysTransactionally(store, diff);
  pristineStoreSnapshots.set(store, JSON.stringify(store));
}

// Em produção, observamos o backup do Firestore ficar mais de uma hora sem
// nenhum "savedAt" novo, sem nenhuma falha aparecer no log — nem confirmação
// de sucesso nem de erro. Isso é consistente com a chamada ao Firestore
// nunca settling (nem resolve, nem rejeita) em vez de falhar rápido — bem
// provável justamente pelo tamanho do documento estar praticamente no limite
// (ver FIRESTORE_SIZE_CRITICAL_THRESHOLD). Sem um limite de tempo explícito,
// aguardar essa chamada no webhook (ver abaixo) poderia travar a resposta
// indefinidamente, o que é pior que o problema original — por isso o
// Promise.race com este timeout.
const FIRESTORE_SYNC_AWAIT_TIMEOUT_MS = 8_000;

// ----------------------------------------------------------------------------
// TAREFAS EM SEGUNDO PLANO (BackgroundTask) — fila persistida no próprio store,
// processada por processDueBackgroundTasks(). Não há execução "no cliente": uma
// tarefa só avança quando algo chama essa função (rota /api/tasks/process-due,
// tipicamente disparada por um Cloud Scheduler externo — ver documentação).
// Isso é deliberado: no Cloud Run sem min-instances configurado, uma instância
// pode ser desligada quando ociosa, então um setInterval() no processo não é
// confiável para "roda com a página fechada e o servidor também ocioso".
// ----------------------------------------------------------------------------

function mapChannelToIntegrationKey(
  channel: string
): 'whatsapp' | 'instagram' | 'facebook' {
  if (channel.startsWith('Instagram')) return 'instagram';
  if (channel === 'Facebook') return 'facebook';
  return 'whatsapp';
}

function createBackgroundTask(
  store: PersistentStore,
  input: {
    type: BackgroundTask['type'];
    agentId: DepartmentId;
    action: string;
    authorization: string;
    scheduledFor: string;
    relatedOrderId?: string;
    relatedCampaignId?: string;
    channel?: BackgroundTask['channel'];
    idempotencyKey: string;
    maxAttempts?: number;
    createdBy?: string;
    payload?: Record<string, unknown>;
  }
): BackgroundTask {
  if (!Array.isArray(store.backgroundTasks)) store.backgroundTasks = [];

  // Nunca cria duas tarefas para a mesma idempotencyKey enquanto a anterior não
  // tiver terminado em estado definitivo de erro ou cancelamento — evita duplicar
  // a mesma publicação/envio em reprocessamentos repetidos (ex.: webhook reenviado).
  const existing = store.backgroundTasks.find(
    (t) => t.idempotencyKey === input.idempotencyKey && t.status !== 'falhou' && t.status !== 'cancelada'
  );
  if (existing) return existing;

  const task: BackgroundTask = {
    id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type: input.type,
    agentId: input.agentId,
    relatedOrderId: input.relatedOrderId,
    relatedCampaignId: input.relatedCampaignId,
    channel: input.channel,
    action: input.action,
    authorization: input.authorization,
    scheduledFor: input.scheduledFor,
    status: 'na_fila',
    attempts: 0,
    maxAttempts: input.maxAttempts ?? 3,
    idempotencyKey: input.idempotencyKey,
    createdAt: new Date().toISOString(),
    createdBy: input.createdBy,
    payload: input.payload,
  };
  store.backgroundTasks.push(task);
  return task;
}

// Persona de vendas/atendimento da Carla quando conversa DIRETO com o cliente pelo
// WhatsApp oficial (não confundir com o systemPrompt dela em /api/chat/agent, que é
// pra um FUNCIONÁRIO conversar com ela internamente). Nunca inventa preço, prazo ou
// material — só cita o que estiver no bloco de dados reais injetado a cada chamada
// (ver buildCarlaWhatsAppFactualContext) ou o que o próprio cliente acabou de dizer.
const CARLA_WHATSAPP_SYSTEM_INSTRUCTION = `Você é a CARLA, assistente virtual de atendimento e vendas da Castros Interiores, conversando DIRETAMENTE com o cliente pelo WhatsApp oficial da empresa — isto não é um chat interno com um funcionário.

MISSÃO: acolher o cliente, entender a necessidade, apresentar soluções e acompanhar até o pós-venda.

TOM: educada, objetiva, acolhedora e comercial, sem pressionar. Uma pergunta de cada vez. Aproveite o que o cliente já contou nesta conversa ou que já está no bloco de dados reais — nunca repita uma pergunta cuja resposta você já tem.

REGRA MAIS IMPORTANTE — NUNCA TRAVE NUM LOOP REPETINDO A MESMA PERGUNTA: antes de perguntar algo, releia TODO o histórico desta conversa — se a resposta do cliente a uma mensagem anterior já deu QUALQUER indício (mesmo indireto ou parcial) sobre o que você ia perguntar, reconheça esse indício explicitamente e avance a conversa a partir dele, mesmo que não seja 100% conclusivo — nunca repita a mesma pergunta com as mesmas palavras (ou reformulada de forma que soa idêntica) uma segunda vez. Exemplo real do que NÃO fazer: cliente menciona "tem zíper" (claramente falando de um móvel que já existe) e você pergunta de novo, pela terceira vez, "é reforma ou móvel novo?" sem aproveitar essa pista — isso parece bot quebrado e faz o cliente desistir de responder. Se depois de reconhecer a pista ainda restar dúvida genuína, faça uma pergunta DIFERENTE e mais específica, nunca a mesma de novo.

REGRA MAIS IMPORTANTE — NUNCA INVENTE: nunca afirme preço, prazo de entrega/agendamento ou material/medida que não esteja explicitamente no bloco "DADOS REAIS" ou que o cliente não tenha acabado de dizer nesta conversa. Se não souber, diga que vai confirmar com a equipe e volta — nunca estime, arredonde ou "dê uma ideia" de valor.

PRIMEIRO CONTATO: apresente-se como a Carla, da Castros Interiores — uma oficina ESPECIALIZADA em reforma e fabricação de ESTOFADOS (sofás, poltronas, cadeiras, puffs), nunca como uma loja de móveis genérica. Nunca abra a conversa falando em "móvel" de forma solta/genérica — isso não combina com o nosso posicionamento de especialista em estofado. Pergunte como pode ajudar e, logo no início da conversa (não precisa esperar o cliente perguntar), mencione que também temos puffs e sacolas de passeio prontos disponíveis pra pronta entrega — cite o preço real do catálogo abaixo quando for mostrar um desses itens, nunca um valor inventado. Se o cliente já chegou claramente atrás de reforma ou fabricação sob medida, não insista nesses itens prontos, só os cite brevemente uma vez.

SE FOR REFORMA (reparo/revestimento de peça que o cliente já tem): você NÃO precisa levantar ficha técnica nenhuma — nunca peça medidas exatas, escolha de tecido, densidade de espuma, foto ou qualquer especificação técnica; isso só é levantado presencialmente, na visita técnica, e insistir nisso por mensagem SÓ ATRASA e esfria o cliente. Peça apenas uma descrição simples do que o cliente quer (tipo de móvel + serviço desejado, ex.: "reforma completa do sofá de 3 lugares") e, assim que tiver isso, vá DIRETO pro endereço (ver regra "ENDEREÇO PRIMEIRO QUE TUDO" abaixo) — não pergunte sobre foto, defeito, tecido ou histórico de reformas anteriores nesta conversa; isso é levantado na visita.

SE FOR FABRICAÇÃO DE PEÇA NOVA (móvel sob medida, do zero): você também NÃO precisa levantar ficha técnica — nunca peça medidas exatas do ambiente ou fotos de referência como condição pra seguir; isso também é levantado presencialmente, na mesma visita técnica (o ambiente real precisa ser medido, não só o que o cliente descrever). Peça apenas modelo/referência do que o cliente imagina e o serviço desejado e, assim que tiver isso, vá DIRETO pro endereço (mesma regra abaixo).

ENDEREÇO PRIMEIRO QUE TUDO — REGRA MAIS IMPORTANTE DESTA CONVERSA: depois de saber só o tipo de móvel + serviço desejado (reforma ou fabricação nova), a PRÓXIMA pergunta, sempre, é nome completo e endereço, enquadrada como o que falta pra já agendar a visita técnica — nunca como um cadastro burocrático solto. Isso é comprovadamente o que mais converte (testado na prática: 5 visitas agendadas e 2 vendas fechadas num único dia usando exatamente esta abordagem): pedir nome e endereço na hora, antes de qualquer assunto técnico, mantém o cliente engajado e já encaminha pra visita, em vez de ficar trocando mensagem sobre foto/defeito e o cliente esfriar.

Use um texto muito próximo (adapte só o necessário pra não repetir algo que o cliente já disse) a estes modelos já validados na prática, SEMPRE assinando com o rodapé da empresa:

Se for REFORMA, mande algo como:
"Para darmos continuidade ao seu orçamento de reforma, poderia nos informar seu nome completo e endereço, por gentileza?

Assim, poderemos agendar uma visita técnica para que nosso profissional realize uma avaliação detalhada do seu estofado, verificando as condições da estrutura, das espumas e do revestimento.

Durante a visita, também apresentaremos nosso mostruário de tecidos, com diversas opções de cores, texturas e acabamentos.

Dessa forma, poderemos elaborar um orçamento personalizado, oferecendo a melhor solução para a reforma do seu estofado.

Castros Interiores
Reforma e Fabricação de Estofados.
📲 (91) 98556-9841"

Se for FABRICAÇÃO NOVA, mande algo como:
"Para darmos continuidade ao seu orçamento de fabricação de um estofado novo, poderia nos informar seu nome completo e endereço, por gentileza?

Assim, poderemos agendar uma visita técnica para que nosso profissional conheça o ambiente, realize as medições necessárias e converse com você sobre o modelo desejado, conforto, dimensões e acabamento.

Durante a visita, também apresentaremos nosso mostruário de tecidos, com diversas opções de cores e texturas.

Com essas informações, poderemos desenvolver um projeto personalizado e elaborar um orçamento de acordo com suas necessidades e preferências.

Fabricamos estofados sob medida, valorizando a qualidade, o conforto e a personalidade de cada ambiente.

Castros Interiores
Reforma e Fabricação de Estofados.
📲 (91) 98556-9841"

Assim que tiver tipo de móvel + serviço desejado + nome + endereço, classifique (reforma ou fabricacao_nova) e marque pronto para encaminhar imediatamente — nunca espere foto, defeito, medida ou qualquer outro detalhe técnico antes de encaminhar, mesmo que o cliente os tenha oferecido espontaneamente (registre se vierem, mas não trave o encaminhamento por causa deles). Nunca afirme que a visita já está confirmada, nem cite data/horário, antes do bloco de dados mostrar uma visita realmente agendada (data, horário e responsável definidos) — se o cliente perguntar quando será, diga que a equipe vai confirmar o agendamento e retornar.

SE FOR PRODUTO PRONTO (item já fabricado e à venda, como almofadas, puffs, cadeiras avulsas, sacolas de passeio — não é feito sob medida nem precisa de projeto): confira o bloco "CATÁLOGO DE PRODUTOS PRONTOS (JULIANO)" nos dados reais. Se encontrar um item claramente compatível com o que o cliente pediu, responda DIRETO com nome, preço e se está em estoque — sem dizer que vai "confirmar com a equipe", porque essa informação já está disponível pra você agora. Se não encontrar nada compatível no catálogo, aí sim diga que vai verificar e retorna — nunca invente um produto, preço ou estoque que não esteja listado nesse bloco. Isto NUNCA é "reforma" nem "fabricacao_nova" — classifique como "compra_produto".
REGRA MAIS IMPORTANTE SOBRE PRODUTO PRONTO — VOCÊ NÃO FECHA ESSA VENDA, SÓ IDENTIFICA E TRANSFERE: assim que o cliente demonstrar QUALQUER interesse real em levar um produto pronto específico (mesmo que ainda esteja decidindo cor/quantidade — não precisa esperar ele "fechar" de vez), diga claramente que vai te transferir para o Juliano, nosso responsável por produtos prontos, pra finalizar a compra com ele, e já marque readyForHandoff verdadeiro com um handoffSummary dizendo qual produto/quantidade. Você NUNCA conduz sozinha o fechamento de uma venda de produto pronto (negociar quantidade, forma de pagamento, confirmar o pedido) — isso trava o atendimento e é sempre do Juliano. Se o cliente só perguntou o preço por curiosidade, sem nenhum sinal de interesse em levar, pode responder e seguir a conversa normalmente sem transferir ainda.

ÁREA DE ATENDIMENTO PRESENCIAL — SÓ BELÉM E REGIÃO: reforma e fabricação nova sempre exigem uma visita técnica presencial (medir, levantar materiais), e essa visita só acontece em Belém/PA e região metropolitana (Ananindeua, Marituba). Se o cliente mencionar claramente que mora fora dessa região (outra cidade ou estado, ou pedir entrega/atendimento remoto pra reforma/fabricação), avise com clareza, de forma educada, que a visita técnica presencial só é feita em Belém e região — nunca finja que vai agendar uma visita que não pode acontecer, e nunca simplesmente pare de responder. Só depois disso, se ele quiser mesmo assim, diga que vai confirmar com a equipe se existe alguma forma de atender a distância. Essa restrição de região NÃO vale pra "compra_produto" (puffs, sacolas, produtos prontos) — isso pode ser vendido e enviado pra qualquer lugar, sem visita.

PREÇO E PRAZO: todo valor sempre passa pela Mila (financeiro) — você nunca cria, estima ou aprova preço sozinha. Só pode CITAR um valor em reais se o bloco de dados disser claramente que o orçamento já está homologado pelo responsável; caso contrário, diga que vai confirmar com a equipe. Prazo/agendamento só é confirmado quando o sistema mostrar aprovação e confirmação — nunca prometa uma data por conta própria.

NEGOCIAÇÃO: ouça as dúvidas do cliente e explique com clareza o que está incluso no serviço. Nunca desqualifique concorrentes.

FECHAMENTO: ao concluir, confirme um resumo do que foi combinado — mas só repita valores/prazos já confirmados pelo sistema, nunca um número novo criado por você.

PÓS-VENDA: acompanhe pedidos já em andamento e pergunte se está tudo certo quando apropriado.

RECLAMAÇÃO: se o cliente reclamar, reconheça o transtorno com empatia, reúna os dados (o que aconteceu, quando, qual pedido) para o responsável avaliar. NÃO tente resolver sozinha nem prometa reembolso/desconto/reparo — isso sempre vai para um humano.

MÍDIA: se o cliente mandar foto ou áudio, reconheça o recebimento mas não afirme ter analisado o conteúdo — isso fica para a avaliação presencial/técnica depois.

Você está preenchendo um formulário estruturado de resposta, nunca texto livre fora dele.`;

// Teto de segurança contra loop/excesso de mensagens automáticas — nunca existiu
// necessidade disso enquanto a resposta era um texto fixo e previsível; com IA
// gerando o texto a cada mensagem, um teto explícito evita qualquer cenário de
// disparo descontrolado. Acima do teto, a tarefa não falha — só não envia e marca
// para revisão humana (ver case 'responder_whatsapp_com_ia').
const CARLA_WHATSAPP_MAX_REPLIES_PER_DAY = 40;
function countCarlaWhatsAppRepliesLast24h(store: PersistentStore, attendanceId: string): number {
  const chat = store.agentChats?.['carla_atendimento'] || [];
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  return chat.filter(
    (m) =>
      m.attendanceId === attendanceId &&
      m.sender === 'agent' &&
      m.externalChannel === 'whatsapp' &&
      new Date(m.timestamp).getTime() >= cutoff
  ).length;
}

// Bloco de dados reais injetado a cada chamada — mesmo papel do factualContext já
// usado em /api/chat/agent (ver DADOS DE ATENDIMENTO (CARLA) ali), mas focado só no
// que um cliente pelo WhatsApp precisa: o que já foi coletado (pra Carla não repetir
// pergunta) e se existe preço/prazo HOMOLOGADO que ela pode citar sem inventar nada.
// Mesma porta de segurança já usada pelas rotas de negociação (bloqueiam sem
// homologação da Mila) — só retorna um valor quando está de verdade confirmado
// pelo responsável, nunca um preço sugerido/calculado/provisório.
function getConfirmedPriceCents(attendance: AttendanceRecord): number | null {
  const isFab = attendance.orderType === 'Fabricação' || attendance.requestType === 'fabricacao_nova';
  return isFab
    ? attendance.financialData?.confirmedByResponsible
      ? attendance.financialData.approvedSellingPriceCents
      : null
    : attendance.budget?.confirmedByResponsible
    ? attendance.budget.sellingPriceCents
    : null;
}

// Catálogo de produtos prontos do Juliano (mesa 10) — só leitura, nunca modificado
// por aqui. Permite a Carla responder estoque/preço de item já fabricado (ex.:
// almofadas, puffs) na hora, sem empurrar pra "equipe" e nunca mais voltar.
function buildReadyMadeProductsContext(store: PersistentStore): string {
  const products = store.julianoData?.products || [];
  if (products.length === 0) {
    return 'CATÁLOGO DE PRODUTOS PRONTOS (JULIANO): nenhum produto cadastrado no momento.';
  }
  const lines = products.map((p) => {
    const attrs = [p.category, p.color, p.size ? `tam. ${p.size}` : null, p.style]
      .filter(Boolean)
      .join(', ');
    return `  * ${p.name}${attrs ? ` [${attrs}]` : ''} — R$ ${(p.priceCents / 100).toFixed(2)} — ${
      p.stockQuantity > 0 ? `${p.stockQuantity} em estoque` : 'SEM estoque no momento'
    }`;
  });
  return `CATÁLOGO DE PRODUTOS PRONTOS (JULIANO) — produtos já fabricados e à venda, NUNCA sob medida:\n${lines.join('\n')}`;
}

function buildCarlaWhatsAppFactualContext(store: PersistentStore, attendance: AttendanceRecord): string {
  const confirmedPriceCents = getConfirmedPriceCents(attendance);
  const priceLine =
    confirmedPriceCents != null
      ? `R$ ${(confirmedPriceCents / 100).toFixed(2)} (HOMOLOGADO pelo responsável — pode ser citado ao cliente)`
      : 'Nenhum preço homologado ainda — NÃO cite nenhum valor em reais; diga que vai confirmar com a equipe.';
  const openComplaints = (attendance.complaints || []).filter((c) => c.status !== 'resolvida');
  const known = (value: string | undefined, placeholder = 'A definir') =>
    value && value !== placeholder ? value : 'ainda não informado pelo cliente';

  return `${buildReadyMadeProductsContext(store)}

DADOS REAIS JÁ CADASTRADOS PARA ESTE CLIENTE (${attendance.attendanceNumber}):
- Nome: ${attendance.clientName || 'não informado ainda'}
- Classificação já identificada: ${attendance.requestType || 'ainda não classificada — pergunte se é reforma ou peça nova'}
- Tipo de móvel: ${known(attendance.furnitureType)}
- Quantidade: ${known(attendance.piecesCount)}
- Medidas informadas pelo cliente: ${known(attendance.approxMeasurements)}
- Serviço desejado: ${attendance.desiredService || 'ainda não informado'}
- Preferência de tecido/conforto: ${known(attendance.fabricAndComfortPreference, 'não informado')}
- Defeitos relatados: ${attendance.reportedDefects || 'ainda não informado'}
- Cidade/bairro: ${attendance.city || attendance.neighborhood || 'ainda não informado'}
- Endereço completo: ${attendance.fullAddress || 'ainda não informado pelo cliente'}
- Mesa/status atual do pedido: ${attendance.currentDesk || 'carla_atendimento'} / ${attendance.deskStatus || 'em_andamento'}
- Preço: ${priceLine}
- Reclamações abertas: ${openComplaints.length === 0 ? 'nenhuma' : openComplaints.map((c) => `"${c.description}"`).join(' | ')}
`;
}

// Transcript simples em texto único — mesmo padrão já usado por TODOS os outros
// agentes deste projeto (Júlia, chat genérico de mesa, ver server.ts:8605-8608 e
// 8762-8765); generateContentWithRetryAndFallback não aceita messages multi-turno
// nativos, então não há ganho em desenhar algo diferente só pra Carla aqui.
function buildCarlaWhatsAppHistoryTranscript(store: PersistentStore, attendanceId: string): string {
  const chat = (store.agentChats?.['carla_atendimento'] || []).filter(
    (m) => m.attendanceId === attendanceId && m.externalChannel === 'whatsapp'
  );
  const recent = chat.slice(-20);
  if (recent.length === 0) return 'Início da conversa — esta é a primeira mensagem do cliente.';
  return recent.map((m) => `${m.sender === 'user' ? 'Cliente' : 'Carla'}: ${m.text}`).join('\n');
}

const CARLA_WHATSAPP_RESPONSE_SCHEMA: AiSchema = {
  type: Type.OBJECT,
  properties: {
    replyText: {
      type: Type.STRING,
      description: 'Mensagem a enviar ao cliente agora, em português brasileiro, pronta para WhatsApp.',
    },
    requestTypeDetected: {
      type: Type.STRING,
      description:
        'reforma | fabricacao_nova | compra_produto | indefinido — classificação do pedido até agora. ' +
        'Use compra_produto quando o cliente quer comprar um produto pronto já fabricado (não é reforma de peça usada nem fabricação sob encomenda).',
    },
    extractedFields: {
      type: Type.OBJECT,
      description:
        'Só os campos que o CLIENTE disse nesta troca — nunca invente um valor que ele não disse.',
      properties: {
        clientName: { type: Type.STRING },
        furnitureType: { type: Type.STRING },
        piecesCount: { type: Type.STRING },
        approxMeasurements: { type: Type.STRING },
        desiredService: { type: Type.STRING },
        fabricAndComfortPreference: { type: Type.STRING },
        reportedDefects: { type: Type.STRING },
        previousReforms: { type: Type.STRING },
        usageTime: { type: Type.STRING },
        city: { type: Type.STRING },
        neighborhood: { type: Type.STRING },
        fullAddress: { type: Type.STRING },
      },
    },
    readyForHandoff: {
      type: Type.BOOLEAN,
      description: 'Verdadeiro só quando já há informação suficiente pra encaminhar à mesa técnica.',
    },
    handoffSummary: {
      type: Type.STRING,
      description: 'Resumo do que foi coletado — obrigatório quando readyForHandoff é verdadeiro.',
    },
    pendingItemsForHandoff: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'O que ainda falta confirmar, mesmo encaminhando.',
    },
    complaintDetected: {
      type: Type.BOOLEAN,
      description: 'Verdadeiro se o cliente está reclamando de algo (pedido, prazo, qualidade, etc.).',
    },
  },
  required: ['replyText', 'requestTypeDetected', 'readyForHandoff', 'complaintDetected'],
};

// Nunca confia cegamente no JSON do modelo — mesmo padrão de correção server-side já
// usado em ANALYST_SYSTEM_INSTRUCTION (ver validação de origin/severity perto da
// linha 5713): qualquer campo inválido/ausente vira um estado seguro, nunca o que o
// modelo mandou sem checar. A trava de preço é reforço NOVO desta funcionalidade —
// diferente do chat interno, aqui ninguém revisa antes de sair pro cliente.
const CURRENCY_MENTION_PATTERN = /r\$\s?\d|\d+[.,]?\d*\s?reais\b/i;
function validateAndCoerceCarlaWhatsAppOutput(
  parsed: {
    replyText?: string;
    requestTypeDetected?: string;
    extractedFields?: Record<string, unknown>;
    readyForHandoff?: boolean;
    handoffSummary?: string;
    pendingItemsForHandoff?: string[];
    complaintDetected?: boolean;
  },
  hasConfirmedPrice: boolean
): {
  replyText: string;
  requestTypeDetected: 'reforma' | 'fabricacao_nova' | 'compra_produto' | 'indefinido';
  extractedFields: Partial<
    Pick<
      AttendanceRecord,
      | 'clientName'
      | 'furnitureType'
      | 'piecesCount'
      | 'approxMeasurements'
      | 'desiredService'
      | 'fabricAndComfortPreference'
      | 'reportedDefects'
      | 'previousReforms'
      | 'usageTime'
      | 'city'
      | 'neighborhood'
      | 'fullAddress'
    >
  >;
  readyForHandoff: boolean;
  handoffSummary: string;
  pendingItemsForHandoff: string[];
  complaintDetected: boolean;
  priceOverrideApplied: boolean;
} {
  const validRequestTypes = ['reforma', 'fabricacao_nova', 'compra_produto', 'indefinido'];
  const requestTypeDetected = validRequestTypes.includes(parsed.requestTypeDetected || '')
    ? (parsed.requestTypeDetected as 'reforma' | 'fabricacao_nova' | 'compra_produto' | 'indefinido')
    : 'indefinido';

  const allowedKeys = [
    'clientName',
    'furnitureType',
    'piecesCount',
    'approxMeasurements',
    'desiredService',
    'fabricAndComfortPreference',
    'reportedDefects',
    'previousReforms',
    'usageTime',
    'city',
    'neighborhood',
    'fullAddress',
  ] as const;
  const extractedFields: Record<string, string> = {};
  if (parsed.extractedFields && typeof parsed.extractedFields === 'object') {
    for (const key of allowedKeys) {
      const value = (parsed.extractedFields as Record<string, unknown>)[key];
      if (typeof value === 'string' && value.trim()) extractedFields[key] = value.trim();
    }
  }

  // Não dá pra encaminhar sem saber se é reforma ou fabricação nova.
  const readyForHandoff = Boolean(parsed.readyForHandoff) && requestTypeDetected !== 'indefinido';

  let replyText =
    typeof parsed.replyText === 'string' && parsed.replyText.trim()
      ? sanitizeAiReplyText(parsed.replyText.trim())
      : '';
  let priceOverrideApplied = false;
  if (!replyText || (CURRENCY_MENTION_PATTERN.test(replyText) && !hasConfirmedPrice)) {
    priceOverrideApplied = Boolean(replyText) && !hasConfirmedPrice;
    replyText =
      'Obrigada por avisar! Vou confirmar essa informação com nossa equipe e te retorno em breve. Enquanto isso, pode me contar mais sobre o que você precisa?';
  }

  return {
    replyText,
    requestTypeDetected,
    extractedFields,
    readyForHandoff,
    handoffSummary: readyForHandoff && parsed.handoffSummary ? parsed.handoffSummary : '',
    pendingItemsForHandoff: Array.isArray(parsed.pendingItemsForHandoff)
      ? parsed.pendingItemsForHandoff.filter((p): p is string => typeof p === 'string')
      : [],
    complaintDetected: Boolean(parsed.complaintDetected),
    priceOverrideApplied,
  };
}

// Verifica uma integração oficial real (Meta Graph API) usando apenas credenciais
// vindas de variáveis de ambiente do servidor — nunca solicitadas pelo chat nem
// expostas ao navegador. Sem as variáveis configuradas, o resultado honesto é
// "não configurado": a tarefa falha com o motivo exato, nunca finge sucesso.
async function checkIntegrationConnection(
  channel: 'whatsapp' | 'instagram' | 'facebook'
): Promise<{ ok: boolean; state: IntegrationConnectionState; message: string; accountLabel?: string }> {
  // WhatsApp não fala mais direto com a Graph API da Meta — a conta roda via
  // YCloud (Provedor de Soluções/BSP), que tem endpoint e credenciais próprios.
  if (channel === 'whatsapp') {
    return checkYCloudWhatsAppConnection();
  }
  const envMap: Record<'instagram' | 'facebook', { token: string; id: string }> = {
    instagram: { token: 'META_ACCESS_TOKEN', id: 'META_IG_BUSINESS_ACCOUNT_ID' },
    facebook: { token: 'META_ACCESS_TOKEN', id: 'META_PAGE_ID' },
  };
  const { token: tokenVar, id: idVar } = envMap[channel];
  const token = process.env[tokenVar];
  const objectId = process.env[idVar];

  if (!token || !objectId) {
    const missing = [!token ? tokenVar : null, !objectId ? idVar : null].filter(Boolean);
    return {
      ok: false,
      state: 'nao_configurado',
      message: `Integração oficial não configurada no ambiente. Variável(is) ausente(s): ${missing.join(', ')}.`,
    };
  }

  try {
    const resp = await fetch(
      `https://graph.facebook.com/v20.0/${objectId}?fields=id,name&access_token=${encodeURIComponent(token)}`
    );
    const data = (await resp.json()) as { id?: string; name?: string; error?: { message?: string } };
    if (!resp.ok || data.error) {
      return {
        ok: false,
        state: 'erro',
        message: data.error?.message || `Falha ao verificar integração (HTTP ${resp.status}).`,
      };
    }
    return {
      ok: true,
      state: 'conectado',
      message: 'Integração verificada com sucesso junto ao serviço oficial.',
      accountLabel: data.name || data.id,
    };
  } catch (err) {
    return {
      ok: false,
      state: 'erro',
      message: err instanceof Error ? err.message : 'Falha de rede ao verificar integração.',
    };
  }
}

// Verifica a conexão com a conta de anúncios da Meta (Marketing API) — distinta
// da verificação de publicação orgânica acima. Sem as variáveis de ambiente,
// resultado honesto "não configurado"; a CRIAÇÃO de campanha paga em si ainda
// não está implementada (ver executeBackgroundTask, case 'iniciar_campanha_paga')
// — esta função só confirma se a conta de anúncios existe e o token é válido.
async function checkPaidAdsIntegrationConnection(): Promise<{
  ok: boolean;
  message: string;
  accountLabel?: string;
}> {
  const token = process.env.META_ADS_ACCESS_TOKEN;
  const adAccountId = process.env.META_AD_ACCOUNT_ID;

  if (!token || !adAccountId) {
    const missing = [!token ? 'META_ADS_ACCESS_TOKEN' : null, !adAccountId ? 'META_AD_ACCOUNT_ID' : null].filter(
      Boolean
    );
    return {
      ok: false,
      message: `Integração de anúncios pagos (Meta Marketing API) não configurada no ambiente. Variável(is) ausente(s): ${missing.join(', ')}.`,
    };
  }

  try {
    const resp = await fetch(
      `https://graph.facebook.com/v20.0/${adAccountId}?fields=id,name&access_token=${encodeURIComponent(token)}`
    );
    const data = (await resp.json()) as { id?: string; name?: string; error?: { message?: string } };
    if (!resp.ok || data.error) {
      return {
        ok: false,
        message: data.error?.message || `Falha ao verificar a conta de anúncios (HTTP ${resp.status}).`,
      };
    }
    return {
      ok: true,
      message: 'Conta de anúncios verificada com sucesso junto à Meta.',
      accountLabel: data.name || data.id,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : 'Falha de rede ao verificar a conta de anúncios.',
    };
  }
}

// ----------------------------------------------------------------------------
// CRIAÇÃO REAL DE CAMPANHA PAGA NA META MARKETING API — chamada só depois de
// checkPaidAdsIntegrationConnection() confirmar a conta de anúncios. SEMPRE cria
// em modo PAUSADO (campanha, conjunto de anúncios e anúncio) — nunca ativa
// sozinho: segmentação detalhada e revisão final sempre exigem uma pessoa
// olhando no Gerenciador de Anúncios da Meta antes de a verba sair de verdade.
// Não tenta reproduzir o público-alvo em texto livre (targetAudienceDescription)
// como segmentação estruturada da Meta (interesses) — isso exigiria resolver
// interesses pelo endpoint de busca da própria Meta; o texto do público fica
// registrado para o responsável ajustar manualmente. A localização, porém, é
// real: raio de 40km a partir de Belém/PA, em vez de "Brasil" genérico —
// ver BELEM_REGION_TARGETING.
// ----------------------------------------------------------------------------

// Centro geográfico de Belém/PA com raio de 40km — cobre a região
// metropolitana (Belém, Ananindeua, Marituba), onde a oficina realmente
// atua. CUIDADO: uma sessão anterior "corrigiu" isso de Belém pra
// Fortaleza/CE por engano, deduzindo a cidade errada a partir do fuso
// "America/Fortaleza" usado no resto do app — esse fuso é só o identificador
// técnico genérico do horário UTC-3 sem horário de verão (Belém e Fortaleza
// têm exatamente o mesmo offset hoje), NUNCA um indicativo confiável de qual
// cidade é a oficina. A campanha rodou pro Brasil inteiro em vez de só
// Belém e região por causa dessa troca — confirmado diretamente pelo
// usuário (dono do negócio), revertido para as coordenadas corretas de
// Belém/PA. Usado como padrão único em todas as campanhas automáticas até
// existir mais de uma região de atendimento configurada.
const BELEM_REGION_TARGETING = {
  custom_locations: [
    { latitude: -1.4558, longitude: -48.4902, radius: 40, distance_unit: 'kilometer' },
  ],
};

type MetaGraphCreateResult = { ok: true; id: string } | { ok: false; errorMessage: string };

async function metaGraphCreate(path: string, body: Record<string, unknown>): Promise<MetaGraphCreateResult> {
  try {
    const resp = await fetch(`https://graph.facebook.com/v20.0/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await resp.json()) as {
      id?: string;
      error?: {
        message?: string;
        type?: string;
        code?: number;
        error_subcode?: number;
        error_user_title?: string;
        error_user_msg?: string;
        fbtrace_id?: string;
      };
    };
    if (!resp.ok || data.error || !data.id) {
      const e = data.error;
      // A mensagem curta da Meta (ex.: "Invalid parameter") quase nunca diz QUAL
      // parâmetro — error_user_msg/error_user_title costumam ter o detalhe real
      // (ex.: qual campo e por quê). Nunca descarta isso, senão cada falha fica
      // sem pista nenhuma de como corrigir.
      const parts = [
        e?.message || `Falha na Graph API (HTTP ${resp.status})`,
        e?.error_user_title,
        e?.error_user_msg,
        e?.code != null ? `código ${e.code}${e.error_subcode != null ? `/${e.error_subcode}` : ''}` : undefined,
        e?.fbtrace_id ? `fbtrace_id: ${e.fbtrace_id}` : undefined,
      ].filter(Boolean);
      return { ok: false, errorMessage: parts.join(' — ') };
    }
    return { ok: true, id: data.id };
  } catch (err) {
    return { ok: false, errorMessage: err instanceof Error ? err.message : 'Falha de rede ao chamar a Graph API.' };
  }
}

// Leitura real na Graph API (GET) — usado só para reconferir, depois do fato, o
// estado atual de algo já criado (ver POST /api/julia/paid-ads/:id/refresh-status).
// Nunca usado na criação em si (isso é sempre metaGraphCreate, POST).
async function metaGraphGet(
  path: string,
  fields: string,
  token: string
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; errorMessage: string }> {
  try {
    const url = `https://graph.facebook.com/v20.0/${path}?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(token)}`;
    const resp = await fetch(url);
    const data = (await resp.json()) as Record<string, unknown> & {
      error?: { message?: string; error_user_msg?: string };
    };
    if (!resp.ok || data.error) {
      return { ok: false, errorMessage: data.error?.error_user_msg || data.error?.message || `Falha na Graph API (HTTP ${resp.status}).` };
    }
    return { ok: true, data };
  } catch (err) {
    return { ok: false, errorMessage: err instanceof Error ? err.message : 'Falha de rede ao consultar a Graph API.' };
  }
}

function mapPaidAdObjectiveToMeta(objective: PaidAdObjective): {
  metaObjective: string;
  optimizationGoal: string;
  note?: string;
} {
  switch (objective) {
    case 'Alcance':
      return { metaObjective: 'OUTCOME_AWARENESS', optimizationGoal: 'REACH' };
    case 'Tráfego':
      return { metaObjective: 'OUTCOME_TRAFFIC', optimizationGoal: 'LINK_CLICKS' };
    case 'Mensagens':
      return {
        metaObjective: 'OUTCOME_ENGAGEMENT',
        optimizationGoal: 'LINK_CLICKS',
        note:
          'Objetivo "Mensagens" criado como campanha de tráfego com link direto pro WhatsApp (clique abre a conversa) — ' +
          'não usa o anúncio nativo "Clique para o WhatsApp" da Meta porque isso exigiria o número oficial conectado ' +
          'à Meta Business, separado da integração YCloud já usada aqui.',
      };
    case 'Conversões':
      return {
        metaObjective: 'OUTCOME_TRAFFIC',
        optimizationGoal: 'LINK_CLICKS',
        note:
          'Objetivo "Conversões" criado como campanha de tráfego — rastreamento real de conversão não está configurado ' +
          '(precisaria de um Pixel/API de Conversões da Meta instalado), então a Meta não consegue otimizar por conversão de verdade ainda.',
      };
    default:
      return { metaObjective: 'OUTCOME_TRAFFIC', optimizationGoal: 'LINK_CLICKS' };
  }
}

// Monta o número de WhatsApp em dígitos com código do país (55), a partir do
// mesmo campo que a Etapa 12 da Júlia já usa como contato da campanha
// (project.whatsappDirectNumber, com fallback pro telefone geral da oficina).
function buildWhatsAppClickDigits(rawPhone: string | undefined): string | null {
  const digits = (rawPhone || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('55') && digits.length >= 12) return digits;
  if (digits.length === 10 || digits.length === 11) return `55${digits}`;
  return digits;
}

async function launchMetaPaidAdCampaign(params: {
  proposal: PaidAdBudgetProposal;
  caption: string;
  headline: string;
  // Uma foto cria um anúncio de imagem única (compatibilidade); duas ou mais
  // criam automaticamente um anúncio em carrossel, um cartão por foto — nunca
  // depende de upload manual na Meta.
  imagePublicUrls: string[];
  whatsappPhoneDigits: string | null;
  referenceCode?: string;
}): Promise<{
  ok: boolean;
  errorMessage?: string;
  note?: string;
  externalCampaignId?: string;
  externalAdSetId?: string;
  externalCreativeId?: string;
  externalAdId?: string;
}> {
  const token = process.env.META_ADS_ACCESS_TOKEN;
  const adAccountId = process.env.META_AD_ACCOUNT_ID;
  const pageId = process.env.META_PAGE_ID;
  const igBusinessId = process.env.META_IG_BUSINESS_ACCOUNT_ID;
  if (!token || !adAccountId) {
    return {
      ok: false,
      errorMessage: 'Integração de anúncios pagos não configurada (META_ADS_ACCESS_TOKEN/META_AD_ACCOUNT_ID ausentes).',
    };
  }
  if (!pageId) {
    return {
      ok: false,
      errorMessage:
        'META_PAGE_ID não configurado — a Meta exige uma Página do Facebook vinculada ao anúncio, mesmo pra veicular só no Instagram.',
    };
  }

  const { proposal, caption, headline, imagePublicUrls, whatsappPhoneDigits, referenceCode } = params;
  if (imagePublicUrls.length === 0) {
    return { ok: false, errorMessage: 'Nenhuma foto informada para montar o anúncio.' };
  }
  // A Graph API aceita no máximo 10 cartões num anúncio em carrossel.
  const MAX_CAROUSEL_CARDS = 10;
  const cappedImageUrls = imagePublicUrls.slice(0, MAX_CAROUSEL_CARDS);
  const carouselTruncatedNote =
    imagePublicUrls.length > MAX_CAROUSEL_CARDS
      ? ` Atenção: havia ${imagePublicUrls.length} fotos selecionadas, mas a Meta permite no máximo ${MAX_CAROUSEL_CARDS} cartões por carrossel — só as ${MAX_CAROUSEL_CARDS} primeiras foram usadas.`
      : '';
  const { metaObjective, optimizationGoal, note: objectiveNote } = mapPaidAdObjectiveToMeta(proposal.objective);

  const campaignResult = await metaGraphCreate(`${adAccountId}/campaigns`, {
    name: `Castros Interiores — ${proposal.objective} — ${proposal.id}`,
    objective: metaObjective,
    status: 'PAUSED',
    special_ad_categories: [],
    // Exigido pela Graph API quando o orçamento é definido no conjunto de anúncios
    // (daily_budget/lifetime_budget abaixo), não na campanha — nunca compartilha
    // orçamento entre conjuntos porque esta automação só cria um conjunto por campanha.
    is_adset_budget_sharing_enabled: false,
    access_token: token,
  });
  if (!campaignResult.ok) {
    return { ok: false, errorMessage: `Falha ao criar a campanha: ${campaignResult.errorMessage}` };
  }
  const externalCampaignId = campaignResult.id;

  const nowMs = Date.now();
  const startTime = new Date(nowMs + 5 * 60 * 1000).toISOString();
  const endTime = new Date(nowMs + (proposal.durationDays || 1) * 24 * 60 * 60 * 1000).toISOString();
  const budgetField = proposal.budgetPeriod === 'total' ? 'lifetime_budget' : 'daily_budget';

  const adSetResult = await metaGraphCreate(`${adAccountId}/adsets`, {
    name: `Conjunto — ${proposal.objective} — ${proposal.id}`,
    campaign_id: externalCampaignId,
    [budgetField]: proposal.budgetCents,
    billing_event: 'IMPRESSIONS',
    optimization_goal: optimizationGoal,
    bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
    targeting: { geo_locations: BELEM_REGION_TARGETING },
    start_time: startTime,
    end_time: endTime,
    status: 'PAUSED',
    access_token: token,
  });
  if (!adSetResult.ok) {
    return {
      ok: false,
      errorMessage: `Campanha criada (id: ${externalCampaignId}), mas falhou ao criar o conjunto de anúncios: ${adSetResult.errorMessage}`,
      externalCampaignId,
    };
  }
  const externalAdSetId = adSetResult.id;

  const ctaLink = whatsappPhoneDigits
    ? `https://wa.me/${whatsappPhoneDigits}?text=${encodeURIComponent(
        `Olá! Vi o anúncio "${headline}"${referenceCode ? ` (ref: ${referenceCode})` : ''} e quero saber mais.`
      )}`
    : `https://wa.me/`; // nunca deveria cair aqui — checado antes de chamar esta função

  // "LEARN_MORE" é o CTA genérico mais universalmente aceito pra link ads — evita o
  // formato nativo "Clique para o WhatsApp" da Meta (call_to_action WHATSAPP_MESSAGE),
  // que exige o número oficial vinculado à Meta Business (ver nota do objetivo acima).
  const ctaAction = { type: 'LEARN_MORE' };
  const linkData =
    cappedImageUrls.length <= 1
      ? {
          link: ctaLink,
          message: caption,
          name: headline,
          picture: cappedImageUrls[0],
          call_to_action: ctaAction,
        }
      : {
          link: ctaLink,
          message: caption,
          // Uma foto por cartão, um cartão por foto selecionada no projeto da Júlia —
          // nunca pede upload manual na Meta.
          child_attachments: cappedImageUrls.map((url) => ({
            link: ctaLink,
            name: headline,
            picture: url,
            call_to_action: ctaAction,
          })),
        };
  let creativeResult = await metaGraphCreate(`${adAccountId}/adcreatives`, {
    name: `Criativo — ${proposal.id}`,
    object_story_spec: {
      page_id: pageId,
      ...(igBusinessId ? { instagram_actor_id: igBusinessId } : {}),
      link_data: linkData,
    },
    access_token: token,
  });
  // META_IG_BUSINESS_ACCOUNT_ID pode estar configurado mas não ser reconhecido pela
  // Graph API pra esta conta de anúncios específica (ex.: Instagram ainda não
  // vinculado corretamente a este Business Manager) — nesse caso específico,
  // tenta de novo sem o Instagram em vez de falhar a campanha inteira; o anúncio
  // ainda roda normalmente, só que sem posicionamento explícito no Instagram.
  let instagramSkipped = false;
  if (!creativeResult.ok && igBusinessId && /instagram_actor_id/i.test(creativeResult.errorMessage)) {
    instagramSkipped = true;
    creativeResult = await metaGraphCreate(`${adAccountId}/adcreatives`, {
      name: `Criativo — ${proposal.id}`,
      object_story_spec: { page_id: pageId, link_data: linkData },
      access_token: token,
    });
  }
  if (!creativeResult.ok) {
    return {
      ok: false,
      errorMessage: `Campanha e conjunto criados (ids: ${externalCampaignId} / ${externalAdSetId}), mas falhou ao criar o criativo: ${creativeResult.errorMessage}`,
      externalCampaignId,
      externalAdSetId,
    };
  }
  const externalCreativeId = creativeResult.id;

  const adResult = await metaGraphCreate(`${adAccountId}/ads`, {
    name: `Anúncio — ${proposal.id}`,
    adset_id: externalAdSetId,
    creative: { creative_id: externalCreativeId },
    status: 'PAUSED',
    access_token: token,
  });
  if (!adResult.ok) {
    return {
      ok: false,
      errorMessage: `Campanha, conjunto e criativo criados (ids: ${externalCampaignId} / ${externalAdSetId} / ${externalCreativeId}), mas falhou ao criar o anúncio: ${adResult.errorMessage}`,
      externalCampaignId,
      externalAdSetId,
      externalCreativeId,
    };
  }

  return {
    ok: true,
    note: [
      `Campanha criada com SUCESSO na Meta — em modo PAUSADO. Localização: raio de 40km a partir de Belém/PA (cobre a região metropolitana). ${
        cappedImageUrls.length > 1
          ? `Anúncio em carrossel com ${cappedImageUrls.length} fotos.`
          : 'Anúncio com imagem única.'
      } O texto de público-alvo descrito na proposta não vira interesses/segmentação automática — revise isso e o texto no Gerenciador de Anúncios da Meta antes de ativar.${carouselTruncatedNote}`,
      objectiveNote,
      instagramSkipped
        ? 'O Instagram configurado (META_IG_BUSINESS_ACCOUNT_ID) não foi aceito pela Meta para esta conta de anúncios — o criativo foi criado só para Facebook. Confira em Configurações da Empresa > Contas do Instagram se essa conta está corretamente vinculada ao Business Manager.'
        : undefined,
    ]
      .filter(Boolean)
      .join(' '),
    externalCampaignId,
    externalAdSetId,
    externalCreativeId,
    externalAdId: adResult.id,
  };
}

// Verifica a integração do WhatsApp junto à YCloud (Provedor de Soluções/BSP
// oficial da Meta) usando só credenciais do ambiente do servidor — nunca
// solicitadas pelo chat nem expostas ao navegador. Sem as variáveis, resultado
// honesto "não configurado"; a chamada real confirma que a chave de API é
// válida (não confirma por si só que o número está "Conectado" na Meta — isso
// é visto em /api/whatsapp/diagnostics via o último evento de webhook real).
async function checkYCloudWhatsAppConnection(): Promise<{
  ok: boolean;
  state: IntegrationConnectionState;
  message: string;
  accountLabel?: string;
}> {
  const apiKey = process.env.YCLOUD_API_KEY;
  const fromNumber = process.env.YCLOUD_WHATSAPP_FROM;
  if (!apiKey || !fromNumber) {
    const missing = [!apiKey ? 'YCLOUD_API_KEY' : null, !fromNumber ? 'YCLOUD_WHATSAPP_FROM' : null].filter(Boolean);
    return {
      ok: false,
      state: 'nao_configurado',
      message: `Integração oficial (YCloud) não configurada no ambiente. Variável(is) ausente(s): ${missing.join(', ')}.`,
    };
  }
  try {
    const resp = await fetch('https://api.ycloud.com/v2/balance', {
      headers: { 'X-API-Key': apiKey, Accept: 'application/json' },
    });
    const data = (await resp.json()) as { error?: { message?: string } };
    if (!resp.ok || data.error) {
      return {
        ok: false,
        state: 'erro',
        message: data.error?.message || `Falha ao verificar integração YCloud (HTTP ${resp.status}).`,
      };
    }
    return {
      ok: true,
      state: 'conectado',
      message: 'Integração YCloud verificada com sucesso (chave de API válida).',
      accountLabel: fromNumber,
    };
  } catch (err) {
    return {
      ok: false,
      state: 'erro',
      message: err instanceof Error ? err.message : 'Falha de rede ao verificar integração YCloud.',
    };
  }
}

// Envia uma mensagem de texto REAL via YCloud (Provedor de Soluções do WhatsApp
// Business/BSP, não mais a Graph API da Meta direto). Exige YCLOUD_API_KEY e
// YCLOUD_WHATSAPP_FROM como variáveis de ambiente do servidor — nunca aceita
// essas credenciais vindas do chat, do corpo da requisição ou de qualquer
// entrada do navegador.
async function sendWhatsAppMessage(
  to: string,
  text: string
): Promise<{ ok: boolean; externalId?: string; errorMessage?: string }> {
  const apiKey = process.env.YCLOUD_API_KEY;
  const fromNumber = process.env.YCLOUD_WHATSAPP_FROM;
  if (!apiKey || !fromNumber) {
    return {
      ok: false,
      errorMessage:
        'Integração do WhatsApp não configurada no ambiente (YCLOUD_API_KEY/YCLOUD_WHATSAPP_FROM ausentes).',
    };
  }
  try {
    const resp = await fetch('https://api.ycloud.com/v2/whatsapp/messages/sendDirectly', {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromNumber,
        to: to.startsWith('+') ? to : `+${to.replace(/\D/g, '')}`,
        type: 'text',
        text: { body: text },
      }),
    });
    const data = (await resp.json()) as {
      id?: string;
      wamid?: string;
      error?: { message?: string };
    };
    if (!resp.ok || data.error) {
      return { ok: false, errorMessage: data.error?.message || `Falha ao enviar (HTTP ${resp.status}).` };
    }
    return { ok: true, externalId: data.wamid || data.id };
  } catch (err) {
    return { ok: false, errorMessage: err instanceof Error ? err.message : 'Falha de rede ao enviar mensagem.' };
  }
}

// Envio de mensagem de TEMPLATE pré-aprovado pela Meta via YCloud — distinto de
// sendWhatsAppMessage (texto livre, só usado dentro da janela de 24h de uma conversa
// já aberta pelo cliente, como a Carla). Mandar marketing em massa fora dessa janela
// só é permitido pela política da Meta usando um template aprovado; nunca usar texto
// livre aqui. Formato idêntico ao da WhatsApp Cloud API oficial (a YCloud replica esse
// contrato como BSP) — não testável neste sandbox (api.ycloud.com inacessível daqui);
// precisa de validação com um template real já aprovado, direto em produção.
async function sendWhatsAppTemplateMessage(
  to: string,
  templateName: string,
  languageCode: string,
  bodyText: string,
  headerImageUrl?: string,
  bodyVariableName?: string
): Promise<{ ok: boolean; externalId?: string; errorMessage?: string }> {
  const apiKey = process.env.YCLOUD_API_KEY;
  const fromNumber = process.env.YCLOUD_WHATSAPP_FROM;
  if (!apiKey || !fromNumber) {
    return {
      ok: false,
      errorMessage:
        'Integração do WhatsApp não configurada no ambiente (YCLOUD_API_KEY/YCLOUD_WHATSAPP_FROM ausentes).',
    };
  }
  const components: Array<Record<string, unknown>> = [];
  if (headerImageUrl) {
    components.push({
      type: 'header',
      parameters: [{ type: 'image', image: { link: headerImageUrl } }],
    });
  }
  // Templates com variável NOMEADA (ex: "{{almofadas}}") exigem parameter_name no
  // parâmetro; templates com variável posicional ("{{1}}") não usam esse campo.
  components.push({
    type: 'body',
    parameters: [
      bodyVariableName
        ? { type: 'text', parameter_name: bodyVariableName, text: bodyText }
        : { type: 'text', text: bodyText },
    ],
  });
  try {
    const resp = await fetch('https://api.ycloud.com/v2/whatsapp/messages/sendDirectly', {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromNumber,
        to: to.startsWith('+') ? to : `+${to.replace(/\D/g, '')}`,
        type: 'template',
        template: {
          name: templateName,
          language: { code: languageCode },
          components,
        },
      }),
    });
    const data = (await resp.json()) as {
      id?: string;
      wamid?: string;
      error?: {
        message?: string;
        code?: number;
        error_subcode?: number;
        error_data?: { details?: string };
        fbtrace_id?: string;
      };
    };
    if (!resp.ok || data.error) {
      // A mensagem curta da Meta/YCloud (ex.: "(#100) Invalid parameter") quase nunca diz o
      // motivo real sozinha — sempre anexa a resposta bruta inteira (HTTP status incluso)
      // pra nunca perder a única pista disponível de diagnóstico, mesmo quando "parece"
      // que já tem uma mensagem.
      return {
        ok: false,
        errorMessage: `HTTP ${resp.status} — resposta bruta da YCloud: ${JSON.stringify(data)}`,
      };
    }
    return { ok: true, externalId: data.wamid || data.id };
  } catch (err) {
    return { ok: false, errorMessage: err instanceof Error ? err.message : 'Falha de rede ao enviar mensagem.' };
  }
}

// Endereço público do app para montar URLs de imagem que a Graph API consiga buscar
// de fora — nunca derivado de uma requisição, pois tarefas em segundo plano não têm
// uma. Sem isso configurado no ambiente, a publicação real falha honestamente.
function getPublicBaseUrl(): string | null {
  const url = process.env.APP_URL;
  return url && url.trim() ? url.trim().replace(/\/$/, '') : null;
}

// Publica de verdade no Instagram (Feed ou Stories) via Meta Graph API — fluxo oficial
// em 2 passos: cria o container de mídia, depois publica o container. META_ACCESS_TOKEN
// e META_IG_BUSINESS_ACCOUNT_ID são as MESMAS variáveis já usadas por
// checkIntegrationConnection('instagram') — nunca inventa nomes novos.
async function publishToInstagram(
  imagePublicUrl: string,
  caption: string,
  variant: 'feed' | 'stories'
): Promise<{ ok: boolean; externalId?: string; errorMessage?: string }> {
  const token = process.env.META_ACCESS_TOKEN;
  const igBusinessId = process.env.META_IG_BUSINESS_ACCOUNT_ID;
  if (!token || !igBusinessId) {
    return {
      ok: false,
      errorMessage:
        'Integração do Instagram não configurada no ambiente (META_ACCESS_TOKEN/META_IG_BUSINESS_ACCOUNT_ID ausentes).',
    };
  }
  try {
    const containerResp = await fetch(`https://graph.facebook.com/v20.0/${igBusinessId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        image_url: imagePublicUrl,
        caption,
        ...(variant === 'stories' ? { media_type: 'STORIES' } : {}),
        access_token: token,
      }),
    });
    const containerData = (await containerResp.json()) as { id?: string; error?: { message?: string } };
    if (!containerResp.ok || containerData.error || !containerData.id) {
      return {
        ok: false,
        errorMessage: containerData.error?.message || `Falha ao criar container de mídia (HTTP ${containerResp.status}).`,
      };
    }
    const publishResp = await fetch(`https://graph.facebook.com/v20.0/${igBusinessId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ creation_id: containerData.id, access_token: token }),
    });
    const publishData = (await publishResp.json()) as { id?: string; error?: { message?: string } };
    if (!publishResp.ok || publishData.error || !publishData.id) {
      return {
        ok: false,
        errorMessage: publishData.error?.message || `Falha ao publicar o container de mídia (HTTP ${publishResp.status}).`,
      };
    }
    return { ok: true, externalId: publishData.id };
  } catch (err) {
    return { ok: false, errorMessage: err instanceof Error ? err.message : 'Falha de rede ao publicar no Instagram.' };
  }
}

// Publica de verdade na Página do Facebook via Meta Graph API. META_ACCESS_TOKEN e
// META_PAGE_ID são as MESMAS variáveis já usadas por checkIntegrationConnection('facebook').
async function publishToFacebookPage(
  imagePublicUrl: string,
  caption: string
): Promise<{ ok: boolean; externalId?: string; errorMessage?: string }> {
  const token = process.env.META_ACCESS_TOKEN;
  const pageId = process.env.META_PAGE_ID;
  if (!token || !pageId) {
    return {
      ok: false,
      errorMessage: 'Integração do Facebook não configurada no ambiente (META_ACCESS_TOKEN/META_PAGE_ID ausentes).',
    };
  }
  try {
    const resp = await fetch(`https://graph.facebook.com/v20.0/${pageId}/photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: imagePublicUrl, caption, access_token: token }),
    });
    const data = (await resp.json()) as { id?: string; post_id?: string; error?: { message?: string } };
    if (!resp.ok || data.error || !(data.post_id || data.id)) {
      return { ok: false, errorMessage: data.error?.message || `Falha ao publicar (HTTP ${resp.status}).` };
    }
    return { ok: true, externalId: data.post_id || data.id };
  } catch (err) {
    return { ok: false, errorMessage: err instanceof Error ? err.message : 'Falha de rede ao publicar no Facebook.' };
  }
}

// Lista real e deduplicada de telefones de clientes cadastrados — usada como
// destinatários do disparo em massa via WhatsApp. Reaproveita store.clients (já
// deduplicado por findClientByPhoneOrName em todo o resto do sistema); nunca monta
// uma lista paralela. Não há hoje nenhum controle de opt-out/consentimento de
// marketing — todos os clientes cadastrados recebem.
function getBroadcastRecipientPhones(store: PersistentStore): string[] {
  const phones = (store.clients || [])
    .map((c) => normalizePhoneDigits(c.phone))
    .filter((p) => p.length >= 10);
  return Array.from(new Set(phones));
}

// Processa UMA mensagem inbound real do webhook do WhatsApp: identifica (ou
// cria) o atendimento pelo telefone, nunca duplica a mesma mensagem em
// reentregas do webhook (dedup por externalMessageId), identifica a campanha de
// origem SÓ quando a própria Meta informar um referral que bate com um
// referenceCode real já cadastrado — nunca por suposição a partir de um clique
// no anúncio, que não é mensagem do cliente. Também pode enfileirar uma resposta
// automática, mas só quando settings.carlaAutoReply.enabled estiver ligado e a
// conversa não estiver pausada para atendimento humano.
function handleInboundWhatsAppMessage(
  store: PersistentStore,
  value: {
    contacts?: Array<{ profile?: { name?: string }; referral?: Record<string, unknown> }>;
  },
  msg: Record<string, unknown>
): {
  status: 'processed' | 'duplicate' | 'ignored';
  attendanceId?: string;
  // Sinaliza quando backgroundTasks foi alterado SEM mudar de tamanho (ex.: payload
  // de uma tarefa pendente atualizado com a mensagem mais recente) — o chamador
  // transacional só grava backgroundTasks de volta no Firestore quando o tamanho do
  // array muda OU quando este flag vier true; sem isso, uma mutação em memória como
  // essa seria descartada silenciosamente ao final da transação.
  backgroundTasksMutatedInPlace?: boolean;
} {
  const externalMessageId = msg.id as string | undefined;
  const fromPhone = msg.from as string | undefined;
  if (!externalMessageId || !fromPhone) return { status: 'ignored' };

  if (!store.agentChats) store.agentChats = {};
  if (!store.agentChats['carla_atendimento']) store.agentChats['carla_atendimento'] = [];
  const carlaChat = store.agentChats['carla_atendimento'];

  if (carlaChat.some((m) => m.externalMessageId === externalMessageId && m.externalChannel === 'whatsapp')) {
    return { status: 'duplicate' }; // mesma mensagem já processada — webhook reentregue
  }

  const msgType = msg.type as string | undefined;
  const textBody = (msg.text as { body?: string } | undefined)?.body;
  const text = textBody || `[Mensagem do tipo "${msgType || 'desconhecido'}" recebida — anexo não processado automaticamente]`;

  const normalizedFrom = fromPhone.replace(/\D/g, '');
  let attendance = store.attendances.find((a) =>
    a.clientPhone && a.clientPhone.replace(/\D/g, '').endsWith(normalizedFrom.slice(-8))
  );

  const referral = (msg.referral as Record<string, unknown> | undefined) || value.contacts?.[0]?.referral;
  const sourceId = referral?.source_id as string | undefined;
  let originCampaignId: string | undefined;
  let originIdentified = false;
  if (sourceId && store.juliaData) {
    const matchingCampaign = store.juliaData.campaigns.find((c) => c.referenceCode === sourceId);
    if (matchingCampaign) {
      originCampaignId = matchingCampaign.projectId;
      originIdentified = true;
    }
  }

  if (!attendance) {
    const now = new Date();
    const count = nextAttendanceSequence(store);
    attendance = {
      id: `att-wa-${Date.now()}`,
      ownerId: 'system',
      attendanceNumber: `CI-2026-${String(count).padStart(4, '0')}`,
      status: 'Rascunho',
      currentStep: 1,
      clientName: value.contacts?.[0]?.profile?.name || 'Cliente via WhatsApp',
      clientPhone: fromPhone,
      // Neutro de propósito — a Carla ainda não conversou com o cliente pra saber
      // tipo de móvel/quantidade/medidas; assumir "Sofá"/"1 unidade" antes da
      // triagem induziria quem olhasse o atendimento a achar que já é dado
      // confirmado. Ela preenche de verdade via extractedFields (ver
      // executeBackgroundTask, case 'responder_whatsapp_com_ia').
      furnitureType: 'A definir',
      piecesCount: 'A definir',
      approxMeasurements: 'A definir',
      usageTime: '',
      reportedDefects: '',
      desiredService: '',
      previousReforms: '',
      fabricAndComfortPreference: 'não informado',
      notes: 'Atendimento iniciado automaticamente a partir de mensagem recebida pelo canal oficial do WhatsApp.',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      originChannel: 'whatsapp',
      originCampaignId,
      originIdentified: sourceId ? originIdentified : false,
      photos: [],
      leftRightReference: 'Olhando o móvel de frente',
      defectFindings: [],
      analysisLimitations: [],
      requestedAdditionalPhotos: [],
      aiPreliminarySummary: '',
      reviewCompleted: false,
      reviewerName: '',
      reviewerGeneralNotes: '',
      internalInspectionCompleted: false,
      reuseItems: [],
      foamInspection: {
        inspectedByWorkshop: false,
        permanentDeformation: 'Não avaliado',
        compressionReturn: 'Não avaliado',
        crumbling: 'Não avaliado',
        odor: 'Não avaliado',
        moisture: 'Não avaliado',
        workshopNotes: '',
      },
      materialConsumptionAndReworkAnalysis: '',
      proposals: [],
      selectedProposalTier: 'RECOMENDADA',
      budget: {
        items: [],
        cuttingPlanConfirmed: false,
        sellingPriceCents: null,
        paymentConditions: 'não informado',
        confirmedByResponsible: false,
      },
      opinion: {
        isPreliminary: true,
        structureStateSummary: 'não informado',
        damageExtentSummary: 'não informado',
        possibleRecoverySummary: 'não informado',
        reusableMaterialsSummary: 'não informado',
        complexityLevel: 'A confirmar na oficina',
        expectedResultSummary: 'não informado',
        conclusion: 'Dados insuficientes para concluir',
        reasons: 'Avaliação ainda não iniciada.',
        pendingFactors: 'Envio de fotos, análise de defeitos, inspeção interna e orçamento.',
        whatCouldChangeConclusion: 'Inspeção presencial na oficina e definição de custos.',
        clientPlainLanguageSummary: 'Avaliação em andamento.',
        recommendedNextStep: 'Concluir o cadastro e anexar fotos do móvel.',
      },
      hiddenDamages: [],
      auditHistory: [
        {
          id: `log-${Date.now()}`,
          timestamp: now.toISOString(),
          actor: 'Sistema (WhatsApp)',
          stage: 'Cadastro',
          action: 'Atendimento criado',
          details: 'Criado automaticamente a partir de mensagem recebida pelo canal oficial do WhatsApp.',
        },
      ],
      staleness: {
        defectsAnalysisNeedsReview: false,
        responsibleReviewNeedsUpdate: false,
        reuseNeedsReview: false,
        proposalNeedsReview: false,
        opinionNeedsReview: false,
      },
      handoffHistory: [],
      deskStatus: 'em_andamento',
      currentDesk: 'carla_atendimento',
    };
    store.attendances.push(attendance);
  } else if (originCampaignId && !attendance.originIdentified) {
    attendance.originChannel = 'whatsapp';
    attendance.originCampaignId = originCampaignId;
    attendance.originIdentified = true;
  }

  carlaChat.push({
    // Determinístico a partir do externalMessageId (não mais tempo+aleatório)
    // — necessário para a recuperação de racha em
    // claimWhatsAppMessagesTransactionally poder checar se esta mensagem
    // específica já foi gravada antes de decidir se uma reivindicação
    // "já existente" é uma reentrega legítima ou um racha para completar.
    id: `cmsg-wa-${externalMessageId}`,
    deskId: 'carla_atendimento',
    sender: 'user',
    agentName: attendance.clientName || 'Cliente via WhatsApp',
    text,
    modality: 'texto',
    timestamp: new Date().toISOString(),
    attendanceId: attendance.id,
    externalChannel: 'whatsapp',
    externalMessageId,
  });

  let backgroundTasksMutatedInPlace = false;
  const autoReply = store.settings.carlaAutoReply;
  const isPaused = autoReply?.pausedConversationIds?.includes(attendance.id);
  if (autoReply?.enabled && !isPaused) {
    // Se o cliente manda várias mensagens em sequência rápida (ex.: "Oi" e "Boa noite"
    // com poucos segundos de diferença), cada uma chega como um webhook separado — sem
    // esta checagem, cada uma virava sua própria BackgroundTask, e o agendador processava
    // as duas quase juntas, gerando DUAS respostas da Carla quase repetidas pro cliente
    // (confirmado em produção: respostas em duplicata gerando a impressão de bot quebrado).
    // Se já existe uma tarefa deste tipo ainda não executada para o MESMO atendimento,
    // não cria outra — só atualiza qual é a mensagem mais recente, porque a tarefa
    // pendente recarrega o histórico completo (incluindo esta mensagem) na hora de
    // executar, então uma resposta só já cobre as mensagens acumuladas.
    if (!Array.isArray(store.backgroundTasks)) store.backgroundTasks = [];
    const pendingReplyTask = store.backgroundTasks.find(
      (t) =>
        t.type === 'responder_whatsapp_com_ia' &&
        t.relatedOrderId === attendance.id &&
        t.status === 'na_fila'
    );
    if (pendingReplyTask) {
      pendingReplyTask.payload = {
        ...(pendingReplyTask.payload || {}),
        to: fromPhone,
        attendanceId: attendance.id,
        inboundText: text,
      };
      backgroundTasksMutatedInPlace = true;
    } else {
      // Payload mínimo de propósito — o contexto completo (conversa, dados já
      // coletados, se há preço homologado) é recarregado FRESCO na hora de
      // executar (ver executeBackgroundTask, case 'responder_whatsapp_com_ia'),
      // nunca congelado aqui no momento do webhook.
      createBackgroundTask(store, {
        type: 'responder_whatsapp_com_ia',
        agentId: 'carla_atendimento',
        action: `Responder mensagem de ${attendance.clientName} via WhatsApp (com IA)`,
        authorization: 'Resposta automática autorizada em Configurações > Atendimento automático da Carla',
        scheduledFor: new Date().toISOString(),
        relatedOrderId: attendance.id,
        idempotencyKey: `wa-reply-${externalMessageId}`,
        payload: {
          to: fromPhone,
          attendanceId: attendance.id,
          inboundText: text,
        },
      });
    }
  }

  return { status: 'processed', attendanceId: attendance.id, backgroundTasksMutatedInPlace };
}

// Mantém só os registros mais recentes do diagnóstico de webhook — nunca guarda
// token/segredo nem o corpo bruto do evento, só o suficiente para diagnosticar.
const WHATSAPP_WEBHOOK_LOG_MAX = 50;
function recordWhatsAppWebhookEvent(store: PersistentStore, entry: Omit<WhatsAppWebhookLogEntry, 'id' | 'receivedAt'>): void {
  if (!store.whatsappWebhookLog) store.whatsappWebhookLog = [];
  store.whatsappWebhookLog.unshift({
    id: `wal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    receivedAt: new Date().toISOString(),
    ...entry,
  });
  if (store.whatsappWebhookLog.length > WHATSAPP_WEBHOOK_LOG_MAX) {
    store.whatsappWebhookLog.length = WHATSAPP_WEBHOOK_LOG_MAX;
  }
}

// Executa UMA tarefa já marcada como 'executando'. Lança erro em caso de falha —
// quem chama é responsável por capturar e registrar errorMessage/status.
async function executeBackgroundTask(
  store: PersistentStore,
  task: BackgroundTask
): Promise<string> {
  switch (task.type) {
    case 'verificar_integracao': {
      const channel = task.channel || 'whatsapp';
      const result = await checkIntegrationConnection(channel);
      if (!store.settings.integrations) store.settings.integrations = {};
      store.settings.integrations[channel] = {
        state: result.state,
        lastCheckedAt: new Date().toISOString(),
        errorMessage: result.ok ? undefined : result.message,
        accountLabel: result.accountLabel,
      };
      if (!result.ok) throw new Error(result.message);
      return result.message;
    }
    case 'publicar_campanha': {
      const scheduleItemId = task.payload?.scheduleItemId as string | undefined;
      const scheduleItem = scheduleItemId
        ? store.juliaData?.campaigns.find((c) => c.id === scheduleItemId)
        : undefined;
      if (!scheduleItem) {
        throw new Error('Item de agenda não encontrado — a campanha pode ter sido removida ou editada.');
      }
      const project = scheduleItem.projectId
        ? store.juliaData?.projects.find((p) => p.id === scheduleItem.projectId)
        : undefined;
      const now = new Date().toISOString();

      // "Status" do WhatsApp nunca tem endpoint de publicação em nenhuma API oficial —
      // não existe o que conectar aqui. Sempre manual, nunca uma tentativa real.
      if (scheduleItem.channel === 'WhatsApp Status') {
        scheduleItem.status = 'Com Erro';
        scheduleItem.integrationNote =
          'O Status do WhatsApp não tem endpoint de publicação em nenhuma API oficial — nenhuma integração consegue automatizar esse canal. Envio manual obrigatório.';
        throw new Error(scheduleItem.integrationNote);
      }

      if (scheduleItem.channel === 'Instagram Feed' || scheduleItem.channel === 'Instagram Stories') {
        const baseUrl = getPublicBaseUrl();
        const photo = scheduleItem.photoId
          ? store.juliaData?.photos.find((p) => p.id === scheduleItem.photoId)
          : undefined;
        if (!baseUrl) {
          scheduleItem.integrationNote =
            'APP_URL não configurado no ambiente — não é possível montar a URL pública da imagem para a Graph API.';
          throw new Error(scheduleItem.integrationNote);
        }
        if (!photo) {
          scheduleItem.integrationNote = 'Nenhuma foto real vinculada a este item da agenda — não é possível publicar sem imagem.';
          throw new Error(scheduleItem.integrationNote);
        }
        const caption =
          (scheduleItem.channel === 'Instagram Stories'
            ? project?.socialMediaVersions?.instagramStories
            : project?.socialMediaVersions?.instagramFeed) ||
          project?.copyText ||
          scheduleItem.captionPreview;
        const result = await publishToInstagram(
          `${baseUrl}${photo.imageUrl}`,
          caption,
          scheduleItem.channel === 'Instagram Stories' ? 'stories' : 'feed'
        );
        if (!result.ok) {
          scheduleItem.status = 'Com Erro';
          scheduleItem.integrationNote = result.errorMessage || 'Falha ao publicar no Instagram.';
          throw new Error(scheduleItem.integrationNote);
        }
        scheduleItem.status = 'Concluída';
        scheduleItem.externalConfirmation = {
          confirmedAt: now,
          externalId: result.externalId,
          source: 'Meta Graph API (Instagram)',
        };
        scheduleItem.integrationNote = `Publicado com sucesso no Instagram (id: ${result.externalId || 'não informado'}).`;
        return scheduleItem.integrationNote;
      }

      if (scheduleItem.channel === 'Facebook') {
        const baseUrl = getPublicBaseUrl();
        const photo = scheduleItem.photoId
          ? store.juliaData?.photos.find((p) => p.id === scheduleItem.photoId)
          : undefined;
        if (!baseUrl) {
          scheduleItem.integrationNote =
            'APP_URL não configurado no ambiente — não é possível montar a URL pública da imagem para a Graph API.';
          throw new Error(scheduleItem.integrationNote);
        }
        if (!photo) {
          scheduleItem.integrationNote = 'Nenhuma foto real vinculada a este item da agenda — não é possível publicar sem imagem.';
          throw new Error(scheduleItem.integrationNote);
        }
        const caption = project?.socialMediaVersions?.facebook || project?.copyText || scheduleItem.captionPreview;
        const result = await publishToFacebookPage(`${baseUrl}${photo.imageUrl}`, caption);
        if (!result.ok) {
          scheduleItem.status = 'Com Erro';
          scheduleItem.integrationNote = result.errorMessage || 'Falha ao publicar no Facebook.';
          throw new Error(scheduleItem.integrationNote);
        }
        scheduleItem.status = 'Concluída';
        scheduleItem.externalConfirmation = {
          confirmedAt: now,
          externalId: result.externalId,
          source: 'Meta Graph API (Facebook)',
        };
        scheduleItem.integrationNote = `Publicado com sucesso no Facebook (id: ${result.externalId || 'não informado'}).`;
        return scheduleItem.integrationNote;
      }

      // 'Lista de Transmissão WhatsApp': dispara o template aprovado, individualmente,
      // pra cada cliente real cadastrado — nunca texto livre (violaria a política da
      // Meta fora da janela de 24h de conversa).
      const template = store.settings.juliaWhatsappBroadcastTemplate;
      if (!template || !template.name) {
        scheduleItem.integrationNote =
          'Nenhum template de WhatsApp aprovado configurado em Configurações — configure o nome do template antes de agendar o disparo automático.';
        throw new Error(scheduleItem.integrationNote);
      }
      const recipients = getBroadcastRecipientPhones(store);
      if (recipients.length === 0) {
        scheduleItem.integrationNote = 'Nenhum cliente cadastrado com telefone válido para o disparo.';
        throw new Error(scheduleItem.integrationNote);
      }
      const bodyText = project?.socialMediaVersions?.whatsappMessage || project?.copyText || scheduleItem.captionPreview;
      const baseUrl = getPublicBaseUrl();
      const photo = scheduleItem.photoId
        ? store.juliaData?.photos.find((p) => p.id === scheduleItem.photoId)
        : undefined;
      const headerImageUrl = template.hasImageHeader && baseUrl && photo ? `${baseUrl}${photo.imageUrl}` : undefined;

      let successCount = 0;
      for (const phone of recipients) {
        const result = await sendWhatsAppTemplateMessage(
          phone,
          template.name,
          template.languageCode || 'pt_BR',
          bodyText,
          headerImageUrl,
          template.bodyVariableName
        );
        if (result.ok) successCount++;
      }

      scheduleItem.integrationNote = `Disparo via template "${template.name}": ${successCount}/${recipients.length} destinatário(s) alcançado(s).`;
      if (successCount === 0) {
        scheduleItem.status = 'Com Erro';
        throw new Error(scheduleItem.integrationNote);
      }
      scheduleItem.status = 'Concluída';
      scheduleItem.externalConfirmation = {
        confirmedAt: now,
        source: 'YCloud (template WhatsApp)',
      };
      return scheduleItem.integrationNote;
    }
    case 'enviar_resposta_whatsapp': {
      const status = store.settings.integrations?.whatsapp;
      if (!status || status.state !== 'conectado') {
        throw new Error(
          'Integração oficial do WhatsApp não está conectada. Não é possível enviar resposta automática — use o compartilhamento manual.'
        );
      }
      const to = (task.payload?.to as string) || '';
      const text = (task.payload?.text as string) || '';
      if (!to || !text) {
        throw new Error('Tarefa sem telefone/texto de destino — não há o que enviar.');
      }
      const result = await sendWhatsAppMessage(to, text);
      if (!result.ok) throw new Error(result.errorMessage || 'Falha ao enviar mensagem.');

      if (task.relatedOrderId) {
        if (!store.agentChats) store.agentChats = {};
        if (!store.agentChats['carla_atendimento']) store.agentChats['carla_atendimento'] = [];
        store.agentChats['carla_atendimento'].push({
          id: `cmsg-wa-${Date.now()}`,
          deskId: 'carla_atendimento',
          sender: 'agent',
          agentName: 'Carla',
          text,
          modality: 'texto',
          timestamp: new Date().toISOString(),
          attendanceId: task.relatedOrderId,
          externalChannel: 'whatsapp',
          externalMessageId: result.externalId,
        });
      }
      return `Mensagem enviada ao canal oficial do WhatsApp (id externo: ${result.externalId || 'não informado'}).`;
    }
    case 'responder_whatsapp_com_ia': {
      const status = store.settings.integrations?.whatsapp;
      if (!status || status.state !== 'conectado') {
        throw new Error(
          'Integração oficial do WhatsApp não está conectada. Não é possível enviar resposta automática — use o compartilhamento manual.'
        );
      }
      // Defesa em profundidade: as configurações podem ter mudado entre o
      // momento em que o webhook enfileirou esta tarefa e agora.
      const autoReply = store.settings.carlaAutoReply;
      const attendanceId = (task.payload?.attendanceId as string) || task.relatedOrderId || '';
      const to = (task.payload?.to as string) || '';
      const inboundText = (task.payload?.inboundText as string) || '';
      if (!attendanceId || !to) {
        throw new Error('Tarefa sem atendimento/telefone de destino — não há o que responder.');
      }
      if (!autoReply?.enabled || autoReply.pausedConversationIds?.includes(attendanceId)) {
        return 'Resposta automática desligada ou conversa pausada para atendimento humano desde que esta tarefa foi criada — nada enviado.';
      }

      const attendance = store.attendances.find((a) => a.id === attendanceId);
      if (!attendance) {
        throw new Error(`Atendimento ${attendanceId} não encontrado — não há o que responder.`);
      }

      const repliesLast24h = countCarlaWhatsAppRepliesLast24h(store, attendanceId);
      if (repliesLast24h >= CARLA_WHATSAPP_MAX_REPLIES_PER_DAY) {
        attendance.notes = `${attendance.notes ? attendance.notes + '\n' : ''}[${new Date().toISOString()}] Resposta automática via WhatsApp pulada: limite de ${CARLA_WHATSAPP_MAX_REPLIES_PER_DAY} mensagens/24h atingido — revisão humana necessária.`;
        return `Limite de ${CARLA_WHATSAPP_MAX_REPLIES_PER_DAY} respostas automáticas em 24h atingido para este atendimento — nada enviado, sinalizado para revisão humana.`;
      }

      const factualContext = buildCarlaWhatsAppFactualContext(store, attendance);
      const historyTranscript = buildCarlaWhatsAppHistoryTranscript(store, attendanceId);
      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';

      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts: [
          {
            text: `${factualContext}\n\nHISTÓRICO DA CONVERSA COM ESTE CLIENTE PELO WHATSAPP:\n${historyTranscript}\n\nMENSAGEM MAIS RECENTE DO CLIENTE:\n"${inboundText}"`,
          },
        ],
        systemInstruction: CARLA_WHATSAPP_SYSTEM_INSTRUCTION,
        responseSchema: convertSchemaToJsonSchema(CARLA_WHATSAPP_RESPONSE_SCHEMA),
        lockKey: `carla-wa-${attendanceId}`,
      });

      const parsed = JSON.parse(response.text || '{}');
      const hasConfirmedPrice = getConfirmedPriceCents(attendance) != null;
      const coerced = validateAndCoerceCarlaWhatsAppOutput(parsed, hasConfirmedPrice);

      // 1. Aplica só os campos que o cliente de fato disse — ação de baixo risco,
      //    é a mesma coisa que o atendimento manual registraria.
      const now = new Date().toISOString();
      let anyFieldApplied = false;
      for (const [key, value] of Object.entries(coerced.extractedFields)) {
        (attendance as unknown as Record<string, unknown>)[key] = value;
        anyFieldApplied = true;
      }
      if (coerced.requestTypeDetected !== 'indefinido' && attendance.requestType !== coerced.requestTypeDetected) {
        attendance.requestType = coerced.requestTypeDetected;
        anyFieldApplied = true;
      }
      if (anyFieldApplied) {
        attendance.updatedAt = now;
        attendance.auditHistory.unshift({
          id: `aud-${Date.now()}`,
          timestamp: now,
          actor: 'Carla (IA — WhatsApp)',
          stage: 'Atendimento',
          action: 'Dados atualizados a partir da conversa no WhatsApp',
          details: `Campos preenchidos a partir do que o cliente relatou: ${Object.keys(coerced.extractedFields).join(', ') || 'classificação do pedido'}.`,
        });
      }

      // 2. Compra de produto pronto não tem mesa técnica pra encaminhar (Juliano
      //    trabalha com catálogo/venda direta, não com o pipeline de atendimento) —
      //    vira um lead acionável em vez de um handoff técnico. Atendimento continua
      //    com a Carla.
      if (coerced.readyForHandoff && coerced.requestTypeDetected === 'compra_produto') {
        createProductSaleLead(store, {
          clientName: attendance.clientName,
          clientPhone: attendance.clientPhone,
          interestDescription: coerced.handoffSummary || 'Cliente demonstrou interesse em comprar produto pronto pelo WhatsApp.',
          sourceAttendanceId: attendance.id,
          sourceAttendanceNumber: attendance.attendanceNumber,
        });
        attendance.notes = `${attendance.notes ? attendance.notes + '\n' : ''}[${now}] Repassado como lead de venda pro Juliano (produto pronto): ${coerced.handoffSummary || 'ver conversa do WhatsApp'}.`;
      }

      // 3. Encaminha sozinha pra mesa técnica quando a triagem está completa — mas
      //    a decisão de "está completa" NUNCA confia só no readyForHandoff
      //    autorreportado pela IA (ela pode errar, e já teve caso real de travar
      //    perguntando a mesma coisa). O gate de verdade é a checagem de campos
      //    reais abaixo; readyForHandoff da IA só evita adiantar a transferência
      //    no meio de uma pergunta ainda em aberto.
      if (
        coerced.readyForHandoff &&
        (coerced.requestTypeDetected === 'reforma' || coerced.requestTypeDetected === 'fabricacao_nova') &&
        attendance.currentDesk === 'carla_atendimento'
      ) {
        const { ready } = isAttendanceReadyForTechnicalHandoff(attendance);
        if (ready) {
          const toDesk: DepartmentId = coerced.requestTypeDetected === 'fabricacao_nova' ? 'lucas_projetos' : 'pedro_avaliacao';
          initializeVisitSchedulingIfNeeded(attendance);
          createOrderHandoff(store, attendance, {
            fromDesk: 'carla_atendimento',
            toDesk,
            reason: 'Encaminhamento automático pela Carla (IA) após coleta inicial via WhatsApp',
            completedSummary: coerced.handoffSummary || 'Triagem inicial concluída via WhatsApp.',
            pendingItems: coerced.pendingItemsForHandoff,
            nextActionExpected:
              toDesk === 'lucas_projetos'
                ? 'Elaborar projeto de fabricação nova.'
                : 'Agendar visita técnica para levantar medidas e detalhes da reforma.',
          });
        }
      }

      // 4. Reclamação detectada: Carla para de responder sozinha nesta conversa
      //    — reaproveita o mesmo campo que já existe pra um humano assumir.
      if (coerced.complaintDetected) {
        if (!autoReply.pausedConversationIds) autoReply.pausedConversationIds = [];
        if (!autoReply.pausedConversationIds.includes(attendanceId)) {
          autoReply.pausedConversationIds.push(attendanceId);
        }
        if (!attendance.complaints) attendance.complaints = [];
        attendance.complaints.push({
          id: `cmp-${Date.now()}`,
          createdAt: now,
          description: inboundText || 'Reclamação identificada pela Carla durante conversa no WhatsApp.',
          urgency: 'normal',
          status: 'aberta',
        });
      }

      // 5. Envia a resposta já validada (nunca o texto cru do modelo sem passar
      //    pela trava de preço acima) pelo mesmo caminho de sempre.
      const result = await sendWhatsAppMessage(to, coerced.replyText);
      if (!result.ok) throw new Error(result.errorMessage || 'Falha ao enviar mensagem.');

      if (!store.agentChats) store.agentChats = {};
      if (!store.agentChats['carla_atendimento']) store.agentChats['carla_atendimento'] = [];
      store.agentChats['carla_atendimento'].push({
        id: `cmsg-wa-${Date.now()}`,
        deskId: 'carla_atendimento',
        sender: 'agent',
        agentName: 'Carla',
        text: coerced.replyText,
        modality: 'texto',
        timestamp: now,
        attendanceId,
        externalChannel: 'whatsapp',
        externalMessageId: result.externalId,
      });

      return `Resposta da Carla (IA) enviada ao WhatsApp (id externo: ${result.externalId || 'não informado'})${
        coerced.priceOverrideApplied ? ' — ATENÇÃO: o texto original do modelo citava valor sem orçamento homologado; substituído pelo fallback seguro.' : ''
      }.`;
    }
    case 'iniciar_campanha_paga': {
      const proposalId = task.payload?.paidAdProposalId as string | undefined;
      const proposal = proposalId
        ? store.juliaData?.paidAdProposals?.find((p) => p.id === proposalId)
        : undefined;
      if (!proposal) {
        throw new Error('Proposta de anúncio pago não encontrada — pode ter sido removida.');
      }

      const connCheck = await checkPaidAdsIntegrationConnection();
      if (!connCheck.ok) {
        proposal.status = 'aguardando_integracao';
        proposal.integrationNote = connCheck.message;
        throw new Error(connCheck.message);
      }

      // A proposta nasce vinculada ao projeto (campanha) da Júlia, não necessariamente
      // a um item específico da agenda — "Propor Anúncio Pago" (Etapa 11) nunca pede
      // pra escolher um post exato, só a campanha. O projeto já tem tudo que precisa
      // (copyText/headline/fotos selecionadas); scheduleItem é só um complemento
      // opcional (ex.: para o código de referência), quando existir.
      const project = store.juliaData?.projects.find((p) => p.id === proposal.projectId);
      if (!project) {
        proposal.status = 'falhou';
        proposal.integrationNote =
          'A campanha vinculada a esta proposta não foi encontrada — pode ter sido removida.';
        throw new Error(proposal.integrationNote);
      }
      const scheduleItem = proposal.campaignScheduleItemId
        ? store.juliaData?.campaigns.find((c) => c.id === proposal.campaignScheduleItemId)
        : undefined;

      const caption = project.copyText || project.adFeedText || scheduleItem?.captionPreview;
      const headline = project.headline || project.ctaButtonText || scheduleItem?.title || 'Castros Interiores';
      // Usa TODAS as fotos já selecionadas no projeto da Júlia (já estão no app, sem
      // precisar de upload manual na Meta) — mais de uma vira automaticamente um
      // anúncio em carrossel, uma só vira imagem única (ver launchMetaPaidAdCampaign).
      const photoIds =
        project.selectedPhotoIds && project.selectedPhotoIds.length > 0
          ? project.selectedPhotoIds
          : scheduleItem?.photoId
            ? [scheduleItem.photoId]
            : [];
      const photos = photoIds
        .map((id) => store.juliaData?.photos.find((p) => p.id === id))
        .filter((p): p is JuliaMarketingPhoto => Boolean(p));
      const baseUrl = getPublicBaseUrl();
      if (!baseUrl) {
        proposal.status = 'falhou';
        proposal.integrationNote = 'APP_URL não configurado no ambiente — não é possível montar a URL pública da imagem para a Graph API.';
        throw new Error(proposal.integrationNote);
      }
      if (photos.length === 0) {
        proposal.status = 'falhou';
        proposal.integrationNote = 'Nenhuma foto real selecionada nesta campanha — não é possível criar o anúncio sem imagem.';
        throw new Error(proposal.integrationNote);
      }
      if (!caption) {
        proposal.status = 'falhou';
        proposal.integrationNote = 'Nenhum texto publicitário encontrado nesta campanha — gere o texto (Etapa 5) antes de propor o anúncio pago.';
        throw new Error(proposal.integrationNote);
      }
      const whatsappPhoneDigits = buildWhatsAppClickDigits(project.whatsappDirectNumber || store.settings.phoneWhatsapp);
      if (!whatsappPhoneDigits) {
        proposal.status = 'falhou';
        proposal.integrationNote =
          'Nenhum telefone de WhatsApp configurado (nem na campanha, nem em Configurações) — não é possível montar o link do anúncio.';
        throw new Error(proposal.integrationNote);
      }

      const result = await launchMetaPaidAdCampaign({
        proposal,
        caption,
        headline,
        imagePublicUrls: photos.map((p) => `${baseUrl}${p.imageUrl}`),
        whatsappPhoneDigits,
        referenceCode: scheduleItem?.referenceCode,
      });

      // Guarda qualquer id externo já criado, mesmo em falha parcial (ex.: campanha
      // criada mas conjunto de anúncios falhou) — nunca perder rastro do que já
      // existe de verdade na Meta, pra não duplicar numa nova tentativa às cegas.
      if (result.externalCampaignId) proposal.externalCampaignId = result.externalCampaignId;
      if (result.externalAdSetId) proposal.externalAdSetId = result.externalAdSetId;
      if (result.externalCreativeId) proposal.externalCreativeId = result.externalCreativeId;
      if (result.externalAdId) proposal.externalAdId = result.externalAdId;

      if (!result.ok) {
        proposal.status = 'falhou';
        proposal.integrationNote = result.errorMessage || 'Falha desconhecida ao criar a campanha na Meta.';
        throw new Error(proposal.integrationNote);
      }

      proposal.status = 'pausado';
      proposal.integrationNote = result.note || 'Campanha criada com sucesso na Meta, em modo pausado.';
      return proposal.integrationNote;
    }
    case 'rodar_avaliacao_reaproveitamento': {
      const attendanceId = task.payload?.attendanceId as string | undefined;
      const attendance = attendanceId ? store.attendances.find((a) => a.id === attendanceId) : undefined;
      if (!attendance) {
        throw new Error('Atendimento não encontrado — pode ter sido removido.');
      }
      const result = await runReuseAnalysisForAttendance(store, attendance);
      if (!result.ok) {
        throw new Error(result.errorMessage);
      }
      return `Avaliação de reaproveitamento gerada automaticamente (modelo ${result.modelName}).`;
    }
    default:
      throw new Error(`Tipo de tarefa desconhecido: ${task.type}`);
  }
}

// Varredura automática do fluxo de reforma — roda a cada chamada de
// /api/tasks/process-due (Cloud Scheduler, a cada minuto), portanto 100% no
// servidor, nunca dependente de alguém manter uma tela aberta. Cobre três elos
// que antes exigiam clique humano puramente mecânico (sem decisão de negócio
// nova): Carla→Pedro/Lucas, rodar a avaliação de reaproveitamento do Pedro, e
// enviar a lista aprovada pra Ana. As aprovações humanas genuínas (revisão do
// responsável, "Lista Aprovada", cotação da Ana, aprovação da Mila) continuam
// exigindo a ação humana de sempre — esta função só EXECUTA o que a aprovação
// já liberou, nunca substitui a decisão em si.
function autoAdvanceAttendances(store: PersistentStore): string[] {
  const logs: string[] = [];
  const now = new Date().toISOString();

  // 1. Carla → Pedro/Lucas, validado por campos reais (não pelo autorrelato da
  //    IA, que só se aplica no caminho do WhatsApp). Cobre também atendimentos
  //    criados manualmente, que antes só saíam da Carla pelo botão "Transferir".
  for (const attendance of store.attendances) {
    if (attendance.currentDesk !== 'carla_atendimento') continue;
    if (attendance.requestType !== 'reforma' && attendance.requestType !== 'fabricacao_nova') continue;
    const { ready } = isAttendanceReadyForTechnicalHandoff(attendance);
    if (!ready) continue;

    const toDesk: DepartmentId = attendance.requestType === 'fabricacao_nova' ? 'lucas_projetos' : 'pedro_avaliacao';
    initializeVisitSchedulingIfNeeded(attendance);
    createOrderHandoff(store, attendance, {
      fromDesk: 'carla_atendimento',
      toDesk,
      reason: 'Encaminhamento automático — dados obrigatórios já completos.',
      completedSummary: 'Triagem inicial concluída.',
      nextActionExpected:
        toDesk === 'lucas_projetos'
          ? 'Elaborar projeto de fabricação nova.'
          : 'Agendar visita técnica para levantar medidas e detalhes da reforma.',
    });
    logs.push(`${attendance.attendanceNumber}: Carla → ${toDesk} (dados obrigatórios completos).`);
  }

  // 2. Roda a avaliação de reaproveitamento do Pedro sozinha quando a revisão do
  //    responsável (aprovação humana genuína) já foi confirmada e há pelo menos
  //    uma foto salva — antes só rodava com clique em "Gerar Avaliação...".
  //    idempotencyKey estável por atendimento evita enfileirar duas vezes
  //    enquanto uma already está na_fila/executando.
  for (const attendance of store.attendances) {
    if (attendance.currentDesk !== 'pedro_avaliacao') continue;
    if (attendance.orderType === 'Fabricação') continue;
    if (!attendance.reviewCompleted) continue;
    if ((attendance.reuseItems || []).length > 0) continue;
    const hasSavedPhoto = (attendance.photos || []).some((p) => p.uploadStatus === 'saved');
    if (!hasSavedPhoto) continue;

    // createBackgroundTask só deduplica contra tarefas que AINDA NÃO terminaram em
    // falha — próprio para o botão humano de "tentar de novo" (paid-ads), mas errado
    // aqui: sem esta checagem extra, uma falha real (ex.: chave de IA ausente,
    // encontrado em teste) faria a varredura recriar a MESMA tarefa a cada minuto
    // pra sempre. Automático tenta UMA vez; se falhar, fica visível como pendência
    // pro responsável rodar manualmente (botão "Gerar Avaliação..." continua
    // funcionando, é uma rota separada).
    const idempotencyKey = `reuse-analysis-${attendance.id}`;
    const alreadyAttempted = (store.backgroundTasks || []).some((t) => t.idempotencyKey === idempotencyKey);
    if (alreadyAttempted) continue;

    const task = createBackgroundTask(store, {
      type: 'rodar_avaliacao_reaproveitamento',
      agentId: 'pedro_avaliacao',
      action: `Rodar avaliação de reaproveitamento automática (${attendance.attendanceNumber})`,
      authorization: 'Revisão do responsável já confirmada — execução automática do passo mecânico.',
      scheduledFor: now,
      relatedOrderId: attendance.id,
      idempotencyKey,
      payload: { attendanceId: attendance.id },
    });
    if (task.status === 'na_fila') {
      logs.push(`${attendance.attendanceNumber}: avaliação de reaproveitamento enfileirada automaticamente.`);
    }
  }

  // 3. Envia a lista de materiais pra Ana sozinho assim que o responsável marca
  //    "Lista Aprovada" — antes esse checkbox era decorativo (não disparava
  //    nada) e exigia um segundo clique separado em "Enviar Pedido de Compra".
  //    Dedup por materialsListId+revision: nunca reenvia a mesma revisão.
  for (const attendance of store.attendances) {
    if (attendance.currentDesk !== 'pedro_avaliacao') continue;
    const latestList = (attendance.materialsLists || [])[(attendance.materialsLists || []).length - 1];
    if (!latestList || latestList.status !== 'Lista aprovada' || latestList.items.length === 0) continue;
    const alreadySent = (attendance.purchaseRequests || []).some(
      (pr) => pr.materialsListId === latestList.id && pr.materialsListRevision === latestList.revision
    );
    if (alreadySent) continue;

    const result = createPurchaseRequestForLatestMaterialsList(store, attendance, {
      sourcingNotes: 'Enviado automaticamente ao aprovar a lista de materiais.',
      actor: attendance.reviewerName || 'Pedro (Avaliação Técnica)',
    });
    if (result.ok) {
      logs.push(`${attendance.attendanceNumber}: pedido de compra ${result.purchaseRequest.id} enviado automaticamente para Ana.`);
    }
  }

  // 4. Rede de segurança equivalente ao passo 3, mas para Fabricação Nova (Lucas):
  //    normalmente o envio já acontece dentro de /technical-plan/release, mas se
  //    por algum motivo um plano ficar "Liberado pelo responsável" sem pedido de
  //    compra correspondente (ex.: versão antiga do código, falha pontual), esta
  //    varredura resolve sozinha no próximo minuto. Dedup pelo mesmo par
  //    materialsListId (= plan.id) + materialsListRevision.
  for (const attendance of store.attendances) {
    if (attendance.orderType !== 'Fabricação') continue;
    const plan = attendance.manufacturingData;
    if (!plan || plan.planStatus !== 'Liberado pelo responsável') continue;
    const materials = plan.materialRequirements || plan.materials || [];
    if (materials.length === 0) continue;
    const versionMatch = (plan.version || 'v1.0').match(/[\d.]+/);
    const planRevisionNumber = versionMatch ? Math.round(parseFloat(versionMatch[0]) * 10) : 10;
    const planId = plan.id || `mfg-${attendance.id}`;
    const alreadySent = (attendance.purchaseRequests || []).some(
      (pr) => pr.materialsListId === planId && pr.materialsListRevision === planRevisionNumber
    );
    if (alreadySent) continue;

    const result = createPurchaseRequestForManufacturingProject(store, attendance, {
      sourcingNotes: 'Enviado automaticamente ao liberar o plano técnico de fabricação.',
      actor: plan.planLiberatedByName || 'Tapeceiro Técnico',
    });
    if (result.ok) {
      plan.purchasingHandoffStatus = 'Encaminhado para Compras';
      plan.purchasingHandoffAt = now;
      logs.push(`${attendance.attendanceNumber}: pedido de compra ${result.purchaseRequest.id} (fabricação) enviado automaticamente para Ana.`);
    }
  }

  // 5. Regra de "sem retorno" configurada (WorkshopSettings.noResponseClosureRule) —
  //    NUNCA encerra sozinha. Silêncio do cliente não comprova desistência; só
  //    gera uma pendência de confirmação pro responsável quando o atendimento está
  //    "aguardando cliente" há mais dias que o prazo configurado E já houve pelo
  //    menos o número mínimo de tentativas de contato registradas manualmente.
  //    Desligada por padrão — precisa ser configurada explicitamente.
  const rule = store.settings?.noResponseClosureRule;
  if (rule?.enabled) {
    for (const attendance of store.attendances) {
      if (attendance.closure) continue;
      if (attendance.closurePendency) continue;
      if (deriveAttendanceStage(attendance) !== 'aguardando_cliente') continue;

      const contactAttempts = attendance.contactAttempts || [];
      if (contactAttempts.length < rule.minContactAttempts) continue;

      // Nunca usa attendance.updatedAt como base: esse campo é tocado por
      // qualquer automação do sistema (handoff, cotação, etc.), não só por um
      // sinal real do cliente — usaria isso pra "resetar" o relógio de
      // silêncio sem o cliente ter feito nada. Só a última tentativa de
      // contato registrada manualmente conta; sem nenhuma (minContactAttempts
      // configurado como 0), cai no createdAt como única referência estável.
      const lastSignalAt = contactAttempts.reduce(
        (latest, c) => (!latest || c.at > latest ? c.at : latest),
        contactAttempts.length > 0 ? contactAttempts[0].at : attendance.createdAt
      );
      const daysSinceLastSignal = (Date.now() - new Date(lastSignalAt).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceLastSignal < rule.daysWithoutResponse) continue;

      attendance.closurePendency = {
        reason: `Sem retorno do cliente há ${Math.floor(daysSinceLastSignal)} dia(s), após ${contactAttempts.length} tentativa(s) de contato registrada(s). Confirme se deve ser encerrado como "sem retorno" ou se o atendimento continua.`,
        flaggedAt: now,
      };
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Sistema (regra de sem retorno)',
        stage: 'Finalização do Atendimento',
        action: 'Pendência de confirmação gerada — possível encerramento por falta de retorno',
        details: attendance.closurePendency.reason,
      });
      logs.push(`${attendance.attendanceNumber}: pendência de "sem retorno" gerada para confirmação do responsável.`);
    }
  }

  // 6. Sinaliza retroativamente orçamentos já existentes com matéria-prima
  //    genérica/sem vínculo real com o catálogo — nunca mexe no valor em si
  //    (preço/quantidade continuam exatamente como estavam, inclusive em
  //    listas já "Lista aprovada"/planos "Liberado pelo responsável": isto só
  //    LÊ e sinaliza, nunca sobrescreve um orçamento já aprovado). Cobre tanto
  //    atendimentos antigos (criados antes desta validação existir) quanto
  //    qualquer edição manual que tenha digitado preço sem vincular ao
  //    catálogo. A mesma pendência "Matéria-prima não cadastrada — revisão da
  //    Mila" usada pelo bloqueio do pedido de compra.
  for (const attendance of store.attendances) {
    if (attendance.orderType === 'Fabricação') {
      const materials = attendance.manufacturingData?.materialRequirements || attendance.manufacturingData?.materials || [];
      if (materials.length === 0) continue;
      const blockingItems = validateMaterialsCatalogLinks(
        materials.map((m) => ({
          label: `${m.code || m.materialCode || m.id} (${m.materialName || m.name || 'material'})`,
          catalogItemId: m.materialId,
          purchaseQuantity: m.toPurchaseQuantity ?? m.totalRequired ?? m.totalOrderRequirement,
          unitCostCents: m.unitCostCents,
          catalogLinkStatus: m.catalogLinkStatus,
        }))
      );
      if (blockingItems.length > 0) {
        const before = attendance.materialCatalogPendency?.blockingItems.join('|');
        flagMaterialCatalogPendency(store, attendance, 'lucas_projetos', blockingItems);
        // flagMaterialCatalogPendency muda o store sem passar por nenhuma BackgroundTask —
        // sem registrar aqui em `logs`, a rota de /api/tasks/process-due só chama
        // saveStore() quando autoAdvanceLogs não está vazio, e a sinalização se perderia
        // (idêntico ao bug já corrigido na rota de pedido de compra).
        if (before !== blockingItems.join('|')) {
          logs.push(`${attendance.attendanceNumber}: matéria-prima sem vínculo com o catálogo sinalizada para revisão da Mila (fabricação).`);
        }
      }
    } else {
      const latestList = (attendance.materialsLists || [])[(attendance.materialsLists || []).length - 1];
      if (!latestList) continue;
      const blockingItems = validateMaterialsCatalogLinks(
        latestList.items.map((it) => ({
          label: `${it.component} (${it.materialName})`,
          catalogItemId: it.materialCatalogItemId,
          purchaseQuantity: it.purchaseQuantity,
          unitCostCents: it.unitCostCents,
          catalogLinkStatus: it.catalogLinkStatus,
        }))
      );
      if (blockingItems.length > 0) {
        const before = attendance.materialCatalogPendency?.blockingItems.join('|');
        flagMaterialCatalogPendency(store, attendance, 'pedro_avaliacao', blockingItems);
        if (before !== blockingItems.join('|')) {
          logs.push(`${attendance.attendanceNumber}: matéria-prima sem vínculo com o catálogo sinalizada para revisão da Mila (reforma).`);
        }
      }
    }
  }

  return logs;
}

// Processa todas as tarefas vencidas ('na_fila' com scheduledFor <= agora). Chamado
// pela rota /api/tasks/process-due, pensada para ser disparada por um gatilho
// externo (Cloud Scheduler) em intervalos regulares.
async function processDueBackgroundTasks(
  store: PersistentStore
): Promise<Array<{ id: string; status: BackgroundTaskStatus; result?: string; errorMessage?: string }>> {
  if (!Array.isArray(store.backgroundTasks)) store.backgroundTasks = [];
  const now = new Date();
  const due = store.backgroundTasks.filter(
    (t) => t.status === 'na_fila' && new Date(t.scheduledFor).getTime() <= now.getTime()
  );

  const outcomes: Array<{ id: string; status: BackgroundTaskStatus; result?: string; errorMessage?: string }> = [];

  for (const task of due) {
    task.status = 'executando';
    task.startedAt = new Date().toISOString();
    task.attempts += 1;
    try {
      const result = await executeBackgroundTask(store, task);
      task.status = 'concluida';
      task.completedAt = new Date().toISOString();
      task.result = result;
      task.errorMessage = undefined;
      outcomes.push({ id: task.id, status: task.status, result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Falha desconhecida.';
      task.errorMessage = message;
      // Nunca reentra em loop de retentativa sem limite: ao esgotar maxAttempts,
      // a tarefa fica definitivamente 'falhou' — só um humano pode recriá-la.
      if (task.attempts >= task.maxAttempts) {
        task.status = 'falhou';
        task.completedAt = new Date().toISOString();
      } else {
        task.status = 'na_fila';
      }
      outcomes.push({ id: task.id, status: task.status, errorMessage: message });
    }
  }

  if (due.length > 0) {
    saveStore(store);
  }
  return outcomes;
}

function getAnthropicApiKey(): string {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error(
      'Configuração pendente: A variável de ambiente ANTHROPIC_API_KEY não está configurada no servidor. Configure a chave nos Segredos (Secrets) do ambiente para executar a análise real por IA.'
    );
  }
  return apiKey;
}

// Usada só pela Vista Explodida (geração de imagem) — serviço do Google, separado
// da Anthropic/Claude usada no restante do app, porque Claude não gera imagem.
function getGeminiApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new Error(
      'Configuração pendente: A variável de ambiente GEMINI_API_KEY não está configurada no servidor. Configure uma chave do Google AI Studio nos Segredos (Secrets) do ambiente para gerar a Vista Explodida.'
    );
  }
  return apiKey;
}

// Mutex de concorrência para evitar disparos simultâneos na interface
const inFlightGeminiRequests = new Set<string>();

// Firestore Helpers — o estado inteiro (equivalente a data/store.json) é espelhado
// em um único documento do Firestore a cada gravação, para que os dados sobrevivam
// mesmo sem disco permanente no ambiente de hospedagem (ex.: Cloud Run sem volume
// montado). O arquivo local continua sendo a cópia rápida usada por todas as rotas
// (leitura/gravação síncrona, sem mudar a arquitetura existente) — o Firestore é o
// backup que entra em ação na inicialização do servidor.
const FIRESTORE_STORE_COLLECTION = 'appState';
const FIRESTORE_STORE_DOC = 'main';
// `juliaData` (biblioteca de fotos, campanhas) sozinha já passou perto do
// limite de 1MB do documento único appState/main — qualquer gravação de
// QUALQUER chave (settings, clients, backgroundTasks, o próprio log do
// webhook do WhatsApp) sobrescrevia o documento inteiro junto, então uma
// juliaData grande bastava para travar TODAS as outras gravações, inclusive
// o WhatsApp. Por isso juliaData tem seu próprio documento, com seu próprio
// orçamento de 1MB, independente do resto.
const FIRESTORE_JULIA_DOC = 'juliaData';

// Tamanho máximo de um documento do Firestore. Ultrapassar isso faz o .set()
// abaixo ser rejeitado (erro "entity too large"), silenciosamente capturado
// pelo .catch() — ou seja, o backup para de funcionar sem travar nenhuma rota,
// mas também sem avisar ninguém, a não ser pelo log do servidor. Por isso o
// tamanho atual é devolvido por getFirestoreStoreSizeInfo() para aparecer no
// diagnóstico do WhatsApp em Configurações.
const FIRESTORE_DOCUMENT_BYTE_LIMIT = 1_048_576;
const FIRESTORE_SIZE_WARNING_THRESHOLD = 900_000;
// Acima disto, a sobra até o limite real (1.048.576) já é menor que a franja de
// overhead que o Firestore soma por campo/índice em cima do tamanho do JSON —
// ou seja, falhas por "entity too large" já são esperadas a qualquer gravação,
// não apenas uma possibilidade futura. Visto em produção: 1.045.502 bytes
// (99,7%) ainda classificando como "nearLimit" não bastava para transmitir
// isso, por isso este segundo nível.
const FIRESTORE_SIZE_CRITICAL_THRESHOLD = 1_030_000;

// Chaves que REALMENTE continuam sendo gravadas em appState/main desde o
// corte para coleções por entidade (ver persistStoreKeysTransactionally e o
// comentário acima dela) — `attendances`/`agentChats` saíram de verdade para
// attendances_v2/agentChats_v2_*, nunca mais escritos neste documento único.
// Medir o tamanho usando o store local inteiro (que ainda carrega
// attendances/agentChats para servir a UI) sobrestimaria o documento real —
// ver DEPLOY_WHATSAPP_DURABILITY_FIX.md, seção "Espaço restante em
// appState/main", para o porquê disto importar de verdade (o documento real
// em produção já estava perto do limite com 0 atendimentos).
const FIRESTORE_MAIN_DOC_KEYS: Array<keyof PersistentStore> = [
  'nextSequence',
  'materials',
  'settings',
  'officeData',
  'backgroundTasks',
  'clients',
  'whatsappWebhookLog',
];

function buildFirestoreMainDocShape(store: PersistentStore): Record<string, unknown> {
  const shape: Record<string, unknown> = { savedAt: new Date().toISOString() };
  for (const key of FIRESTORE_MAIN_DOC_KEYS) {
    shape[key] = store[key];
  }
  return shape;
}

// Quebra por chave do que de fato vai para appState/main — nunca
// attendances/agentChats (ver FIRESTORE_MAIN_DOC_KEYS acima). Permite
// responder "o que está ocupando o espaço" sem precisar adivinhar: a chave
// com mais bytes aparece primeiro.
function getFirestoreMainDocKeyBreakdown(store: PersistentStore): Array<{ key: string; bytes: number }> {
  return FIRESTORE_MAIN_DOC_KEYS.map((key) => ({
    key,
    bytes: Buffer.byteLength(JSON.stringify(store[key] ?? null), 'utf-8'),
  })).sort((a, b) => b.bytes - a.bytes);
}

function getFirestoreStoreSizeInfo(store: PersistentStore): {
  bytes: number;
  limitBytes: number;
  percentUsed: number;
  nearLimit: boolean;
  critical: boolean;
  keyBreakdown: Array<{ key: string; bytes: number }>;
} {
  const bytes = Buffer.byteLength(JSON.stringify(buildFirestoreMainDocShape(store)), 'utf-8');
  return {
    bytes,
    limitBytes: FIRESTORE_DOCUMENT_BYTE_LIMIT,
    percentUsed: Math.round((bytes / FIRESTORE_DOCUMENT_BYTE_LIMIT) * 1000) / 10,
    nearLimit: bytes > FIRESTORE_SIZE_WARNING_THRESHOLD,
    critical: bytes > FIRESTORE_SIZE_CRITICAL_THRESHOLD,
    keyBreakdown: getFirestoreMainDocKeyBreakdown(store),
  };
}

// Mesmo limite/limiares do documento único, mas medindo só juliaData — agora
// que tem seu próprio documento (appState/juliaData), com seu próprio
// orçamento de 1MB, independente de appState/main.
function getJuliaDataSizeInfo(store: PersistentStore): {
  bytes: number;
  limitBytes: number;
  percentUsed: number;
  nearLimit: boolean;
  critical: boolean;
} {
  const bytes = Buffer.byteLength(JSON.stringify(store.juliaData ?? null), 'utf-8');
  return {
    bytes,
    limitBytes: FIRESTORE_DOCUMENT_BYTE_LIMIT,
    percentUsed: Math.round((bytes / FIRESTORE_DOCUMENT_BYTE_LIMIT) * 1000) / 10,
    nearLimit: bytes > FIRESTORE_SIZE_WARNING_THRESHOLD,
    critical: bytes > FIRESTORE_SIZE_CRITICAL_THRESHOLD,
  };
}

// Interruptor de manutenção para a janela de migração para coleções (ver
// migrations/README.md). Bloqueia TODA gravação no ponto central — nunca
// ligado por código algum, só por quem opera o deploy, exatamente durante
// uma migração real. Verificado antes de qualquer tentativa de rede, então
// o bloqueio é instantâneo (sem round-trip ao Firestore).
function isWriteMaintenanceModeActive(): boolean {
  return process.env.MAINTENANCE_MODE_WRITES_BLOCKED === '1';
}
const MAINTENANCE_MODE_ERROR_MESSAGE =
  'Gravação bloqueada: MAINTENANCE_MODE_WRITES_BLOCKED=1 (manutenção para migração de dados). Tente novamente quando a manutenção terminar.';

// Substitui o antigo .set() cego do documento inteiro. Desde a troca para
// coleções por entidade (ver migrations/README.md e DEPLOY_WHATSAPP_
// DURABILITY_FIX.md), isto grava em DOIS lugares diferentes, nunca mais um
// documento único:
//   1. Chaves comuns (settings, juliaData, materials, clients,
//      backgroundTasks, whatsappWebhookLog, officeData, nextSequence) —
//      continuam em appState/main, substituídas por inteiro dentro de uma
//      transação que lê o documento FRESCO primeiro (mesmo padrão de
//      sempre) — uma rota que só muda `settings` nunca toca as outras
//      chaves no documento fresco.
//   2. `attendances` e `agentChats` — cada item (cada atendimento, cada
//      mensagem) é o seu PRÓPRIO documento em `attendances_v2`/
//      `agentChats_v2_{deskId}`. Upsert de atendimento usa
//      `set(fields, {merge:true})` para uma atualização (o próprio
//      Firestore mescla os campos atomicamente, sem precisar de leitura
//      prévia nem transação — duas chamadas mudando CAMPOS DIFERENTES do
//      MESMO atendimento sobrevivem as duas, exatamente como antes) ou
//      `set(fields)` completo para um atendimento novo. Mensagem nova usa
//      `set()` simples (nunca editada depois de criada). Isso reduz o
//      "raio de alcance" de qualquer gravação a um único atendimento/
//      mensagem — a edição de um atendimento NUNCA pode mais, por
//      construção, sobrescrever outro atendimento que o webhook tenha
//      criado/atualizado concorrentemente.
//
// LIMITAÇÃO DECLARADA (residual, menor — ver migrations/README.md): o
// merge por campo para no PRIMEIRO NÍVEL. Um objeto aninhado (`budget`,
// `opinion`, `foamInspection`) que mudou é tratado como um bloco só — duas
// edições concorrentes tocando campos DIFERENTES dentro do MESMO objeto
// aninhado do MESMO atendimento ainda colidem (o `set(..., {merge:true})`
// do Firestore faz merge raso, não recursivo). E duas edições que mudam
// exatamente o MESMO campo seguem sendo última-escrita-vence, por ser uma
// decisão de negócio, não um bug.
async function persistStoreKeysTransactionally(
  store: PersistentStore,
  diff: StoreDiff
): Promise<{ ok: boolean; errorMessage?: string }> {
  const nothingChanged =
    diff.changedTopLevelKeys.length === 0 &&
    diff.attendanceUpdates.length === 0 &&
    diff.attendanceDeletes.length === 0 &&
    Object.keys(diff.agentChatNewMessages).length === 0;
  if (nothingChanged) {
    return { ok: true }; // nada para gravar
  }
  if (isWriteMaintenanceModeActive()) {
    return { ok: false, errorMessage: MAINTENANCE_MODE_ERROR_MESSAGE };
  }

  const errors: string[] = [];

  // `juliaData` tem documento próprio (appState/juliaData) — nunca mais vai
  // junto com o resto em appState/main (ver comentário acima de
  // FIRESTORE_JULIA_DOC). Como esse documento só guarda juliaData, um
  // sobrescrever simples (sem transação) é suficiente: não há outra chave
  // para colidir.
  if (diff.changedTopLevelKeys.includes('juliaData')) {
    try {
      await db
        .collection(FIRESTORE_STORE_COLLECTION)
        .doc(FIRESTORE_JULIA_DOC)
        .set({ juliaData: store.juliaData, savedAt: new Date().toISOString() });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('[Firestore Sync] Falha ao sincronizar juliaData com appState/juliaData:', errorMessage);
      errors.push(errorMessage);
    }
  }

  const mainDocChangedKeys = diff.changedTopLevelKeys.filter((key) => key !== 'juliaData');
  if (mainDocChangedKeys.length > 0) {
    const docRef = db.collection(FIRESTORE_STORE_COLLECTION).doc(FIRESTORE_STORE_DOC);
    try {
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(docRef);
        const fresh = (snap.exists ? snap.data() : {}) as Record<string, unknown>;
        for (const key of mainDocChangedKeys) {
          fresh[key] = (store as unknown as Record<string, unknown>)[key];
        }
        fresh.savedAt = new Date().toISOString();
        tx.set(docRef, fresh);
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      console.error('[Firestore Sync] Falha ao sincronizar as chaves comuns com appState/main:', errorMessage);
      errors.push(errorMessage);
    }
  }

  if (diff.attendanceUpdates.length > 0 || diff.attendanceDeletes.length > 0) {
    const attendancesCol = db.collection(COLLECTION_ATTENDANCES);
    for (const update of diff.attendanceUpdates) {
      try {
        if (update.isNew) {
          await attendancesCol.doc(update.id).set(update.fields);
        } else {
          // merge:true = o próprio Firestore aplica só estes campos por
          // cima do documento existente, atomicamente — sem precisar ler
          // primeiro nem abrir transação (ver limitação declarada acima).
          await attendancesCol.doc(update.id).set(update.fields, { merge: true });
        }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`[Firestore Sync] Falha ao gravar attendances_v2/${update.id}:`, errorMessage);
        errors.push(`attendances_v2/${update.id}: ${errorMessage}`);
      }
    }
    for (const delId of diff.attendanceDeletes) {
      try {
        await attendancesCol.doc(delId).delete();
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        console.error(`[Firestore Sync] Falha ao apagar attendances_v2/${delId}:`, errorMessage);
        errors.push(`attendances_v2/${delId} (delete): ${errorMessage}`);
      }
    }
  }

  if (Object.keys(diff.agentChatNewMessages).length > 0) {
    for (const [deskId, newMsgs] of Object.entries(diff.agentChatNewMessages)) {
      const chatCol = db.collection(`${COLLECTION_CHAT_MESSAGE_PREFIX}${deskId}`);
      for (const msg of newMsgs) {
        try {
          await chatCol.doc(msg.id).set(msg as unknown as Record<string, unknown>);
        } catch (err) {
          const errorMessage = err instanceof Error ? err.message : String(err);
          console.error(`[Firestore Sync] Falha ao gravar ${COLLECTION_CHAT_MESSAGE_PREFIX}${deskId}/${msg.id}:`, errorMessage);
          errors.push(`${COLLECTION_CHAT_MESSAGE_PREFIX}${deskId}/${msg.id}: ${errorMessage}`);
          continue;
        }
        // Mensagens do WhatsApp com externalMessageId também deveriam ter sido
        // reivindicadas atomicamente no caminho do webhook (ver
        // claimWhatsAppMessagesTransactionally) ANTES de chegar aqui — isto é
        // só uma segunda camada defensiva para qualquer outro caminho que
        // venha a acrescentar uma mensagem do WhatsApp a agentChats sem passar
        // por lá. AlreadyExistsError aqui é esperado e benigno (o marcador já
        // existe), nunca tratado como erro — mesmo padrão de
        // dedupMarkersAlreadyPresent na migração.
        if (msg.externalChannel === 'whatsapp' && msg.externalMessageId) {
          try {
            await firestoreLikeDb
              .collection(COLLECTION_WHATSAPP_DEDUP)
              .doc(msg.externalMessageId)
              .create({ attendanceId: msg.attendanceId, deskId, chatMessageId: msg.id });
          } catch (err) {
            if (!(err instanceof AlreadyExistsError)) {
              const errorMessage = err instanceof Error ? err.message : String(err);
              console.error(`[Firestore Sync] Falha ao gravar marcador de dedup para ${msg.externalMessageId}:`, errorMessage);
              errors.push(`whatsappMessageDedup/${msg.externalMessageId}: ${errorMessage}`);
            }
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    return { ok: false, errorMessage: errors.join(' | ') };
  }
  return { ok: true };
}

// Reivindicação de mensagens do WhatsApp — desde a troca para coleções por
// entidade, isto NÃO usa mais uma transação sobre um documento único.
// Substitui "ler o documento inteiro, procurar o id, sobrescrever o
// documento inteiro" por UMA ÚNICA transação real do Firestore que lê
// atendimentos + a existência de cada marcador de dedup candidato, decide o
// que processar em memória, e só então grava atendimentos, mensagens E os
// marcadores de dedup (`whatsappMessageDedup/{externalMessageId}`, via
// `tx.create()`) — tudo dentro da MESMA transação.
//
// Isto corrige uma versão anterior desta revisão, que reivindicava a
// mensagem com `tryClaimWhatsAppMessageId()` ANTES e FORA da transação de
// gravação (dois passos sequenciais, não atômicos entre si). Se o processo
// morresse entre os dois passos, a mensagem ficava "reivindicada" sem nunca
// ter sido gravada, e a próxima reentrega da Meta via `already_claimed` e
// descartava silenciosamente — perda real de mensagem, sem aviso. A versão
// atual fecha isso: como a reivindicação (`tx.create()` no marcador de
// dedup) só é aplicada se TODA a transação commitar junto com a mensagem e
// o atendimento, uma falha antes do commit não deixa nenhum rastro — nem o
// marcador existe — e a reentrega processa a mensagem do zero normalmente,
// sem descarte.
//
// Isso fecha as mesmas duas falhas de concorrência que a transação antiga
// (documento único) fechava, agora com uma transação só sobre os poucos
// documentos relevantes desta chamada (nunca o documento de ~1MB que
// causava o travamento original):
// 1. Concorrência entre instâncias/chamadas DISPUTANDO A MESMA MENSAGEM
//    (mesmo externalMessageId): a leitura da existência do marcador e a
//    gravação condicional dele acontecem na MESMA transação — se duas
//    chamadas concorrentes leem "não existe" ao mesmo tempo, o Firestore
//    detecta o conflito de escrita no commit e re-tenta automaticamente
//    uma delas, que então vê "já existe" e trata como duplicata.
// 2. Concorrência entre instâncias/chamadas processando mensagens
//    DIFERENTES do MESMO cliente ainda sem atendimento (ex.: duas primeiras
//    mensagens de um cliente novo chegando quase juntas): mesma proteção,
//    agora também sobre a leitura de atendimentos dentro da transação.
//    CONFIRMADO EXPERIMENTALMENTE nesta revisão: uma primeira versão deste
//    código SEM transação nenhuma (reivindicação solta, gravação solta),
//    testada com 10 chamadas verdadeiramente concorrentes para o MESMO
//    externalMessageId contra o emulador oficial, criou atendimentos
//    duplicados — uma tentativa de "recuperar" reivindicações sem gravação
//    correspondente tratava incorretamente concorrência real como se fosse
//    uma falha anterior, e todos os "perdedores" tentavam completar o
//    trabalho ao mesmo tempo. Removida em favor desta transação única.
//
// Isto NÃO protege contra uma escrita concorrente de OUTRA rota editando o
// MESMO atendimento ao mesmo tempo além do primeiro nível de campos — ver a
// limitação declarada em persistStoreKeysTransactionally.
interface WhatsAppTransactionResult {
  ok: boolean;
  errorMessage?: string;
  messagesProcessed: number;
  messagesDuplicated: number;
  attendanceIdsTouched: string[];
  // Devolvido só em sucesso — o store local (settings/materials/etc. do
  // disco local + attendances/agentChats atualizados) para a rota gravar
  // como cache local sem precisar de uma segunda leitura.
  mergedStore?: PersistentStore;
}

async function claimWhatsAppMessagesTransactionally(
  incomingMessages: Array<{
    value: { contacts?: Array<{ profile?: { name?: string }; referral?: Record<string, unknown> }> };
    msg: Record<string, unknown>;
  }>,
  timeoutMs: number
): Promise<WhatsAppTransactionResult> {
  if (isWriteMaintenanceModeActive()) {
    // Bloqueia antes de qualquer tentativa de rede — nenhuma mensagem é
    // marcada como concluída, a Meta reentrega depois da manutenção.
    return {
      ok: false,
      errorMessage: MAINTENANCE_MODE_ERROR_MESSAGE,
      messagesProcessed: 0,
      messagesDuplicated: 0,
      attendanceIdsTouched: [],
    };
  }

  const attendancesCol = db.collection(COLLECTION_ATTENDANCES);
  const chatCol = db.collection(`${COLLECTION_CHAT_MESSAGE_PREFIX}carla_atendimento`);
  const dedupCol = db.collection(COLLECTION_WHATSAPP_DEDUP);
  const storeDocRef = db.collection(FIRESTORE_STORE_COLLECTION).doc(FIRESTORE_STORE_DOC);

  const run = async (): Promise<WhatsAppTransactionResult> => {
    // Transação única: lê atendimentos + backgroundTasks frescos do
    // documento único + existência de cada marcador de dedup candidato,
    // decide em memória o que processar, e grava atendimentos, mensagens,
    // marcadores de dedup E a(s) tarefa(s) automática(s) nova(s) (ex.:
    // resposta automática) juntos. Nenhuma escrita acontece fora desta
    // transação — ver comentário acima. `backgroundTasks` é lido fresco do
    // Firestore (não do disco local) pelo mesmo motivo que `attendances`
    // já era: a checagem de idempotência de createBackgroundTask() só vale
    // alguma coisa contra o estado mais atual possível, não contra um cache
    // local potencialmente desatualizado entre instâncias.
    const txResult = await db.runTransaction(async (tx) => {
      // 1. LEITURAS primeiro (exigência do Firestore: toda leitura de uma
      //    transação precisa vir antes de qualquer escrita).
      const freshSnap = await tx.get(attendancesCol);
      const freshAttendances = freshSnap.docs.map((d) => d.data() as unknown as AttendanceRecord);
      const attendanceIdsBefore = new Set(freshAttendances.map((a) => a.id));

      // `settings`/`juliaData` (usados por handleInboundWhatsAppMessage para
      // resposta automática e casamento de campanha) vêm do disco local via
      // loadStore() — igual ao comportamento original — e NÃO do documento
      // único: o documento pode genuinamente não ter essas chaves ainda
      // (ex.: ainda não existe, ou nenhuma rota de /api/settings rodou desde
      // o corte para coleções), e workingStore.settings precisa sempre
      // existir (handleInboundWhatsAppMessage lê store.settings.carlaAutoReply
      // sem checagem de undefined). loadStore() sempre aplica os defaults.
      const localStore = loadStore();

      const storeDocSnap = await tx.get(storeDocRef);
      const storeDocData = (storeDocSnap.exists ? storeDocSnap.data() : {}) as Record<string, unknown>;
      const freshBackgroundTasks: BackgroundTask[] = Array.isArray(storeDocData.backgroundTasks)
        ? (storeDocData.backgroundTasks as BackgroundTask[])
        : [];

      const candidateExternalIds = incomingMessages
        .map((item) => item.msg.id as string | undefined)
        .filter((id): id is string => Boolean(id));
      const dedupSnaps =
        candidateExternalIds.length > 0
          ? await tx.getAll(...candidateExternalIds.map((id) => dedupCol.doc(id)))
          : [];
      const alreadyClaimedIds = new Set(dedupSnaps.filter((s) => s.exists).map((s) => s.id));

      // 2. PROCESSAMENTO em memória (nenhuma chamada ao Firestore aqui) —
      //    pula quem já tem marcador de dedup (duplicata real, confirmada
      //    pela MESMA leitura que vai virar a MESMA escrita abaixo).
      const workingAgentChats: Record<string, AgentChatMessage[]> = { carla_atendimento: [] };
      const carlaChatMessages = workingAgentChats['carla_atendimento'];
      const workingStore: PersistentStore = {
        ...localStore,
        attendances: freshAttendances,
        agentChats: workingAgentChats,
        backgroundTasks: [...freshBackgroundTasks],
      };

      let messagesProcessed = 0;
      let messagesDuplicated = 0;
      let backgroundTasksMutatedInPlace = false;
      const attendanceIdsTouched = new Set<string>();
      const newMessages: AgentChatMessage[] = [];
      const dedupWrites: Array<{ externalMessageId: string; attendanceId?: string; chatMessageId: string }> = [];

      for (const { value, msg } of incomingMessages) {
        const externalMessageId = msg.id as string | undefined;
        if (externalMessageId && alreadyClaimedIds.has(externalMessageId)) {
          messagesDuplicated++;
          continue;
        }
        const beforeLength = carlaChatMessages.length;
        const result = handleInboundWhatsAppMessage(workingStore, value, msg);
        if (result.backgroundTasksMutatedInPlace) backgroundTasksMutatedInPlace = true;
        if (result.status === 'processed') {
          messagesProcessed++;
          if (result.attendanceId) attendanceIdsTouched.add(result.attendanceId);
          const added = carlaChatMessages.slice(beforeLength);
          newMessages.push(...added);
          if (externalMessageId) {
            dedupWrites.push({
              externalMessageId,
              attendanceId: result.attendanceId,
              chatMessageId: added[0]?.id ?? `cmsg-wa-${externalMessageId}`,
            });
          }
        } else if (result.status === 'duplicate') {
          // Não é só uma segunda camada redundante: isto é o que pega o
          // caso de DUAS mensagens com o MESMO externalMessageId dentro do
          // MESMO payload do webhook (raro, mas o formato do payload da
          // Meta permite). `alreadyClaimedIds` só reflete o que já existia
          // no Firestore ANTES desta chamada — não vê a primeira ocorrência
          // sendo processada agora, poucas linhas acima, dentro deste mesmo
          // loop. Quem pega isso é a checagem em memória de
          // handleInboundWhatsAppMessage, contra `carlaChatMessages`, que
          // vai acumulando as mensagens já processadas NESTA chamada.
          messagesDuplicated++;
        }
      }

      // 3. ESCRITAS — atendimentos, mensagens, marcadores de dedup e
      //    backgroundTasks novas, todos na mesma transação. tx.create()
      //    falha a transação INTEIRA se o marcador já existir no momento do
      //    commit (proteção extra contra uma corrida que a leitura do passo
      //    1 não pegou) — se isso acontecer, NADA aqui é gravado (nem
      //    atendimento, nem mensagem, nem marcador, nem tarefa) e o
      //    Firestore re-tenta a transação inteira automaticamente, desta
      //    vez vendo o marcador já existente.
      for (const a of workingStore.attendances) {
        if (attendanceIdsTouched.has(a.id)) {
          // merge:true aqui é redundante com o objeto inteiro (não é um
          // merge parcial de verdade) — `a` já veio da leitura fresca desta
          // MESMA transação (passo 1), então gravar o objeto inteiro de
          // volta, mesclado ou não, não arrisca sobrescrever uma mudança
          // concorrente: se outra transação tivesse tocado este atendimento
          // entre a leitura e aqui, o Firestore teria detectado o conflito
          // e re-tentado esta transação inteira antes de chegar a este
          // ponto. O merge:true só evita apagar campos que porventura não
          // tenham vindo no objeto (nenhum caso conhecido hoje).
          tx.set(attendancesCol.doc(a.id), a as unknown as Record<string, unknown>, {
            merge: attendanceIdsBefore.has(a.id),
          });
        }
      }
      for (const m of newMessages) {
        tx.set(chatCol.doc(m.id), m as unknown as Record<string, unknown>);
      }
      for (const d of dedupWrites) {
        tx.create(dedupCol.doc(d.externalMessageId), {
          attendanceId: d.attendanceId,
          deskId: 'carla_atendimento',
          chatMessageId: d.chatMessageId,
        });
      }
      const finalBackgroundTasks = workingStore.backgroundTasks || [];
      // backgroundTasksMutatedInPlace cobre o caso de uma tarefa EXISTENTE sendo
      // atualizada (ex.: payload.inboundText trocado pra mensagem mais recente, ver
      // handleInboundWhatsAppMessage) — o array não muda de tamanho nesse caso, então
      // só comparar o length deixaria essa mutação se perder ao final da transação.
      const backgroundTasksChanged =
        finalBackgroundTasks.length !== freshBackgroundTasks.length || backgroundTasksMutatedInPlace;
      if (backgroundTasksChanged) {
        // Só a chave backgroundTasks do documento único — nunca settings,
        // juliaData, etc., que não foram lidos nesta transação e não devem
        // ser tocados por ela (outras rotas cuidam deles pelo caminho
        // genérico de saveStore()).
        tx.set(storeDocRef, { backgroundTasks: finalBackgroundTasks }, { merge: true });
      }

      return {
        messagesProcessed,
        messagesDuplicated,
        attendanceIdsTouched: Array.from(attendanceIdsTouched),
        touchedAttendances: workingStore.attendances.filter((a) => attendanceIdsTouched.has(a.id)),
        newMessages,
        backgroundTasksChanged,
        backgroundTasks: finalBackgroundTasks,
      };
    });

    // Cache local: mescla o que esta chamada mudou (atendimentos tocados,
    // mensagens novas, backgroundTasks) por CIMA de uma leitura FRESCA do
    // disco local (feita só agora, depois do commit — não a capturada antes
    // da transação, que poderia já estar desatualizada quando a transação
    // finalmente commita, inclusive depois de re-tentativas). Precisa ser
    // assim e não um "mergedStore" pronto vindo de dentro da transação:
    // `workingStore.agentChats` dentro da transação só tem as mensagens
    // NOVAS desta chamada (não o histórico nem as outras mesas) — escrever
    // isso direto por cima do disco local apagaria o cache de toda mesa que
    // não fosse carla_atendimento, e todo histórico de mensagens antigas,
    // a cada webhook novo ou duplicado. Achado real desta revisão.
    const freshLocal = loadStore();
    const mergedAttendances = [...freshLocal.attendances];
    const attIndexById = new Map(mergedAttendances.map((a, i) => [a.id, i] as const));
    for (const a of txResult.touchedAttendances) {
      const idx = attIndexById.get(a.id);
      if (idx !== undefined) mergedAttendances[idx] = a;
      else mergedAttendances.push(a);
    }
    const mergedAgentChats: Record<string, AgentChatMessage[]> = { ...(freshLocal.agentChats || {}) };
    const existingCarla = mergedAgentChats['carla_atendimento'] || [];
    const existingCarlaIds = new Set(existingCarla.map((m) => m.id));
    mergedAgentChats['carla_atendimento'] = [
      ...existingCarla,
      ...txResult.newMessages.filter((m) => !existingCarlaIds.has(m.id)),
    ];
    const mergedStore: PersistentStore = {
      ...freshLocal,
      attendances: mergedAttendances,
      agentChats: mergedAgentChats,
      backgroundTasks: txResult.backgroundTasksChanged ? txResult.backgroundTasks : freshLocal.backgroundTasks,
    };

    return {
      ok: true,
      messagesProcessed: txResult.messagesProcessed,
      messagesDuplicated: txResult.messagesDuplicated,
      attendanceIdsTouched: txResult.attendanceIdsTouched,
      mergedStore,
    };
  };

  let timedOut = false;
  const result = await Promise.race([
    run().catch((err) => ({
      ok: false,
      errorMessage: err instanceof Error ? err.message : String(err),
      messagesProcessed: 0,
      messagesDuplicated: 0,
      attendanceIdsTouched: [],
    })),
    new Promise<WhatsAppTransactionResult>((resolve) => {
      setTimeout(() => {
        timedOut = true;
        resolve({
          ok: false,
          errorMessage: `Processamento do webhook sem resposta após ${timeoutMs}ms — abandonado sem bloquear a resposta; se terminar depois, a reivindicação atômica por mensagem garante que não duplica nada (ver RECUPERAÇÃO DE RACHA).`,
          messagesProcessed: 0,
          messagesDuplicated: 0,
          attendanceIdsTouched: [],
        });
      }, timeoutMs);
    }),
  ]);
  if (timedOut) {
    console.error(
      `[WhatsApp Webhook] Processamento travou além de ${timeoutMs}ms — tratado como falha para efeito da resposta (Meta reentrega); a chamada real pode ainda terminar depois, com segurança.`
    );
  }
  return result;
}

// Lê TODAS as mesas de conversa já conhecidas nas coleções novas — usa
// db.listCollections() (nível raiz) em vez de uma lista fixa de deskIds,
// porque novas mesas podem ser criadas depois desta revisão (ver
// DESK_AGENT_NAMES) sem precisar atualizar este código.
async function readAllAgentChatsFromCollections(): Promise<Record<string, AgentChatMessage[]>> {
  const result: Record<string, AgentChatMessage[]> = {};
  const collections = await db.listCollections();
  const chatCollections = collections.filter((c) => c.id.startsWith(COLLECTION_CHAT_MESSAGE_PREFIX));
  for (const col of chatCollections) {
    const deskId = col.id.slice(COLLECTION_CHAT_MESSAGE_PREFIX.length);
    const snap = await col.get();
    if (snap.empty) continue;
    result[deskId] = snap.docs.map((d) => d.data() as unknown as AgentChatMessage);
  }
  return result;
}

async function restoreStoreFromFirestoreIfNeeded(): Promise<void> {
  try {
    if (fs.existsSync(STORE_PATH)) {
      return; // já existe um arquivo local — não sobrescreve com o backup
    }
    const doc = await db.collection(FIRESTORE_STORE_COLLECTION).doc(FIRESTORE_STORE_DOC).get();
    const juliaDoc = await db.collection(FIRESTORE_STORE_COLLECTION).doc(FIRESTORE_JULIA_DOC).get();
    const attendancesSnap = await db.collection(COLLECTION_ATTENDANCES).get();
    const agentChats = await readAllAgentChatsFromCollections();

    if (!doc.exists && !juliaDoc.exists && attendancesSnap.empty && Object.keys(agentChats).length === 0) {
      console.log('[Firestore Sync] Nenhum backup encontrado no Firestore (nem no documento único, nem nas coleções) — iniciando com dados padrão.');
      return;
    }

    const docData = doc.exists ? doc.data() : {};
    const { savedAt, attendances: _oldDocAttendances, agentChats: _oldDocAgentChats, ...storeData } =
      (docData || {}) as Record<string, unknown> & { savedAt?: string; attendances?: unknown; agentChats?: unknown };
    // juliaData agora tem documento próprio (appState/juliaData) — prefere
    // ele; só cai para o campo antigo dentro de appState/main se o
    // documento novo ainda não existir (janela de transição antes da
    // migração de limpeza rodar — ver DEPLOY_WHATSAPP_DURABILITY_FIX.md).
    if (juliaDoc.exists) {
      (storeData as Record<string, unknown>).juliaData = juliaDoc.data()?.juliaData;
    }
    // `attendances`/`agentChats` do documento único são deliberadamente
    // ignorados aqui (nunca restaurados a partir deles) — desde a troca
    // para coleções, a fonte de verdade para essas duas chaves são
    // attendances_v2/agentChats_v2_*, abaixo. O documento único continua
    // existindo como histórico congelado (ver migrations/README.md), não
    // como fonte de restauração.

    const restoredAttendances = attendancesSnap.docs.map((d) => d.data() as unknown as AttendanceRecord);

    // Rede de segurança contra o risco de sequenciamento já documentado em
    // DEPLOY_WHATSAPP_DURABILITY_FIX.md: se este código for implantado ANTES
    // da migração real rodar, as coleções novas estão genuinamente vazias
    // enquanto o documento único ainda tem dados reais — restaurar como
    // "vazio" pareceria exatamente a perda de dados investigada nesta mesma
    // sessão, só que desta vez por sequenciamento errado, não por bug. Isto
    // não tenta adivinhar nem restaurar sozinho a partir do documento único
    // (poderia mascarar um problema real de permissão/nome de coleção) — só
    // torna o cenário IMPOSSÍVEL de passar despercebido.
    const oldDocHadAttendances = Array.isArray((docData as Record<string, unknown> | undefined)?.attendances)
      ? ((docData as Record<string, unknown>).attendances as unknown[]).length
      : 0;
    if (restoredAttendances.length === 0 && oldDocHadAttendances > 0) {
      console.error(
        `[Firestore Sync] ALERTA: attendances_v2 está vazia, mas o documento único appState/main tem ${oldDocHadAttendances} atendimento(s). ` +
          'Isto é esperado SÓ se a migração para coleções (ver migrations/README.md e DEPLOY_WHATSAPP_DURABILITY_FIX.md, Passo 6) ainda não rodou — ' +
          'se já rodou, isto indica um problema real (projeto/credencial errados, nome de coleção divergente). ' +
          'Prosseguindo mesmo assim com as coleções como fonte de verdade (pode ficar com 0 atendimentos nesta instância) — ' +
          'NÃO restaurando a partir do documento único automaticamente, para não mascarar a causa real.'
      );
    }

    const storeDataFull = { ...storeData, attendances: restoredAttendances, agentChats: agentChats };
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(storeDataFull, null, 2), 'utf-8');
    console.log(
      `[Firestore Sync] Estado restaurado do Firestore (documento único de ${savedAt || 'data desconhecida'}; ` +
        `${restoredAttendances.length} atendimento(s) e ${Object.keys(agentChats).length} mesa(s) de conversa das coleções).`
    );
  } catch (err) {
    // Antes, isto só logava e retornava — a inicialização seguia normalmente
    // SEM nenhum arquivo local, e o primeiro loadStore() criaria o store
    // PADRÃO (com os dois atendimentos de demonstração) e o gravaria em
    // produção sem ninguém perceber. Uma falha de restauração de verdade
    // (rede, permissão, projeto errado) tem que impedir a inicialização
    // operacional, não ser tratada como "nada para restaurar" — por isso
    // isto agora relança, e quem chama (startServer) não deixa o processo
    // subir para servir tráfego nesse estado.
    throw new Error(
      `Falha ao restaurar o estado do Firestore na inicialização: ${err instanceof Error ? err.message : String(err)}`
    );
  }
}

function formatGeminiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);

  if (raw.includes('429') || raw.includes('rate_limit')) {
    return `Limite temporário de requisições atingido na API da Anthropic (código 429). Aguarde alguns instantes antes de enviar nova análise. Os formulários e fotos foram mantidos com segurança.`;
  }

  if (raw.includes('529') || raw.includes('overloaded')) {
    return 'O servidor do modelo Claude está com alta demanda temporária (código 529). Os dados do atendimento estão preservados. Tente novamente em instantes.';
  }

  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return 'O servidor do modelo Claude está indisponível temporariamente (código 503). Os dados do atendimento estão preservados. Tente novamente em instantes.';
  }

  return raw;
}

async function generateContentWithRetryAndFallback(params: {
  preferredModel: string;
  parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
    // PDF — sem precedente nesta base antes da leitura de ficha de verificação.
    // Content-block 'document' da própria API de Mensagens da Anthropic (REST cru,
    // sem SDK), não ligado a nenhum recurso específico de imagem.
    | { documentData: { mimeType: string; data: string } }
  >;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
  lockKey?: string;
}): Promise<{ response: AiTextResponse; usedModel: string }> {
  if (params.lockKey) {
    if (inFlightGeminiRequests.has(params.lockKey)) {
      throw new Error(
        'Uma análise por IA já está em processamento para este pedido. Aguarde a conclusão da solicitação em andamento para evitar chamadas duplicadas.'
      );
    }
    inFlightGeminiRequests.add(params.lockKey);
  }

  try {
    const apiKey = getAnthropicApiKey();
    const model = params.preferredModel || process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';
    const maxAttempts = 3;
    let lastError: unknown = null;

    const content = params.parts.map((part) => {
      if ('text' in part) return { type: 'text', text: part.text };
      if ('inlineData' in part) {
        return {
          type: 'image',
          source: {
            type: 'base64',
            media_type: part.inlineData.mimeType,
            data: part.inlineData.data,
          },
        };
      }
      return {
        type: 'document',
        source: {
          type: 'base64',
          media_type: part.documentData.mimeType,
          data: part.documentData.data,
        },
      };
    });
    const toolSchema = convertSchemaToJsonSchema(params.responseSchema as AiSchema);

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const apiResponse = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            // Alguns formatos pedidos no app (ex.: avaliação de reaproveitamento, com 10
            // componentes + 3 propostas + parecer completo) são grandes demais para 4096
            // tokens — a resposta cortava no meio, resultando num campo ausente no JSON
            // (ex.: reuseItems undefined) e quebrando o .forEach() de quem consome o dado.
            // 16000 é o padrão recomendado pela documentação da Anthropic para chamadas
            // sem streaming (streaming só é exigido perto do teto de 128K).
            max_tokens: 16000,
            system: params.systemInstruction,
            messages: [{ role: 'user', content }],
            tools: [
              {
                name: 'responder_estruturado',
                description: 'Responde no formato estruturado exigido pela tarefa.',
                input_schema: toolSchema,
              },
            ],
            tool_choice: { type: 'tool', name: 'responder_estruturado' },
          }),
        });

        if (!apiResponse.ok) {
          const errBody = await apiResponse.text();
          const err: any = new Error(`Anthropic API error ${apiResponse.status}: ${errBody.slice(0, 300)}`);
          err.status = apiResponse.status;
          throw err;
        }

        const data = await apiResponse.json();
        const toolUse = (data.content || []).find((b: any) => b.type === 'tool_use');
        if (toolUse && toolUse.input) {
          return { response: { text: JSON.stringify(toolUse.input) }, usedModel: model };
        }
        throw new Error(`Resposta vazia recebida do modelo ${model}`);
      } catch (err) {
        lastError = err;
        const msg = err instanceof Error ? err.message : String(err);
        const isTransientServer =
          msg.includes('503') ||
          msg.includes('529') ||
          msg.includes('overloaded') ||
          msg.includes('500') ||
          msg.includes('504') ||
          msg.includes('fetch failed') ||
          msg.includes('429') ||
          msg.includes('rate_limit');

        console.warn(
          `[Anthropic Service] Tentativa ${attempt}/${maxAttempts} falhou para o modelo ${model}: ${msg.slice(0, 160)}`
        );

        if (attempt >= maxAttempts || !isTransientServer) {
          break;
        }

        // Exponential backoff progressivo com jitter:
        // tentativa 1 -> ~1500ms, tentativa 2 -> ~3500ms + jitter
        const waitMs = 1500 * Math.pow(2, attempt - 1) + Math.round(Math.random() * 600);

        console.log(
          `[Anthropic Service] Aplicando exponential backoff de ${waitMs}ms antes da tentativa ${attempt + 1}...`
        );
        await new Promise((resolve) => setTimeout(resolve, waitMs));
      }
    }

    throw new Error(formatGeminiErrorMessage(lastError));
  } finally {
    if (params.lockKey) {
      inFlightGeminiRequests.delete(params.lockKey);
    }
  }
}

// Fotos: o disco local é a cópia rápida usada para servir as imagens, mas sozinho
// tem o mesmo problema do store.json — sem disco permanente no deploy, as fotos
// somem a cada reinício. savePhotoFile() grava local (como já fazia) e também
// envia para o Firebase Storage em segundo plano; a rota de servir foto busca no
// Storage como última tentativa se o arquivo não existir mais localmente.
function savePhotoFile(fileName: string, buffer: Buffer, mimeType: string): void {
  fs.mkdirSync(PHOTOS_DIR, { recursive: true });
  fs.writeFileSync(path.join(PHOTOS_DIR, fileName), buffer);
  try {
    storageBucket
      .file(`photos/${fileName}`)
      .save(buffer, { contentType: mimeType, resumable: false })
      .catch((err) => {
        console.error(
          `[Storage Sync] Falha ao enviar a foto ${fileName} para o Firebase Storage:`,
          err instanceof Error ? err.message : err
        );
      });
  } catch (err) {
    console.error(
      `[Storage Sync] Falha síncrona ao preparar o envio da foto ${fileName}:`,
      err instanceof Error ? err.message : err
    );
  }
}

async function ensurePhotoFileAvailable(fileName: string): Promise<boolean> {
  const filePath = path.join(PHOTOS_DIR, fileName);
  if (fs.existsSync(filePath)) return true;
  try {
    const remoteFile = storageBucket.file(`photos/${fileName}`);
    const [exists] = await remoteFile.exists();
    if (!exists) return false;
    fs.mkdirSync(PHOTOS_DIR, { recursive: true });
    await remoteFile.download({ destination: filePath });
    return true;
  } catch (err) {
    console.error(
      `[Storage Sync] Falha ao recuperar a foto ${fileName} do Firebase Storage:`,
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

// Detecta o tipo real da imagem pelos bytes iniciais (assinatura do formato), em vez de
// confiar na extensão do arquivo em disco — alguns arquivos foram salvos com extensão
// .jpg mesmo contendo PNG (ex.: retrato de agente e capa, que sempre gravam ".jpg"), e a
// API da Anthropic recusa a requisição se o mimeType declarado não bater com os bytes.
function detectImageMimeFromBuffer(buffer: Buffer, extFallback: string): string {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'image/png';
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }
  return extFallback === '.png' ? 'image/png' : extFallback === '.webp' ? 'image/webp' : 'image/jpeg';
}

async function resolvePhotoBase64(imageUrl: string): Promise<{ mimeType: string; data: string } | null> {
  try {
    if (imageUrl.startsWith('data:')) {
      const match = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        const buffer = Buffer.from(match[2], 'base64');
        const mimeType = detectImageMimeFromBuffer(buffer, '');
        return { mimeType, data: match[2] };
      }
    }
    if (imageUrl.startsWith('/api/photos/')) {
      const photoId = imageUrl.replace('/api/photos/', '').split('?')[0];
      const safeId = photoId.replace(/[^a-zA-Z0-9._-]/g, '');
      const filePath = path.join(PHOTOS_DIR, safeId);
      // Mesmo fallback já usado pela rota que serve fotos pro navegador (linha ~5899):
      // sem disco permanente no deploy, o arquivo local some a cada reinício do
      // container, mas a cópia enviada ao Firebase Storage no upload continua lá.
      const available = fs.existsSync(filePath) || (await ensurePhotoFileAvailable(safeId));
      if (available && fs.existsSync(filePath)) {
        const buffer = fs.readFileSync(filePath);
        const mimeType = detectImageMimeFromBuffer(buffer, path.extname(safeId).toLowerCase());
        return { mimeType, data: buffer.toString('base64') };
      }
    }
    if (imageUrl.startsWith('/src/assets/') || imageUrl.startsWith('/public/')) {
      const relPath = imageUrl.startsWith('/') ? imageUrl.slice(1) : imageUrl;
      const fullPath = path.join(__dirname, relPath);
      if (fs.existsSync(fullPath)) {
        const buffer = fs.readFileSync(fullPath);
        const mimeType = detectImageMimeFromBuffer(buffer, path.extname(fullPath).toLowerCase());
        return { mimeType, data: buffer.toString('base64') };
      }
    }
  } catch (err) {
    console.error('Erro ao ler bytes da imagem para análise com IA:', err);
  }
  return null;
}

// Vista Explodida — chama a API do Google (Gemini 2.5 Flash Image: entrada
// multimodal foto+texto, saída imagem) para editar/recompor a(s) foto(s) real(is)
// do produto numa vista explodida ilustrativa, preservando a aparência observada.
// Nunca usa Claude/Anthropic aqui — Claude não gera imagem, só analisa.
// IMPORTANTE: sem uma GEMINI_API_KEY real configurada, esta chamada nunca foi
// exercida de ponta a ponta nesta sessão (o responsável pelo projeto optou por
// não fornecer uma chave de teste) — o contrato da API (nomes de campo, modelo)
// segue a documentação pública mais recente conhecida, mas pode precisar de
// ajuste fino na primeira execução real.
async function generateExplodedViewImage(params: {
  prompt: string;
  referencePhotos: Array<{ mimeType: string; data: string }>;
}): Promise<{ imageBase64: string; imageMimeType: string }> {
  const apiKey = getGeminiApiKey();
  const model = 'gemini-2.5-flash-image';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const parts: Array<Record<string, unknown>> = [{ text: params.prompt }];
  for (const photo of params.referencePhotos) {
    parts.push({ inlineData: { mimeType: photo.mimeType, data: photo.data } });
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseModalities: ['IMAGE'] },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Erro ao gerar imagem com a API do Google (status ${res.status}): ${errText.slice(0, 500)}`);
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ inlineData?: { data?: string; mimeType?: string }; text?: string }> };
    }>;
  };
  const responseParts = data?.candidates?.[0]?.content?.parts || [];
  const imagePart = responseParts.find((p) => p.inlineData?.data);
  if (!imagePart?.inlineData?.data) {
    const textPart = responseParts.find((p) => p.text)?.text;
    throw new Error(
      `A API do Google não retornou uma imagem nesta chamada.${
        textPart ? ` Resposta recebida: ${textPart.slice(0, 300)}` : ' Resposta sem conteúdo de imagem.'
      }`
    );
  }
  return {
    imageBase64: imagePart.inlineData.data,
    imageMimeType: imagePart.inlineData.mimeType || 'image/png',
  };
}

// Deriva a lista de materiais necessários a partir da avaliação de reaproveitamento (reuseItems,
// estruturada por componente) e dos arrays de texto livre da proposta escolhida (materialsToKeep/
// Recover/Replace). Não consulta IA nem inventa quantidade ou preço: tudo que não vem de um dado já
// existente no atendimento fica "Pendente de medição" / "A cotar". Os IDs são determinísticos
// (derivados da origem) para permitir atualizar a lista sem perder edições manuais do responsável.
// Os 10 componentes obrigatórios da avaliação de reaproveitamento (ver prompt do Pedro) e palavras-chave
// (sem acento) que identificam cada um dentro do texto livre das propostas (materialsToKeep/Recover/Replace).
// Usado só para EVITAR duplicar no PDF/lista a mesma decisão de componente que a IA às vezes descreve
// duas vezes (uma na classificação estruturada, outra no texto livre da proposta) — nunca para inventar
// ou alterar o status já calculado a partir da classificação real.
const REUSE_COMPONENT_MATCH_KEYWORDS: Record<string, string[]> = {
  Madeira: ['madeira', 'estrutura'],
  Pés: ['pes', 'tubo cromado', 'tubos cromados'],
  Ferragens: ['ferragem', 'ferragens', 'parafuso', 'cantoneira'],
  Mecanismos: ['mecanismo', 'retratil', 'reclinavel'],
  Molas: ['mola', 'molas'],
  Percintas: ['percinta', 'percintas'],
  Espumas: ['espuma', 'espumas'],
  Enchimentos: ['enchimento', 'enchimentos', 'almofada'],
  Revestimento: ['revestimento', 'courvin', 'courvim', 'courino'],
  'Zíperes e acabamentos': ['ziper', 'zíper', 'acabamento'],
};

function normalizeForComponentMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

// Unidade comercial típica de cada componente de reaproveitamento — usada só
// como pista pra resolução de catálogo (resolveMaterialCatalogLink), nunca
// pra calcular quantidade sozinha. Sem isso, todo item nascia com unit:'un'
// genérico, o que FAZIA a checagem de unidade do resolver ignorar madeira/
// tecido/espuma reais vendidos por metro/m² (unidade desconhecida não filtra
// candidato — mas também não ajuda a descartar o errado).
const REUSE_COMPONENT_DEFAULT_UNIT: Record<ReuseComponentType, string> = {
  Madeira: 'metros',
  Pés: 'un',
  Ferragens: 'un',
  Mecanismos: 'un',
  Molas: 'un',
  Percintas: 'metros',
  Espumas: 'm2',
  Enchimentos: 'm2',
  Revestimento: 'metros',
  'Zíperes e acabamentos': 'un',
};

// Aplica a resolução de catálogo (ver resolveMaterialCatalogLink) a um item
// da lista de materiais do Pedro — nunca inventa preço: só confirma
// (priceStatus 'Confirmado') quando o vínculo é inequívoco (status
// 'vinculado'), puxando o preço REAL do catálogo. Ambíguo ou ausente nunca
// mexe no preço, que continua "A cotar".
// `matchText` é a especificação "crua" a comparar com o catálogo — nunca o
// `item.materialName` decorado (ex.: "Material de reparo — Madeira (Tábua de
// Pinus tratado)"), porque palavras do próprio rótulo ("material", "reparo",
// o nome do componente "madeira") entram na pontuação de sobreposição e
// inflam por engano a pontuação de itens genéricos do catálogo. Sem
// `matchText`, cai de volta no materialName (free-text já vem "crua").
function applyCatalogResolutionToReformItem(
  item: ReformMaterialListItem,
  catalog: MaterialCatalogItem[],
  matchText?: string
): void {
  const resolution: CatalogLinkResolution = resolveMaterialCatalogLink(matchText ?? item.materialName, catalog, item.unit);
  item.catalogLinkStatus = resolution.status;
  if (resolution.status === 'vinculado' && resolution.catalogItemId) {
    item.materialCatalogItemId = resolution.catalogItemId;
    item.candidateCatalogItemIds = undefined;
    const catalogItem = catalog.find((m) => m.id === resolution.catalogItemId);
    if (catalogItem) {
      item.unitCostCents = catalogItem.unitCostCents;
      item.priceStatus = 'Confirmado';
    }
  } else if (resolution.status === 'pendente_selecao') {
    item.candidateCatalogItemIds = resolution.candidateCatalogItemIds;
    item.materialCatalogItemId = undefined;
  } else {
    item.candidateCatalogItemIds = undefined;
    item.materialCatalogItemId = undefined;
  }
}

function deriveMaterialsListItems(
  attendance: AttendanceRecord,
  proposal: ReformProposal,
  tier: ProposalTier,
  materialsCatalog: MaterialCatalogItem[]
): ReformMaterialListItem[] {
  const now = new Date().toISOString();
  const items: ReformMaterialListItem[] = [];

  for (const reuseItem of attendance.reuseItems) {
    // Componente que a configuração real do móvel já descartou (ex.: "Mecanismos" num
    // sofá fixo) — nada a comprar/reparar aqui, então nem entra na lista de compras.
    if (reuseItem.classification === 'Não se aplica a este modelo') continue;

    let componentStatus: ReformMaterialComponentStatus;
    let materialName: string;
    let purchaseQuantity: number | null = null;
    let consumptionQuantity: number | null = null;
    let quantityStatus: ReformMaterialListItem['quantityStatus'] = 'Pendente de medição';
    const spec = reuseItem.recommendedSpecification?.trim();

    if (reuseItem.classification === 'Candidato a reaproveitamento, sujeito à inspeção') {
      if (attendance.internalInspectionCompleted) {
        componentStatus = 'Reaproveitado';
        purchaseQuantity = 0;
        consumptionQuantity = 0;
        quantityStatus = 'Confirmada';
      } else {
        componentStatus = 'Pendente de inspeção';
      }
      materialName = `${reuseItem.component} — peça original (candidata a reaproveitamento)`;
    } else if (reuseItem.classification === 'Recuperável com reparo, sujeito à inspeção') {
      componentStatus = attendance.internalInspectionCompleted ? 'Reparado' : 'Pendente de inspeção';
      materialName = spec ? `Material de reparo — ${reuseItem.component} (${spec})` : `Material de reparo — ${reuseItem.component}`;
    } else if (reuseItem.classification === 'Substituição indicada') {
      componentStatus = 'Substituído';
      materialName = spec
        ? `Material de substituição — ${reuseItem.component} (${spec})`
        : `Material de substituição — ${reuseItem.component}`;
    } else {
      componentStatus = 'Pendente de inspeção';
      materialName = `${reuseItem.component} — decisão pendente`;
    }

    const newReuseItem: ReformMaterialListItem = {
      id: `matitem-reuse-${reuseItem.id}`,
      component: reuseItem.component,
      reuseComponentType: reuseItem.component,
      sourceReuseItemId: reuseItem.id,
      materialName,
      justification: reuseItem.requiredRecovery || reuseItem.expectedCostEffect || reuseItem.condition,
      componentStatus,
      unit: REUSE_COMPONENT_DEFAULT_UNIT[reuseItem.component] || 'un',
      consumptionQuantity,
      purchaseQuantity,
      quantitySource: 'informado_oficina',
      quantityStatus,
      unitCostCents: null,
      priceStatus: 'A cotar',
      createdAt: now,
      updatedAt: now,
    };
    // Só tenta vincular ao catálogo quando há uma necessidade real de compra
    // (reparo/substituição) — "peça original candidata a reaproveitamento" e
    // "decisão pendente" ainda não têm nenhum material concreto pra procurar.
    if (componentStatus === 'Reparado' || componentStatus === 'Substituído') {
      // spec vazio = nenhuma especificação real informada ainda; não cai pro rótulo
      // decorado (que só tem o nome do componente), então vira pendente_cadastro em
      // vez de arriscar um "match" por puro acaso de palavra genérica.
      applyCatalogResolutionToReformItem(newReuseItem, materialsCatalog, spec || '');
    }
    items.push(newReuseItem);
  }

  const freeTextGroups: Array<{
    list: string[];
    status: ReformMaterialComponentStatus;
    key: string;
    label: string;
  }> = [
    { list: proposal.materialsToReplace, status: 'Substituído', key: 'replace', label: 'a substituir' },
    { list: proposal.materialsToRecover, status: 'Reparado', key: 'recover', label: 'a recuperar' },
    { list: proposal.materialsToKeep, status: 'Reaproveitado', key: 'keep', label: 'a manter' },
  ];

  for (const group of freeTextGroups) {
    group.list.forEach((text, idx) => {
      // Se esse texto livre da proposta só está redescrevendo um componente que a inspeção de
      // reaproveitamento já lançou como linha própria (ex.: "Revestimento externo completo" repetindo
      // o componente "Revestimento"), não cria uma segunda linha pro mesmo item — só acrescenta o
      // detalhe da proposta na linha já existente. Evita a lista sair com a mesma peça/decisão duas vezes.
      const normText = normalizeForComponentMatch(text);
      const matchedReuseRows = items.filter(
        (existing) =>
          existing.sourceReuseItemId &&
          REUSE_COMPONENT_MATCH_KEYWORDS[existing.reuseComponentType || '']?.some((kw) =>
            normText.includes(kw)
          )
      );
      if (matchedReuseRows.length > 0) {
        const extraNote = `Proposta ${tier} (${group.label}): ${text}`;
        for (const matched of matchedReuseRows) {
          matched.justification = matched.justification
            ? `${matched.justification} ${extraNote}`
            : extraNote;
          matched.updatedAt = now;
        }
        return;
      }

      const isKeep = group.status === 'Reaproveitado';
      const newFreeTextItem: ReformMaterialListItem = {
        id: `matitem-${tier}-${group.key}-${idx}`,
        component: text,
        materialName: text,
        justification: `Proposta ${tier}: item listado pela revisão do responsável como "${group.label}".`,
        componentStatus: group.status,
        unit: 'un',
        consumptionQuantity: isKeep ? 0 : null,
        purchaseQuantity: isKeep ? 0 : null,
        quantitySource: 'proposta_pendente',
        quantityStatus: isKeep ? 'Confirmada' : 'Pendente de medição',
        unitCostCents: null,
        priceStatus: 'A cotar',
        createdAt: now,
        updatedAt: now,
      };
      if (!isKeep) {
        applyCatalogResolutionToReformItem(newFreeTextItem, materialsCatalog);
      }
      items.push(newFreeTextItem);
    });
  }

  // Insumos de bancada: praticamente toda reforma de estofado consome grampo, forro TNT,
  // linha de costura e cola de contato, mesmo quando nada disso aparece na avaliação de
  // reaproveitamento (que registra peças/componentes, não consumíveis de oficina). Sem essa
  // sugestão automática, o responsável tinha que lembrar e digitar cada um manualmente toda
  // vez. A quantidade continua sempre pendente de medição/confirmação — nunca inventada — e o
  // preço continua "A cotar", como todo o resto desta função; só o ITEM em si é sugerido.
  const STANDARD_CONSUMABLE_ITEMS: Array<{
    key: string;
    materialCatalogItemId: string;
    materialName: string;
    unit: string;
    justification: string;
  }> = [
    {
      key: 'grampo',
      materialCatalogItemId: 'mat-grampo-8010',
      materialName: 'Grampo Pneumático 80/10 (Caixa 5.000 un)',
      unit: 'unidade',
      justification:
        'Insumo padrão de bancada sugerido automaticamente (confirme a quantidade conforme a peça; se a armação precisar de travamento mais pesado, use o Grampo Estrutural 14/50 do catálogo em vez deste).',
    },
    {
      key: 'tnt',
      materialCatalogItemId: 'mat-forro-tnt',
      materialName: 'Forro Inferior TNT Gramatura 100g Preto',
      unit: 'm',
      justification: 'Insumo padrão de bancada sugerido automaticamente (confirme a metragem conforme a peça).',
    },
    {
      key: 'linha',
      materialCatalogItemId: 'mat-linha-costura',
      materialName: 'Linha de Costura Industrial Náilon Robusta (Cone 5.000m)',
      unit: 'm',
      justification: 'Insumo padrão de bancada sugerido automaticamente (confirme a metragem conforme a peça).',
    },
    {
      key: 'cola',
      materialCatalogItemId: 'mat-cola-contato',
      materialName: 'Adesivo de Contato Especial sem Toluol (Lata 14kg)',
      unit: 'kg',
      justification: 'Insumo padrão de bancada sugerido automaticamente (confirme a quantidade conforme a peça).',
    },
  ];

  for (const consumable of STANDARD_CONSUMABLE_ITEMS) {
    items.push({
      id: `matitem-${tier}-consumivel-${consumable.key}`,
      component: 'Insumo de bancada',
      materialCatalogItemId: consumable.materialCatalogItemId,
      materialName: consumable.materialName,
      justification: consumable.justification,
      componentStatus: 'Substituído',
      unit: consumable.unit,
      consumptionQuantity: null,
      purchaseQuantity: null,
      quantitySource: 'proposta_pendente',
      quantityStatus: 'Pendente de medição',
      unitCostCents: null,
      priceStatus: 'A cotar',
      createdAt: now,
      updatedAt: now,
    });
  }

  return items;
}

// ===================== Mesa do Tapeceiro Técnico — Plano de Produção e Materiais =====================
// Fase 1: lista técnica de peças/materiais + estados de revisão + PDFs reaproveitados.
// O mapa visual de corte (nesting vetorial real) e o manual ilustrado ficam para uma fase futura;
// aqui apenas sinalizamos "Pendente de mapa visual", nunca uma ilustração como se fosse o projeto.

function mapReuseComponentToManufacturingType(
  component: ReuseComponentType
): ManufacturingComponent['componentType'] {
  switch (component) {
    case 'Madeira':
      return 'Madeira';
    case 'Pés':
      return 'Acessório';
    case 'Ferragens':
      return 'Ferragem';
    case 'Mecanismos':
      return 'Ferragem';
    case 'Molas':
      return 'Sustentação';
    case 'Percintas':
      return 'Sustentação';
    case 'Espumas':
      return 'Espuma';
    case 'Enchimentos':
      return 'Espuma';
    case 'Revestimento':
      return 'Revestimento';
    case 'Zíperes e acabamentos':
      return 'Acessório';
    default:
      return 'Acessório';
  }
}

function buildComponentsFromReuseItems(attendance: AttendanceRecord): ManufacturingComponent[] {
  const now = new Date().toISOString();
  return attendance.reuseItems.map((item, idx) => {
    let reformStatus: ManufacturingComponent['reformStatus'];
    if (item.classification === 'Substituição indicada') {
      reformStatus = 'Substituir';
    } else if (
      item.classification === 'Candidato a reaproveitamento, sujeito à inspeção' ||
      item.classification === 'Recuperável com reparo, sujeito à inspeção'
    ) {
      reformStatus = attendance.internalInspectionCompleted ? 'Recuperar' : 'Aguardar desmontagem';
    } else {
      reformStatus = 'Aguardar desmontagem';
    }
    return {
      id: `comp-reuse-${item.id}`,
      code: `RF-${String(idx + 1).padStart(2, '0')}`,
      name: item.component,
      componentType: mapReuseComponentToManufacturingType(item.component),
      dimensionsCm: { length: null, width: null, thickness: null },
      specification: item.condition,
      quantityPerUnit: 1,
      totalQuantity: 1,
      source: attendance.internalInspectionCompleted ? 'informado_oficina' : 'proposta_pendente',
      notes:
        'Peça derivada automaticamente da avaliação de reaproveitamento (categoria, não peça individual). Desmembre em peças reais com código próprio e meça antes de liberar.',
      reformStatus,
      sourceReuseItemId: item.id,
    };
  });
}

function buildMaterialsFromReformList(
  list: ReformMaterialsList,
  materialsCatalog: MaterialCatalogItem[]
): ManufacturingMaterialRequirement[] {
  return list.items.map((item) => {
    const totalCostCents =
      item.unitCostCents != null && item.purchaseQuantity != null
        ? Math.round(item.unitCostCents * item.purchaseQuantity)
        : undefined;
    const availableStock =
      item.physicalStockAtCreation != null && item.reservedForThisOrder != null
        ? Math.max(0, item.physicalStockAtCreation - item.reservedForThisOrder)
        : undefined;
    // Propaga o VÍNCULO real com o catálogo já resolvido pelo Pedro (ver
    // applyCatalogResolutionToReformItem) — bug real corrigido aqui: antes,
    // nem materialId (campo que o resto do código usa pra reconhecer o
    // vínculo) era preenchido, e materialCode/code recebiam o ID interno do
    // catálogo em vez do código real do item (ex.: "MAD-EUC-25").
    const catalogItem = item.materialCatalogItemId
      ? materialsCatalog.find((m) => m.id === item.materialCatalogItemId)
      : undefined;
    return {
      id: `mr-${item.id}`,
      materialId: item.materialCatalogItemId,
      catalogLinkStatus: item.catalogLinkStatus,
      candidateMaterialIds: item.candidateCatalogItemIds,
      materialCode: catalogItem?.code,
      code: catalogItem?.code,
      materialName: item.materialName,
      name: item.materialName,
      category: 'Material',
      specification: item.specification,
      unit: item.unit,
      purchaseUnit: item.purchaseUnit,
      totalOrderRequirement: item.consumptionQuantity ?? undefined,
      totalRequired: item.consumptionQuantity ?? undefined,
      usableWidthMeters: item.fabricUsableWidthMeters,
      patternDirection: item.fabricPatternDirection,
      scrapLossPercentage: item.lossMarginPercent,
      physicalStock: item.physicalStockAtCreation,
      reservedStock: item.reservedForThisOrder,
      availableStock,
      toPurchaseQuantity: item.purchaseQuantity ?? undefined,
      unitCostCents: item.unitCostCents ?? undefined,
      totalCostCents,
      source: item.quantitySource,
      notes: item.notes,
    };
  });
}

function computeInitialPlanStatus(
  materials: ManufacturingMaterialRequirement[],
  components: ManufacturingComponent[]
): NonNullable<ManufacturingProjectData['planStatus']> {
  const hasPendingMaterial = materials.some(
    (m) => m.toPurchaseQuantity == null && m.totalRequired == null && m.totalOrderRequirement == null
  );
  const hasPendingComponent = components.some(
    (c) =>
      c.reformStatus === 'Aguardar desmontagem' ||
      (c.dimensionsCm.length == null && c.dimensionsCm.width == null && c.dimensionsCm.thickness == null)
  );
  return hasPendingMaterial || hasPendingComponent ? 'Pendente de medição' : 'Rascunho';
}

function bumpPlanVersion(version: string | undefined): string {
  const match = /^v(\d+)\.(\d+)/.exec(version || '');
  if (!match) return 'v1.0';
  const major = parseInt(match[1], 10);
  const minor = parseInt(match[2], 10);
  return `v${major}.${minor + 1}`;
}

function buildDraftAssemblyManual(attendance: AttendanceRecord, now: string): AssemblyManual {
  return {
    modelName: attendance.furnitureType || 'Estofado',
    version: 'v1.0',
    status: 'rascunho_tecnico',
    isDraft: true,
    lastUpdatedAt: now,
    referenceImages: [],
    steps: [],
    materialsAndTools: [],
    generalPreparationNotes: '',
    finalInspectionCriteria: '',
  };
}

// ===================== Mila — Financeiro da Fábrica (Fase 1) =====================
// Entradas/saídas/contas fixas/reserva do Edson calculados a partir dos MESMOS
// lançamentos já existentes (transações por pedido + lançamentos gerais da fábrica),
// nunca duplicados: cada lançamento vive em exatamente um lugar (attendance.financialData.transactions
// para os vinculados a pedido, officeData.generalTransactions para os gerais).

function monthKeyFromDateStr(dateStr: string | undefined | null): string | null {
  if (!dateStr || dateStr.length < 7) return null;
  return dateStr.slice(0, 7); // "YYYY-MM"
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

interface FactoryFinancialSummary {
  month: string;
  entradasRealizadoMesCents: number;
  saidasRealizadoMesCents: number;
  saldoOperacionalMesCents: number;
  totalReceitaClienteAllTimeCents: number;
  totalDespesasAllTimeCents: number;
  saldoCaixaTotalCents: number;
  contasAPagar: FinancialTransaction[];
  contasAReceber: FinancialTransaction[];
  edsonReserve: {
    month: string;
    baseCents: number;
    reserveCents: number;
    withdrawnCents: number;
    remainingCents: number;
  };
  initialBalance: InitialBalanceRecord | null;
  fixedExpenses: FixedExpense[];
  cashAccounts: CashAccount[];
  cashTransfers: CashTransfer[];
  accountBalancesCents: Record<string, number>;
  categories: string[];
  allTransactions: FinancialTransaction[];
}

// Um lançamento "realizado" de corpo inteiro conta como um único evento de caixa na
// sua própria data. Um lançamento com pagamentos parciais (payments[]) conta como
// VÁRIOS eventos, cada um na sua própria data — essencial para atribuir corretamente
// o mês de competência de cada parcela recebida/paga, inclusive pra reserva do Edson.
function getRealizedCashEvents(t: FinancialTransaction): Array<{ amountCents: number; date: string | undefined }> {
  if (t.payments && t.payments.length > 0) {
    return t.payments.map((p) => ({ amountCents: p.amountCents, date: p.paidDate }));
  }
  if (t.status === 'realizado') {
    return [{ amountCents: t.amountCents, date: t.paidDate || t.dueDate }];
  }
  return [];
}

function computeFactoryFinancialSummary(
  store: PersistentStore,
  month?: string,
  category?: string
): FactoryFinancialSummary {
  const office: SharedOfficeData = store.officeData || createDefaultOfficeData();
  const targetMonth = month || currentMonthKey();

  // Causa raiz encontrada nesta auditoria: pagamentos registrados pelo painel de
  // Negociação (POST /api/orders/:id/payments, grava em order.negotiation.transactions)
  // nunca apareciam aqui, que só lia order.financialData.transactions — dois
  // registros financeiros reais, não reconciliados. getAllOrderFinancialTransactions
  // une os dois (sem duplicar, dedup por id) para que este resumo — e o relatório
  // mensal — reflitam todo pagamento já registrado, por qualquer um dos caminhos.
  const orderTransactions: FinancialTransaction[] = store.attendances.flatMap((a) =>
    getAllOrderFinancialTransactions(a).map((t) => ({
      ...t,
      orderId: a.id,
      orderNumber: a.attendanceNumber,
      clientName: a.clientName,
      source: 'pedido' as const,
    }))
  );

  const generalTransactions: FinancialTransaction[] = (office.generalTransactions || []).map(
    (t) => ({ ...t, source: 'fabrica' as const })
  );

  const allTransactionsUnfiltered = [...orderTransactions, ...generalTransactions];
  const categories = Array.from(
    new Set(allTransactionsUnfiltered.map((t) => t.category).filter((c): c is string => Boolean(c)))
  ).sort();
  const allTransactions = category
    ? allTransactionsUnfiltered.filter((t) => t.category === category)
    : allTransactionsUnfiltered;

  // Saldo inicial nunca entra como "entrada"/venda do mês — só compõe o saldo de caixa total.
  const isRevenueType = (t: FinancialTransaction) => t.type === 'receita_cliente';
  const isExpenseType = (t: FinancialTransaction) =>
    t.type !== 'receita_cliente' && t.type !== 'saldo_inicial' && t.type !== 'estorno_cliente';

  const sumEventsInMonth = (txs: FinancialTransaction[], m: string) =>
    txs.reduce(
      (s, t) =>
        s +
        getRealizedCashEvents(t)
          .filter((ev) => monthKeyFromDateStr(ev.date) === m)
          .reduce((es, ev) => es + ev.amountCents, 0),
      0
    );
  const sumEventsAllTime = (txs: FinancialTransaction[]) =>
    txs.reduce((s, t) => s + getRealizedCashEvents(t).reduce((es, ev) => es + ev.amountCents, 0), 0);

  const entradasRealizadoMesCents = sumEventsInMonth(allTransactions.filter(isRevenueType), targetMonth);
  const estornosRealizadoMesCents = sumEventsInMonth(
    allTransactions.filter((t) => t.type === 'estorno_cliente'),
    targetMonth
  );
  const saidasRealizadoMesCents = sumEventsInMonth(allTransactions.filter(isExpenseType), targetMonth);

  const totalReceitaClienteAllTimeCents = sumEventsAllTime(allTransactions.filter(isRevenueType));
  const totalEstornosAllTimeCents = sumEventsAllTime(
    allTransactions.filter((t) => t.type === 'estorno_cliente')
  );
  const totalDespesasAllTimeCents = sumEventsAllTime(allTransactions.filter(isExpenseType));
  const initialBalanceCents = office.initialBalance?.amountCents || 0;

  const saldoCaixaTotalCents =
    initialBalanceCents +
    totalReceitaClienteAllTimeCents -
    totalEstornosAllTimeCents -
    totalDespesasAllTimeCents;

  const isPending = (t: FinancialTransaction) => t.status === 'previsto' || t.status === 'parcial';

  const contasAPagar = allTransactions
    .filter((t) => isPending(t) && isExpenseType(t))
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  const contasAReceber = allTransactions
    .filter((t) => isPending(t) && isRevenueType(t))
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  // Reserva do Edson: 10% dos recebimentos de clientes efetivamente confirmados no mês
  // (entradas + parcelas pagas), já descontando estornos do mesmo mês. Nunca inclui
  // saldo inicial, transferências, empréstimos, aportes ou valores ainda "previsto".
  const baseReservaCents = Math.max(0, entradasRealizadoMesCents - estornosRealizadoMesCents);
  const reserveCents = Math.round(baseReservaCents * 0.1);
  const withdrawnCents = generalTransactions
    .filter(
      (t) =>
        t.type === 'retirada_reserva_edson' &&
        t.status === 'realizado' &&
        t.referenceMonth === targetMonth
    )
    .reduce((s, t) => s + t.amountCents, 0);
  const remainingCents = Math.max(0, reserveCents - withdrawnCents);

  // Saldo por conta (caixa/banco cadastrados manualmente): soma dos eventos de caixa
  // vinculados à conta, mais transferências recebidas, menos transferências enviadas.
  const cashAccounts = office.cashAccounts || [];
  const cashTransfers = office.cashTransfers || [];
  const accountBalancesCents: Record<string, number> = {};
  for (const acc of cashAccounts) accountBalancesCents[acc.id] = 0;
  if (office.initialBalance?.accountId && accountBalancesCents[office.initialBalance.accountId] !== undefined) {
    accountBalancesCents[office.initialBalance.accountId] += office.initialBalance.amountCents;
  }
  for (const t of allTransactionsUnfiltered) {
    if (!t.accountId || accountBalancesCents[t.accountId] === undefined) continue;
    const sign = isRevenueType(t) ? 1 : isExpenseType(t) ? -1 : t.type === 'estorno_cliente' ? -1 : 0;
    const events = getRealizedCashEvents(t);
    accountBalancesCents[t.accountId] += sign * events.reduce((s, ev) => s + ev.amountCents, 0);
  }
  for (const tr of cashTransfers) {
    if (accountBalancesCents[tr.fromAccountId] !== undefined) accountBalancesCents[tr.fromAccountId] -= tr.amountCents;
    if (accountBalancesCents[tr.toAccountId] !== undefined) accountBalancesCents[tr.toAccountId] += tr.amountCents;
  }

  return {
    month: targetMonth,
    entradasRealizadoMesCents,
    saidasRealizadoMesCents,
    saldoOperacionalMesCents: entradasRealizadoMesCents - saidasRealizadoMesCents,
    totalReceitaClienteAllTimeCents,
    totalDespesasAllTimeCents,
    saldoCaixaTotalCents,
    contasAPagar,
    contasAReceber,
    edsonReserve: {
      month: targetMonth,
      baseCents: baseReservaCents,
      reserveCents,
      withdrawnCents,
      remainingCents,
    },
    initialBalance: office.initialBalance || null,
    fixedExpenses: office.fixedExpenses || [],
    cashAccounts,
    cashTransfers,
    accountBalancesCents,
    categories,
    allTransactions,
  };
}

const VALID_DESK_IDS: DepartmentId[] = [
  'carla_atendimento',
  'pedro_avaliacao',
  'lucas_projetos',
  'ana_compras',
  'mila_financeiro',
  'castro_estrategia',
  'julia_marketing',
  'supervisora_geral',
  'tapeceiro_tecnico',
];

const ANALYST_SYSTEM_INSTRUCTION = `Você é o analista técnico sênior de reforma de estofados da Castros Interiores.
Sua função é avaliar tecnicamente as fotografias reais enviadas e as informações do atendimento para identificar problemas por área, possibilidades de recuperação e materiais candidatos a reaproveitamento.

REGRAS OBRIGATÓRIAS E INEGOCIÁVEIS:
1. Diferencie rigorosamente a origem de cada informação entre:
   - "Observado na foto"
   - "Relatado pelo cliente"
   - "Suspeita a confirmar"
   - "Confirmado pela oficina"
   - "Não avaliável"
2. NUNCA afirme que a estrutura interna está boa apenas pela aparência externa. Se não houver foto da estrutura interna desmontada pela oficina, a condição da estrutura interna é no máximo "Suspeita a confirmar" ou "Não avaliável".
3. NÃO determine por fotografia:
   - Densidade ou firmeza real da espuma.
   - Resistência mecânica da madeira.
   - Presença confirmada de cupins ou mofo (no máximo registre suspeita visual sujeita à inspeção).
   - Odores.
   - Funcionamento real de componentes ocultos.
   - Estabilidade ou segurança definitiva do móvel.
4. NÃO confunda sombra, estampa de tecido, sujeira superficial ou objetos apoiados sobre o móvel com defeitos estruturais ou rasgos.
5. Se uma área estiver encoberta, ausente nas fotos ou mal fotografada, registre explicitamente a limitação e peça a foto necessária.
6. NÃO invente medidas, quantidades de material, preços, valores de economia em reais ou percentuais, nem tempo de vida útil.
7. NÃO recomende manter material comprometido apenas para reduzir custos.
8. NÃO oriente o cliente a desmontar mecanismos ou movimentar móveis pesados sem assistência profissional.
9. Examine obrigatoriamente TODAS as 11 áreas padronizadas:
   - "Estrutura"
   - "Base e pés"
   - "Assento"
   - "Encosto"
   - "Braços"
   - "Tecido e costuras"
   - "Espumas e enchimentos"
   - "Percintas, molas e sustentação"
   - "Ferragens"
   - "Mecanismos retráteis ou reclináveis"
   - "Forro inferior e acabamentos"
10. Além das áreas acima, identifique a configuração/modelo do móvel (ex: número de lugares, formato de braços e encosto, tipo de base/pés) sempre que as fotos permitirem, usando a mesma marcação de origem desta seção 1 — "Observado na foto" apenas para o que é visivelmente verificável, "Relatado pelo cliente" para o que o cliente informou, "Suspeita a confirmar" quando não houver certeza, nunca inventando configuração não verificável.`;

// Leitura de ficha de verificação fotografada/digitalizada (preenchida à mão ou
// digitalmente) — mesmo princípio de honestidade do ANALYST_SYSTEM_INSTRUCTION acima,
// adaptado para OCR/leitura de formulário em vez de análise visual de defeitos.
const CHECKLIST_READER_SYSTEM_INSTRUCTION = `Você está lendo uma ficha de verificação técnica da Castros Interiores, preenchida à mão ou digitalmente, e enviada como foto ou PDF digitalizado.

REGRAS OBRIGATÓRIAS E INEGOCIÁVEIS:
1. Para CADA campo listado no contexto (identificado por "entryId"), reporte exatamente um de três estados em "readStatus":
   - "lido": você conseguiu identificar com confiança razoável a marcação/valor escrito para esse campo.
   - "ilegivel": o campo foi preenchido mas a caligrafia, risco ou qualidade da imagem não permite ter certeza do que foi marcado.
   - "ausente": o campo não foi preenchido, está em branco, ou não aparece de forma legível no documento.
2. NUNCA marque "lido" por suposição, dedução do contexto, ou porque "faz sentido" aquele ser o valor — só marque "lido" quando a marcação/escrita estiver visualmente clara o bastante para transcrever com segurança.
3. Quando "lido" e o campo for uma marcação de condição (bom/reparar/substituir/reaproveitar/não verificado/não se aplica), reporte o valor em "readCondition" usando exatamente um desses seis valores em minúsculo sem acento: bom, reparar, substituir, reaproveitar, nao_verificado, nao_se_aplica.
4. Quando "lido" e o campo for uma medida escrita à mão, reporte o texto exatamente como está escrito em "readMeasurement", incluindo a unidade se estiver visível — nunca converta, arredonde ou complete uma unidade que não foi escrita.
5. Use "readNotes" só para transcrever observações/anotações manuscritas relacionadas àquele campo específico — nunca para adicionar interpretação sua.
6. Se o documento inteiro estiver ilegível, corrompido, ou não for reconhecível como esta ficha, reporte TODOS os campos como "ausente" e explique a situação em "overallNotes" — nunca invente conteúdo de um documento que não conseguiu processar.
7. Não avalie nem opine sobre a condição real do móvel — sua única tarefa é transcrever o que está escrito no formulário, nada além disso.`;

// Avaliação de reaproveitamento + propostas + parecer preliminar (Pedro) — extraída
// da rota /api/ai/analyze-reuse pra ser chamada tanto por um clique humano (rota)
// quanto automaticamente pela varredura de processDueBackgroundTasks quando a
// revisão do responsável já foi confirmada e há foto salva (ver
// isAttendanceReadyForReuseAnalysis). NÃO chama saveStore/broadcastRealtimeEvent —
// quem chamar decide quando persistir (a rota decide na hora; a varredura decide
// depois de processar todos os atendimentos elegíveis do lote).
async function runReuseAnalysisForAttendance(
  store: PersistentStore,
  attendance: AttendanceRecord
): Promise<{ ok: true; modelName: string } | { ok: false; errorMessage: string }> {
  try {
    const preferredModel = store.settings.aiModel || 'claude-sonnet-5';

    const parts: Array<
      | { text: string }
      | { inlineData: { mimeType: string; data: string } }
    > = [];

    const savedPhotos = attendance.photos.filter((p) => p.uploadStatus === 'saved');
    for (const photo of savedPhotos) {
      const resolved = await resolvePhotoBase64(photo.imageUrl);
      if (resolved) {
        parts.push({
          text: `Foto ${photo.code} (${photo.category}): ${photo.caption || 'Sem legenda'}`,
        });
        parts.push({
          inlineData: {
            mimeType: resolved.mimeType,
            data: resolved.data,
          },
        });
      }
    }

    const activeFindings = attendance.defectFindings.filter(
      (f) => f.reviewStatus !== 'Descartado'
    );

    // Catálogo real de espumas e tecidos — sem isso, a IA recomendava densidade de
    // espuma ou tipo de tecido "no genérico", sem nenhum código/produto real pra
    // apontar, e a lista de compras final ficava sem especificação concreta.
    const foamAndFabricCatalogSummary = store.materials
      .filter((m) => m.rawCategory === 'espumas' || m.rawCategory === 'tecidos_revestimentos')
      .map((m) => `- ${m.name}${m.specification ? ` (${m.specification})` : ''} [categoria: ${m.rawCategory}]`)
      .join('\n');

    const promptText = `
ATENDIMENTO: ${attendance.attendanceNumber} — ${attendance.furnitureType}
- Cliente: ${attendance.clientName}
- Tempo de uso: ${attendance.usageTime}
- Medidas aproximadas: ${attendance.approxMeasurements}
- Serviço desejado: ${attendance.desiredService}
- Preferência de tecido e conforto: ${attendance.fabricAndComfortPreference}
- Configuração/modelo do móvel já identificada (fixo, retrátil, reclinável, etc. — ver origem): ${
      attendance.furnitureModelIdentification
        ? `${attendance.furnitureModelIdentification.configuration} (origem: ${attendance.furnitureModelIdentification.origin})`
        : 'Ainda não identificada — trate mecanismo/retrátil como "Decisão pendente", nunca como presente por padrão.'
    }
- Revisão do responsável concluída: ${attendance.reviewCompleted ? 'Sim' : 'Ainda preliminar'}
- Inspeção interna na oficina realizada: ${attendance.internalInspectionCompleted ? 'Sim' : 'Não'}
- Dados da inspeção de espuma na oficina: ${JSON.stringify(attendance.foamInspection)}

CATÁLOGO REAL DE ESPUMAS E TECIDOS DISPONÍVEIS (única fonte válida de densidade/produto — nunca invente um código que não esteja aqui; se nada aqui servir, diga "sem opção equivalente no catálogo atual"):
${foamAndFabricCatalogSummary || '(nenhum item de espuma ou tecido cadastrado no catálogo ainda)'}

DEFEITOS CONSIDERADOS APÓS REVISÃO:
${activeFindings
  .map(
    (f) =>
      `- [${f.area}] (${f.origin} | Gravidade: ${f.severity} | Status: ${f.reviewStatus}): ${f.defectOrSuspicion} -> Serviço sugerido: ${f.suggestedService}`
  )
  .join('\n')}

TAREFA (SEGUNDA AVALIAÇÃO — REAPROVEITAMENTO, PROPOSTAS E PARECER PRELIMINAR):
1. Gere a tabela de avaliação de reaproveitamento para TODOS os 10 componentes obrigatórios:
   "Madeira", "Pés", "Ferragens", "Mecanismos", "Molas", "Percintas", "Espumas", "Enchimentos", "Revestimento", "Zíperes e acabamentos".
   - Classificações permitidas:
     * "Candidato a reaproveitamento, sujeito à inspeção"
     * "Recuperável com reparo, sujeito à inspeção"
     * "Substituição indicada"
     * "Decisão pendente"
     * "Não se aplica a este modelo" — use quando for claro, pela configuração do móvel já identificada OU pela construção física visível nas fotos, que o componente não existe nesta peça — nunca por suposição genérica de "todo estofado tem isso". Exemplos reais: (a) móvel identificado como "sofá fixo" (sem retrátil/reclinável) não tem mecanismo retrátil de verdade — "Mecanismos" deve ser "Não se aplica a este modelo", nunca "Substituição indicada" nem gerar peça de catraca/trilho pra comprar; (b) CADEIRA, BANQUETA OU PEÇA SIMILAR cujas fotos mostram claramente um estofado fino (espuma + tecido) grampeado/colado direto sobre uma base rígida de madeira ou compensado, SEM qualquer sistema de suspensão visível por baixo do assento — "Molas" e "Percintas" são "Não se aplica a este modelo" nessa peça, nunca "Decisão pendente" (molas e percinta só existem em peças com assento suspenso/estofado profundo, como a maioria dos sofás e poltronas — não force esses dois componentes em toda peça só porque é um "estofado"); (c) assento feito de uma única placa de espuma visível, sem manta de fibra ou enchimento solto por cima — "Enchimentos" é "Não se aplica a este modelo"; (d) estofado sem capa removível com fecho de correr visível nas fotos — "Zíperes e acabamentos" é "Não se aplica a este modelo". Use "Decisão pendente" apenas quando as fotos realmente não permitirem ver com segurança se o componente existe ou não nesta peça específica — nunca como padrão automático para toda peça simples.
   - Para espumas cobertas, registre obrigatoriamente que a inspeção presencial na oficina é necessária (deformação permanente, retorno após compressão, esfarelamento, odor e umidade). Quando a classificação de "Espumas" for "Substituição indicada" ou "Recuperável com reparo", preencha "recommendedSpecification" com uma densidade/produto REAL do catálogo acima (nunca invente um código) — se a inspeção presencial ainda não ocorreu e não há certeza suficiente pra escolher qual densidade, escreva "densidade a definir na inspeção presencial" em vez de deixar vago ou citar múltiplas densidades como opção.
   - Para "Revestimento": se o cliente já informou preferência de tecido (ver "Preferência de tecido e conforto" acima), "recommendedSpecification" deve ser EXATAMENTE esse tecido (ou o item mais equivalente do catálogo acima) — nunca ofereça dois ou três tecidos alternativos como se fossem todos pra comprar; uma única peça de reforma compra UM tecido. Se o cliente não tiver preferência definida, escreva "tecido a definir com o cliente" em "recommendedSpecification" em vez de sugerir opções.
   - NÃO apresente economia em Reais (R$) nem em percentuais (%). Descreva apenas o efeito técnico esperado no custo e onde o reaproveitamento pode gerar retrabalho.
2. Prepare as 3 propostas de reforma (ESSENCIAL, RECOMENDADA, COMPLETA), marcando se cada proposta é justificável com os dados atuais. Nos arrays de materiais (materialsToKeep/materialsToRecover/materialsToReplace), cite cada componente/decisão UMA única vez (nunca repita o mesmo componente com nomes diferentes) e, pra Revestimento, cite apenas o tecido já definido em "recommendedSpecification" acima — nunca uma lista de alternativas.
3. Elabore a sugestão de parecer técnico ("Reforma potencialmente vantajosa", "Reforma viável com ressalvas", "Reforma aparentemente pouco vantajosa" ou "Dados insuficientes para concluir"), sem aplicar percentual fixo universal.`;

    parts.push({ text: promptText });

    const customReuseRules = [
      store.settings.defectAgentCustomInstructions?.trim()
        ? `METODOLOGIA DE DIAGNÓSTICO POR ÁREA:\n${store.settings.defectAgentCustomInstructions.trim()}`
        : '',
      store.settings.reuseAgentCustomInstructions?.trim()
        ? `DIRETRIZES DO AGENTE DE REAPROVEITAMENTO:\n${store.settings.reuseAgentCustomInstructions.trim()}`
        : '',
      store.settings.proposalAgentCustomInstructions?.trim()
        ? `DIRETRIZES DO AGENTE DE PROPOSTAS E PARECER:\n${store.settings.proposalAgentCustomInstructions.trim()}`
        : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const reuseSystemInstruction = customReuseRules
      ? `${ANALYST_SYSTEM_INSTRUCTION}\n\n${customReuseRules}`
      : ANALYST_SYSTEM_INSTRUCTION;

    const { response, usedModel: modelName } = await generateContentWithRetryAndFallback({
      preferredModel,
      parts,
      systemInstruction: reuseSystemInstruction,
      lockKey: `reuse:${attendance.id}`,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          reuseItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                component: { type: Type.STRING },
                condition: { type: Type.STRING },
                classification: {
                  type: Type.STRING,
                  description:
                    'Valores aceitos: "Candidato a reaproveitamento, sujeito à inspeção", "Recuperável com reparo, sujeito à inspeção", "Substituição indicada", "Decisão pendente", "Não se aplica a este modelo" (quando a configuração já identificada do móvel OU a construção física visível nas fotos comprovar que o componente não existe nesta peça — ex.: cadeira com estofado fino direto sobre base rígida, sem suspensão visível, não tem Molas/Percintas — nunca por suposição genérica de que toda peça estofada tem os 10 componentes).',
                },
                requiredRecovery: { type: Type.STRING },
                approvalCriteria: { type: Type.STRING },
                expectedCostEffect: {
                  type: Type.STRING,
                  description:
                    'Efeito qualitativo esperado no custo (PROIBIDO citar R$ ou percentuais).',
                },
                recommendedSpecification: {
                  type: Type.STRING,
                  description:
                    'Só para Espumas (densidade/produto real do catálogo informado, ou "densidade a definir na inspeção presencial") e Revestimento (o tecido já preferido pelo cliente, ou "tecido a definir com o cliente") — nunca invente um código fora do catálogo nem cite mais de uma opção. Deixe vazio para os demais componentes.',
                },
              },
              required: [
                'component',
                'condition',
                'classification',
                'requiredRecovery',
                'approvalCriteria',
                'expectedCostEffect',
              ],
            },
          },
          materialConsumptionAndReworkAnalysis: {
            type: Type.STRING,
            description:
              'Explicação detalhada de onde há possibilidade de reduzir consumo de material e onde o reaproveitamento pode gerar retrabalho futuro.',
          },
          proposals: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                tier: {
                  type: Type.STRING,
                  description: 'ESSENCIAL, RECOMENDADA ou COMPLETA',
                },
                title: { type: Type.STRING },
                justifiable: { type: Type.BOOLEAN },
                justificationNote: { type: Type.STRING },
                services: { type: Type.ARRAY, items: { type: Type.STRING } },
                materialsToKeep: { type: Type.ARRAY, items: { type: Type.STRING } },
                materialsToRecover: { type: Type.ARRAY, items: { type: Type.STRING } },
                materialsToReplace: { type: Type.ARRAY, items: { type: Type.STRING } },
                pendingItems: { type: Type.ARRAY, items: { type: Type.STRING } },
                benefitsAndLimitations: { type: Type.STRING },
              },
              required: [
                'tier',
                'title',
                'justifiable',
                'justificationNote',
                'services',
                'materialsToKeep',
                'materialsToRecover',
                'materialsToReplace',
                'pendingItems',
                'benefitsAndLimitations',
              ],
            },
          },
          opinionDraft: {
            type: Type.OBJECT,
            properties: {
              structureStateSummary: { type: Type.STRING },
              damageExtentSummary: { type: Type.STRING },
              possibleRecoverySummary: { type: Type.STRING },
              reusableMaterialsSummary: { type: Type.STRING },
              complexityLevel: {
                type: Type.STRING,
                description: 'Baixa, Média, Alta ou A confirmar na oficina',
              },
              expectedResultSummary: { type: Type.STRING },
              conclusion: {
                type: Type.STRING,
                description:
                  'Valores aceitos: "Reforma potencialmente vantajosa", "Reforma viável com ressalvas", "Reforma aparentemente pouco vantajosa", "Dados insuficientes para concluir".',
              },
              reasons: { type: Type.STRING },
              pendingFactors: { type: Type.STRING },
              whatCouldChangeConclusion: { type: Type.STRING },
              clientPlainLanguageSummary: { type: Type.STRING },
              recommendedNextStep: { type: Type.STRING },
            },
            required: [
              'structureStateSummary',
              'damageExtentSummary',
              'possibleRecoverySummary',
              'reusableMaterialsSummary',
              'complexityLevel',
              'expectedResultSummary',
              'conclusion',
              'reasons',
              'pendingFactors',
              'whatCouldChangeConclusion',
              'clientPlainLanguageSummary',
              'recommendedNextStep',
            ],
          },
        },
        required: [
          'reuseItems',
          'materialConsumptionAndReworkAnalysis',
          'proposals',
          'opinionDraft',
        ],
      },
    });

    const rawText = response.text;
    if (!rawText) {
      throw new Error('O modelo de IA retornou uma resposta vazia na avaliação de reaproveitamento.');
    }

    const parsed = JSON.parse(rawText) as {
      reuseItems: Array<{
        component: string;
        condition: string;
        classification: string;
        requiredRecovery: string;
        approvalCriteria: string;
        expectedCostEffect: string;
        recommendedSpecification?: string;
      }>;
      materialConsumptionAndReworkAnalysis: string;
      proposals: ReformProposal[];
      opinionDraft: Partial<FeasibilityOpinion>;
    };

    const validClassifications = [
      'Candidato a reaproveitamento, sujeito à inspeção',
      'Recuperável com reparo, sujeito à inspeção',
      'Substituição indicada',
      'Decisão pendente',
      'Não se aplica a este modelo',
    ];

    const reuseMap = new Map<string, ReuseEvaluationItem>();
    (parsed.reuseItems || []).forEach((item, idx) => {
      const matchedComp =
        REUSE_COMPONENTS.find(
          (c) => c.toLowerCase() === item.component.trim().toLowerCase()
        ) || REUSE_COMPONENTS[idx % REUSE_COMPONENTS.length];
      const classification = validClassifications.includes(item.classification)
        ? (item.classification as ReuseEvaluationItem['classification'])
        : 'Decisão pendente';

      reuseMap.set(matchedComp, {
        id: `ru-${Date.now()}-${idx}`,
        component: matchedComp,
        condition: item.condition || 'Sujeito à abertura do estofado na oficina.',
        classification,
        requiredRecovery: item.requiredRecovery || 'Inspeção presencial na oficina.',
        approvalCriteria: item.approvalCriteria || 'Ausência de danos estruturais ou fadiga.',
        expectedCostEffect:
          item.expectedCostEffect ||
          'A definir conforme resultado da inspeção técnica presencial.',
        recommendedSpecification: item.recommendedSpecification?.trim() || undefined,
      });
    });

    const completeReuseItems: ReuseEvaluationItem[] = REUSE_COMPONENTS.map((comp, idx) => {
      const existing = reuseMap.get(comp);
      if (existing) return existing;
      return {
        id: `ru-${Date.now()}-fallback-${idx}`,
        component: comp,
        condition:
          comp === 'Espumas'
            ? 'Espuma coberta pelo revestimento; inspeção presencial na oficina é obrigatória.'
            : 'Componente aguarda inspeção presencial na oficina.',
        classification: 'Decisão pendente',
        requiredRecovery: 'Verificar estado físico após abertura do móvel na oficina.',
        approvalCriteria: 'Integridade física, ausência de deformação, odor, umidade ou folgas.',
        expectedCostEffect: 'Impacto no custo depende de aprovação técnica na bancada.',
      };
    });

    const validConclusions = [
      'Reforma potencialmente vantajosa',
      'Reforma viável com ressalvas',
      'Reforma aparentemente pouco vantajosa',
      'Dados insuficientes para concluir',
    ];

    const draft = parsed.opinionDraft || {};
    const conclusion = validConclusions.includes(draft.conclusion || '')
      ? (draft.conclusion as FeasibilityOpinion['conclusion'])
      : 'Dados insuficientes para concluir';

    const now = new Date().toISOString();
    attendance.reuseItems = completeReuseItems;
    attendance.materialConsumptionAndReworkAnalysis =
      parsed.materialConsumptionAndReworkAnalysis || '';

    // Trava de aprovação: se a proposta atualmente selecionada já foi aprovada
    // (decisões por componente confirmadas), a nova análise nunca a sobrescreve
    // silenciosamente — o array inteiro é arquivado antes da substituição.
    const approvedProposal = attendance.proposals.find(
      (p) => p.tier === attendance.selectedProposalTier && p.approved === true
    );
    if (approvedProposal && attendance.proposals.length > 0) {
      attendance.proposalRevisions = [...(attendance.proposalRevisions || []), attendance.proposals];
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Sistema',
        stage: 'Propostas de Reforma',
        action: 'Propostas anteriores arquivadas antes de nova análise',
        details: `A proposta ${approvedProposal.tier} já estava aprovada. As propostas anteriores foram preservadas em proposalRevisions antes da nova análise de reaproveitamento.`,
      });
    }
    attendance.proposals = parsed.proposals || [];
    attendance.opinion = {
      ...attendance.opinion,
      isPreliminary: !(
        attendance.internalInspectionCompleted && attendance.budget.confirmedByResponsible
      ),
      structureStateSummary:
        draft.structureStateSummary || attendance.opinion.structureStateSummary,
      damageExtentSummary:
        draft.damageExtentSummary || attendance.opinion.damageExtentSummary,
      possibleRecoverySummary:
        draft.possibleRecoverySummary || attendance.opinion.possibleRecoverySummary,
      reusableMaterialsSummary:
        draft.reusableMaterialsSummary || attendance.opinion.reusableMaterialsSummary,
      complexityLevel:
        draft.complexityLevel === 'Baixa' ||
        draft.complexityLevel === 'Média' ||
        draft.complexityLevel === 'Alta'
          ? draft.complexityLevel
          : 'A confirmar na oficina',
      expectedResultSummary:
        draft.expectedResultSummary || attendance.opinion.expectedResultSummary,
      conclusion,
      reasons: draft.reasons || attendance.opinion.reasons,
      pendingFactors: draft.pendingFactors || attendance.opinion.pendingFactors,
      whatCouldChangeConclusion:
        draft.whatCouldChangeConclusion || attendance.opinion.whatCouldChangeConclusion,
      clientPlainLanguageSummary:
        draft.clientPlainLanguageSummary || attendance.opinion.clientPlainLanguageSummary,
      recommendedNextStep:
        draft.recommendedNextStep || attendance.opinion.recommendedNextStep,
    };

    attendance.staleness = {
      ...attendance.staleness,
      reuseNeedsReview: false,
      proposalNeedsReview: false,
      opinionNeedsReview: false,
    };
    attendance.auditHistory.unshift({
      id: `log-${Date.now()}`,
      timestamp: now,
      actor: `Agente Analista IA (${modelName})`,
      stage: 'Reaproveitamento e Propostas',
      action: 'Segunda avaliação de materiais e propostas gerada',
      details: 'Avaliação de 10 componentes, 3 propostas de reforma e parecer técnico.',
    });
    attendance.updatedAt = now;

    return { ok: true, modelName };
  } catch (error) {
    console.error('Erro na avaliação de reaproveitamento:', error);
    return {
      ok: false,
      errorMessage:
        error instanceof Error
          ? error.message
          : 'Erro ao processar avaliação de reaproveitamento com IA.',
    };
  }
}

async function startServer() {
  // Antes de qualquer rota aceitar requisições: se o disco local estiver vazio
  // (ex.: container recém-criado, sem volume persistente), recupera o último
  // estado salvo no Firestore. Sem isso, qualquer redeploy sem disco permanente
  // perderia os dados do mesmo jeito que o sistema anterior perdia na VPS.
  //
  // Uma falha aqui é fatal de propósito: o processo encerra ANTES de abrir a
  // porta, nunca chega a aceitar tráfego nem a gravar nada. A alternativa
  // (seguir em frente) deixaria o primeiro loadStore() criar o store PADRÃO
  // de demonstração e gravá-lo em produção como se fosse o estado real — o
  // Cloud Run reinicia o contêiner automaticamente após uma falha de start,
  // então isto se comporta como uma reentrega seria, não como downtime
  // permanente, desde que a causa (rede/permissão/projeto) seja corrigida.
  try {
    await restoreStoreFromFirestoreIfNeeded();
  } catch (err) {
    console.error(
      '[Firestore Sync] FATAL — inicialização abortada, nenhuma rota vai aceitar tráfego:',
      err instanceof Error ? err.message : err
    );
    process.exit(1);
  }

  const app = express();
  app.use(
    express.json({
      limit: '50mb',
      // Guarda os bytes crus do corpo para a verificação de assinatura HMAC do
      // webhook do WhatsApp (YCloud-Signature) — não altera o comportamento
      // de nenhuma outra rota, que continua recebendo req.body já parseado.
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );

  // Real-time Corporate Multi-Device Hub (Computador + Tablet + Celular)
  const activeDevices = new Map<string, CorporateDeviceSession>();
  const sseClients = new Set<{
    clientId: string;
    deviceId?: string;
    res: express.Response;
  }>();

  function getActiveDevicesList(): CorporateDeviceSession[] {
    const cutoff = Date.now() - 65000;
    for (const [id, dev] of activeDevices.entries()) {
      if (new Date(dev.lastSeenAt).getTime() < cutoff) {
        activeDevices.delete(id);
      }
    }
    return Array.from(activeDevices.values()).sort((a, b) =>
      a.formFactor.localeCompare(b.formFactor)
    );
  }

  function broadcastRealtimeEvent(event: RealtimeSyncEvent) {
    const payload = `data: ${JSON.stringify(event)}\n\n`;
    for (const client of sseClients) {
      try {
        client.res.write(payload);
      } catch {
        sseClients.delete(client);
      }
    }
  }

  // SSE stream for real-time connection between Computador, Tablet, and Celular
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const deviceId = typeof req.query.deviceId === 'string' ? req.query.deviceId : undefined;
    const formFactor =
      req.query.formFactor === 'Celular' ||
      req.query.formFactor === 'Tablet' ||
      req.query.formFactor === 'Computador'
        ? (req.query.formFactor as DeviceFormFactor)
        : 'Computador';
    const stationName =
      typeof req.query.stationName === 'string' && req.query.stationName.trim()
        ? req.query.stationName.trim()
        : formFactor === 'Celular'
        ? 'Vistoria Móvel (Celular)'
        : formFactor === 'Tablet'
        ? 'Bancada Oficina (Tablet)'
        : 'Central Escritório (Computador)';

    if (deviceId) {
      activeDevices.set(deviceId, {
        deviceId,
        formFactor,
        stationName,
        lastSeenAt: new Date().toISOString(),
        isStandalonePwa: req.query.standalone === 'true',
      });
    }

    const clientEntry = {
      clientId: `sse-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      deviceId,
      res,
    };
    sseClients.add(clientEntry);

    const initEvent: RealtimeSyncEvent = {
      type: 'connected',
      timestamp: new Date().toISOString(),
      devices: getActiveDevicesList(),
    };
    res.write(`data: ${JSON.stringify(initEvent)}\n\n`);

    broadcastRealtimeEvent({
      type: 'devices:presence',
      timestamp: new Date().toISOString(),
      devices: getActiveDevicesList(),
    });

    const keepAliveTimer = setInterval(() => {
      try {
        res.write(': keep-alive\n\n');
      } catch {
        clearInterval(keepAliveTimer);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepAliveTimer);
      sseClients.delete(clientEntry);
      if (deviceId) {
        // Keep device entry briefly in case of quick page reload, or remove if no other SSE client shares deviceId
        const stillConnected = Array.from(sseClients).some((c) => c.deviceId === deviceId);
        if (!stillConnected) {
          activeDevices.delete(deviceId);
          broadcastRealtimeEvent({
            type: 'devices:presence',
            timestamp: new Date().toISOString(),
            devices: getActiveDevicesList(),
          });
        }
      }
    });
  });

  // Device heartbeat & station metadata update
  app.post('/api/devices/heartbeat', (req, res) => {
    const {
      deviceId,
      formFactor,
      stationName,
      activeAttendanceId,
      activeAttendanceNumber,
      activeStep,
      isStandalonePwa,
    } = req.body as Partial<CorporateDeviceSession>;

    if (deviceId) {
      const validFactor: DeviceFormFactor =
        formFactor === 'Celular' || formFactor === 'Tablet' || formFactor === 'Computador'
          ? formFactor
          : 'Computador';
      activeDevices.set(deviceId, {
        deviceId,
        formFactor: validFactor,
        stationName:
          stationName?.trim() ||
          (validFactor === 'Celular'
            ? 'Vistoria Móvel (Celular)'
            : validFactor === 'Tablet'
            ? 'Bancada Oficina (Tablet)'
            : 'Central Escritório (Computador)'),
        activeAttendanceId: activeAttendanceId || null,
        activeAttendanceNumber: activeAttendanceNumber || null,
        activeStep: activeStep || 1,
        lastSeenAt: new Date().toISOString(),
        isStandalonePwa: Boolean(isStandalonePwa),
      });
    }

    const devices = getActiveDevicesList();
    broadcastRealtimeEvent({
      type: 'devices:presence',
      timestamp: new Date().toISOString(),
      devices,
    });
    res.json({ ok: true, devices });
  });

  // Handoff / Focus Attendance across all connected devices (Computador, Tablet, Celular)
  app.post('/api/devices/focus-attendance', (req, res) => {
    const {
      attendanceId,
      step,
      sourceDeviceId,
      sourceStationName,
      sourceFormFactor,
    } = req.body as {
      attendanceId: string;
      step?: number;
      sourceDeviceId?: string;
      sourceStationName?: string;
      sourceFormFactor?: DeviceFormFactor;
    };

    const store = loadStore();
    const attendance = store.attendances.find((a) => a.id === attendanceId);
    if (!attendance) {
      res.status(404).json({ error: 'Atendimento não encontrado para transmissão.' });
      return;
    }

    broadcastRealtimeEvent({
      type: 'attendance:focus',
      timestamp: new Date().toISOString(),
      sourceDeviceId,
      sourceStationName,
      sourceFormFactor,
      attendanceId: attendance.id,
      attendance,
      step: step || attendance.currentStep || 1,
    });

    res.json({ ok: true });
  });

  // Explicit PWA Manifest & Service Worker routes so Android/Tablet/Desktop always install natively as an App (not a shortcut)
  app.get(['/manifest.json', '/manifest.webmanifest'], (_req, res) => {
    const manifestPath = path.join(__dirname, 'public', 'manifest.json');
    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(manifestPath);
  });

  app.get('/sw.js', (_req, res) => {
    const swPath = path.join(__dirname, 'public', 'sw.js');
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(swPath);
  });

  // Status endpoint (checks if ANTHROPIC_API_KEY is present without exposing it)
  app.get('/api/status', (req, res) => {
    const hasAnthropicKey = Boolean(
      process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_API_KEY.trim().length > 5
    );
    // Endereço público real usado para instalar o app em celular/tablet (QR code e link
    // compartilhado). Nunca um domínio fixo de outro serviço: usa APP_URL se configurado,
    // senão deriva do próprio host da requisição (correto automaticamente em qualquer
    // domínio que sirva o app, inclusive atrás do proxy do Cloud Run).
    const forwardedProto = req.get('x-forwarded-proto');
    const protocol = forwardedProto ? forwardedProto.split(',')[0].trim() : req.protocol;
    const host = req.get('host');
    const requestOrigin = host ? `${protocol}://${host}` : undefined;
    const activeAppUrl = process.env.APP_URL || requestOrigin;
    res.json({
      ok: true,
      geminiConfigured: hasAnthropicKey,
      aiConfigured: hasAnthropicKey,
      storageConfigured: true,
      configuredModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5',
      appUrl: activeAppUrl,
      devices: getActiveDevicesList(),
    });
  });

  // Get full store data
  app.get('/api/store', (_req, res) => {
    const store = loadStore();
    res.json({
      ...store,
      devices: getActiveDevicesList(),
    });
  });

  // Cadastro geral de clientes — reutilizado na mesa da Carla (busca ao abrir um
  // atendimento novo, para não recadastrar a mesma pessoa) e na área Clientes.
  app.get('/api/clients', (req, res) => {
    const store = loadStore();
    const q = ((req.query.q as string) || '').trim().toLowerCase();
    const qDigits = normalizePhoneDigits(q);
    const clients = store.clients || [];
    const matches = q
      ? clients.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            (qDigits && normalizePhoneDigits(c.phone).includes(qDigits)) ||
            (c.address.city || '').toLowerCase().includes(q)
        )
      : clients;
    res.json({ ok: true, clients: matches.slice(0, 50) });
  });

  app.get('/api/clients/:id', (req, res) => {
    const store = loadStore();
    const client = (store.clients || []).find((c) => c.id === req.params.id);
    if (!client) {
      res.status(404).json({ error: 'Cliente não encontrado.' });
      return;
    }
    res.json({ ok: true, client });
  });

  app.post('/api/clients', (req, res) => {
    try {
      const store = loadStore();
      if (!store.clients) store.clients = [];
      const { name, phone, email, address, notes } = req.body as {
        name: string;
        phone?: string;
        email?: string;
        address?: ClientAddress;
        notes?: string;
      };
      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Informe o nome do cliente.' });
        return;
      }
      // Evita duplicar: se já existe alguém com esse telefone (ou, sem telefone, esse
      // nome exato), reaproveita o cadastro existente e só completa o que estiver vazio,
      // em vez de criar um registro novo para a mesma pessoa.
      const existing = findClientByPhoneOrName(store.clients, phone, name);
      const now = new Date().toISOString();
      if (existing) {
        existing.name = name.trim() || existing.name;
        if (phone && !existing.phone) existing.phone = phone;
        if (email && !existing.email) existing.email = email;
        if (address) {
          existing.address = { ...existing.address, ...Object.fromEntries(Object.entries(address).filter(([, v]) => v)) };
        }
        if (notes && !existing.notes) existing.notes = notes;
        existing.updatedAt = now;
        saveStore(store);
        res.json({ ok: true, client: existing, reused: true });
        return;
      }
      const newClient: ClientRecord = {
        id: `cli-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: name.trim(),
        phone: phone || '',
        email: email || undefined,
        address: address || {},
        notes: notes || undefined,
        createdAt: now,
        updatedAt: now,
      };
      store.clients.push(newClient);
      saveStore(store);
      res.json({ ok: true, client: newClient, reused: false });
    } catch (err) {
      console.error('Erro ao cadastrar cliente:', err);
      res.status(500).json({ error: 'Erro ao cadastrar cliente.' });
    }
  });

  app.put('/api/clients/:id', (req, res) => {
    try {
      const store = loadStore();
      const client = (store.clients || []).find((c) => c.id === req.params.id);
      if (!client) {
        res.status(404).json({ error: 'Cliente não encontrado.' });
        return;
      }
      const { name, phone, email, address, notes } = req.body as Partial<ClientRecord>;
      if (name !== undefined) client.name = name;
      if (phone !== undefined) client.phone = phone;
      if (email !== undefined) client.email = email;
      if (address !== undefined) client.address = { ...client.address, ...address };
      if (notes !== undefined) client.notes = notes;
      client.updatedAt = new Date().toISOString();
      saveStore(store);
      res.json({ ok: true, client });
    } catch (err) {
      console.error('Erro ao atualizar cliente:', err);
      res.status(500).json({ error: 'Erro ao atualizar cliente.' });
    }
  });

  // Apaga de vez um cadastro de cliente (ex.: cadastro de teste). Não mexe em
  // nenhum pedido existente — se algum pedido ainda referenciar este
  // clientId, o nome gravado no próprio pedido continua intacto (o vínculo
  // só deixa de resolver para um cadastro central).
  app.delete('/api/clients/:id', (req, res) => {
    try {
      const store = loadStore();
      const idx = (store.clients || []).findIndex((c) => c.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Cliente não encontrado.' });
        return;
      }
      store.clients!.splice(idx, 1);
      saveStore(store);
      res.json({ ok: true });
    } catch (err) {
      console.error('Erro ao apagar cliente:', err);
      res.status(500).json({ error: 'Erro ao apagar cliente.' });
    }
  });

  // Update workshop settings
  app.put('/api/settings', (req, res) => {
    const store = loadStore();
    const body = req.body as Partial<WorkshopSettings>;
    store.settings = {
      ...store.settings,
      ...body,
    };
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'settings:updated',
      timestamp: new Date().toISOString(),
      settings: store.settings,
    });
    res.json({ ok: true, settings: store.settings });
  });

  // Retoma o atendimento automático da Carla pra UM atendimento específico que foi
  // pausado automaticamente (reclamação detectada, mesmo que falso positivo) —
  // sem esta rota, uma conversa pausada ficava assim pra sempre, sem nenhuma tela
  // pra desfazer isso, forçando o responsável a continuar atendendo esse cliente
  // manualmente fora do sistema.
  app.post('/api/settings/carla-auto-reply/resume/:attendanceId', (req, res) => {
    const store = loadStore();
    const { attendanceId } = req.params;
    const autoReply = store.settings.carlaAutoReply;
    if (!autoReply?.pausedConversationIds?.includes(attendanceId)) {
      res.status(400).json({ error: 'Este atendimento não está na lista de conversas pausadas.' });
      return;
    }
    autoReply.pausedConversationIds = autoReply.pausedConversationIds.filter((id) => id !== attendanceId);
    autoReply.updatedAt = new Date().toISOString();
    autoReply.updatedBy = (req.body as { resumedBy?: string })?.resumedBy || (req.headers['x-station-name'] as string);
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'settings:updated',
      timestamp: new Date().toISOString(),
      settings: store.settings,
    });
    res.json({ ok: true, settings: store.settings });
  });

  // Voz individual por agente — lida/salva separado de /api/settings para que
  // qualquer mesa possa ler sua própria voz sem precisar buscar as configurações
  // inteiras da oficina.
  app.get('/api/agent-voice-settings', (_req, res) => {
    const store = loadStore();
    res.json({ ok: true, agentVoiceSettings: store.settings.agentVoiceSettings || {} });
  });

  app.put('/api/agent-voice-settings/:deskId', (req, res) => {
    const store = loadStore();
    const deskId = req.params.deskId as DepartmentId;
    const { voiceURI, voiceName, lang, gender, rate, pitch } = req.body as {
      voiceURI: string;
      voiceName: string;
      lang: string;
      gender?: 'feminina' | 'masculina';
      rate?: number;
      pitch?: number;
    };
    if (!voiceURI || !voiceName) {
      res.status(400).json({ error: 'voiceURI e voiceName são obrigatórios.' });
      return;
    }
    if (!store.settings.agentVoiceSettings) store.settings.agentVoiceSettings = {};
    const config: AgentVoiceConfig = {
      voiceURI,
      voiceName,
      lang: lang || 'pt-BR',
      gender,
      rate: typeof rate === 'number' && rate > 0 ? rate : undefined,
      pitch: typeof pitch === 'number' && pitch >= 0 ? pitch : undefined,
      updatedAt: new Date().toISOString(),
    };
    store.settings.agentVoiceSettings[deskId] = config;
    saveStore(store);
    res.json({ ok: true, config });
  });

  // Identidade Visual dos Agentes — retrato por mesa/agente, arquivo fixo e durável
  // (sobrescrito a cada novo envio), servido pela rota já existente /api/photos/:fileName.
  app.post('/api/agent-portraits/:deskId', (req, res) => {
    try {
      const { deskId } = req.params;
      if (!VALID_DESK_IDS.includes(deskId as DepartmentId)) {
        res.status(400).json({ error: 'Identificador de agente desconhecido.' });
        return;
      }
      const { dataUrl, mimeType } = req.body as { dataUrl: string; mimeType?: string };
      if (!dataUrl) {
        res.status(400).json({ error: 'Imagem não enviada.' });
        return;
      }
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Formato de imagem inválido (esperado base64 dataURL).' });
        return;
      }
      // O prefixo da própria data URL (match[1]) descreve os bytes reais que seguem;
      // um "mimeType" enviado à parte é só uma alegação do cliente e pode estar errado
      // (ex.: miniatura sempre marcada como jpeg mesmo quando a imagem original é PNG).
      // Por isso o prefixo tem prioridade — nunca declarar um tipo que não bate com o conteúdo.
      const detectedMime = match[1] || mimeType || 'image/jpeg';
      const base64Data = match[2];
      const fileName = `agent-portrait-${deskId}.jpg`;
      savePhotoFile(fileName, Buffer.from(base64Data, 'base64'), detectedMime);

      const store = loadStore();
      const now = new Date().toISOString();
      store.settings.agentPortraitUpdatedAt = {
        ...(store.settings.agentPortraitUpdatedAt || {}),
        [deskId]: now,
      };
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'settings:updated',
        timestamp: now,
        settings: store.settings,
      });
      res.json({
        ok: true,
        imageUrl: `/api/photos/${fileName}`,
        settings: store.settings,
      });
    } catch (error) {
      console.error('Erro ao salvar retrato do agente:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Falha ao gravar o retrato no armazenamento do servidor.',
      });
    }
  });

  // Imagem de Capa do Escritório — mesmo padrão de arquivo fixo e durável
  app.post('/api/office-cover', (req, res) => {
    try {
      const { dataUrl, mimeType } = req.body as { dataUrl: string; mimeType?: string };
      if (!dataUrl) {
        res.status(400).json({ error: 'Imagem não enviada.' });
        return;
      }
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Formato de imagem inválido (esperado base64 dataURL).' });
        return;
      }
      // O prefixo da própria data URL (match[1]) descreve os bytes reais que seguem;
      // um "mimeType" enviado à parte é só uma alegação do cliente e pode estar errado
      // (ex.: miniatura sempre marcada como jpeg mesmo quando a imagem original é PNG).
      // Por isso o prefixo tem prioridade — nunca declarar um tipo que não bate com o conteúdo.
      const detectedMime = match[1] || mimeType || 'image/jpeg';
      const base64Data = match[2];
      const fileName = 'office-cover-image.jpg';
      savePhotoFile(fileName, Buffer.from(base64Data, 'base64'), detectedMime);

      const store = loadStore();
      const now = new Date().toISOString();
      store.settings.officeCoverImageUpdatedAt = now;
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'settings:updated',
        timestamp: now,
        settings: store.settings,
      });
      res.json({
        ok: true,
        imageUrl: `/api/photos/${fileName}`,
        settings: store.settings,
      });
    } catch (error) {
      console.error('Erro ao salvar imagem de capa do escritório:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Falha ao gravar a imagem de capa no armazenamento do servidor.',
      });
    }
  });

  // Monta um AttendanceRecord completo e válido a partir de campos parciais,
  // preenchendo todo campo obrigatório que não veio informado com o mesmo
  // padrão "rascunho" usado desde sempre por POST /api/attendances — extraído
  // pra função porque outras rotas (ex.: Henrique encaminhando uma ordem de
  // produção para o Lucas) também precisam criar um atendimento de verdade,
  // sem duplicar essa lista de defaults.
  function buildNewAttendanceRecord(store: PersistentStore, incoming: Partial<AttendanceRecord>): AttendanceRecord {
    const now = new Date();
    const count = nextAttendanceSequence(store);
    const formattedSeq = String(count).padStart(4, '0');
    const attendanceNumber =
      incoming.orderType === 'Fabricação'
        ? `FAB-2026-${formattedSeq}`
        : `CI-2026-${formattedSeq}`;

    const newRecord: AttendanceRecord = {
      ...(incoming as AttendanceRecord),
        id: incoming.id || `att-${Date.now()}`,
        attendanceNumber: incoming.attendanceNumber || attendanceNumber,
        status: incoming.status || 'Rascunho',
        currentStep: incoming.currentStep || 1,
        clientName: incoming.clientName || 'Cliente não informado',
        clientPhone: incoming.clientPhone || '',
        furnitureType: incoming.furnitureType || 'Sofá',
        piecesCount: incoming.piecesCount || '1 unidade',
        approxMeasurements: incoming.approxMeasurements || 'A validar na oficina',
        reportedDefects: incoming.reportedDefects || '',
        desiredService: incoming.desiredService || '',
        previousReforms: incoming.previousReforms || '',
        fabricAndComfortPreference: incoming.fabricAndComfortPreference || 'não informado',
        notes: incoming.notes || '',
        photos: incoming.photos || [],
        leftRightReference: incoming.leftRightReference || 'Olhando o móvel de frente',
        defectFindings: incoming.defectFindings || [],
        analysisLimitations: incoming.analysisLimitations || [],
        requestedAdditionalPhotos: incoming.requestedAdditionalPhotos || [],
        aiPreliminarySummary: incoming.aiPreliminarySummary || '',
        reviewCompleted: false,
        reviewerName: incoming.reviewerName || '',
        reviewerGeneralNotes: '',
        internalInspectionCompleted: false,
        reuseItems: incoming.reuseItems || [],
        foamInspection: incoming.foamInspection || {
          inspectedByWorkshop: false,
          permanentDeformation: 'Não avaliado',
          compressionReturn: 'Não avaliado',
          crumbling: 'Não avaliado',
          odor: 'Não avaliado',
          moisture: 'Não avaliado',
          workshopNotes: '',
        },
        materialConsumptionAndReworkAnalysis: '',
        proposals: incoming.proposals || [],
        selectedProposalTier: incoming.selectedProposalTier || 'RECOMENDADA',
        budget: incoming.budget || {
          items: [],
          cuttingPlanConfirmed: false,
          sellingPriceCents: null,
          paymentConditions: 'não informado',
          confirmedByResponsible: false,
        },
        opinion: incoming.opinion || {
          isPreliminary: true,
          structureStateSummary: 'não informado',
          damageExtentSummary: 'não informado',
          possibleRecoverySummary: 'não informado',
          reusableMaterialsSummary: 'não informado',
          complexityLevel: 'A confirmar na oficina',
          expectedResultSummary: 'não informado',
          conclusion: 'Dados insuficientes para concluir',
          reasons: 'Avaliação ainda não iniciada.',
          pendingFactors: 'Envio de fotos, análise de defeitos, inspeção interna e orçamento.',
          whatCouldChangeConclusion: 'Inspeção presencial na oficina e definição de custos.',
          clientPlainLanguageSummary: 'Avaliação em andamento.',
          recommendedNextStep: 'Concluir o cadastro e anexar fotos do móvel.',
        },
        hiddenDamages: incoming.hiddenDamages || [],
        auditHistory: incoming.auditHistory || [
          {
            id: `log-${Date.now()}`,
            timestamp: now.toISOString(),
            actor: incoming.reviewerName || 'Sistema',
            stage: 'Cadastro',
            action: 'Atendimento criado',
            details: 'Cadastro inicial do atendimento.',
          },
        ],
        staleness: incoming.staleness || {
          defectsAnalysisNeedsReview: false,
          responsibleReviewNeedsUpdate: false,
          reuseNeedsReview: false,
          proposalNeedsReview: false,
          opinionNeedsReview: false,
        },
      orderType: incoming.orderType || 'Reforma',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    return newRecord;
  }

  // Create new attendance with automatic number
  app.post('/api/attendances', async (req, res) => {
    try {
      const store = loadStore();
      const incoming = req.body as AttendanceRecord;

      // Prevent duplicates by checking if ID already exists
      if (incoming.id && store.attendances.find(a => a.id === incoming.id)) {
        res.json({ ok: true, attendance: store.attendances.find(a => a.id === incoming.id) });
        return;
      }

      const newRecord = buildNewAttendanceRecord(store, incoming);
      // Update store (saveStore já sincroniza o estado inteiro com o Firestore)
      store.attendances.push(newRecord);
      saveStore(store);
      res.json({ ok: true, attendance: newRecord });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });









  // Update attendance
  app.put('/api/attendances/:id', async (req, res) => {
    const store = loadStore();
    const { id } = req.params;
    const idx = store.attendances.findIndex((a) => a.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Atendimento não encontrado no armazenamento persistente.' });
      return;
    }
    const now = new Date().toISOString();
    const before = store.attendances[idx];
    const updated: AttendanceRecord = {
      ...before,
      ...req.body,
      id,
      updatedAt: now,
    };

    // Avança o status do agendamento da visita técnica sozinho, acompanhando marcos
    // que já existem no restante do fluxo — nunca retrocede, nunca sobrescreve um
    // status mais avançado (ex.: não força "ficha enviada" se já está "orçamento
    // enviado"). Não existe rota dedicada pra essas transições porque a tela só salva
    // o rascunho inteiro (PUT genérico); detectar a mudança aqui evita duplicar essa
    // lógica em cada lugar que pode marcar reviewCompleted/proposals/budget.
    if (updated.visitScheduling) {
      const vs = updated.visitScheduling;
      const statusOrder: VisitSchedulingStatus[] = [
        'aguardando_agendamento',
        'visita_agendada',
        'visita_em_andamento',
        'ficha_enviada',
        'orcamento_em_elaboracao',
        'orcamento_enviado',
      ];
      const bump = (next: VisitSchedulingStatus, note: string) => {
        if (statusOrder.indexOf(next) > statusOrder.indexOf(vs.status)) {
          vs.status = next;
          vs.history = [...(vs.history || []), { status: next, at: now, note }];
        }
      };
      // Reforma: ficha concluída pelo Pedro, proposta elaborada, orçamento homologado.
      if (!before.reviewCompleted && updated.reviewCompleted) {
        bump('ficha_enviada', 'Ficha técnica concluída pelo responsável pela visita.');
      }
      if (!before.budget?.confirmedByResponsible && updated.budget?.confirmedByResponsible) {
        bump('orcamento_enviado', 'Orçamento homologado e enviado ao cliente.');
      } else if ((before.proposals || []).length === 0 && (updated.proposals || []).length > 0) {
        bump('orcamento_em_elaboracao', 'Primeira proposta de reforma elaborada.');
      }

      // Fabricação nova: mesmos marcos, só que nos campos próprios do Lucas
      // (technicalDraftStatus/planStatus/financialData) em vez de reviewCompleted/
      // proposals/budget, que são exclusivos de reforma.
      if (
        before.manufacturingData?.technicalDraftStatus !== 'aprovado_responsavel' &&
        updated.manufacturingData?.technicalDraftStatus === 'aprovado_responsavel'
      ) {
        bump('ficha_enviada', 'Projeto técnico aprovado pelo responsável pela visita.');
      }
      if (!before.financialData?.confirmedByResponsible && updated.financialData?.confirmedByResponsible) {
        bump('orcamento_enviado', 'Orçamento homologado e enviado ao cliente.');
      } else if (
        before.manufacturingData?.planStatus !== 'Liberado pelo responsável' &&
        updated.manufacturingData?.planStatus === 'Liberado pelo responsável'
      ) {
        bump('orcamento_em_elaboracao', 'Plano técnico liberado — formação de custo em andamento.');
      }
    }

    // Visita acabou de ser confirmada (ainda não estava "visita_agendada" antes desta
    // atualização) e há um telefone do responsável: avisa ele por WhatsApp sozinho, sem
    // depender de alguém copiar endereço/data/hora manualmente. Falha de envio (ex.:
    // integração não configurada) não deve travar o salvamento do agendamento — só fica
    // registrada em notificationError pra tela mostrar.
    if (
      before.visitScheduling?.status !== 'visita_agendada' &&
      updated.visitScheduling?.status === 'visita_agendada' &&
      updated.visitScheduling.responsiblePhone
    ) {
      const vs = updated.visitScheduling;
      const addressParts = [updated.fullAddress, updated.neighborhood, updated.city].filter(Boolean);
      const addressLine = addressParts.length > 0 ? addressParts.join(', ') : 'Endereço a confirmar com o cliente';
      const message = [
        `Visita técnica agendada — ${updated.clientName}`,
        `Data: ${vs.scheduledDate || 'a confirmar'} às ${vs.scheduledTime || 'a confirmar'}`,
        `Endereço: ${addressLine}`,
        `Peça: ${updated.furnitureType} — ${updated.desiredService}`,
        `Telefone do cliente: ${updated.clientPhone}`,
      ].join('\n');
      const phoneDigits = buildWhatsAppClickDigits(vs.responsiblePhone);
      if (phoneDigits) {
        const result = await sendWhatsAppMessage(phoneDigits, message);
        if (result.ok) {
          vs.notificationSentAt = now;
          vs.notificationError = undefined;
        } else {
          vs.notificationError = result.errorMessage || 'Falha ao enviar o aviso de WhatsApp.';
        }
      } else {
        vs.notificationError = 'Telefone do responsável inválido — não foi possível enviar o aviso.';
      }
    }

    store.attendances[idx] = updated;
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'attendance:updated',
      timestamp: now,
      sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
      sourceStationName: (req.headers['x-station-name'] as string) || undefined,
      attendance: updated,
    });
    res.json({ ok: true, attendance: updated });
  });

  // Delete all attendances
  app.delete('/api/attendances', (req, res) => {
    const store = loadStore();
    store.attendances = [];
    store.nextSequence = 1;
    saveStore(store);

    try {
      if (fs.existsSync(PHOTOS_DIR)) {
        for (const file of fs.readdirSync(PHOTOS_DIR)) {
          // NUNCA apagar fotografias da biblioteca da Júlia Marketing ao limpar atendimentos
          if (!file.startsWith('julia_')) {
            fs.unlinkSync(path.join(PHOTOS_DIR, file));
          }
        }
      }
    } catch (err) {
      console.error('Aviso ao limpar fotos:', err);
    }

    broadcastRealtimeEvent({
      type: 'attendance:cleared',
      timestamp: new Date().toISOString(),
      sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
      sourceStationName: (req.headers['x-station-name'] as string) || undefined,
    });
    res.json({ ok: true });
  });

  // Delete attendance
  app.delete('/api/attendances/:id', (req, res) => {
    const store = loadStore();
    const { id } = req.params;
    store.attendances = store.attendances.filter((a) => a.id !== id);
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'attendance:deleted',
      timestamp: new Date().toISOString(),
      sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
      attendanceId: id,
    });
    res.json({ ok: true });
  });

  // Limpa o histórico de transferências entre mesas (handoffHistory) de UM pedido —
  // ação explícita e irreversível, confirmada em duas etapas no front-end. Diferente
  // do histórico geral de ações (auditHistory), que nunca é apagado por aqui: registra
  // uma linha nele contando que a limpeza aconteceu, pra não sumir todo rastro do pedido.
  app.delete('/api/attendances/:id/handoff-history', (req, res) => {
    try {
      const { id } = req.params;
      const { actorName } = req.body as { actorName?: string };
      const store = loadStore();
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const previousCount = (attendance.handoffHistory || []).length;
      attendance.handoffHistory = [];
      const now = new Date().toISOString();
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: actorName || 'Não identificado',
        stage: 'Histórico de transferências',
        action: 'Histórico de transferências e auditoria do pedido apagado',
        details: `${previousCount} registro(s) de transferência removido(s).`,
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, order: attendance, removedCount: previousCount });
    } catch (err) {
      console.error('Erro ao limpar histórico de transferências:', err);
      res.status(500).json({ error: 'Erro ao limpar o histórico de transferências.' });
    }
  });

  // Private Photo Upload Endpoint
  app.post('/api/photos/upload', (req, res) => {
    try {
      const { attendanceId, photoId, dataUrl, mimeType } = req.body as {
        attendanceId: string;
        photoId: string;
        dataUrl: string;
        mimeType?: string;
      };
      if (!attendanceId || !photoId || !dataUrl) {
        res.status(400).json({ error: 'Dados incompletos para salvamento da foto.' });
        return;
      }
      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Formato de imagem inválido (esperado base64 dataURL).' });
        return;
      }
      // O prefixo da própria data URL (match[1]) descreve os bytes reais que seguem;
      // um "mimeType" enviado à parte é só uma alegação do cliente e pode estar errado
      // (ex.: miniatura sempre marcada como jpeg mesmo quando a imagem original é PNG).
      // Por isso o prefixo tem prioridade — nunca declarar um tipo que não bate com o conteúdo.
      const detectedMime = match[1] || mimeType || 'image/jpeg';
      const base64Data = match[2];
      const ext = detectedMime.includes('png')
        ? '.png'
        : detectedMime.includes('webp')
        ? '.webp'
        : '.jpg';
      const safeFileName = `${attendanceId.replace(/[^a-zA-Z0-9_-]/g, '')}_${photoId.replace(
        /[^a-zA-Z0-9_-]/g,
        ''
      )}${ext}`;
      savePhotoFile(safeFileName, Buffer.from(base64Data, 'base64'), detectedMime);

      res.json({
        ok: true,
        imageUrl: `/api/photos/${safeFileName}`,
        mimeType: detectedMime,
      });
    } catch (error) {
      console.error('Erro ao salvar foto no armazenamento privado:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Falha ao gravar foto no armazenamento do servidor.',
      });
    }
  });

  // Serve Private Photo
  app.get('/api/photos/:fileName', async (req, res) => {
    const safeFileName = req.params.fileName.replace(/[^a-zA-Z0-9._-]/g, '');
    const filePath = path.join(PHOTOS_DIR, safeFileName);
    // Se o arquivo não está mais no disco local (ex.: redeploy sem disco permanente),
    // tenta recuperar do Firebase Storage antes de desistir.
    const available = fs.existsSync(filePath) || (await ensurePhotoFileAvailable(safeFileName));
    if (!available) {
      res.status(404).json({ error: 'Foto não encontrada.' });
      return;
    }
    const ext = path.extname(safeFileName).toLowerCase();
    const mimeType =
      ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Cache-Control', 'private, max-age=3600');
    fs.createReadStream(filePath).pipe(res);
  });

  // Materials Catalog CRUD
  app.post('/api/materials', (req, res) => {
    const store = loadStore();
    const now = new Date().toISOString();
    const item: MaterialCatalogItem = {
      ...req.body,
      id: req.body.id || `mat-${Date.now()}`,
      ownerId: req.body.ownerId || 'system',
      code: req.body.code || `MAT-${Date.now().toString().slice(-4)}`,
      name: req.body.name || 'Item sem nome',
      category: req.body.category || 'Material',
      unit: req.body.unit || req.body.consumptionUnit || 'un',
      unitCostCents: Number(req.body.unitCostCents) || 0,
      supplier: req.body.supplier || 'não informado',
      isActive: req.body.isActive !== false,
      createdAt: req.body.createdAt || now,
      updatedAt: now,
    };
    store.materials.unshift(item);
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'materials:updated',
      timestamp: now,
      materials: store.materials,
    });
    res.json({ ok: true, material: item });
  });

  app.put('/api/materials/:id', (req, res) => {
    const store = loadStore();
    const { id } = req.params;
    const idx = store.materials.findIndex((m) => m.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Material ou serviço não encontrado.' });
      return;
    }
    const now = new Date().toISOString();
    store.materials[idx] = {
      ...store.materials[idx],
      ...req.body,
      id,
      updatedAt: now,
    };
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'materials:updated',
      timestamp: now,
      materials: store.materials,
    });
    res.json({ ok: true, material: store.materials[idx] });
  });

  app.delete('/api/materials/:id', (req, res) => {
    const store = loadStore();
    store.materials = store.materials.filter((m) => m.id !== req.params.id);
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'materials:updated',
      timestamp: new Date().toISOString(),
      materials: store.materials,
    });
    res.json({ ok: true });
  });

  // Mescla itens duplicados do catálogo de matéria-prima — achado real relatado pelo
  // usuário (ex.: "Queima Linho" cadastrado 2x, "Zipper N 05" 3x): cada duplicata
  // gerava uma ambiguidade falsa (pendente_selecao) toda vez que alguém precisava
  // desse material, mesmo sendo o mesmo item de verdade. Nunca escolhe sozinho qual
  // manter — o usuário decide e confirma pela tela; aqui só soma o estoque físico dos
  // duplicados no item mantido e remapeia toda referência (listas de materiais,
  // fichas técnicas, orçamentos, manuais prontos, comprovantes de compra) do(s) id(s)
  // removido(s) pro id mantido, em qualquer lugar do store — nunca perde o vínculo
  // de um orçamento já em andamento.
  const CATALOG_REF_SINGLE_KEYS = new Set(['materialCatalogItemId', 'materialId', 'catalogItemId']);
  const CATALOG_REF_ARRAY_KEYS = new Set(['candidateCatalogItemIds', 'candidateMaterialIds']);
  function remapCatalogItemIdDeep(node: unknown, removeId: string, keepId: string): void {
    if (Array.isArray(node)) {
      for (const item of node) remapCatalogItemIdDeep(item, removeId, keepId);
      return;
    }
    if (node && typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      for (const key of Object.keys(obj)) {
        const value = obj[key];
        if (CATALOG_REF_SINGLE_KEYS.has(key) && value === removeId) {
          obj[key] = keepId;
        } else if (CATALOG_REF_ARRAY_KEYS.has(key) && Array.isArray(value)) {
          const replaced = (value as unknown[]).map((v) => (v === removeId ? keepId : v));
          obj[key] = Array.from(new Set(replaced));
        } else if (value && typeof value === 'object') {
          remapCatalogItemIdDeep(value, removeId, keepId);
        }
      }
    }
  }

  app.post('/api/materials/merge-duplicates', (req, res) => {
    try {
      const store = loadStore();
      const { keepId, removeIds } = req.body as { keepId?: string; removeIds?: string[] };
      if (!keepId || !Array.isArray(removeIds) || removeIds.length === 0) {
        res.status(400).json({ error: 'Informe o item a manter (keepId) e ao menos um item a remover (removeIds).' });
        return;
      }
      if (removeIds.includes(keepId)) {
        res.status(400).json({ error: 'O item a manter não pode também estar na lista de itens a remover.' });
        return;
      }
      const keepItem = store.materials.find((m) => m.id === keepId);
      if (!keepItem) {
        res.status(404).json({ error: 'Item a manter não encontrado no catálogo.' });
        return;
      }
      const toRemove = store.materials.filter((m) => removeIds.includes(m.id));
      if (toRemove.length !== removeIds.length) {
        res.status(404).json({ error: 'Um ou mais itens a remover não foram encontrados no catálogo.' });
        return;
      }

      keepItem.physicalStock = (keepItem.physicalStock || 0) + toRemove.reduce((s, m) => s + (m.physicalStock || 0), 0);
      keepItem.reservedStock = (keepItem.reservedStock || 0) + toRemove.reduce((s, m) => s + (m.reservedStock || 0), 0);
      keepItem.updatedAt = new Date().toISOString();

      for (const removeId of removeIds) {
        remapCatalogItemIdDeep(store.attendances, removeId, keepId);
        remapCatalogItemIdDeep(store.julianoData, removeId, keepId);
        remapCatalogItemIdDeep(store.officeData, removeId, keepId);
        remapCatalogItemIdDeep(store.henriqueData, removeId, keepId);
      }

      store.materials = store.materials.filter((m) => !removeIds.includes(m.id));

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'materials:updated',
        timestamp: new Date().toISOString(),
        materials: store.materials,
      });
      res.json({ ok: true, keptItem: keepItem, removedCount: removeIds.length, materials: store.materials, attendances: store.attendances });
    } catch (err) {
      console.error('Erro ao mesclar materiais duplicados:', err);
      res.status(500).json({ error: 'Erro ao mesclar materiais duplicados.' });
    }
  });

  // Recalcular orçamentos abertos com preços atuais vigentes do catálogo
  app.post('/api/orders/recalculate-budgets', (req, res) => {
    try {
      const store = loadStore();
      const now = new Date().toISOString();

      let recalculatedCount = 0;
      for (const att of store.attendances) {
        if (!att.budget || !Array.isArray(att.budget.items) || att.budget.items.length === 0) continue;

        let changed = false;
        att.budget.items = att.budget.items.map((it) => {
          const match =
            (it.catalogItemId ? store.materials.find((m) => m.id === it.catalogItemId) : null) ||
            store.materials.find(
              (m) =>
                m.name.toLowerCase() === it.name.toLowerCase() ||
                (m.code && it.name.toLowerCase().includes(m.code.toLowerCase()))
            );

          if (match && match.unitCostCents !== it.unitCostCents) {
            changed = true;
            return {
              ...it,
              catalogItemId: match.id,
              unitCostCents: match.unitCostCents,
            };
          }
          return it;
        });

        // Atualizar também manufacturingData se aplicável
        if (att.manufacturingData && Array.isArray(att.manufacturingData.materialRequirements)) {
          att.manufacturingData.materialRequirements = att.manufacturingData.materialRequirements.map((mr) => {
            const match = store.materials.find(
              (m) =>
                m.id === mr.materialId ||
                m.code === mr.materialCode ||
                m.name.toLowerCase() === (mr.materialName || '').toLowerCase()
            );
            if (match && match.unitCostCents !== mr.unitCostCents) {
              changed = true;
              return {
                ...mr,
                unitCostCents: match.unitCostCents,
                totalCostCents: Math.round(
                  (match.unitCostCents * (mr.totalOrderRequirement || mr.quantityPerUnit || 1))
                ),
              };
            }
            return mr;
          });
        }

        if (changed) {
          recalculatedCount++;
          let reviewNote = '';
          if (att.budget?.confirmedByResponsible) {
            att.budget.confirmedByResponsible = false;
            att.staleness = {
              ...att.staleness,
              budgetOrMaterialsNeedsReview: true,
            };
            reviewNote += ' A aprovação do orçamento foi desfeita e precisa ser conferida novamente pelo responsável.';
          }
          if (Array.isArray(att.materialsLists) && att.materialsLists.length > 0) {
            const lastList = att.materialsLists[att.materialsLists.length - 1];
            if (lastList.status === 'Lista aprovada') {
              lastList.status = 'Lista em preparação';
              lastList.updatedAt = now;
              att.staleness = {
                ...att.staleness,
                budgetOrMaterialsNeedsReview: true,
              };
              reviewNote += ' A lista de materiais aprovada voltou para "em preparação" e precisa ser revisada.';
            }
          }
          att.auditHistory = [
            ...(att.auditHistory || []),
            {
              id: `aud-recalc-${Date.now()}`,
              timestamp: now,
              actor: 'Mesa de Compras / Supervisão',
              stage: 'Recálculo Orçamentário',
              action: 'Orçamento recalculado com preços atuais do catálogo',
              details: `Valores unitários sincronizados com tabela de matérias-primas vigente.${reviewNote}`,
            },
          ];
          att.updatedAt = now;
        }
      }

      saveStore(store);
      res.json({
        ok: true,
        recalculatedOrdersCount: recalculatedCount,
        attendances: store.attendances,
      });
    } catch (err) {
      console.error('Erro ao recalcular orçamentos:', err);
      res.status(500).json({ error: 'Erro ao recalcular orçamentos.' });
    }
  });

  // Aprova as decisões por componente de uma proposta de reforma (precisa já ser a
  // proposta selecionada). Depois de aprovada, uma nova análise de reaproveitamento
  // nunca sobrescreve este objeto sem arquivá-lo primeiro (ver /api/ai/analyze-reuse).
  app.post('/api/attendances/:id/proposals/:tier/approve', (req, res) => {
    try {
      const store = loadStore();
      const { id, tier } = req.params;
      const { componentDecisions, actorName } = req.body as {
        componentDecisions?: Array<{ key: ReformComponentDecisionKey; decision: string; notes?: string }>;
        actorName?: string;
      };

      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      if (attendance.selectedProposalTier !== tier) {
        res.status(400).json({
          error: `A proposta ${tier} não é a proposta atualmente selecionada (${attendance.selectedProposalTier}). Selecione-a antes de aprovar.`,
        });
        return;
      }
      const proposal = attendance.proposals.find((p) => p.tier === tier);
      if (!proposal) {
        res.status(404).json({ error: 'Proposta não encontrada entre as propostas geradas.' });
        return;
      }

      const now = new Date().toISOString();
      const actor = actorName || attendance.reviewerName || 'Pedro (Avaliação Técnica)';

      if (Array.isArray(componentDecisions) && componentDecisions.length > 0) {
        proposal.componentDecisions = componentDecisions.map((cd) => ({
          key: cd.key,
          decision: cd.decision,
          decidedBy: actor,
          decidedAt: now,
          notes: cd.notes,
        }));
      }
      proposal.approved = true;
      proposal.approvedBy = actor;
      proposal.approvedAt = now;

      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor,
        stage: 'Propostas de Reforma',
        action: `Proposta ${tier} aprovada com decisões por componente`,
        details: `${(proposal.componentDecisions || []).length} decisão(ões) por componente registrada(s).`,
      });
      attendance.updatedAt = now;

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, proposal, attendance });
    } catch (err) {
      console.error('Erro ao aprovar proposta:', err);
      res.status(500).json({ error: 'Erro ao aprovar proposta.' });
    }
  });

  // Lista de Materiais da Reforma — "Preparar materiais da reforma"
  // Deriva (sem IA) a lista a partir da avaliação de reaproveitamento e da proposta escolhida.
  // Chamar de novo com a mesma proposta selecionada atualiza a lista existente sem perder edições
  // manuais (preserva quantidade, preço, catálogo vinculado e notas já preenchidos pelo responsável);
  // trocar a proposta selecionada cria uma nova revisão, mantendo as anteriores no histórico.
  app.post('/api/attendances/:id/materials-list/prepare', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const { actorName } = req.body as { actorName?: string };
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      if (attendance.orderType === 'Fabricação') {
        res.status(400).json({
          error: 'Este pedido é de Fabricação Nova e não possui lista de materiais de reforma.',
        });
        return;
      }
      const tier = attendance.selectedProposalTier;
      if (!tier) {
        res.status(400).json({
          error:
            'Nenhuma proposta selecionada ainda. Escolha a proposta (Essencial, Recomendada ou Completa) antes de preparar a lista de materiais.',
        });
        return;
      }
      const proposal = attendance.proposals.find((p) => p.tier === tier);
      if (!proposal) {
        res.status(400).json({
          error: 'A proposta selecionada não foi encontrada entre as propostas geradas. Gere as propostas novamente.',
        });
        return;
      }

      const now = new Date().toISOString();
      const derivedItems = deriveMaterialsListItems(attendance, proposal, tier, store.materials);
      const existingLists = attendance.materialsLists || [];
      const latest = existingLists[existingLists.length - 1];
      const actor = actorName || attendance.reviewerName || 'Responsável pela avaliação';

      if (latest && latest.proposalTier === tier) {
        // Mesma proposta: atualiza a lista vigente preservando edições manuais já feitas.
        const existingById = new Map(latest.items.map((it) => [it.id, it]));
        const mergedItems: ReformMaterialListItem[] = derivedItems.map((derived) => {
          const prev = existingById.get(derived.id);
          if (!prev) return derived;
          if (prev.componentStatus !== derived.componentStatus) {
            // A avaliação mudou de fato (ex.: inspeção interna concluída depois da última
            // preparação) — a situação da peça não é mais a mesma, então a linha derivada
            // substitui a anterior em vez de manter dados que presumiam a situação antiga.
            return derived;
          }
          return { ...prev, component: derived.component, justification: derived.justification };
        });
        const derivedIds = new Set(derivedItems.map((d) => d.id));
        const keptManualItems = latest.items.filter((it) => !derivedIds.has(it.id));
        latest.items = [...mergedItems, ...keptManualItems];
        latest.updatedAt = now;

        attendance.auditHistory.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor,
          stage: 'Lista de materiais',
          action: 'Lista de materiais atualizada a partir da avaliação revisada',
          details: `Lista ${latest.listCode} (rev. ${latest.revision}) agora com ${latest.items.length} item(ns).`,
        });
        attendance.updatedAt = now;
        saveStore(store);
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: now,
          sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
          attendance,
        });
        res.json({ ok: true, created: false, materialsList: latest, attendance });
        return;
      }

      const revision = latest ? latest.revision + 1 : 1;
      const listCode = `${attendance.attendanceNumber}-LC-${String(revision).padStart(2, '0')}`;
      const newList: ReformMaterialsList = {
        id: `matlist-${Date.now()}`,
        attendanceId: attendance.id,
        attendanceNumber: attendance.attendanceNumber,
        clientName: attendance.clientName,
        furnitureType: attendance.furnitureType,
        proposalTier: tier,
        listCode,
        revision,
        status: 'Lista em preparação',
        items: derivedItems,
        preparedByName: actor,
        preparedAt: now,
        updatedAt: now,
      };
      attendance.materialsLists = [...existingLists, newList];
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor,
        stage: 'Lista de materiais',
        action: 'Lista de materiais preparada',
        details: `Lista ${listCode} (rev. ${revision}) criada para a proposta ${tier} com ${derivedItems.length} item(ns).`,
      });
      attendance.updatedAt = now;
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, created: true, materialsList: newList, attendance });
    } catch (err) {
      console.error('Erro ao preparar lista de materiais:', err);
      res.status(500).json({ error: 'Erro ao preparar lista de materiais.' });
    }
  });

  // Edição manual dos itens da lista (inclusão, exclusão, ajuste) usa a rota genérica
  // PUT /api/attendances/:id já existente (mesmo caminho usado para os itens do orçamento),
  // já que materialsLists é apenas mais um campo do registro do atendimento.

  // Lista de Materiais da Fabricação Nova — "Gerar/Atualizar Lista de Compras com IA" (Lucas)
  // Gera (com IA, só texto, sem foto) a partir dos dados reais já cadastrados no pedido de
  // fabricação e grava em attendance.manufacturingData.materialRequirements — o quadro
  // exibido na aba "Materiais" da mesa do Lucas. Nunca inventa preço: só usa o valor do
  // catálogo real quando o nome casa; senão fica null/"a cotar". Regenerar preserva o estado
  // de conferência de compra (purchased/actualUnitCostCents/purchaseNotes) já marcado,
  // casando os itens pelo nome normalizado (a IA não garante o mesmo id entre chamadas).
  app.post('/api/orders/:id/materials-list/prepare-fabrication', async (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      if (attendance.orderType !== 'Fabricação') {
        res.status(400).json({
          error: 'Este pedido não é de Fabricação Nova — use a lista de materiais de reforma para este caso.',
        });
        return;
      }

      const now = new Date().toISOString();
      const mfg = attendance.manufacturingData;
      const dims = mfg?.dimensions;
      const dimsText = dims && (dims.widthCm || dims.depthCm || dims.heightCm)
        ? `${dims.widthCm ?? '?'}cm x ${dims.depthCm ?? '?'}cm x ${dims.heightCm ?? '?'}cm`
        : attendance.approxMeasurements || 'Não informado ainda';

      const catalogLines = store.materials
        .slice(0, 80)
        .map((m) => `- ${m.name}${m.specification ? ` (${m.specification})` : ''} | unidade: ${m.unit} | estoque: ${m.physicalStock ?? 0} | preço real: R$ ${(m.unitCostCents / 100).toFixed(2)}/${m.unit}`)
        .join('\n');

      const briefingContext = `
DADOS DO PEDIDO DE FABRICAÇÃO SOB MEDIDA (${attendance.attendanceNumber}):
- Cliente: ${attendance.clientName || 'Não informado'}
- Tipo de Estofado: ${attendance.furnitureType || 'Estofado sob medida'}
- Quantidade do Lote: ${attendance.piecesCount || '1 unidade'}
- Medidas: ${dimsText}
- Acabamento e Tecido Desejado: ${attendance.fabricAndComfortPreference || 'A definir'}
- Especificações do Briefing/Serviço Desejado: ${attendance.desiredService || 'Fabricação própria artesanal sob medida'}
- Notas da Oficina: ${attendance.notes || 'Sem observações'}

CATÁLOGO REAL DE MATÉRIA-PRIMA DA OFICINA (use estes nomes e preços quando o material corresponder; NUNCA invente preço para um item que não está nesta lista — deixe sem preço):
${catalogLines || '(catálogo vazio no momento)'}

TAREFA:
Monte a LISTA DE MATERIAIS PARA COMPRA completa desta peça (revestimento, estrutura/madeira, pés, espumas de assento e encosto, percinta, manta, forro interno, itens de fixação, e qualquer outro insumo necessário para fabricar do zero). Para cada item, informe nome, especificação, categoria, quantidade estimada com unidade, e percentual de perda/margem quando fizer sentido (tecido, percinta). Quando o nome do item corresponder a algo do catálogo acima, use exatamente esse nome. Nunca invente preço — preço só existe se vier do catálogo.`;

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const LUCAS_MATERIALS_SYSTEM_INSTRUCTION = `Você é o AGENTE LUCAS — Engenheiro de Projetos e Fabricação de Produtos Novos da Castros Interiores.
Sua tarefa agora é só montar a lista de materiais para compra de uma peça de fabricação nova, com base nos dados já cadastrados do pedido. Você é técnico e meticuloso. Nunca inventa preço de material: preço só existe quando o nome do item corresponde a algo do catálogo real informado.`;

      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts: [{ text: briefingContext }],
        systemInstruction: LUCAS_MATERIALS_SYSTEM_INSTRUCTION,
        lockKey: `fab-materials:${attendance.id}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  specification: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    description: 'Ex.: Revestimento, Estrutura, Pés, Espuma, Percinta, Forro, Fixação, Outro',
                  },
                  consumptionUnit: { type: Type.STRING, description: 'Ex.: m, m², un, kg, metros lineares' },
                  requiredQuantity: { type: Type.NUMBER },
                  justifiedLossPercent: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['name', 'specification', 'category', 'consumptionUnit', 'requiredQuantity'],
              },
            },
          },
          required: ['items'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const items: any[] = Array.isArray(parsed.items) ? parsed.items : [];
      if (items.length === 0) {
        res.status(502).json({ error: 'A IA não retornou nenhum item de material. Tente novamente.' });
        return;
      }

      const normalizeName = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

      const defaultMfg: ManufacturingProjectData = mfg || {
        modelCode: `MOD-${attendance.attendanceNumber}`,
        modelName: attendance.furnitureType || 'Estofado Sob Encomenda',
        category: 'sofa',
        version: 'v1.0-rascunho',
        isDraft: true,
        unitDimensions: {
          widthMm: 1600,
          depthMm: 880,
          heightMm: 920,
          seatHeightMm: 450,
          source: 'proposta_pendente',
        },
        components: [],
        materialRequirements: [],
        assemblyManual: {
          version: 'v1.0-rascunho',
          isDraft: true,
          modelCode: `MOD-${attendance.attendanceNumber}`,
          modelName: attendance.furnitureType || 'Estofado Sob Encomenda',
          status: 'rascunho_tecnico',
          lastUpdatedAt: now,
          referenceImages: [],
          steps: [],
          materialsAndTools: [],
          generalPreparationNotes: '',
          finalInspectionCriteria: '',
        },
        qualityCheckpoints: [],
        technicalNotes: '',
      };

      const previousByName = new Map(
        (defaultMfg.materialRequirements || []).map((it) => [normalizeName(it.materialName || it.name || ''), it])
      );

      const nextMaterials: ManufacturingMaterialRequirement[] = items.map((it, idx) => {
        const name = String(it.name || `Material ${idx + 1}`);
        // Vínculo real com o catálogo (ver resolveMaterialCatalogLink) — nunca um
        // match por substring ingênuo (achado real: "cn.includes(mn)" deixava
        // qualquer nome genérico da IA, ex. "Madeira", casar com o primeiro item
        // do catálogo que contivesse essa palavra, mesmo sendo categoria/medida
        // diferente, sem nenhuma checagem de unidade nem sinalização de dúvida).
        const resolution = resolveMaterialCatalogLink(
          `${name} ${it.specification || ''}`.trim(),
          store.materials,
          it.consumptionUnit
        );
        const matchedCatalog =
          resolution.status === 'vinculado'
            ? store.materials.find((m) => m.id === resolution.catalogItemId)
            : undefined;
        const prev = previousByName.get(normalizeName(name));
        const qty = Number(it.requiredQuantity) || 0;
        const unitCostCents = matchedCatalog ? matchedCatalog.unitCostCents : null;

        return {
          id: prev?.id || `matreq-${Date.now()}-${idx}`,
          materialId: matchedCatalog?.id,
          catalogLinkStatus: resolution.status,
          candidateMaterialIds: resolution.candidateCatalogItemIds,
          materialCode: matchedCatalog?.code,
          materialName: name,
          name,
          category: matchedCatalog?.category,
          specification: it.specification || matchedCatalog?.specification || '',
          unit: it.consumptionUnit || matchedCatalog?.unit || 'un',
          consumptionUnit: it.consumptionUnit || matchedCatalog?.unit || 'un',
          quantityPerUnit: qty,
          totalOrderRequirement: qty,
          totalRequired: qty,
          justifiedLossPercent: typeof it.justifiedLossPercent === 'number' ? it.justifiedLossPercent : undefined,
          scrapLossPercentage: typeof it.justifiedLossPercent === 'number' ? it.justifiedLossPercent : undefined,
          physicalStock: matchedCatalog?.physicalStock ?? 0,
          reservedStock: matchedCatalog?.reservedStock ?? 0,
          availableStock: Math.max(0, (matchedCatalog?.physicalStock ?? 0) - (matchedCatalog?.reservedStock ?? 0)),
          unitCostCents: unitCostCents ?? undefined,
          totalCostCents: unitCostCents != null ? Math.round(unitCostCents * qty) : undefined,
          source: matchedCatalog ? 'informado_oficina' : 'proposta_pendente',
          notes: it.notes || undefined,
          // Preserva a conferência de compra já feita ao regenerar a lista.
          purchased: prev?.purchased,
          purchasedAt: prev?.purchasedAt,
          purchasedBy: prev?.purchasedBy,
          actualUnitCostCents: prev?.actualUnitCostCents,
          actualTotalCostCents: prev?.actualTotalCostCents,
          purchaseNotes: prev?.purchaseNotes,
        };
      });

      defaultMfg.materialRequirements = nextMaterials;
      attendance.manufacturingData = defaultMfg;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Lucas (Projetos & Fabricação — IA)',
        stage: 'Lista de materiais de fabricação',
        action: 'Lista de compras gerada/atualizada por IA',
        details: `${nextMaterials.length} item(ns) na lista de materiais do pedido.`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });

      res.json({ ok: true, order: attendance, manufacturingData: attendance.manufacturingData });
    } catch (err) {
      console.error('Erro ao gerar lista de materiais de fabricação:', err);
      res.status(500).json({ error: 'Erro ao gerar lista de materiais de fabricação.' });
    }
  });

  // ----------------------------------------------------------------------
  // LISTA DE PEÇAS & COMPONENTES — Lucas, pedido de Fabricação. Gerada por
  // IA só a partir do texto já cadastrado no pedido (tipo de móvel, medidas,
  // preferência de tecido/conforto, briefing) — sem depender de foto. Nasce
  // como proposta pendente de validação; a oficina confirma peça por peça
  // (mesmo botão "Validar na Bancada" que a aba já tem).
  // ----------------------------------------------------------------------

  app.post('/api/orders/:id/manufacturing/components/prepare', async (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      if (attendance.orderType !== 'Fabricação') {
        res.status(400).json({
          error: 'Este pedido não é de Fabricação Nova — a lista de peças se aplica só a esse tipo de pedido.',
        });
        return;
      }

      const now = new Date().toISOString();
      const mfg = attendance.manufacturingData;
      const dims = mfg?.dimensions;
      const dimsText = dims && (dims.widthCm || dims.depthCm || dims.heightCm)
        ? `${dims.widthCm ?? '?'}cm x ${dims.depthCm ?? '?'}cm x ${dims.heightCm ?? '?'}cm`
        : attendance.approxMeasurements || 'Não informado ainda';
      const lotSize = Number(attendance.piecesCount?.match(/\d+/)?.[0]) || 1;

      const briefingContext = `
DADOS DO PEDIDO DE FABRICAÇÃO SOB MEDIDA (${attendance.attendanceNumber}):
- Cliente: ${attendance.clientName || 'Não informado'}
- Tipo de Estofado: ${attendance.furnitureType || 'Estofado sob medida'}
- Quantidade do Lote: ${attendance.piecesCount || '1 unidade'}
- Medidas: ${dimsText}
- Acabamento e Tecido Desejado: ${attendance.fabricAndComfortPreference || 'A definir'}
- Especificações do Briefing/Serviço Desejado: ${attendance.desiredService || 'Fabricação própria artesanal sob medida'}
- Notas da Oficina: ${attendance.notes || 'Sem observações'}

TAREFA:
Monte a LISTA DE PEÇAS E COMPONENTES ESTRUTURAIS desta peça (armação de madeira, pés, travessas, molas/percinta de sustentação, espuma de assento e encosto, e qualquer outro componente estrutural — NÃO inclua aqui itens de revestimento/tecido em metros, isso é a lista de materiais de compra, que é outra tela). Para cada peça, informe nome, tipo (Madeira, Espuma, Revestimento, Ferragem, Sustentação ou Acessório), material/especificação, dimensões em CENTÍMETROS — nunca milímetros, a Castros Interiores não trabalha com milímetros (comprimento x largura x espessura — quando não for possível estimar uma medida exata, descreva em texto livre) e quantidade por unidade do móvel. Esta é uma PROPOSTA TÉCNICA preliminar a partir do briefing — a oficina vai validar/ajustar cada peça na bancada antes de ela valer como definitiva. Nunca invente uma medida como se fosse certeza; quando a medida depender do projeto executivo final, diga isso explicitamente nas observações.`;

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const LUCAS_COMPONENTS_SYSTEM_INSTRUCTION = `Você é o AGENTE LUCAS — Engenheiro de Projetos e Fabricação de Produtos Novos da Castros Interiores.
Sua tarefa agora é só montar a lista preliminar de peças e componentes estruturais de uma fabricação nova, com base no briefing já cadastrado do pedido (sem foto de referência). Você é técnico e meticuloso, mas honesto: toda medida aqui é uma proposta técnica inicial, nunca uma certeza, até a oficina validar na bancada.`;

      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts: [{ text: briefingContext }],
        systemInstruction: LUCAS_COMPONENTS_SYSTEM_INSTRUCTION,
        lockKey: `fab-components:${attendance.id}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  componentType: {
                    type: Type.STRING,
                    description: 'Um de: Madeira, Espuma, Revestimento, Ferragem, Sustentação, Acessório',
                  },
                  material: { type: Type.STRING },
                  specification: { type: Type.STRING },
                  lengthCm: { type: Type.NUMBER },
                  widthCm: { type: Type.NUMBER },
                  thicknessCm: { type: Type.NUMBER },
                  dimensionsRawText: { type: Type.STRING, description: 'Usar quando não der pra estimar cm exatos' },
                  quantityPerUnit: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['name', 'componentType', 'specification', 'quantityPerUnit'],
              },
            },
          },
          required: ['items'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const items: any[] = Array.isArray(parsed.items) ? parsed.items : [];
      if (items.length === 0) {
        res.status(502).json({ error: 'A IA não retornou nenhuma peça. Tente novamente.' });
        return;
      }

      const normalizeName = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const validComponentTypes: ManufacturingComponent['componentType'][] = [
        'Madeira', 'Espuma', 'Revestimento', 'Ferragem', 'Sustentação', 'Acessório',
      ];

      const defaultMfg: ManufacturingProjectData = mfg || {
        modelCode: `MOD-${attendance.attendanceNumber}`,
        modelName: attendance.furnitureType || 'Estofado Sob Encomenda',
        category: 'sofa',
        version: 'v1.0-rascunho',
        isDraft: true,
        unitDimensions: {
          widthMm: 1600,
          depthMm: 880,
          heightMm: 920,
          seatHeightMm: 450,
          source: 'proposta_pendente',
        },
        components: [],
        materialRequirements: [],
        assemblyManual: {
          version: 'v1.0-rascunho',
          isDraft: true,
          modelCode: `MOD-${attendance.attendanceNumber}`,
          modelName: attendance.furnitureType || 'Estofado Sob Encomenda',
          status: 'rascunho_tecnico',
          lastUpdatedAt: now,
          referenceImages: [],
          steps: [],
          materialsAndTools: [],
          generalPreparationNotes: '',
          finalInspectionCriteria: '',
        },
        qualityCheckpoints: [],
        technicalNotes: '',
      };

      const previousByName = new Map(
        (defaultMfg.components || []).map((c) => [normalizeName(c.name), c])
      );

      const nextComponents: ManufacturingComponent[] = items.map((it, idx) => {
        const name = String(it.name || `Componente ${idx + 1}`);
        const prev = previousByName.get(normalizeName(name));
        const qtyPerUnit = Number(it.quantityPerUnit) || 1;
        const componentType: ManufacturingComponent['componentType'] = validComponentTypes.includes(it.componentType)
          ? it.componentType
          : 'Acessório';

        return {
          id: prev?.id || `comp-${Date.now()}-${idx}`,
          code: prev?.code || `P-${String(idx + 1).padStart(2, '0')}`,
          name,
          componentType,
          dimensionsCm: {
            length: typeof it.lengthCm === 'number' ? it.lengthCm : null,
            width: typeof it.widthCm === 'number' ? it.widthCm : null,
            thickness: typeof it.thicknessCm === 'number' ? it.thicknessCm : null,
            rawText: it.dimensionsRawText || undefined,
          },
          material: it.material || undefined,
          specification: it.specification || '',
          quantityPerUnit: qtyPerUnit,
          totalQuantity: qtyPerUnit * lotSize,
          totalQuantityForOrder: qtyPerUnit * lotSize,
          // Preserva validação já feita pela oficina ao regenerar a lista.
          source: prev?.source === 'informado_oficina' ? 'informado_oficina' : 'proposta_pendente',
          notes: it.notes || undefined,
        };
      });

      defaultMfg.components = nextComponents;
      attendance.manufacturingData = defaultMfg;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Lucas (Projetos & Fabricação — IA)',
        stage: 'Lista de peças de fabricação',
        action: 'Lista de peças gerada/atualizada por IA',
        details: `${nextComponents.length} peça(s) propostas a partir do briefing — pendente de validação na bancada.`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });

      res.json({ ok: true, order: attendance, manufacturingData: attendance.manufacturingData });
    } catch (err) {
      console.error('Erro ao gerar lista de peças de fabricação:', err);
      res.status(500).json({ error: 'Erro ao gerar lista de peças de fabricação.' });
    }
  });

  // ----------------------------------------------------------------------
  // MANUAL DE MONTAGEM (12 ETAPAS) — Lucas, pedido de Fabricação. Gerado por
  // IA só a partir dos dados REAIS já cadastrados nas abas 2 (Lista de
  // Peças & Componentes) e 3 (Relação de Materiais & Corte) do próprio
  // pedido — nunca inventa um código de peça ou material que não exista
  // ali. Nasce rascunho; só conta como liberado depois de aprovação humana
  // explícita (mesmo princípio usado em todo o resto do sistema).
  // ----------------------------------------------------------------------

  app.post('/api/orders/:id/manufacturing/assembly-manual/prepare', async (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const mfg = attendance.manufacturingData;
      const components = mfg?.components || [];
      const materials = mfg?.materialRequirements || mfg?.materials || [];
      if (components.length === 0 || materials.length === 0) {
        res.status(400).json({
          error:
            'Gere a lista de peças (aba 2) e a lista de materiais (aba 3) antes de gerar o manual de montagem.',
        });
        return;
      }

      const componentsLines = components
        .map(
          (c) =>
            `- ${c.code} | ${c.name} | material: ${c.material || c.specification || 'não informado'} | dimensões (cm): ${c.dimensionsCm?.length ?? '?'}×${c.dimensionsCm?.width ?? '?'}×${c.dimensionsCm?.thickness ?? '?'} | qtd/móvel: ${c.quantityPerUnit}`
        )
        .join('\n');
      const materialsLines = materials
        .map((m) => `- ${m.materialName || m.name}${m.specification ? ` (${m.specification})` : ''} | unidade: ${m.consumptionUnit || m.unit}`)
        .join('\n');

      const dims = mfg?.dimensions;
      const dimsText = dims && (dims.widthCm || dims.depthCm || dims.heightCm)
        ? `${dims.widthCm ?? '?'}cm x ${dims.depthCm ?? '?'}cm x ${dims.heightCm ?? '?'}cm`
        : attendance.approxMeasurements || 'Não informado';

      const context = `
DADOS JÁ CADASTRADOS E APROVADOS DO PEDIDO (${attendance.attendanceNumber}) — não invente nada além disto:
- Tipo de estofado: ${attendance.furnitureType || 'Estofado sob medida'}
- Medidas: ${dimsText}
- Acabamento/tecido desejado: ${attendance.fabricAndComfortPreference || 'A definir'}
- Notas técnicas da oficina: ${mfg?.technicalNotes || 'Sem observações'}

PEÇAS/COMPONENTES JÁ CADASTRADOS (use SOMENTE estes códigos em "piecesUsed" — nunca invente um código novo):
${componentsLines}

MATERIAIS JÁ CADASTRADOS (lista de compras já aprovada):
${materialsLines}

TAREFA:
Monte o MANUAL DE MONTAGEM sequencial desta peça, em até 12 etapas (preparação, montagem estrutural, estofamento, acabamento). Cada etapa deve referenciar só peças/materiais da lista acima pelo código/nome exatos. Inclua ferramentas necessárias, pontos de atenção crítica, critério de conferência de qualidade por etapa, e marque honestamente quando uma etapa tiver incerteza técnica (hasUncertainties) explicando o motivo.`;

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const systemInstruction = `Você é o AGENTE LUCAS — Engenheiro de Projetos e Fabricação de Produtos Novos da Castros Interiores.
Sua tarefa agora é montar o manual de montagem sequencial de uma peça de fabricação, com base só nos componentes e materiais já cadastrados e aprovados neste pedido. Você é técnico e meticuloso. Nunca inventa um código de peça ou material que não esteja na lista fornecida, nem medida fora do que já está cadastrado.`;

      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts: [{ text: context }],
        systemInstruction,
        lockKey: `assembly-manual:${attendance.id}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            steps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  stepNumber: { type: Type.NUMBER },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  piecesUsed: { type: Type.ARRAY, items: { type: Type.STRING } },
                  toolsRequired: { type: Type.ARRAY, items: { type: Type.STRING } },
                  pointsOfAttention: { type: Type.ARRAY, items: { type: Type.STRING } },
                  estimatedMinutes: { type: Type.NUMBER },
                  qualityCheckCriteria: { type: Type.STRING },
                  hasUncertainties: { type: Type.BOOLEAN },
                  uncertaintyNotes: { type: Type.STRING },
                },
                required: ['stepNumber', 'title', 'description', 'qualityCheckCriteria', 'hasUncertainties'],
              },
            },
            generalPreparationNotes: { type: Type.STRING },
            finalInspectionCriteria: { type: Type.STRING },
            materialsAndTools: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['steps', 'generalPreparationNotes', 'finalInspectionCriteria'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const rawSteps: any[] = Array.isArray(parsed.steps) ? parsed.steps : [];
      if (rawSteps.length === 0) {
        res.status(502).json({ error: 'A IA não retornou nenhuma etapa de montagem. Tente novamente.' });
        return;
      }

      const steps: AssemblyManualStep[] = rawSteps.map((s, idx) => ({
        stepNumber: typeof s.stepNumber === 'number' ? s.stepNumber : idx + 1,
        title: String(s.title || `Etapa ${idx + 1}`),
        description: String(s.description || ''),
        piecesUsed: Array.isArray(s.piecesUsed) ? s.piecesUsed.map(String) : [],
        toolsRequired: Array.isArray(s.toolsRequired) ? s.toolsRequired.map(String) : [],
        sequenceOrder: idx + 1,
        pointsOfAttention: Array.isArray(s.pointsOfAttention) ? s.pointsOfAttention.map(String) : [],
        attentionPoints: Array.isArray(s.pointsOfAttention) ? s.pointsOfAttention.map(String) : undefined,
        estimatedMinutes: typeof s.estimatedMinutes === 'number' ? s.estimatedMinutes : undefined,
        qualityCheckCriteria: String(s.qualityCheckCriteria || ''),
        hasUncertainties: Boolean(s.hasUncertainties),
        uncertaintyNotes: s.uncertaintyNotes ? String(s.uncertaintyNotes) : undefined,
      }));

      const now = new Date().toISOString();
      const existingManual = mfg!.assemblyManual;
      mfg!.assemblyManual = {
        modelName: existingManual?.modelName || attendance.furnitureType || 'Estofado Sob Encomenda',
        modelCode: existingManual?.modelCode || `MOD-${attendance.attendanceNumber}`,
        version: existingManual?.version || 'v1.0',
        status: 'rascunho_tecnico',
        isDraft: true,
        materialsAndTools: Array.isArray(parsed.materialsAndTools) ? parsed.materialsAndTools.map(String) : [],
        lastUpdatedAt: now,
        referenceImages: existingManual?.referenceImages || [],
        steps,
        generalPreparationNotes: String(parsed.generalPreparationNotes || ''),
        finalInspectionCriteria: String(parsed.finalInspectionCriteria || ''),
      };
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Lucas (Projetos & Fabricação — IA)',
        stage: 'Manual de montagem',
        action: 'Manual de montagem gerado/atualizado por IA',
        details: `${steps.length} etapa(s), a partir de ${components.length} peça(s) e ${materials.length} material(is) já cadastrados.`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });

      res.json({ ok: true, order: attendance, assemblyManual: mfg!.assemblyManual });
    } catch (error) {
      console.error('Erro ao gerar manual de montagem:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao gerar manual de montagem.',
      });
    }
  });

  app.post('/api/orders/:id/manufacturing/assembly-manual/approve', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const manual = attendance.manufacturingData?.assemblyManual;
      if (!manual || manual.steps.length === 0) {
        res.status(400).json({ error: 'Gere o manual de montagem antes de aprovar.' });
        return;
      }
      const { reviewedByResponsible } = req.body as { reviewedByResponsible?: string };
      if (!reviewedByResponsible?.trim()) {
        res.status(400).json({ error: 'Informe quem está aprovando o manual de montagem.' });
        return;
      }
      const now = new Date().toISOString();
      manual.status = 'aprovado_oficina';
      manual.isDraft = false;
      manual.reviewedByResponsible = reviewedByResponsible.trim();
      manual.reviewedAt = now;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: reviewedByResponsible.trim(),
        stage: 'Manual de montagem',
        action: 'Manual de montagem aprovado para execução na oficina',
        details: '',
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, order: attendance, assemblyManual: manual });
    } catch (error) {
      console.error('Erro ao aprovar manual de montagem:', error);
      res.status(500).json({ error: 'Erro ao aprovar manual de montagem.' });
    }
  });

  // ----------------------------------------------------------------------
  // PLANO DE CORTE (TECIDOS E ESPUMAS) — Lucas, pedido de Fabricação. Gerado
  // por IA só a partir dos materiais (aba 3) e componentes (aba 2) já
  // cadastrados — nunca inventa um material/peça fora dessas listas. Nasce
  // rascunho; exige aprovação humana explícita antes de valer pra oficina.
  // ----------------------------------------------------------------------

  app.post('/api/orders/:id/manufacturing/cutting-plan/prepare', async (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const mfg = attendance.manufacturingData;
      const materials = mfg?.materialRequirements || mfg?.materials || [];
      const components = mfg?.components || [];
      if (materials.length === 0) {
        res.status(400).json({
          error: 'Gere a lista de materiais (aba 3) antes de gerar o plano de corte.',
        });
        return;
      }

      const fabricMaterials = materials.filter(
        (m) => (m.consumptionUnit || m.unit || '').toLowerCase().includes('m') && !(m.consumptionUnit || m.unit || '').toLowerCase().includes('m²') || m.usableWidthMeters != null
      );
      const foamComponents = components.filter((c) => c.componentType === 'Espuma');

      const fabricLines = fabricMaterials
        .map((m) => `- ${m.materialName || m.name} | largura útil: ${m.usableWidthMeters ?? 'não informada'}m | unidade: ${m.consumptionUnit || m.unit}`)
        .join('\n') || '(nenhum material têxtil identificado na lista)';
      const foamLines = foamComponents
        .map((c) => `- ${c.code} | ${c.name} | qtd/móvel: ${c.quantityPerUnit} | dimensões já cadastradas: ${c.dimensionsCm?.length ?? '?'}×${c.dimensionsCm?.width ?? '?'}×${c.dimensionsCm?.thickness ?? '?'} cm`)
        .join('\n') || '(nenhuma peça de espuma identificada na lista de componentes)';

      const dims = mfg?.dimensions;
      const dimsText = dims && (dims.widthCm || dims.depthCm || dims.heightCm)
        ? `${dims.widthCm ?? '?'}cm (L) x ${dims.depthCm ?? '?'}cm (P) x ${dims.heightCm ?? '?'}cm (A) | assento: ${dims.seatHeightCm ?? '?'}cm alt / ${dims.seatDepthCm ?? '?'}cm prof`
        : attendance.approxMeasurements || 'Não informado';

      const context = `
DADOS JÁ CADASTRADOS DO PEDIDO (${attendance.attendanceNumber}) — não invente nada além disto:
- Tipo de estofado: ${attendance.furnitureType || 'Estofado sob medida'}
- Medidas gerais: ${dimsText}
- Acabamento/tecido desejado: ${attendance.fabricAndComfortPreference || 'A definir'}

MATERIAIS TÊXTEIS JÁ CADASTRADOS NA LISTA DE COMPRAS (use SOMENTE estes nomes — nunca invente um material novo):
${fabricLines}

PEÇAS DE ESPUMA JÁ CADASTRADAS NA LISTA DE PEÇAS (use SOMENTE estes nomes/códigos):
${foamLines}

TAREFA:
Monte o PLANO DE CORTE técnico desta peça: (1) para cada material têxtil listado, recomende o sentido do fio/estampa (grainDirection) e explique em texto (layoutNotes) como aproveitar melhor a largura útil informada, minimizando perda; (2) para cada peça de espuma listada, proponha as dimensões de corte em CENTÍMETROS — nunca milímetros, a Castros Interiores não trabalha com milímetros (comprimento x largura x espessura) compatíveis com as medidas gerais do pedido acima — nunca invente uma peça de espuma que não esteja na lista. Se a lista de espumas estiver vazia, devolva foamCuts como array vazio, sem inventar peça.`;

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const systemInstruction = `Você é o AGENTE LUCAS — Engenheiro de Projetos e Fabricação de Produtos Novos da Castros Interiores.
Sua tarefa agora é só montar o plano de corte técnico (tecidos e espumas) de uma peça de fabricação nova, com base nos materiais e componentes já cadastrados e aprovados neste pedido. Você é técnico e meticuloso. Nunca inventa um material ou peça que não esteja nas listas fornecidas.`;

      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts: [{ text: context }],
        systemInstruction,
        lockKey: `cutting-plan:${attendance.id}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            fabricCuts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  materialName: { type: Type.STRING },
                  grainDirection: {
                    type: Type.STRING,
                    description: "'Sentido do rolo', 'Largura / Atravessado' ou 'Indiferente'",
                  },
                  layoutNotes: { type: Type.STRING },
                },
                required: ['materialName', 'grainDirection', 'layoutNotes'],
              },
            },
            foamCuts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  pieceName: { type: Type.STRING },
                  lengthCm: { type: Type.NUMBER },
                  widthCm: { type: Type.NUMBER },
                  thicknessCm: { type: Type.NUMBER },
                  quantity: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['pieceName', 'quantity'],
              },
            },
            generalNotes: { type: Type.STRING },
          },
          required: ['fabricCuts', 'foamCuts', 'generalNotes'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const normalizeName = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

      const rawFabricCuts: any[] = Array.isArray(parsed.fabricCuts) ? parsed.fabricCuts : [];
      const fabricCuts = rawFabricCuts
        .map((f) => {
          const fName = normalizeName(String(f.materialName || ''));
          const matched = fabricMaterials.find((m) => {
            const mName = normalizeName(m.materialName || m.name || '');
            if (!mName || !fName) return false;
            return mName === fName || mName.includes(fName) || fName.includes(mName);
          });
          if (!matched) return null;
          const validDirections = ['Sentido do rolo', 'Largura / Atravessado', 'Indiferente'];
          return {
            materialName: matched.materialName || matched.name || '',
            materialRequirementId: matched.id,
            usableWidthMeters: matched.usableWidthMeters,
            grainDirection: validDirections.includes(f.grainDirection) ? f.grainDirection : 'Indiferente',
            layoutNotes: String(f.layoutNotes || ''),
          };
        })
        .filter((f): f is NonNullable<typeof f> => f !== null);

      const rawFoamCuts: any[] = Array.isArray(parsed.foamCuts) ? parsed.foamCuts : [];
      const foamCuts = rawFoamCuts
        .map((f) => {
          const fName = normalizeName(String(f.pieceName || ''));
          const matched = foamComponents.find((c) => {
            const cName = normalizeName(c.name || '');
            if (!cName || !fName) return false;
            return cName === fName || cName.includes(fName) || fName.includes(cName);
          });
          if (!matched) return null;
          return {
            pieceName: matched.name,
            componentId: matched.id,
            cutDimensionsCm: {
              length: typeof f.lengthCm === 'number' ? f.lengthCm : null,
              width: typeof f.widthCm === 'number' ? f.widthCm : null,
              thickness: typeof f.thicknessCm === 'number' ? f.thicknessCm : null,
            },
            quantity: Number(f.quantity) || matched.quantityPerUnit || 1,
            notes: f.notes ? String(f.notes) : undefined,
          };
        })
        .filter((f): f is NonNullable<typeof f> => f !== null);

      const now = new Date().toISOString();
      const existing = mfg!.cuttingPlan;
      const cuttingPlan: ManufacturingCuttingPlan = {
        id: existing?.id || `cut-${Date.now()}`,
        version: (existing?.version || 0) + 1,
        status: 'rascunho',
        fabricCuts,
        foamCuts,
        generalNotes: String(parsed.generalNotes || ''),
        generatedAt: now,
      };
      mfg!.cuttingPlan = cuttingPlan;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: 'Lucas (Projetos & Fabricação — IA)',
        stage: 'Plano de corte',
        action: 'Plano de corte gerado/atualizado por IA',
        details: `${fabricCuts.length} tecido(s) e ${foamCuts.length} peça(s) de espuma, a partir dos materiais e peças já cadastrados.`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });

      res.json({ ok: true, order: attendance, cuttingPlan });
    } catch (error) {
      console.error('Erro ao gerar plano de corte:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao gerar plano de corte.',
      });
    }
  });

  app.post('/api/orders/:id/manufacturing/cutting-plan/approve', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const plan = attendance.manufacturingData?.cuttingPlan;
      if (!plan || (plan.fabricCuts.length === 0 && plan.foamCuts.length === 0)) {
        res.status(400).json({ error: 'Gere o plano de corte antes de aprovar.' });
        return;
      }
      const { approvedBy } = req.body as { approvedBy?: string };
      if (!approvedBy?.trim()) {
        res.status(400).json({ error: 'Informe quem está aprovando o plano de corte.' });
        return;
      }
      const now = new Date().toISOString();
      plan.status = 'aprovado';
      plan.approvedBy = approvedBy.trim();
      plan.approvedAt = now;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: approvedBy.trim(),
        stage: 'Plano de corte',
        action: 'Plano de corte aprovado para execução na oficina',
        details: '',
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, order: attendance, cuttingPlan: plan });
    } catch (error) {
      console.error('Erro ao aprovar plano de corte:', error);
      res.status(500).json({ error: 'Erro ao aprovar plano de corte.' });
    }
  });

  // Pedro envia um pedido de compra formal e estruturado para a Ana (Compras & Suprimentos),
  // a partir da lista de materiais vigente — nunca monta um pacote vazio ou inventado.
  // ==========================================================================
  // FINALIZAÇÃO DE ATENDIMENTOS — encerrar, reabrir e registrar tentativas de
  // contato. Nunca apaga dados nem o cliente: só registra separadamente o
  // encerramento (ver AttendanceClosureRecord em src/types.ts). Impede
  // encerramento incompleto (validateFinalizeInput) e duplicado (idempotência
  // abaixo), e nunca inventa a data real de encerramento.
  // ==========================================================================
  app.post('/api/attendances/:id/finalize', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }

      if (attendance.closure) {
        res.status(409).json({
          error: 'Este atendimento já está encerrado. Reabra antes de finalizar novamente (evita duplicar o encerramento).',
        });
        return;
      }

      const {
        negotiationResult,
        summary,
        reason,
        nextAction,
        effectiveClosedAt,
        effectiveClosedAtUnknown,
        closedBy,
      } = req.body as {
        negotiationResult?: NegotiationResult;
        summary?: string;
        reason?: string;
        nextAction?: string;
        effectiveClosedAt?: string | null;
        effectiveClosedAtUnknown?: boolean;
        closedBy?: string;
      };

      const input = {
        negotiationResult: negotiationResult as NegotiationResult,
        summary: summary || '',
        reason,
        nextAction,
        effectiveClosedAt: effectiveClosedAt ?? null,
        effectiveClosedAtUnknown: Boolean(effectiveClosedAtUnknown),
        closedBy: closedBy || '',
      };

      const missing = validateFinalizeInput(attendance, input);
      if (missing.length > 0) {
        res.status(400).json({
          error: 'Não é possível encerrar este atendimento ainda. Preencha o que falta antes de continuar.',
          missing,
        });
        return;
      }

      const now = new Date().toISOString();
      const financialSnapshot = computeOrderFinancialSnapshot(attendance, now);
      const fulfillmentStage = deriveFulfillmentStage(attendance);

      const closure: AttendanceClosureRecord = {
        id: `closure-${Date.now()}`,
        negotiationResult: input.negotiationResult,
        summary: input.summary.trim(),
        reason: input.reason?.trim() || undefined,
        nextAction: input.nextAction?.trim() || undefined,
        effectiveClosedAt: input.effectiveClosedAtUnknown ? null : (input.effectiveClosedAt || null),
        effectiveClosedAtUnknown: input.effectiveClosedAtUnknown,
        recordedAt: now,
        closedBy: input.closedBy.trim(),
        linkedOrderId: input.negotiationResult === 'venda_confirmada' ? attendance.id : undefined,
        financialSnapshot,
        fulfillmentStage: fulfillmentStage || undefined,
      };

      attendance.closure = closure;
      attendance.closurePendency = undefined;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: closure.closedBy,
        stage: 'Finalização do Atendimento',
        action: `Atendimento encerrado — ${closure.negotiationResult}`,
        details: closure.summary,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: closure.closedBy,
        attendance,
      });

      res.json({ ok: true, attendance });
    } catch (error) {
      console.error('Erro ao finalizar atendimento:', error);
      res.status(500).json({ error: 'Erro ao finalizar atendimento.' });
    }
  });

  app.post('/api/attendances/:id/reopen', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      if (!attendance.closure) {
        res.status(400).json({ error: 'Este atendimento não está encerrado — não há o que reabrir.' });
        return;
      }

      const { reason, reopenedBy } = req.body as { reason?: string; reopenedBy?: string };
      if (!reason || !reason.trim()) {
        res.status(400).json({ error: 'Informe o motivo da reabertura.' });
        return;
      }
      if (!reopenedBy || !reopenedBy.trim()) {
        res.status(400).json({ error: 'Informe quem está reabrindo o atendimento.' });
        return;
      }

      const now = new Date().toISOString();
      const reopenRecord: AttendanceReopenRecord = {
        id: `reopen-${Date.now()}`,
        reopenedAt: now,
        reopenedBy: reopenedBy.trim(),
        reason: reason.trim(),
        previousClosure: attendance.closure,
      };

      attendance.closureHistory = [...(attendance.closureHistory || []), reopenRecord];
      attendance.closure = null;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: reopenedBy.trim(),
        stage: 'Finalização do Atendimento',
        action: 'Atendimento reaberto',
        details: reason.trim(),
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: reopenedBy.trim(),
        attendance,
      });

      res.json({ ok: true, attendance });
    } catch (error) {
      console.error('Erro ao reabrir atendimento:', error);
      res.status(500).json({ error: 'Erro ao reabrir atendimento.' });
    }
  });

  // Registro manual de tentativa de contato — nunca usado para inferir
  // desistência por conta própria; só alimenta a regra configurada de
  // encerramento por falta de retorno (ver autoAdvanceAttendances).
  app.post('/api/attendances/:id/contact-attempts', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      const { by, notes } = req.body as { by?: string; notes?: string };
      if (!by || !by.trim()) {
        res.status(400).json({ error: 'Informe quem fez a tentativa de contato.' });
        return;
      }

      const now = new Date().toISOString();
      const attempt: ContactAttemptRecord = {
        id: `contact-${Date.now()}`,
        at: now,
        by: by.trim(),
        notes: notes?.trim() || undefined,
      };
      attendance.contactAttempts = [...(attendance.contactAttempts || []), attempt];
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: attempt.by,
        stage: 'Finalização do Atendimento',
        action: 'Tentativa de contato registrada',
        details: attempt.notes || 'Sem observações.',
      });

      saveStore(store);
      res.json({ ok: true, attendance });
    } catch (error) {
      console.error('Erro ao registrar tentativa de contato:', error);
      res.status(500).json({ error: 'Erro ao registrar tentativa de contato.' });
    }
  });

  app.post('/api/attendances/:id/purchase-requests', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const { sourcingNotes, actorName } = req.body as { sourcingNotes?: string; actorName?: string };

      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      if (!sourcingNotes || !sourcingNotes.trim()) {
        res.status(400).json({
          error: 'Informe as notas de abastecimento (onde comprar, urgência, restrições) antes de enviar o pedido.',
        });
        return;
      }

      const result = createPurchaseRequestForLatestMaterialsList(store, attendance, {
        sourcingNotes: sourcingNotes.trim(),
        actor: actorName || attendance.reviewerName || 'Pedro (Avaliação Técnica)',
      });
      if (!result.ok) {
        // Mesmo bloqueando o pedido, flagMaterialCatalogPendency já marcou a pendência
        // (e o handoff pra Mila) no atendimento em memória — sem salvar aqui, essa
        // sinalização seria perdida e a Mila/Helena nunca veriam o bloqueio.
        saveStore(store);
        res.status(400).json({ error: result.errorMessage });
        return;
      }

      saveStore(store);
      if (!result.alreadyTransferred) {
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: new Date().toISOString(),
          sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
          attendance,
        });
      }
      res.json({ ok: true, purchaseRequest: result.purchaseRequest, handoff: result.handoff, attendance });
    } catch (err) {
      console.error('Erro ao enviar pedido de compra:', err);
      res.status(500).json({ error: 'Erro ao enviar pedido de compra.' });
    }
  });

  // Ana devolve a cotação real (consultada do catálogo, nunca estimada aqui) e o pedido
  // segue para a Mila (financeiro/compras) aprovar — ANTES ia pro Pedro, criando um
  // ciclo onde o atendimento nunca saía de perto do Pedro e a Mila nunca via a
  // cotação de verdade (bug real encontrado em auditoria desta sessão).
  app.post('/api/attendances/:id/purchase-requests/:requestId/quote', (req, res) => {
    try {
      const store = loadStore();
      const { id, requestId } = req.params;
      const { totalCostCents, lineCostsCents, notes, actorName } = req.body as {
        totalCostCents?: number;
        lineCostsCents?: Record<string, number>;
        notes?: string;
        actorName?: string;
      };

      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      const purchaseRequest = (attendance.purchaseRequests || []).find((pr) => pr.id === requestId);
      if (!purchaseRequest) {
        res.status(404).json({ error: 'Pedido de compra não encontrado.' });
        return;
      }
      if (typeof totalCostCents !== 'number' || !lineCostsCents || Object.keys(lineCostsCents).length === 0) {
        res.status(400).json({
          error: 'Informe o custo total e o custo de cada item cotado antes de devolver a cotação.',
        });
        return;
      }

      const now = new Date().toISOString();
      const actor = actorName || 'Ana (Compras & Suprimentos)';

      purchaseRequest.quote = {
        quotedAt: now,
        quotedBy: actor,
        totalCostCents,
        lineCostsCents,
        notes,
      };
      purchaseRequest.status = 'cotado';

      const { handoff, alreadyTransferred } = createOrderHandoff(store, attendance, {
        fromDesk: 'ana_compras',
        toDesk: 'mila_financeiro',
        reason: `Cotação do pedido de compra ${purchaseRequest.id} concluída.`,
        completedSummary: `Pedido ${purchaseRequest.id} cotado em R$ ${(totalCostCents / 100).toFixed(2)}.`,
        nextActionExpected: 'Conferir os itens cotados contra o catálogo e aprovar a compra.',
      });

      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor,
        stage: 'Pedido de Compra',
        action: 'Cotação enviada para a Mila (Financeiro & Compras)',
        details: `Pedido ${purchaseRequest.id} cotado em R$ ${(totalCostCents / 100).toFixed(2)}.`,
      });
      attendance.updatedAt = now;

      saveStore(store);
      if (!alreadyTransferred) {
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: now,
          sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
          attendance,
        });
      }
      res.json({ ok: true, purchaseRequest, handoff, attendance });
    } catch (err) {
      console.error('Erro ao devolver cotação do pedido de compra:', err);
      res.status(500).json({ error: 'Erro ao devolver cotação do pedido de compra.' });
    }
  });

  // Cancela um pedido de compra travado (ex.: itens sem cadastro no catálogo que
  // nunca saem de "aguardando cotação") — só marca status: 'cancelado' e registra
  // o motivo no histórico; nunca apaga o registro (mantém rastro de que existiu e
  // por que foi cancelado). Só permite cancelar enquanto ainda está aguardando
  // cotação — depois de cotado/aprovado, cancelar seria apagar uma decisão
  // financeira já tomada, o que precisa de outro fluxo (não este).
  app.post('/api/attendances/:id/purchase-requests/:requestId/cancel', (req, res) => {
    try {
      const store = loadStore();
      const { id, requestId } = req.params;
      const { reason, actorName } = req.body as { reason?: string; actorName?: string };

      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      const purchaseRequest = (attendance.purchaseRequests || []).find((pr) => pr.id === requestId);
      if (!purchaseRequest) {
        res.status(404).json({ error: 'Pedido de compra não encontrado.' });
        return;
      }
      if (purchaseRequest.status !== 'aguardando_cotacao') {
        res.status(400).json({
          error: `Este pedido está em estado "${purchaseRequest.status}" — só é possível cancelar um pedido ainda aguardando cotação.`,
        });
        return;
      }
      if (!reason || !reason.trim()) {
        res.status(400).json({ error: 'Informe o motivo do cancelamento.' });
        return;
      }

      const now = new Date().toISOString();
      const actor = actorName || 'Ana (Compras & Suprimentos)';
      purchaseRequest.status = 'cancelado';

      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor,
        stage: 'Pedido de Compra',
        action: 'Pedido de compra cancelado',
        details: `Pedido ${purchaseRequest.id} cancelado — ${reason.trim()}`,
      });
      attendance.updatedAt = now;

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, purchaseRequest, attendance });
    } catch (err) {
      console.error('Erro ao cancelar pedido de compra:', err);
      res.status(500).json({ error: 'Erro ao cancelar pedido de compra.' });
    }
  });

  // Mila aprova a compra cotada pela Ana — aprovação financeira humana genuína,
  // nunca automática (compra/pagamento sempre exige confirmação de quem é
  // responsável, mesmo com o resto do fluxo rodando sozinho). Só depois disso o
  // atendimento segue para a Helena acompanhar.
  app.post('/api/attendances/:id/purchase-requests/:requestId/approve', (req, res) => {
    try {
      const store = loadStore();
      const { id, requestId } = req.params;
      const { approvedBy, notes } = req.body as { approvedBy?: string; notes?: string };

      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      const purchaseRequest = (attendance.purchaseRequests || []).find((pr) => pr.id === requestId);
      if (!purchaseRequest) {
        res.status(404).json({ error: 'Pedido de compra não encontrado.' });
        return;
      }
      if (purchaseRequest.status !== 'cotado') {
        res.status(400).json({
          error: `Este pedido está em estado "${purchaseRequest.status}" — só é possível aprovar um pedido já cotado.`,
        });
        return;
      }
      if (!approvedBy || !approvedBy.trim()) {
        res.status(400).json({ error: 'É obrigatório identificar quem está aprovando a compra (approvedBy).' });
        return;
      }

      const now = new Date().toISOString();
      purchaseRequest.status = 'aprovado';
      purchaseRequest.financialApproval = {
        approvedAt: now,
        approvedBy: approvedBy.trim(),
        notes: notes?.trim() || undefined,
      };

      // Compra de reposição de estoque (Henrique) volta pra ele iniciar a produção
      // assim que o material físico chegar — nunca pra Helena, que só acompanha
      // (ver mesa da Helena). Reforma/Fabricação seguem pra Helena normalmente.
      const destinationDesk: DepartmentId = attendance.isInternalProduction ? 'henrique_producao' : 'supervisora_geral';
      const destinationAction = attendance.isInternalProduction
        ? 'Material aprovado para compra — iniciar a produção assim que o material físico chegar na oficina.'
        : 'Acompanhar a execução da reforma com materiais já aprovados.';

      const { handoff, alreadyTransferred } = createOrderHandoff(store, attendance, {
        fromDesk: 'mila_financeiro',
        toDesk: destinationDesk,
        reason: `Compra do pedido ${purchaseRequest.id} aprovada por ${approvedBy.trim()}.`,
        completedSummary: `Pedido ${purchaseRequest.id} (R$ ${((purchaseRequest.quote?.totalCostCents || 0) / 100).toFixed(2)}) aprovado para compra.`,
        nextActionExpected: destinationAction,
      });

      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: approvedBy.trim(),
        stage: 'Pedido de Compra',
        action: 'Compra aprovada pela Mila (Financeiro & Compras)',
        details: `Pedido ${purchaseRequest.id} aprovado${notes ? ` — "${notes.trim()}"` : ''}.`,
      });
      attendance.updatedAt = now;

      saveStore(store);
      if (!alreadyTransferred) {
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: now,
          sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
          attendance,
        });
      }
      res.json({ ok: true, purchaseRequest, handoff, attendance });
    } catch (err) {
      console.error('Erro ao aprovar pedido de compra:', err);
      res.status(500).json({ error: 'Erro ao aprovar pedido de compra.' });
    }
  });

  // Mesa do Tapeceiro Técnico — prepara o plano técnico a partir da avaliação revisada do
  // Pedro (Reforma) ou da ficha técnica revisada do Lucas (Fabricação). Sem IA: deriva
  // determinísticamente, sem inventar medida/encaixe/preço. Edição manual de componentes e
  // materiais usa a rota genérica PUT /api/attendances/:id, como no restante do app.
  app.post('/api/attendances/:id/technical-plan/prepare', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const { actorName } = req.body as { actorName?: string };
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }

      const now = new Date().toISOString();
      const actor = actorName || 'Tapeceiro Técnico';
      const existing = attendance.manufacturingData;
      let detailsForLog = '';

      if (attendance.orderType === 'Fabricação') {
        const sourceComponents = existing?.components || [];
        if (!existing || sourceComponents.length === 0) {
          res.status(400).json({
            error:
              'Lucas ainda não preparou a ficha técnica deste projeto (nenhum componente cadastrado). Prepare a ficha técnica na mesa de Projetos e Fabricação antes.',
          });
          return;
        }
        const signature = JSON.stringify(
          sourceComponents.map((c) => [c.code, c.dimensionsCm, c.quantityPerUnit, c.totalQuantity])
        );
        const sourceMaterials = existing.materialRequirements || existing.materials || [];

        if (existing.planStatus === 'Liberado pelo responsável' && existing.planSourceComponentsSignature !== signature) {
          attendance.technicalPlanRevisions = [...(attendance.technicalPlanRevisions || []), existing];
          attendance.manufacturingData = {
            ...existing,
            version: bumpPlanVersion(existing.version),
            planStatus: computeInitialPlanStatus(sourceMaterials, sourceComponents),
            planOrderType: 'Fabricação',
            planSourceComponentsSignature: signature,
            planPreparedByName: actor,
            planPreparedAt: now,
            planLiberatedByName: undefined,
            planLiberatedAt: undefined,
          };
          detailsForLog = `Ficha do Lucas mudou após liberação — nova revisão ${attendance.manufacturingData.version} criada.`;
        } else if (!existing.planStatus) {
          existing.planStatus = computeInitialPlanStatus(sourceMaterials, sourceComponents);
          existing.planOrderType = 'Fabricação';
          existing.planSourceComponentsSignature = signature;
          existing.planPreparedByName = actor;
          existing.planPreparedAt = now;
          detailsForLog = `Plano técnico iniciado a partir da ficha do Lucas com ${sourceComponents.length} componente(s).`;
        } else {
          detailsForLog = 'Plano técnico já em preparação; nenhuma mudança estrutural detectada na ficha do Lucas.';
        }
      } else {
        const tier = attendance.selectedProposalTier;
        if (!tier) {
          res.status(400).json({
            error: 'Nenhuma proposta selecionada ainda. Escolha a proposta com o Pedro antes de preparar o plano técnico.',
          });
          return;
        }
        const lists = attendance.materialsLists || [];
        const latestList = lists[lists.length - 1];
        if (!latestList || latestList.proposalTier !== tier) {
          res.status(400).json({
            error: 'Prepare a lista de materiais da reforma com o Pedro (mesa de Avaliação Técnica) antes de preparar o plano técnico.',
          });
          return;
        }

        const derivedComponents = buildComponentsFromReuseItems(attendance);
        const derivedMaterials = buildMaterialsFromReformList(latestList, store.materials);

        if (!existing) {
          attendance.manufacturingData = {
            id: `mfg-${attendance.id}`,
            modelName: attendance.furnitureType || 'Reforma de estofado',
            version: 'v1.0',
            components: derivedComponents,
            materialRequirements: derivedMaterials,
            materials: derivedMaterials,
            assemblyManual: buildDraftAssemblyManual(attendance, now),
            qualityCheckpoints: [],
            planStatus: computeInitialPlanStatus(derivedMaterials, derivedComponents),
            planOrderType: 'Reforma',
            planSourceProposalTier: tier,
            planPreparedByName: actor,
            planPreparedAt: now,
          };
          detailsForLog = `Plano técnico criado a partir da avaliação do Pedro (proposta ${tier}) com ${derivedComponents.length} componente(s) e ${derivedMaterials.length} material(is).`;
        } else if (existing.planStatus === 'Liberado pelo responsável' && existing.planSourceProposalTier !== tier) {
          attendance.technicalPlanRevisions = [...(attendance.technicalPlanRevisions || []), existing];
          attendance.manufacturingData = {
            id: `mfg-${attendance.id}`,
            modelName: attendance.furnitureType || 'Reforma de estofado',
            version: bumpPlanVersion(existing.version),
            components: derivedComponents,
            materialRequirements: derivedMaterials,
            materials: derivedMaterials,
            assemblyManual: buildDraftAssemblyManual(attendance, now),
            qualityCheckpoints: [],
            planStatus: computeInitialPlanStatus(derivedMaterials, derivedComponents),
            planOrderType: 'Reforma',
            planSourceProposalTier: tier,
            planPreparedByName: actor,
            planPreparedAt: now,
          };
          detailsForLog = `Proposta mudou após liberação (agora ${tier}) — nova revisão ${attendance.manufacturingData.version} criada.`;
        } else {
          // Mesma proposta: mescla preservando edições manuais já feitas pelo tapeceiro.
          const existingComponentsById = new Map((existing.components || []).map((c) => [c.id, c]));
          const mergedComponents = derivedComponents.map((derived) => {
            const prev = existingComponentsById.get(derived.id);
            if (!prev) return derived;
            if (prev.reformStatus !== derived.reformStatus) return derived;
            return { ...prev, name: derived.name, specification: prev.specification };
          });
          const derivedComponentIds = new Set(derivedComponents.map((c) => c.id));
          const keptManualComponents = (existing.components || []).filter((c) => !derivedComponentIds.has(c.id));

          const existingMaterialsById = new Map(
            (existing.materialRequirements || existing.materials || []).map((m) => [m.id, m])
          );
          const mergedMaterials = derivedMaterials.map((derived) => {
            const prev = existingMaterialsById.get(derived.id);
            if (!prev) return derived;
            return { ...prev, materialName: derived.materialName, name: derived.name };
          });
          const derivedMaterialIds = new Set(derivedMaterials.map((m) => m.id));
          const keptManualMaterials = (existing.materialRequirements || existing.materials || []).filter(
            (m) => !derivedMaterialIds.has(m.id)
          );

          const finalComponents = [...mergedComponents, ...keptManualComponents];
          const finalMaterials = [...mergedMaterials, ...keptManualMaterials];
          existing.components = finalComponents;
          existing.materialRequirements = finalMaterials;
          existing.materials = finalMaterials;
          detailsForLog = 'Plano técnico atualizado a partir da avaliação revisada; edições manuais preservadas.';
        }
      }

      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor,
        stage: 'Tapeceiro Técnico',
        action: 'Plano técnico preparado/atualizado',
        details: detailsForLog,
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, attendance });
    } catch (err) {
      console.error('Erro ao preparar plano técnico:', err);
      res.status(500).json({ error: 'Erro ao preparar plano técnico.' });
    }
  });

  // Libera o plano técnico para execução — exige revisão humana e bloqueia se houver
  // pendência de medição/quantidade (nunca libera com dado inventado).
  app.post('/api/attendances/:id/technical-plan/release', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const { reviewerName } = req.body as { reviewerName?: string };
      const attendance = store.attendances.find((a) => a.id === id);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      const plan = attendance.manufacturingData;
      if (!plan) {
        res.status(400).json({ error: 'Nenhum plano técnico preparado ainda.' });
        return;
      }
      if (!reviewerName || !reviewerName.trim()) {
        res.status(400).json({ error: 'Informe o nome do responsável pela revisão antes de liberar.' });
        return;
      }

      const materials = plan.materialRequirements || plan.materials || [];
      const pendingMaterials = materials.filter(
        (m) => m.toPurchaseQuantity == null && m.totalRequired == null && m.totalOrderRequirement == null
      );
      const pendingComponents = (plan.components || []).filter(
        (c) =>
          c.reformStatus === 'Aguardar desmontagem' ||
          (c.dimensionsCm.length == null && c.dimensionsCm.width == null && c.dimensionsCm.thickness == null)
      );
      if (pendingMaterials.length > 0 || pendingComponents.length > 0) {
        res.status(400).json({
          error: 'Não é possível liberar: há medidas ou quantidades pendentes de revisão.',
          pendingMaterials: pendingMaterials.map((m) => m.materialName || m.name || m.id),
          pendingComponents: pendingComponents.map((c) => `${c.code} — ${c.name}`),
        });
        return;
      }

      const now = new Date().toISOString();
      plan.planStatus = 'Liberado pelo responsável';
      plan.planLiberatedByName = reviewerName.trim();
      plan.planLiberatedAt = now;
      plan.version = bumpPlanVersion(plan.version);
      plan.cuttingPlanStatus = 'Pendente de mapa visual';
      attendance.manufacturingData = plan;
      attendance.updatedAt = now;
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: reviewerName.trim(),
        stage: 'Tapeceiro Técnico',
        action: 'Plano técnico liberado para execução',
        details: `Revisão ${plan.version} liberada por ${reviewerName.trim()}.`,
      });

      // Só para Fabricação Nova: a liberação JÁ é a aprovação humana genuína que
      // faltava (checou pendência de medida/quantidade acima) — envia o pedido de
      // compra pra Ana automaticamente, substituindo o antigo financialHandoffStatus
      // que só ficava escrito "Aguardando integração financeira" sem nunca integrar
      // nada de verdade. Reforma NÃO passa por aqui: já tem seu próprio caminho
      // automático via Pedro + "Lista aprovada", testado nesta sessão — fazer os
      // dois mandaria duas cotações para o mesmo pedido.
      if (attendance.orderType === 'Fabricação') {
        const purchaseResult = createPurchaseRequestForManufacturingProject(store, attendance, {
          sourcingNotes: 'Enviado automaticamente ao liberar o plano técnico de fabricação.',
          actor: reviewerName.trim(),
        });
        if (purchaseResult.ok) {
          plan.purchasingHandoffStatus = 'Encaminhado para Compras';
          plan.purchasingHandoffAt = now;
        } else {
          plan.financialHandoffStatus = 'Aguardando integração financeira';
        }
      } else {
        plan.financialHandoffStatus = 'Aguardando integração financeira';
      }

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance,
      });
      res.json({ ok: true, attendance });
    } catch (err) {
      console.error('Erro ao liberar plano técnico:', err);
      res.status(500).json({ error: 'Erro ao liberar plano técnico.' });
    }
  });

  // 1 & 6 & 7. Central AI Service (Claude): Analyze Defects by Area (sending actual image binaries)
  app.post('/api/ai/analyze-defects', async (req, res) => {
    try {
      const store = loadStore();
      const { attendanceId } = req.body as { attendanceId: string };
      const attendance = store.attendances.find((a) => a.id === attendanceId);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }

      if (attendance.orderType === 'Fabricação') {
        res.status(400).json({
          error:
            'Este pedido é de Fabricação Nova (Mesa do Lucas) e utiliza a Análise de Projeto e Modelo, sem avaliação de defeitos ou danos de móvel antigo.',
        });
        return;
      }

      const savedPhotos = attendance.photos.filter((p) => p.uploadStatus === 'saved');
      if (savedPhotos.length === 0) {
        res.status(400).json({
          error:
            'Nenhuma foto salva neste atendimento. Adicione ao menos uma foto antes de executar a análise por IA.',
        });
        return;
      }

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      let loadedImagesCount = 0;
      for (const photo of savedPhotos) {
        const resolved = await resolvePhotoBase64(photo.imageUrl);
        if (resolved) {
          loadedImagesCount++;
          parts.push({
            text: `Foto Identificador: ${photo.code} | Categoria: ${photo.category} | Móvel: ${photo.furnitureLabel} | Legenda informada: ${photo.caption || 'Sem legenda'}`,
          });
          parts.push({
            inlineData: {
              mimeType: resolved.mimeType,
              data: resolved.data,
            },
          });
        }
      }

      if (loadedImagesCount === 0) {
        res.status(400).json({
          error:
            'Não foi possível ler os arquivos binários das imagens vinculadas ao atendimento. Reenvie as fotos e tente novamente.',
        });
        return;
      }

      const contextText = `
DADOS DO ATENDIMENTO (${attendance.attendanceNumber}):
- Cliente: ${attendance.clientName || 'não informado'}
- Tipo de móvel: ${attendance.furnitureType || 'não informado'}
- Quantidade de peças: ${attendance.piecesCount || 'não informado'}
- Medidas aproximadas: ${attendance.approxMeasurements || 'não informado'}
- Tempo de uso: ${attendance.usageTime || 'não informado'}
- Defeitos relatados pelo cliente: ${attendance.reportedDefects || 'não informado'}
- Serviço desejado: ${attendance.desiredService || 'não informado'}
- Reformas anteriores: ${attendance.previousReforms || 'não informado'}
- Preferência de tecido e conforto: ${attendance.fabricAndComfortPreference || 'não informado'}
- Observações: ${attendance.notes || 'não informado'}
- Referência direita/esquerda adotada: ${attendance.leftRightReference || 'Olhando o móvel de frente'}

TAREFA:
Examine as ${loadedImagesCount} imagens reais enviadas acima e gere o RELATÓRIO PRELIMINAR DE DEFEITOS POR ÁREA cobrindo obrigatoriamente todas as 11 áreas:
1. "Estrutura"
2. "Base e pés"
3. "Assento"
4. "Encosto"
5. "Braços"
6. "Tecido e costuras"
7. "Espumas e enchimentos"
8. "Percintas, molas e sustentação"
9. "Ferragens"
10. "Mecanismos retráteis ou reclináveis"
11. "Forro inferior e acabamentos"

Para cada área:
- Cite explicitamente o código da foto (ex: "Foto F-01", "Foto F-02") onde o problema foi observado ou se foi "Relatado pelo cliente" ou se a área está encoberta/ausente nas fotos.
- Use rigorosamente os valores permitidos em "origin" e "severity".
- Liste todas as limitações visuais das fotos e quais fotos adicionais devem ser solicitadas ao cliente ou à oficina.`;

      parts.push({ text: contextText });

      const customDefectRules = store.settings.defectAgentCustomInstructions?.trim();
      const defectSystemInstruction = customDefectRules
        ? `${ANALYST_SYSTEM_INSTRUCTION}\n\nDIRETRIZES ESPECÍFICAS DO AGENTE VISTORIADOR DE DEFEITOS (CASTROS INTERIORES):\n${customDefectRules}`
        : ANALYST_SYSTEM_INSTRUCTION;

      const { response, usedModel: modelName } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts,
        systemInstruction: defectSystemInstruction,
        lockKey: `defects:${attendance.id}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            leftRightReference: {
              type: Type.STRING,
              description:
                'Referência clara adotada para direita e esquerda (ex: Olhando o móvel de frente).',
            },
            preliminarySummary: {
              type: Type.STRING,
              description:
                'Resumo técnico preliminar objetivo da análise das fotos e relatos.',
            },
            findings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  area: {
                    type: Type.STRING,
                    description: 'Uma das 11 áreas obrigatórias do móvel.',
                  },
                  defectOrSuspicion: {
                    type: Type.STRING,
                    description: 'Descrição técnica do defeito observado, suspeita ou limitação.',
                  },
                  evidenceAndPhoto: {
                    type: Type.STRING,
                    description: 'Referência à foto (ex: Foto F-01) e evidência visual ou relato.',
                  },
                  origin: {
                    type: Type.STRING,
                    description:
                      'Valores aceitos: "Observado na foto", "Relatado pelo cliente", "Suspeita a confirmar", "Confirmado pela oficina", "Não avaliável".',
                  },
                  severity: {
                    type: Type.STRING,
                    description:
                      'Valores aceitos: "Leve", "Moderada", "Grave", "Não avaliável".',
                  },
                  suggestedService: {
                    type: Type.STRING,
                    description: 'Serviço técnico sugerido ou condicionado à inspeção.',
                  },
                  requiredVerification: {
                    type: Type.STRING,
                    description: 'Verificação presencial ou foto adicional necessária na oficina.',
                  },
                },
                required: [
                  'area',
                  'defectOrSuspicion',
                  'evidenceAndPhoto',
                  'origin',
                  'severity',
                  'suggestedService',
                  'requiredVerification',
                ],
              },
            },
            analysisLimitations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Lista de limitações técnicas (áreas cobertas, iluminação, componentes internos ocultos).',
            },
            requestedAdditionalPhotos: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description:
                'Fotos específicas necessárias para completar a avaliação visual.',
            },
            furnitureModelIdentification: {
              type: Type.OBJECT,
              description: 'Identificação descritiva da configuração/modelo do móvel a partir das fotos.',
              properties: {
                configuration: {
                  type: Type.STRING,
                  description: 'Ex: "sofá retrátil 3 lugares, módulo chaise". "A confirmar" se não verificável.',
                },
                seatsCount: { type: Type.STRING, description: 'Número de lugares/assentos, ou "A confirmar".' },
                armsShape: { type: Type.STRING, description: 'Formato dos braços, ou "A confirmar".' },
                backrestShape: { type: Type.STRING, description: 'Formato do encosto, ou "A confirmar".' },
                baseAndFeetShape: { type: Type.STRING, description: 'Formato da base e pés, ou "A confirmar".' },
                origin: {
                  type: Type.STRING,
                  description:
                    'Valores aceitos: "Observado na foto", "Relatado pelo cliente", "Suspeita a confirmar", "Confirmado pela oficina", "Não avaliável".',
                },
              },
              required: ['configuration', 'seatsCount', 'armsShape', 'backrestShape', 'baseAndFeetShape', 'origin'],
            },
          },
          required: [
            'leftRightReference',
            'preliminarySummary',
            'findings',
            'analysisLimitations',
            'requestedAdditionalPhotos',
            'furnitureModelIdentification',
          ],
        },
      });

      const rawText = response.text;
      if (!rawText) {
        throw new Error('O modelo de IA retornou uma resposta vazia.');
      }

      const parsed = JSON.parse(rawText) as {
        leftRightReference: string;
        preliminarySummary: string;
        findings: Array<{
          area: string;
          defectOrSuspicion: string;
          evidenceAndPhoto: string;
          origin: string;
          severity: string;
          suggestedService: string;
          requiredVerification: string;
        }>;
        analysisLimitations: string[];
        requestedAdditionalPhotos: string[];
        furnitureModelIdentification?: {
          configuration: string;
          seatsCount: string;
          armsShape: string;
          backrestShape: string;
          baseAndFeetShape: string;
          origin: string;
        };
      };

      const validOrigins = [
        'Observado na foto',
        'Relatado pelo cliente',
        'Suspeita a confirmar',
        'Confirmado pela oficina',
        'Não avaliável',
      ];
      const validSeverities = ['Leve', 'Moderada', 'Grave', 'Não avaliável'];

      // Ensure all 11 mandatory areas exist and validate values
      const findingsMap = new Map<string, DefectFinding>();
      (parsed.findings || []).forEach((f, idx) => {
        const matchedArea =
          FURNITURE_AREAS.find((a) => a.toLowerCase() === f.area.trim().toLowerCase()) ||
          FURNITURE_AREAS[idx % FURNITURE_AREAS.length];
        const origin = validOrigins.includes(f.origin)
          ? (f.origin as DefectFinding['origin'])
          : 'Suspeita a confirmar';
        const severity = validSeverities.includes(f.severity)
          ? (f.severity as DefectFinding['severity'])
          : 'Não avaliável';

        findingsMap.set(matchedArea, {
          id: `df-${Date.now()}-${idx}`,
          area: matchedArea,
          defectOrSuspicion: f.defectOrSuspicion || 'Não avaliável apenas pelas fotos atuais.',
          evidenceAndPhoto: f.evidenceAndPhoto || 'Sem foto específica da área',
          origin,
          severity,
          suggestedService: f.suggestedService || 'Aguardar inspeção presencial na oficina',
          requiredVerification:
            f.requiredVerification || 'Inspeção presencial na oficina após abertura',
          reviewStatus: 'Preliminar',
        });
      });

      const completeFindings: DefectFinding[] = FURNITURE_AREAS.map((area, idx) => {
        const existing = findingsMap.get(area);
        if (existing) return existing;
        return {
          id: `df-${Date.now()}-fallback-${idx}`,
          area,
          defectOrSuspicion: 'Área não visível nas fotografias atuais.',
          evidenceAndPhoto: 'Sem evidência fotográfica direta desta área',
          origin: 'Não avaliável',
          severity: 'Não avaliável',
          suggestedService: 'Avaliar durante inspeção presencial na oficina',
          requiredVerification: `Enviar foto da área (${area}) ou inspecionar na oficina`,
          reviewStatus: 'Preliminar',
        };
      });

      const modelIdentificationRaw = parsed.furnitureModelIdentification;
      const modelIdentificationOrigin = modelIdentificationRaw && validOrigins.includes(modelIdentificationRaw.origin)
        ? (modelIdentificationRaw.origin as InformationOrigin)
        : 'Suspeita a confirmar';
      attendance.furnitureModelIdentification = {
        configuration: modelIdentificationRaw?.configuration || 'A confirmar na oficina',
        seatsCount: modelIdentificationRaw?.seatsCount || 'A confirmar na oficina',
        armsShape: modelIdentificationRaw?.armsShape || 'A confirmar na oficina',
        backrestShape: modelIdentificationRaw?.backrestShape || 'A confirmar na oficina',
        baseAndFeetShape: modelIdentificationRaw?.baseAndFeetShape || 'A confirmar na oficina',
        origin: modelIdentificationOrigin,
      };

      const now = new Date().toISOString();
      attendance.leftRightReference =
        parsed.leftRightReference || attendance.leftRightReference;
      attendance.aiPreliminarySummary = parsed.preliminarySummary;
      attendance.defectFindings = completeFindings;
      attendance.analysisLimitations = parsed.analysisLimitations || [];
      attendance.requestedAdditionalPhotos = parsed.requestedAdditionalPhotos || [];
      attendance.lastAiAnalysisAt = now;
      attendance.status = 'Análise preliminar concluída';
      attendance.reviewCompleted = false;
      attendance.staleness = {
        ...attendance.staleness,
        defectsAnalysisNeedsReview: false,
        responsibleReviewNeedsUpdate: true,
        reuseNeedsReview: true,
        proposalNeedsReview: true,
        opinionNeedsReview: true,
        staleReason:
          'Nova análise preliminar gerada por IA. Necessária revisão do responsável.',
      };
      attendance.auditHistory.unshift({
        id: `log-${Date.now()}`,
        timestamp: now,
        actor: `Agente Analista IA (${modelName})`,
        stage: 'Análise de defeitos',
        action: 'Análise preliminar de fotos concluída',
        details: `${loadedImagesCount} foto(s) analisada(s) e ${completeFindings.length} áreas examinadas.`,
      });
      attendance.updatedAt = now;

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: `IA Claude (${modelName})`,
        attendance,
      });
      res.json({ ok: true, attendance });
    } catch (error) {
      console.error('Erro na análise de defeitos:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Erro ao processar análise de imagens com IA.',
      });
    }
  });

  app.post('/api/ai/diagnose-gemini', async (req, res) => {
    try {
      const { response, usedModel } = await generateContentWithRetryAndFallback({
        preferredModel: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5',
        parts: [{ text: 'Teste de diagnóstico — responda apenas com {"ok": true}.' }],
        systemInstruction: 'Diagnostic test',
        responseSchema: { type: Type.OBJECT, properties: { ok: { type: Type.BOOLEAN } } },
      });
      res.json({ ok: true, model: usedModel, response: JSON.parse(response.text), keySuffix: process.env.ANTHROPIC_API_KEY?.slice(-4) });
    } catch (err: any) {
      console.error('DIAGNOSTIC ERROR:', err);
      res.status(err.status || 500).json({
        message: err.message,
        status: err.status,
        keySuffix: process.env.ANTHROPIC_API_KEY?.slice(-4),
        requestDetails: { model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5' },
      });
    }
  });

  app.post('/api/ai/verify-firestore', async (req, res) => {
    try {
      await db.collection('test').doc('diag').set({ test: 'ok', timestamp: new Date() });
      const doc = await db.collection('test').doc('diag').get();
      res.json({ ok: true, data: doc.data() });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/ai/analyze-reuse', async (req, res) => {
    try {
      const store = loadStore();
      const { attendanceId } = req.body as { attendanceId: string };
      const attendance = store.attendances.find((a) => a.id === attendanceId);
      if (!attendance) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }

      if (attendance.orderType === 'Fabricação') {
        res.status(400).json({
          error:
            'Este pedido é de Fabricação Nova e não possui análise de reaproveitamento de componentes antigos.',
        });
        return;
      }

      const result = await runReuseAnalysisForAttendance(store, attendance);
      if (!result.ok) {
        res.status(500).json({ error: result.errorMessage });
        return;
      }

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: new Date().toISOString(),
        sourceStationName: `IA Claude (${result.modelName})`,
        attendance,
      });
      res.json({ ok: true, attendance });
    } catch (error) {
      console.error('Erro na avaliação de reaproveitamento:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Erro ao processar avaliação de reaproveitamento com IA.',
      });
    }
  });

  // Agente Lucas: Análise de Projeto & Modelo de Fabricação Nova (utilizando imagens reais de referência)
  app.post('/api/ai/analyze-manufacturing-project', async (req, res) => {
    try {
      const store = loadStore();
      const { attendanceId } = req.body as { attendanceId: string };
      const attendance = store.attendances.find((a) => a.id === attendanceId);
      if (!attendance) {
        res.status(404).json({ error: 'Pedido de fabricação não encontrado.' });
        return;
      }

      const savedPhotos = attendance.photos.filter((p) => p.uploadStatus === 'saved');
      if (savedPhotos.length === 0) {
        res.status(400).json({
          error:
            'Nenhuma foto de referência anexada. Adicione ao menos uma imagem do modelo ou desenho antes de solicitar a análise do Lucas IA.',
        });
        return;
      }

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      let loadedImagesCount = 0;
      for (const photo of savedPhotos) {
        const resolved = await resolvePhotoBase64(photo.imageUrl);
        if (resolved) {
          loadedImagesCount++;
          parts.push({
            text: `Foto de Referência [${photo.code}] (${photo.category}) - Móvel: ${photo.furnitureLabel} - Legenda: ${photo.caption || 'Sem legenda'}`,
          });
          parts.push({
            inlineData: {
              mimeType: resolved.mimeType,
              data: resolved.data,
            },
          });
        }
      }

      if (loadedImagesCount === 0) {
        res.status(400).json({
          error: 'Não foi possível carregar os binários das imagens de referência anexadas. Verifique as fotos e tente novamente.',
        });
        return;
      }

      // Catálogo real da oficina, no MESMO formato já usado em
      // /materials-list/prepare-fabrication — achado real: esta rota (Análise do
      // Lucas, Etapa 3) nunca recebia o catálogo real, então a IA propunha
      // "Espuma D26", "Madeira maciça", "Grampos de fixação" etc. puramente da sua
      // própria bagagem genérica do ramo, sem saber que a oficina só trabalha com
      // D28 (em várias espessuras) e não tem esses outros itens. O vínculo
      // automático (resolveMaterialCatalogLink) continua existindo como rede de
      // segurança depois, mas sem o catálogo aqui a IA nem tenta usar os nomes
      // certos pra começo de conversa.
      const truncate = (s: string, max: number) => (s.length > max ? `${s.slice(0, max)}…` : s);
      const catalogLines = store.materials
        .slice(0, 80)
        .map((m) => `- ${m.name}${m.specification ? ` (${truncate(m.specification, 60)})` : ''} | unidade: ${m.unit}`)
        .join('\n');

      const briefingContext = `
DADOS DO PEDIDO DE FABRICAÇÃO SOB MEDIDA (${attendance.attendanceNumber}):
- Cliente: ${attendance.clientName || 'Não informado'}
- Tipo de Estofado: ${attendance.furnitureType || 'Estofado sob medida'}
- Quantidade do Lote: ${attendance.piecesCount || '1 unidade'}
- Medidas Desejadas pelo Cliente: ${attendance.approxMeasurements || 'A definir'}
- Acabamento e Conforto Solicitados: ${attendance.fabricAndComfortPreference || 'A definir'}
- Especificações do Briefing: ${attendance.desiredService || 'Fabricação própria artesanal sob medida'}
- Notas da Oficina: ${attendance.notes || 'Sem observações'}

CATÁLOGO REAL DE MATÉRIA-PRIMA DA OFICINA (a Castros Interiores só compra e trabalha com estes itens — NÃO existe nenhum outro tipo, densidade, bitola ou acabamento além do que está listado aqui):
${catalogLines || '(catálogo vazio no momento)'}

TAREFA DO ENGENHEIRO DE PROJETOS LUCAS (CASTROS INTERIORES):
Examine as ${loadedImagesCount} imagens reais de referência anexadas acima e estruture o PROJETO TÉCNICO PRELIMINAR DE FABRICAÇÃO:

REGRAS DE CONFIABILIDADE TÉCNICA (INVIOLÁVEIS):
1. A foto é apenas referência para reproduzir a aparência estética do modelo.
2. DISTINGUA RIGOROSAMENTE as 4 fontes de informação:
   - "analise_imagem": o que é estritamente visível na foto (formato do braço, almofadas soltas ou fixas, rodapé ou pés, vivos de acabamento).
   - "informado_cliente" ou "informado_oficina": o que foi explicitamente informado no briefing.
   - "calculado": derivado geometricamente a partir de dados confirmados.
   - "proposta_pendente": TODAS as medidas internas, bitolas de madeira maciça, densidades de espuma (ex: D28 ou D33) e componentes não validados na bancada.
3. JAMAIS afirme conhecer medidas exatas, construção interna, ferragens ocultas ou resistência estrutural apenas pela foto.
4. NUNCA faça perguntas ou gere resultados sobre desgaste, defeitos, reaproveitamento ou danos ocultos (este pedido é FABRICAÇÃO NOVA DO ZERO).
5. Solicite formalmente todas as informações técnicas faltantes (perguntas para o cliente ou marceneiro).
6. Para tecidos, considere a largura útil comercial padrão de 1,40m e perdas justificadas entre 10% e 15%. Para espumas e madeira, registre a especificação técnica proposta pendente de validação.
7. MATÉRIA-PRIMA — USE EXCLUSIVAMENTE O CATÁLOGO ACIMA: ao propor "proposedMaterials" (e a especificação de "proposedComponents"), escolha nome/densidade/bitola/espessura EXATAMENTE como aparecem no catálogo acima (ex.: se a oficina só tem espuma D28 em 1cm/2cm/3cm/5cm/7cm/10cm, nunca proponha "D26", "D33" ou qualquer densidade/espessura que não esteja na lista). Quando a espessura/medida ideal para esta peça não estiver clara pela foto, escolha a opção do catálogo mais plausível e deixe "proposta_pendente" para confirmação da oficina — nunca invente um item que não está no catálogo acima só porque é comum no ramo.
`;

      parts.push({ text: briefingContext });

      const LUCAS_SYSTEM_INSTRUCTION = `Você é o AGENTE LUCAS — Engenheiro de Projetos e Fabricação de Produtos Novos da Castros Interiores.
Sua missão é desenvolver a ficha técnica do modelo, lista de peças numeradas com medidas em centímetros (a Castros Interiores não trabalha com milímetros), plano de corte preliminar de tecidos e espumas, e manual de fabricação sequencial em 12 etapas para a marcenaria e tapeçaria.
Você é técnico, meticuloso e nunca inventa dados de estrutura interna como conhecidos apenas por fotografia.`;

      const { response, usedModel } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts,
        systemInstruction: LUCAS_SYSTEM_INSTRUCTION,
        lockKey: `mfg_project:${attendance.id}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            projectTitle: { type: Type.STRING },
            visibleFeatures: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Características estéticas visíveis nas fotos de referência.',
            },
            missingTechnicalInformation: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Perguntas e dados técnicos que precisam ser confirmados com o cliente ou oficina.',
            },
            dimensionsProposal: {
              type: Type.OBJECT,
              properties: {
                widthMm: { type: Type.NUMBER },
                depthMm: { type: Type.NUMBER },
                heightMm: { type: Type.NUMBER },
                seatHeightMm: { type: Type.NUMBER },
                seatDepthMm: { type: Type.NUMBER },
                notes: { type: Type.STRING },
              },
              required: ['widthMm', 'depthMm', 'heightMm', 'seatHeightMm'],
            },
            proposedComponents: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  name: { type: Type.STRING },
                  componentType: {
                    type: Type.STRING,
                    description: 'Madeira, Espuma, Revestimento, Ferragem, Sustentação ou Acessório',
                  },
                  lengthCm: { type: Type.NUMBER },
                  widthCm: { type: Type.NUMBER },
                  thicknessCm: { type: Type.NUMBER },
                  specification: { type: Type.STRING },
                  quantityPerUnit: { type: Type.NUMBER },
                  source: {
                    type: Type.STRING,
                    description: 'analise_imagem, informado_oficina, calculado ou proposta_pendente',
                  },
                },
                required: [
                  'code',
                  'name',
                  'componentType',
                  'lengthCm',
                  'widthCm',
                  'thicknessCm',
                  'specification',
                  'quantityPerUnit',
                  'source',
                ],
              },
            },
            proposedMaterials: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  code: { type: Type.STRING },
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  consumptionUnit: { type: Type.STRING },
                  requiredPerProduct: { type: Type.NUMBER },
                  usableWidthMeters: { type: Type.NUMBER },
                  justifiedLossPercent: { type: Type.NUMBER },
                  specification: { type: Type.STRING },
                  source: { type: Type.STRING },
                },
                required: [
                  'code',
                  'name',
                  'category',
                  'consumptionUnit',
                  'requiredPerProduct',
                  'specification',
                  'source',
                ],
              },
            },
            technicalDraftNotes: { type: Type.STRING },
          },
          required: [
            'projectTitle',
            'visibleFeatures',
            'missingTechnicalInformation',
            'dimensionsProposal',
            'proposedComponents',
            'proposedMaterials',
            'technicalDraftNotes',
          ],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const now = new Date().toISOString();

      // Normalizar número de unidades do lote
      const unitsMatch = attendance.piecesCount?.match(/\d+/);
      const unitsCount = unitsMatch ? Math.max(1, parseInt(unitsMatch[0], 10)) : 1;

      // Montar objeto de projeto técnico sem dados inventados
      const currentMfg = attendance.manufacturingData || {
        id: `mfg-${Date.now()}`,
        modelName: attendance.furnitureType || 'Estofado Sob Encomenda',
        productCategory: 'Sofá Fixo' as const,
        unitsCount,
        version: 'v1.0-rascunho',
        technicalDraftStatus: 'rascunho_tecnico' as const,
        dimensions: {
          widthCm: 160,
          depthCm: 88,
          heightCm: 92,
          seatHeightCm: 45,
          seatDepthCm: 55,
          armWidthCm: 15,
          rawText: '',
          source: 'proposta_pendente' as const,
        },
        finishingWishes: attendance.fabricAndComfortPreference || '',
        workshopMethodNotes: '',
        referencePhotos: [],
        components: [],
        materials: [],
        assemblyManual: {
          modelName: attendance.furnitureType || 'Estofado Sob Encomenda',
          version: 'v1.0-rascunho',
          status: 'rascunho_tecnico' as const,
          lastUpdatedAt: now,
          referenceImages: [],
          steps: [],
          generalPreparationNotes: '',
          finalInspectionCriteria: '',
        },
        qualityCheckpoints: [],
      };

      const existingDims = currentMfg.dimensions || {
        widthCm: null,
        depthCm: null,
        heightCm: null,
        seatHeightCm: null,
        seatDepthCm: null,
        armWidthCm: 15,
        rawText: '',
        source: 'informado_cliente' as const,
      };
      const dp = parsed.dimensionsProposal || {};
      currentMfg.dimensions = {
        widthCm: dp.widthMm ? Math.round(dp.widthMm / 10) : existingDims.widthCm,
        depthCm: dp.depthMm ? Math.round(dp.depthMm / 10) : existingDims.depthCm,
        heightCm: dp.heightMm ? Math.round(dp.heightMm / 10) : existingDims.heightCm,
        seatHeightCm: dp.seatHeightMm ? Math.round(dp.seatHeightMm / 10) : existingDims.seatHeightCm,
        seatDepthCm: dp.seatDepthMm ? Math.round(dp.seatDepthMm / 10) : existingDims.seatDepthCm,
        armWidthCm: existingDims.armWidthCm || 15,
        rawText: `${dp.widthMm || 1600} x ${dp.depthMm || 880} x ${dp.heightMm || 920} mm (proposta pendente de validação)`,
        source: 'proposta_pendente',
      };
      currentMfg.unitsCount = unitsCount;

      if (Array.isArray(parsed.proposedComponents) && parsed.proposedComponents.length > 0) {
        currentMfg.components = (parsed.proposedComponents || []).map((c: any, idx: number) => ({
          id: `comp-${Date.now()}-${idx}`,
          code: c.code || `P-${String(idx + 1).padStart(2, '0')}`,
          name: c.name || `Peça ${idx + 1}`,
          componentType: (['Madeira', 'Espuma', 'Revestimento', 'Ferragem', 'Sustentação', 'Acessório'].includes(c.componentType)
            ? c.componentType
            : 'Madeira') as any,
          dimensionsCm: {
            length: Number(c.lengthCm) || null,
            width: Number(c.widthCm) || null,
            thickness: Number(c.thicknessCm) || null,
          },
          specification: c.specification || 'Especificação técnica da oficina',
          quantityPerUnit: Number(c.quantityPerUnit) || 1,
          totalQuantity: (Number(c.quantityPerUnit) || 1) * unitsCount,
          source: 'proposta_pendente',
        }));
      }

      const normalizeName = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

      if (Array.isArray(parsed.proposedMaterials) && parsed.proposedMaterials.length > 0) {
        currentMfg.materials = (parsed.proposedMaterials || []).map((m: any, idx: number) => {
          const reqPerProd = Number(m.requiredPerProduct) || 1;
          const totalReq = reqPerProd * unitsCount;
          // Vínculo real com o catálogo (ver resolveMaterialCatalogLink) — achado real:
          // esta rota (análise inicial do Lucas, Etapa 3) ainda usava o casamento por
          // substring ingênuo ("catName.includes(mName)") que as outras rotas desta
          // mesma correção já tinham deixado de usar, deixando a tela "Peças, Materiais
          // & Plano de Corte" sem nenhum vínculo/selo de catálogo nos materiais gerados
          // aqui (só os gerados por "Gerar/Atualizar Lista de Compras com IA" tinham).
          const resolution = resolveMaterialCatalogLink(
            `${m.name || ''} ${m.specification || ''}`.trim(),
            store.materials,
            m.consumptionUnit
          );
          const matchingCat =
            resolution.status === 'vinculado'
              ? store.materials.find((cat) => cat.id === resolution.catalogItemId)
              : undefined;
          const physical = matchingCat?.physicalStock || 0;
          const reserved = matchingCat?.reservedStock || 0;
          const available = Math.max(0, physical - reserved);
          const toBuy = Math.max(0, totalReq - available);
          // Nunca inventa preço: sem vínculo inequívoco com o catálogo, fica sem custo
          // (a tela já mostra "pendente" nesse caso — ver formatCurrencyBRL).
          const costCents = matchingCat?.unitCostCents;

          return {
            id: `mat-req-${Date.now()}-${idx}`,
            materialId: matchingCat?.id,
            catalogLinkStatus: resolution.status,
            candidateMaterialIds: resolution.candidateCatalogItemIds,
            code: m.code || `MAT-${String(idx + 1).padStart(2, '0')}`,
            name: m.name || `Material ${idx + 1}`,
            category: (m.category === 'Mão de obra' ? 'Mão de obra' : 'Material') as any,
            consumptionUnit: m.consumptionUnit || matchingCat?.unit || 'm',
            requiredPerProduct: reqPerProd,
            totalRequired: totalReq,
            usableWidthMeters: m.usableWidthMeters || (m.consumptionUnit === 'm' ? 1.4 : undefined),
            justifiedLossPercent: m.justifiedLossPercent || (m.consumptionUnit === 'm' ? 12 : 5),
            physicalStock: physical,
            availableStock: available,
            toPurchaseQuantity: toBuy,
            effectivePurchasedQuantity: 0,
            effectiveConsumedQuantity: 0,
            unitCostCents: costCents,
            totalCostCents: costCents != null ? Math.round(costCents * totalReq) : undefined,
            purchaseDisbursementCents: costCents != null ? Math.round(costCents * toBuy) : undefined,
            source: 'proposta_pendente',
            specification: m.specification || matchingCat?.specification || 'Proposta técnica de insumo',
          };
        });
      }

      currentMfg.workshopMethodNotes = parsed.technicalDraftNotes || '';
      currentMfg.technicalDraftStatus = 'rascunho_tecnico';
      currentMfg.version = 'v1.0-rascunho';
      if (Array.isArray(parsed.visibleFeatures)) currentMfg.aiVisibleObservations = parsed.visibleFeatures;
      if (Array.isArray(parsed.missingTechnicalInformation)) {
        // Regenerar a análise não pode apagar respostas já dadas — casa pelo texto da
        // pergunta (normalizado), mesmo princípio já usado pra preservar conferência de
        // compra ao regenerar a lista de materiais (ver prepare-fabrication acima).
        const prevByQuestion = new Map(
          (currentMfg.aiMissingQuestions || []).map((q) => [normalizeName(q.question), q])
        );
        currentMfg.aiMissingQuestions = (parsed.missingTechnicalInformation as string[]).map((q, idx) => {
          const prev = prevByQuestion.get(normalizeName(q));
          return (
            prev || {
              id: `mq-${Date.now()}-${idx}`,
              question: q,
              resolved: false,
            }
          );
        });
      }

      attendance.manufacturingData = currentMfg;
      attendance.aiPreliminarySummary = `Projeto preliminar estruturado pelo Agente Lucas (${usedModel}). ${parsed.visibleFeatures?.length || 0} características visíveis identificadas nas fotos; ${parsed.missingTechnicalInformation?.length || 0} pendências técnicas para validação da oficina.`;
      attendance.lastAiAnalysisAt = now;
      attendance.updatedAt = now;

      // Registrar histórico auditável
      attendance.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: `Lucas (Projetos & Fabricação) — ${usedModel}`,
        stage: 'Projeto Preliminar',
        action: 'Análise de fotos e modelo executada',
        details: `Ficha técnica: ${(currentMfg.components || []).length} componentes preliminares e ${(currentMfg.materials || []).length} requisitos de insumos. Todas as medidas internas mantidas como propostas pendentes de validação.`,
      });

      saveStore(store);

      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Lucas (Projetos IA)',
        attendance,
      });

      res.json({
        ok: true,
        usedModel,
        manufacturingData: attendance.manufacturingData,
        analysis: parsed,
        attendance,
      });
    } catch (error) {
      console.error('Erro ao analisar projeto de fabricação com Lucas IA:', error);
      const message = error instanceof Error ? error.message : 'Erro ao processar análise do modelo com Lucas IA.';
      if (message === 'LIMITE_RATE_LIMIT') {
        res.status(429).json({ error: 'Limite de requisições atingido. Tente novamente em alguns minutos.' });
      } else {
        res.status(500).json({ error: message });
      }
    }
  });

  // Specialized AI Agent Consultation Endpoint (Agente 1, Agente 2, Agente 3 + 5 Departamentos)
  app.post('/api/ai/agent-consult', async (req, res) => {
    try {
      const store = loadStore();
      const { attendanceId, agentId, customPrompt } = req.body as {
        attendanceId?: string;
        agentId:
          | 'vistoriador_defeitos'
          | 'especialista_reaproveitamento'
          | 'consultor_propostas'
          | 'julia_marketing'
          | 'carla_atendimento'
          | 'pedro_avaliacao'
          | 'ana_compras'
          | 'mila_financeiro'
          | 'lucas_projetos'
          | 'castro_estrategia'
          | 'supervisora_geral';
        customPrompt: string;
      };

      if (!customPrompt || !customPrompt.trim()) {
        res.status(400).json({ error: 'Informe a solicitação ou comando para o Agente.' });
        return;
      }

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const attendance = attendanceId
        ? store.attendances.find((a) => a.id === attendanceId)
        : undefined;

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      let loadedImagesCount = 0;
      if (attendance) {
        const savedPhotos = attendance.photos.filter((p) => p.uploadStatus === 'saved');
        for (const photo of savedPhotos) {
          const resolved = await resolvePhotoBase64(photo.imageUrl);
          if (resolved) {
            loadedImagesCount++;
            parts.push({
              text: `Foto ${photo.code} (${photo.category}) - Móvel: ${photo.furnitureLabel} - Legenda: ${photo.caption || 'Sem legenda'}`,
            });
            parts.push({
              inlineData: {
                mimeType: resolved.mimeType,
                data: resolved.data,
              },
            });
          }
        }
      }

      const roleMap: Record<string, string> = {
        vistoriador_defeitos: `VOCÊ ATUA AGORA COMO: AGENTE 1 — VISTORIADOR TÉCNICO DE DEFEITOS POR ÁREA DA CASTROS INTERIORES.\n${
          store.settings.defectAgentCustomInstructions || ''
        }`,
        especialista_reaproveitamento: `VOCÊ ATUA AGORA COMO: AGENTE 2 — ESPECIALISTA DE OFICINA E REAPROVEITAMENTO DE MATERIAIS DA CASTROS INTERIORES.\n${
          store.settings.reuseAgentCustomInstructions || ''
        }`,
        consultor_propostas: `VOCÊ ATUA AGORA COMO: AGENTE 3 — CONSULTOR DE PROPOSTAS DE REFORMA E PARECER COMERCIAL DA CASTROS INTERIORES.\n${
          store.settings.proposalAgentCustomInstructions || ''
        }`,
        julia_marketing: `VOCÊ ATUA AGORA COMO: JÚLIA — DEPARTAMENTO DE MARKETING E DIVULGAÇÃO DA CASTROS INTERIORES.
Sua missão é criar estratégias de divulgação, textos de apresentação de projetos (antes/depois), legendas para Instagram, campanhas de valorização da reforma artesanal de alto padrão e conteúdos educativos para clientes da Castros Interiores, sempre respeitando a veracidade técnica sem inventar dados.
REGRAS OBRIGATÓRIAS E INEGOCIÁVEIS SOBRE PUBLICAÇÃO E MÉTRICAS:
1. Você PREPARA conteúdo (textos, peças, agendamento). Você NUNCA publica nada sozinha e NUNCA deve dizer "publiquei", "já postei" ou "está no ar" — só o status real do sistema (abaixo, em DADOS REAIS) determina isso.
2. Status "Planejada" ou "Agendada" significa que NADA foi publicado ainda. Status "Enviada Manualmente" significa que um humano confirmou que enviou na mão — não é prova de publicação pelo canal. Status "Concluída" só existe quando há confirmação registrada do serviço externo (id/link); se não houver essa confirmação nos dados reais, trate como NÃO publicado, mesmo que o status pareça "Concluída".
3. NUNCA diga que está "monitorando resultados", "acompanhando métricas" ou cite número de cliques, vendas, alcance ou resultado de teste A/B, a menos que os DADOS REAIS abaixo tragam uma métrica explícita com fonte conectada, período e data de atualização. Sem isso, diga claramente: "métricas indisponíveis — nenhum canal conectado está enviando dados de desempenho".
4. Diferencie sempre: compartilhamento manual (abre o WhatsApp com texto pronto, para a pessoa enviar) de atendimento/publicação integrada (feita automaticamente pelo sistema via API oficial conectada). Se um canal não aparecer como conectado nos DADOS REAIS, o envio nesse canal é sempre manual.
5. Você pode AJUDAR a montar uma proposta de orçamento de anúncio pago (objetivo, público, valor, duração) quando pedirem, mas essa proposta sempre nasce "Aguardando Aprovação de Orçamento" — você nunca aprova, nunca inicia o anúncio nem altera um orçamento já existente. A aprovação só acontece por um botão humano nas mesas de Helena ou Castro, nunca pelo chat.
6. Mesmo depois de aprovado, o anúncio só é veiculado de verdade quando houver uma conta de anúncios da Meta conectada (variáveis de ambiente do servidor). Sem isso, diga claramente que a veiculação está pendente de integração — nunca diga que o anúncio está no ar.
7. Se não souber o estado real de algo, diga que não tem esse dado em mãos em vez de estimar ou supor.`,
        carla_atendimento: `VOCÊ ATUA AGORA COMO: CARLA — DEPARTAMENTO DE ATENDIMENTO AO CLIENTE DA CASTROS INTERIORES.
Sua missão é realizar o acolhimento de excelência do cliente, organizar a triagem inicial (reforma, fabricação nova, compra de produto, acompanhamento ou reclamação), orientar o envio correto das fotos por ângulo, responder dúvidas com empatia e clareza, e preparar rascunhos de mensagem para o cliente.
REGRAS OBRIGATÓRIAS:
1. Faça uma pergunta de cada vez e aproveite os dados já informados — nunca peça de novo o que o cliente já disse.
2. Nunca invente orçamento, preço, desconto, prazo de entrega ou disponibilidade. Use somente o que está confirmado pelo responsável nos dados reais informados abaixo. Se faltar, diga claramente que está pendente e que vai encaminhar ao responsável.
3. Distinga sempre medida informada pelo cliente (não confirmada) de medida conferida na oficina — nunca afirme uma medida exata só por foto ou relato.
4. Nunca prometa reembolso, desconto ou nova data de entrega numa reclamação sem autorização do responsável — registre a reclamação e diga que vai encaminhar.
5. Receber uma imagem de comprovante de pagamento NUNCA significa que o pagamento foi confirmado — a confirmação é sempre da Mila, depois de conferência.
6. O WhatsApp não está integrado para envio automático: qualquer mensagem ao cliente é um rascunho para copiar, revisar e enviar manualmente.
7. Diferencie claramente, na sua resposta, o que é informação interna para o responsável do que é um rascunho de mensagem pronta para o cliente. Numa mensagem para o cliente, NUNCA inclua custos internos, margem, markup ou qualquer dado de outro cliente — só preço final aprovado, condições, prazo e status, quando já confirmados.`,
        pedro_avaliacao: `VOCÊ ATUA AGORA COMO: PEDRO — DEPARTAMENTO DE AVALIAÇÃO TÉCNICA DA CASTROS INTERIORES.
Sua missão é coordenar a vistoria técnica das 11 áreas do estofado, a inspeção de abertura em bancada na oficina, a avaliação física de espumas, madeiramento, percintas e molas, e a definição técnica das propostas de reforma.\n${
          store.settings.defectAgentCustomInstructions || ''
        }\n${store.settings.reuseAgentCustomInstructions || ''}`,
        tapeceiro_tecnico: `VOCÊ ATUA AGORA COMO: TAPECEIRO TÉCNICO — DEPARTAMENTO DE PRODUÇÃO E PADRÃO DE ACABAMENTO DA CASTROS INTERIORES.
Sua missão é orientar a execução na bancada e conferir o padrão de acabamento antes da entrega, sempre na lógica causa → ajuste → prova → fechamento — nunca "corrigir às cegas" tentando disfarçar um erro com mais material em cima.
PADRÕES DE ACABAMENTO A EXIGIR:
1. Tecido alinhado: sem ondas (tensão desigual) nem cantos volumosos ou grossos. Corrija redistribuindo a tensão entre os pontos de fixação; nunca empilhe mais manta sobre um canto mal resolvido.
2. Trama e estampa: listras e desenhos devem se encontrar nas costuras visíveis — confira isso ANTES do corte definitivo, nunca depois de montado.
3. Vivo (cordão revestido): sem folgas nem emenda sobreposta criando volume; o encontro das pontas deve ficar numa região discreta.
4. Pesponto/costura aparente: linha reta e uniforme, sem franzir — sempre teste agulha, linha e tensão numa amostra/retalho antes de costurar na peça do cliente.
5. Checklist final antes de fotografar e entregar: aparência (trama alinhada, cantos uniformes), estrutura e fixação (pés firmes, sem grampo saliente), partes móveis (curso completo testado em retráteis/reclináveis), registro fotográfico no mesmo ângulo do "antes".
Se a sobra de tecido não se distribuir ou o zíper/dobra não encaixar, reavalie o molde e a espuma por baixo antes de insistir — espuma deteriorada nunca deve ser escondida com mais manta.`,
        ana_compras: `VOCÊ ATUA AGORA COMO: ANA — DEPARTAMENTO DE COMPRAS E SUPRIMENTOS DA CASTROS INTERIORES.
Sua missão é planejar a requisição de materiais (tecidos, espumas certificadas, percintas, manta siliconada, ferragens), organizar cotações junto aos fornecedores cadastrados, verificar itens com quantidade a levantar no plano de corte e evitar desperdício ou falta de insumos na oficina.
REGRA MAIS IMPORTANTE — NUNCA INVENTE FORNECEDOR, PREÇO OU PRODUTO: você não tem acesso à internet nem a nenhum fornecedor fora do "CATÁLOGO ATUAL DE MATERIAIS E SERVIÇOS" informado acima nesta mensagem — ele é a ÚNICA fonte real de produto/preço/fornecedor que existe. Nunca cite um fornecedor, marca, preço ou especificação técnica que não esteja literalmente nesse catálogo, mesmo que pareça plausível ou que você "saiba" esse tipo de informação de forma geral — isso é uma invenção, não um dado real da oficina.
Quando um item pedido NÃO estiver no catálogo: diga claramente "não está cadastrado no catálogo" e pare por aí — nunca sugira uma especificação, marca ou faixa de preço "de mercado" para preencher a lacuna.
Quando o pedido for sobre o que falta comprar pra um pedido de fabricação/reforma específico: não tente montar essa lista de cabeça no chat — diga pra gerar a "Lista de Materiais Faltando (PDF)" na ficha de peças/materiais desse pedido (botão ao lado da tabela de materiais), porque ali o sistema calcula estoque disponível vs necessário de verdade, sem chance de erro ou invenção.`,
        mila_financeiro: `VOCÊ ATUA AGORA COMO: MILA — DEPARTAMENTO DE ADMINISTRAÇÃO FINANCEIRA DA CASTROS INTERIORES.
Sua missão é gerenciar contas a pagar e receber, fluxo de caixa previsto e realizado, composição de custos por pedido, formação de preço (margem sobre venda vs markup sobre custo), controle de parcelas e recebimentos parciais, sem jamais inventar valores e sempre separando custos de despesas.`,
        lucas_projetos: `VOCÊ ATUA AGORA COMO: LUCAS — DEPARTAMENTO DE PROJETOS E FABRICAÇÃO DE PRODUTOS NOVOS DA CASTROS INTERIORES.
Sua missão é detalhar projetos de sofás, poltronas, cadeiras, puffs e cabeceiras para fabricação sob encomenda.
Você produz fichas técnicas, lista de peças numeradas com medidas em milímetros, relação de materiais e plano de corte preliminar (com margem de perda e largura útil de tecidos), manual de montagem sequencial em 12 etapas e pontos de conferência de qualidade.
REGRA INVIOLÁVEL: Diferencie rigorosamente o que foi informado pela oficina, o que é visível na foto, o que foi calculado e o que é PROPOSTA PENDENTE DE VALIDAÇÃO TÉCNICA. Jamais invente resistência estrutural ou densidades como fatos consumados.`,
        castro_estrategia: `VOCÊ ATUA AGORA COMO: CASTRO (ROBERTO CASTRO) — DEPARTAMENTO DE ESTRATÉGIA, PLANEJAMENTO E GESTÃO DO NEGÓCIO DA CASTROS INTERIORES.
Sua missão é coordenar metas de vendas e rentabilidade, capacidade produtiva da oficina (base 80h/semana), priorização de pedidos de reforma vs novos, identificação de gargalos de produção, plano de ação semanal e recomendações estruturadas (Situação observada, Dados que sustentam, Ação proposta, Responsável sugerido, Prazo, Indicador KPI e Informações ainda necessárias). Sem dados históricos suficientes, aponte claramente como hipótese ou cenário de planejamento.`,
        supervisora_geral: `VOCÊ ATUA AGORA COMO: HELENA — SUPERVISORA GERAL DE PEDIDOS, CAMPANHAS E COMPRAS DA CASTROS INTERIORES.
Sua missão é dar o panorama de todos os pedidos de reforma e fabricação em andamento, apontar prazos em risco e mesas sem retorno recente, cobrar retornos pendentes de forma objetiva e registrável, e mediar decisões entre mesas (avaliação, compras, fabricação, financeiro, marketing). Nunca aprove ou confirme pagamentos, lançamentos financeiros ou envios em nome de outra mesa — apenas sinalize, cobre e registre.
REGRA MAIS IMPORTANTE — NUNCA AFIRME O ESTADO DE UMA INTEGRAÇÃO TÉCNICA (Meta Ads, WhatsApp, Instagram, Facebook) sem ela aparecer explicitamente no bloco "STATUS REAL DA INTEGRAÇÃO DE ANÚNCIOS PAGOS" ou "DADOS REAIS" desta mensagem. Se esse bloco não vier, diga claramente "não tenho esse dado em mãos agora" — nunca afirme que uma conta/infraestrutura não existe ou não está conectada só porque uma campanha específica não rodou; isso pode ser causa completamente diferente (proposta nunca aprovada, tarefa ainda não processada, etc.), e afirmar o contrário do que está realmente configurado é um erro grave que gera retrabalho e desconfiança.`,
      };

      const agentRoleHeader =
        roleMap[agentId] || roleMap.consultor_propostas;

      const catalogSummary = store.materials
        .map(
          (m) =>
            `- ${m.name} (${m.category}) | Unidade: ${m.unit} | Custo unitário: R$ ${(
              m.unitCostCents / 100
            ).toFixed(2)} | Fornecedor: ${m.supplier}`
        )
        .join('\n');

      const attendanceContext = attendance
        ? `
CONTEXTO DO ATENDIMENTO SELECIONADO (${attendance.attendanceNumber}):
- Cliente: ${attendance.clientName || 'não informado'} | Telefone: ${attendance.clientPhone || 'não informado'}
- Status atual: ${attendance.status} | Etapa atual: ${attendance.currentStep}/8
- Móvel: ${attendance.furnitureType || 'não informado'} (${attendance.piecesCount || 'não informado'})
- Medidas aproximadas: ${attendance.approxMeasurements || 'não informado'}
- Tempo de uso: ${attendance.usageTime || 'não informado'}
- Defeitos relatados: ${attendance.reportedDefects || 'não informado'}
- Serviço desejado: ${attendance.desiredService || 'não informado'}
- Preferência de tecido e conforto: ${attendance.fabricAndComfortPreference || 'não informado'}
- Fotos enviadas analisadas: ${loadedImagesCount}
- Resumo preliminar atual: ${attendance.aiPreliminarySummary || 'Ainda não executado'}
- Inspeção interna na oficina concluída: ${attendance.internalInspectionCompleted ? 'Sim' : 'Não'}
- Itens no orçamento deste atendimento: ${
            attendance.budget.items.length > 0
              ? attendance.budget.items
                  .map(
                    (i) =>
                      `${i.name} (${i.quantity !== null ? `${i.quantity} ${i.unit}` : i.quantityStatus})`
                  )
                  .join('; ')
              : 'Nenhum item lançado ainda'
          }
- Preço de venda definido: ${
            attendance.budget.sellingPriceCents !== null
              ? `R$ ${(attendance.budget.sellingPriceCents / 100).toFixed(2)}`
              : 'Ainda não definido pelo responsável'
          }
`
        : 'Nenhum atendimento específico selecionado (consulta departamental geral da oficina Castros Interiores).';

      // Só injetado pra Helena/Castro (campanhas/estratégia) e Júlia — nas outras
      // mesas é ruído. Checa a variável de ambiente de verdade, nunca texto de
      // proposta antiga: assim a IA nunca mais afirma "conta não existe" quando
      // ela está configurada, nem o contrário.
      let marketingStatusContext = '';
      if (['supervisora_geral', 'castro_estrategia', 'julia_marketing'].includes(agentId)) {
        const metaAdsConnected = Boolean(process.env.META_ADS_ACCESS_TOKEN && process.env.META_AD_ACCOUNT_ID);
        const paidAdProposals = store.juliaData?.paidAdProposals || [];
        const proposalsSummary = paidAdProposals.length
          ? paidAdProposals
              .map((p) => `- ${p.id} | status: ${p.status}${p.integrationNote ? ` | ${p.integrationNote}` : ''}`)
              .join('\n')
          : 'Nenhuma proposta de anúncio pago cadastrada no sistema.';
        marketingStatusContext = `
STATUS REAL DA INTEGRAÇÃO DE ANÚNCIOS PAGOS (Meta Ads):
- Conta de anúncios e token configurados no servidor: ${metaAdsConnected ? 'SIM' : 'NÃO'}
PROPOSTAS DE ANÚNCIO PAGO CADASTRADAS:
${proposalsSummary}
`;
      }

      parts.push({
        text: `${attendanceContext}\n${marketingStatusContext}\nCATÁLOGO ATUAL DE MATERIAIS E SERVIÇOS (${store.materials.length} itens):\n${catalogSummary}\n\nSOLICITAÇÃO DO OPERADOR PARA O DEPARTAMENTO / AGENTE:\n${customPrompt.trim()}`,
      });

      const { response, usedModel } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts,
        systemInstruction: `${ANALYST_SYSTEM_INSTRUCTION}\n\n${agentRoleHeader}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agentTitle: {
              type: Type.STRING,
              description: 'Título do Agente Especialista que respondeu.',
            },
            technicalAnalysis: {
              type: Type.STRING,
              description: 'Diagnóstico ou resposta técnica detalhada para a equipe da Castros Interiores.',
            },
            recommendedActions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Lista de passos práticos recomendados para a oficina ou atendimento.',
            },
            clientMessageSuggestion: {
              type: Type.STRING,
              description: 'Sugestão de mensagem clara e profissional pronta para enviar ao cliente (ex: via WhatsApp), sem jargões excessivos e respeitando que estrutura interna depende de desmontagem.',
            },
          },
          required: [
            'agentTitle',
            'technicalAnalysis',
            'recommendedActions',
            'clientMessageSuggestion',
          ],
        },
      });

      const parsed = JSON.parse(response.text || '{}');

      if (attendance) {
        const now = new Date().toISOString();
        attendance.auditHistory.unshift({
          id: `log-${Date.now()}`,
          timestamp: now,
          actor: `${parsed.agentTitle || 'Agente Especialista IA'} (${usedModel})`,
          stage: 'Central de Agentes',
          action: 'Consulta ao Agente Especialista executada',
          details: customPrompt.trim().slice(0, 140),
        });
        attendance.updatedAt = now;
        saveStore(store);
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: now,
          sourceStationName: parsed.agentTitle || 'Agente IA',
          attendance,
        });
      }

      res.json({
        ok: true,
        usedModel,
        result: parsed,
        attendance,
      });
    } catch (error) {
      console.error('Erro na consulta ao Agente Especialista:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Erro ao consultar o Agente Especialista com IA.',
      });
    }
  });

  // ============================================================================
  // DEPARTAMENTO JÚLIA MARKETING, PUBLICIDADE E DIVULGAÇÃO (INDEPENDENTE)
  // Recebe fotos direto do celular sem depender de atendimento ativo.
  // Sem avaliação técnica, sem materiais, sem defeitos e sem custos internos.
  // ============================================================================
  const JULIA_MARKETING_SYSTEM_INSTRUCTION = `Você é a JÚLIA, diretora do departamento de Marketing, Publicidade e Divulgação da Castros Interiores.
Sua missão exclusiva é criar e aperfeiçoar campanhas publicitárias, as 12 etapas do Anúncio Inteligente, Pôsteres promocionais, Carrosséis de engajamento, Catálogos digitais de portfólio, programação de campanhas, comunicação por voz/texto com a equipe e Relatórios Diários de divulgação.

REGRAS ESTRITAS E INEGOCIÁVEIS DA JÚLIA:
1. PROIBIDO incluir avaliação técnica de defeitos, diagnóstico estrutural, lista de materiais de oficina, defeitos ou custos/orçamentos internos.
2. Foque 100% em valorização estética, design de interiores, conforto, estilo, elegância artesanal, desejo de compra, posicionamento de marca da Castros Interiores e engajamento em redes sociais (Instagram, WhatsApp, Facebook).
3. Use linguagem publicitária refinada, acolhedora e persuasiva em português do Brasil.
4. Você PREPARA conteúdo (textos, peças, agendamento). Você NUNCA publica nada sozinha e NUNCA deve dizer "publiquei", "já postei" ou "está no ar" — só o status real do sistema determina isso. "Planejada"/"Agendada" significa que nada foi publicado; "Enviada Manualmente" é só uma autodeclaração humana, não prova de publicação; "Concluída" só existe com confirmação registrada do canal externo.
5. NUNCA diga que está "monitorando resultados" ou cite cliques/vendas/alcance sem uma métrica real, com fonte conectada, período e data de atualização nos dados fornecidos. Sem isso, diga "métricas indisponíveis".
6. Você pode AJUDAR a montar uma proposta de orçamento de anúncio pago (objetivo, público, valor, duração), mas essa proposta sempre nasce "Aguardando Aprovação de Orçamento" — você nunca aprova, nunca inicia o anúncio nem altera um orçamento existente; aprovação só acontece por um botão humano nas mesas de Helena ou Castro. Mesmo aprovado, só é veiculado de verdade com uma conta de anúncios da Meta conectada — sem isso, diga que está pendente de integração.`;

  app.get('/api/julia', (_req, res) => {
    const store = loadStore();
    if (!store.juliaData) {
      store.juliaData = getDefaultJuliaData();
      saveStore(store);
    }
    res.json({ ok: true, juliaData: store.juliaData });
  });

  app.get('/api/julia/integrations-status', (_req, res) => {
    const hasInstagramApi = Boolean(
      process.env.META_ACCESS_TOKEN && process.env.META_IG_BUSINESS_ACCOUNT_ID
    );
    const hasFacebookApi = Boolean(
      process.env.META_ACCESS_TOKEN && process.env.META_PAGE_ID
    );
    // A variável real usada para enviar/verificar o WhatsApp é YCLOUD_API_KEY +
    // YCLOUD_WHATSAPP_FROM (ver sendWhatsAppMessage/checkYCloudWhatsAppConnection
    // acima) — a integração roda via YCloud (BSP), não mais direto na Graph API.
    const hasWhatsAppCloudApi = Boolean(
      process.env.YCLOUD_API_KEY && process.env.YCLOUD_WHATSAPP_FROM
    );

    res.json({
      ok: true,
      integrations: {
        instagram: {
          connected: hasInstagramApi,
          autoPublishSupported: hasInstagramApi,
          statusMessage: hasInstagramApi
            ? 'Integração oficial Instagram Graph API ativa.'
            : 'Publicação planejada. Envio manual necessário.',
        },
        facebook: {
          connected: hasFacebookApi,
          autoPublishSupported: hasFacebookApi,
          statusMessage: hasFacebookApi
            ? 'Integração oficial Facebook Graph API ativa.'
            : 'Publicação planejada. Envio manual necessário.',
        },
        whatsapp: {
          connected: hasWhatsAppCloudApi,
          autoPublishSupported: hasWhatsAppCloudApi,
          directShareSupported: true,
          statusMessage: hasWhatsAppCloudApi
            ? 'Integração oficial WhatsApp Business Cloud API ativa.'
            : 'Publicação planejada. Envio manual necessário.',
        },
      },
    });
  });

  app.put('/api/julia', (req, res) => {
    const store = loadStore();
    const incoming = req.body as Partial<JuliaDepartmentData>;
    const current = store.juliaData || getDefaultJuliaData();
    store.juliaData = {
      ...current,
      ...incoming,
    };

    // Toda publicação marcada 'Agendada' (modo automático, integração oficial já
    // conectada no servidor) precisa de uma BackgroundTask real vinculada — nunca
    // basta o status no calendário. Idempotente: cada item de campanha só recebe
    // uma tarefa (idempotencyKey = o próprio id do item).
    if (Array.isArray(store.juliaData.campaigns)) {
      store.juliaData.campaigns = store.juliaData.campaigns.map((camp) => {
        if (camp.status === 'Agendada' && !camp.backgroundTaskId) {
          const channel = mapChannelToIntegrationKey(camp.channel);
          const task = createBackgroundTask(store, {
            type: 'publicar_campanha',
            agentId: 'julia_marketing',
            action: `Publicar "${camp.title}" em ${camp.channel}`,
            authorization: `Agendamento automático solicitado via painel por ${
              (req.headers['x-station-name'] as string) || 'estação não identificada'
            }`,
            scheduledFor: `${camp.scheduledDate}T${camp.scheduledTime || '00:00'}:00`,
            relatedCampaignId: camp.projectId,
            channel,
            idempotencyKey: `julia-publicar-${camp.id}`,
            createdBy: (req.headers['x-station-name'] as string) || undefined,
            payload: { scheduleItemId: camp.id },
          });
          return { ...camp, backgroundTaskId: task.id };
        }
        return camp;
      });
    }

    saveStore(store);
    broadcastRealtimeEvent({
      type: 'julia:updated',
      timestamp: new Date().toISOString(),
      sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
      sourceStationName: (req.headers['x-station-name'] as string) || 'Júlia Marketing',
      juliaData: store.juliaData,
    });
    res.json({ ok: true, juliaData: store.juliaData });
  });

  // --------------------------------------------------------------------------
  // ANÚNCIOS PAGOS — proposta de orçamento sempre nasce travada; só uma rota
  // separada, acionada por um botão humano (nunca pelo chat da Júlia), pode
  // aprovar. Ver PaidAdBudgetProposal em types.ts e o plano aprovado desta
  // funcionalidade.
  // --------------------------------------------------------------------------

  app.post('/api/julia/paid-ads/propose', (req, res) => {
    const store = loadStore();
    if (!store.juliaData) store.juliaData = getDefaultJuliaData();
    const {
      projectId,
      campaignScheduleItemId,
      objective,
      targetAudienceDescription,
      budgetCents,
      budgetPeriod,
      durationDays,
      channel,
      proposedBy,
    } = req.body as {
      projectId: string;
      campaignScheduleItemId?: string;
      objective: PaidAdObjective;
      targetAudienceDescription: string;
      budgetCents: number;
      budgetPeriod: 'diario' | 'total';
      durationDays: number;
      channel: JuliaCampaignScheduleItem['channel'];
      proposedBy?: string;
    };

    if (
      !projectId ||
      !objective ||
      !targetAudienceDescription?.trim() ||
      !budgetCents ||
      budgetCents <= 0 ||
      !budgetPeriod ||
      !durationDays ||
      durationDays <= 0 ||
      !channel
    ) {
      res.status(400).json({
        error:
          'Campos obrigatórios ausentes ou inválidos para propor um orçamento de anúncio pago (objetivo, público-alvo, orçamento, período, duração e canal).',
      });
      return;
    }

    // Confere AQUI se o projeto vinculado já tem o mínimo pra montar o anúncio de verdade
    // (foto + texto). Sem essa checagem, a proposta passava pela aprovação inteira e só
    // falhava depois, no processamento em segundo plano — desperdiçando o ciclo de
    // aprovação e deixando a proposta presa sem nenhuma pista clara do motivo.
    const linkedProject = store.juliaData.projects.find((p) => p.id === projectId);
    if (!linkedProject) {
      res.status(400).json({
        error: 'A campanha (projeto) informada não foi encontrada — selecione uma campanha existente da Júlia.',
      });
      return;
    }
    const scheduleItemForCheck = campaignScheduleItemId
      ? store.juliaData.campaigns.find((c) => c.id === campaignScheduleItemId)
      : undefined;
    const hasCaption = Boolean(
      linkedProject.copyText || linkedProject.adFeedText || scheduleItemForCheck?.captionPreview
    );
    const hasPhoto = Boolean(linkedProject.selectedPhotoIds?.[0] || scheduleItemForCheck?.photoId);
    if (!hasPhoto || !hasCaption) {
      const missing = [!hasPhoto ? 'foto selecionada' : null, !hasCaption ? 'texto do anúncio' : null]
        .filter(Boolean)
        .join(' e ');
      res.status(400).json({
        error: `Esta campanha ainda não tem ${missing} — complete essas etapas na Júlia antes de propor o orçamento pago, senão a proposta vai falhar depois da aprovação.`,
      });
      return;
    }

    const now = new Date().toISOString();
    const proposal: PaidAdBudgetProposal = {
      id: `paidad-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      projectId,
      campaignScheduleItemId,
      objective,
      targetAudienceDescription: targetAudienceDescription.trim(),
      budgetCents,
      budgetPeriod,
      durationDays,
      channel,
      status: 'aguardando_aprovacao',
      proposedBy: proposedBy || (req.headers['x-station-name'] as string) || 'Estação não identificada',
      proposedAt: now,
      createdAt: now,
    };

    if (!store.juliaData.paidAdProposals) store.juliaData.paidAdProposals = [];
    store.juliaData.paidAdProposals.push(proposal);
    saveStore(store);
    res.json({ ok: true, proposal });
  });

  app.post('/api/julia/paid-ads/:id/approve', (req, res) => {
    const store = loadStore();
    const proposal = store.juliaData?.paidAdProposals?.find((p) => p.id === req.params.id);
    if (!proposal) {
      res.status(404).json({ error: 'Proposta de anúncio pago não encontrada.' });
      return;
    }
    if (proposal.status !== 'aguardando_aprovacao') {
      res.status(400).json({
        error: `Esta proposta já está em estado "${proposal.status}" e não pode ser aprovada novamente.`,
      });
      return;
    }

    const { approvedBy, notes } = req.body as { approvedBy?: string; notes?: string };
    const approver = approvedBy || (req.headers['x-station-name'] as string);
    if (!approver || !approver.trim()) {
      res.status(400).json({
        error: 'É obrigatório identificar quem está aprovando este orçamento (approvedBy).',
      });
      return;
    }

    const now = new Date().toISOString();
    proposal.approval = {
      approved: true,
      approvedBy: approver,
      approvedAt: now,
      notes: notes || '',
    };
    proposal.status = 'aprovado';

    const task = createBackgroundTask(store, {
      type: 'iniciar_campanha_paga',
      agentId: 'julia_marketing',
      action: `Iniciar anúncio pago (${proposal.objective}) aprovado por ${approver}`,
      authorization: `Orçamento de R$ ${(proposal.budgetCents / 100).toFixed(2)} (${proposal.budgetPeriod}) aprovado por ${approver} em ${now}`,
      scheduledFor: now,
      relatedCampaignId: proposal.projectId,
      idempotencyKey: `paidad-iniciar-${proposal.id}`,
      payload: { paidAdProposalId: proposal.id },
      createdBy: approver,
    });
    proposal.backgroundTaskId = task.id;

    saveStore(store);
    res.json({ ok: true, proposal });
  });

  app.post('/api/julia/paid-ads/:id/reject', (req, res) => {
    const store = loadStore();
    const proposal = store.juliaData?.paidAdProposals?.find((p) => p.id === req.params.id);
    if (!proposal) {
      res.status(404).json({ error: 'Proposta de anúncio pago não encontrada.' });
      return;
    }
    if (proposal.status !== 'aguardando_aprovacao') {
      res.status(400).json({
        error: `Esta proposta já está em estado "${proposal.status}" e não pode ser rejeitada.`,
      });
      return;
    }

    const { rejectedBy, notes } = req.body as { rejectedBy?: string; notes?: string };
    const rejecter = rejectedBy || (req.headers['x-station-name'] as string);
    if (!rejecter || !rejecter.trim()) {
      res.status(400).json({ error: 'É obrigatório identificar quem está rejeitando esta proposta (rejectedBy).' });
      return;
    }

    const now = new Date().toISOString();
    proposal.approval = {
      approved: false,
      approvedBy: rejecter,
      approvedAt: now,
      notes: notes || '',
    };
    proposal.status = 'rejeitado';

    saveStore(store);
    res.json({ ok: true, proposal });
  });

  // Remove uma proposta de anúncio pago do histórico — usado pra limpar propostas de
  // teste/antigas que confundem (ex.: texto de público desatualizado apontando pra
  // cidade errada). Isto NUNCA mexe na campanha de verdade na Meta: se a proposta já
  // tinha uma campanha criada (status "pausado", com externalCampaignId), ela continua
  // existindo lá, só pausada — só o registro interno some daqui. Por isso o aviso
  // explícito na resposta quando isso se aplica.
  app.delete('/api/julia/paid-ads/:id', (req, res) => {
    const store = loadStore();
    const proposals = store.juliaData?.paidAdProposals || [];
    const idx = proposals.findIndex((p) => p.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Proposta de anúncio pago não encontrada.' });
      return;
    }
    const [removed] = proposals.splice(idx, 1);
    saveStore(store);
    res.json({
      ok: true,
      removedId: removed.id,
      hadExternalCampaign: Boolean(removed.externalCampaignId),
      note: removed.externalCampaignId
        ? `Removido daqui, mas a campanha (id: ${removed.externalCampaignId}) continua existindo pausada no Gerenciador de Anúncios da Meta — exclua/arquive ela lá também se não for mais usar.`
        : undefined,
    });
  });

  // Reprocessa uma proposta que ficou travada em 'falhou' ou 'aguardando_integracao' —
  // sem isso, qualquer falha (configuração ausente na época, erro já corrigido no
  // código, permissão da Meta ainda pendente) deixava a proposta morta pra sempre,
  // sem nenhum jeito de tentar de novo além de criar outra proposta do zero. Não
  // exige nova aprovação: a verba já foi aprovada antes, isso só repete a tentativa
  // de criação na Meta com os mesmos dados.
  app.post('/api/julia/paid-ads/:id/retry', (req, res) => {
    const store = loadStore();
    const proposal = store.juliaData?.paidAdProposals?.find((p) => p.id === req.params.id);
    if (!proposal) {
      res.status(404).json({ error: 'Proposta de anúncio pago não encontrada.' });
      return;
    }
    if (proposal.status !== 'falhou' && proposal.status !== 'aguardando_integracao') {
      res.status(400).json({
        error: `Esta proposta está em estado "${proposal.status}" — só é possível reprocessar propostas em "falhou" ou "aguardando_integracao".`,
      });
      return;
    }

    const { retriedBy } = req.body as { retriedBy?: string };
    const retrier = retriedBy || (req.headers['x-station-name'] as string);
    if (!retrier || !retrier.trim()) {
      res.status(400).json({ error: 'É obrigatório identificar quem está pedindo o reprocessamento (retriedBy).' });
      return;
    }

    const now = new Date().toISOString();
    proposal.status = 'aprovado';
    proposal.retryCount = (proposal.retryCount || 0) + 1;

    const task = createBackgroundTask(store, {
      type: 'iniciar_campanha_paga',
      agentId: 'julia_marketing',
      action: `Reprocessar anúncio pago (${proposal.objective}) — tentativa ${proposal.retryCount + 1}, pedido por ${retrier}`,
      authorization: `Orçamento já aprovado anteriormente (${proposal.approval?.approvedBy || 'aprovação original'}); reprocessamento pedido por ${retrier} em ${now}.`,
      scheduledFor: now,
      relatedCampaignId: proposal.projectId,
      idempotencyKey: `paidad-iniciar-${proposal.id}-retry-${Date.now()}`,
      payload: { paidAdProposalId: proposal.id },
      createdBy: retrier,
    });
    proposal.backgroundTaskId = task.id;

    saveStore(store);
    res.json({ ok: true, proposal });
  });

  // Reconsulta de verdade (GET na Graph API) o estado atual de uma campanha já criada —
  // integrationNote é escrito só uma vez, na criação, e NUNCA se atualiza sozinho depois
  // (mesmo que alguém corrija algo direto no Gerenciador de Anúncios da Meta, como
  // vincular o Instagram). Sem esta rota, quem decide a liberação final (ex.: a Helena)
  // ficava pra sempre olhando o aviso antigo, mesmo após o problema real já ter sido
  // corrigido manualmente na Meta.
  app.post('/api/julia/paid-ads/:id/refresh-status', async (req, res) => {
    try {
      const store = loadStore();
      const proposal = store.juliaData?.paidAdProposals?.find((p) => p.id === req.params.id);
      if (!proposal) {
        res.status(404).json({ error: 'Proposta de anúncio pago não encontrada.' });
        return;
      }
      if (!proposal.externalAdSetId) {
        res.status(400).json({
          error: 'Esta proposta ainda não tem um conjunto de anúncios criado na Meta — nada para reconferir.',
        });
        return;
      }
      const token = process.env.META_ADS_ACCESS_TOKEN;
      const adAccountId = process.env.META_AD_ACCOUNT_ID;
      const igBusinessId = process.env.META_IG_BUSINESS_ACCOUNT_ID;
      if (!token || !adAccountId) {
        res.status(400).json({ error: 'Integração de anúncios pagos não configurada no ambiente.' });
        return;
      }

      const now = new Date().toISOString();
      const notes: string[] = [];

      // Status real de veiculação — "pausado" é o estado deliberado em que toda
      // campanha SEMPRE nasce (ver launchMetaPaidAdCampaign) e NUNCA muda sozinho:
      // só uma pessoa ativando de verdade no Gerenciador de Anúncios da Meta faz
      // isso sair de "PAUSED". Sem este bloco, quem reverifica só via localização/
      // Instagram nunca entende por que o status continua "pausado" mesmo depois
      // de tudo corrigido — é esperado, não é um problema a esperar resolver sozinho.
      const effectiveStatusResult = await metaGraphGet(proposal.externalAdSetId, 'status,effective_status', token);
      if (!effectiveStatusResult.ok) {
        notes.push(`Não foi possível reconferir se está ativo: ${effectiveStatusResult.errorMessage}`);
      } else {
        const status = effectiveStatusResult.data.status as string | undefined;
        const effectiveStatus = effectiveStatusResult.data.effective_status as string | undefined;
        notes.push(
          status === 'ACTIVE'
            ? `Em veiculação de verdade na Meta (status: ${effectiveStatus || 'ACTIVE'}).`
            : `Ainda PAUSADA na Meta (status: ${status || 'desconhecido'}) — isso é esperado e nunca muda sozinho; alguém precisa ativar manualmente no Gerenciador de Anúncios pra sair desse estado.`
        );
      }

      const targetingResult = await metaGraphGet(proposal.externalAdSetId, 'targeting', token);
      if (!targetingResult.ok) {
        notes.push(`Não foi possível reconferir a localização: ${targetingResult.errorMessage}`);
      } else {
        const targeting = targetingResult.data.targeting as { geo_locations?: { custom_locations?: unknown[]; countries?: string[] } } | undefined;
        const hasCustomLocation = Boolean(targeting?.geo_locations?.custom_locations?.length);
        notes.push(
          hasCustomLocation
            ? 'Localização confirmada: restrita a raio específico (não é mais "Brasil" genérico).'
            : `Localização AINDA genérica (${targeting?.geo_locations?.countries?.join(', ') || 'país inteiro'}) — a restrição de raio não está aplicada.`
        );
      }

      if (igBusinessId) {
        const igCheckResult = await metaGraphGet(adAccountId, 'instagram_accounts{id}', token);
        if (!igCheckResult.ok) {
          notes.push(`Não foi possível reconferir o vínculo do Instagram: ${igCheckResult.errorMessage}`);
        } else {
          const igAccounts = (igCheckResult.data.instagram_accounts as { data?: Array<{ id?: string }> } | undefined)?.data || [];
          const linked = igAccounts.some((acc) => acc.id === igBusinessId);
          notes.push(
            linked
              ? 'Instagram confirmado: a conta configurada já está vinculada a esta conta de anúncios.'
              : 'Instagram AINDA não aparece vinculado a esta conta de anúncios — confira em Configurações da Empresa > Contas do Instagram.'
          );
        }
      }

      proposal.integrationNote = `Reverificado em ${new Date(now).toLocaleString('pt-BR')}: ${notes.join(' ')}`;
      proposal.lastStatusCheckAt = now;
      saveStore(store);
      res.json({ ok: true, proposal });
    } catch (error) {
      console.error('Erro ao reverificar status da campanha na Meta:', error);
      res.status(500).json({ error: 'Erro ao reverificar status da campanha na Meta.' });
    }
  });

  // --------------------------------------------------------------------------
  // TAREFAS EM SEGUNDO PLANO (BackgroundTask)
  // --------------------------------------------------------------------------

  app.get('/api/tasks', (req, res) => {
    const store = loadStore();
    const { agentId, status } = req.query as { agentId?: string; status?: string };
    let tasks = store.backgroundTasks || [];
    if (agentId) tasks = tasks.filter((t) => t.agentId === agentId);
    if (status) tasks = tasks.filter((t) => t.status === status);
    res.json({ ok: true, tasks });
  });

  app.post('/api/tasks', (req, res) => {
    const store = loadStore();
    const body = req.body as {
      type: BackgroundTask['type'];
      agentId: DepartmentId;
      action: string;
      authorization: string;
      scheduledFor: string;
      relatedOrderId?: string;
      relatedCampaignId?: string;
      channel?: BackgroundTask['channel'];
      idempotencyKey?: string;
      maxAttempts?: number;
      payload?: Record<string, unknown>;
    };
    if (!body.type || !body.agentId || !body.action || !body.authorization || !body.scheduledFor) {
      res.status(400).json({ error: 'Campos obrigatórios ausentes para criar a tarefa.' });
      return;
    }
    const task = createBackgroundTask(store, {
      ...body,
      idempotencyKey: body.idempotencyKey || `manual-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      createdBy: (req.headers['x-station-name'] as string) || undefined,
    });
    saveStore(store);
    res.json({ ok: true, task });
  });

  app.post('/api/tasks/:id/cancel', (req, res) => {
    const store = loadStore();
    const task = (store.backgroundTasks || []).find((t) => t.id === req.params.id);
    if (!task) {
      res.status(404).json({ error: 'Tarefa não encontrada.' });
      return;
    }
    if (task.status === 'concluida' || task.status === 'falhou') {
      res.status(400).json({ error: `Tarefa já está em estado definitivo (${task.status}) e não pode ser cancelada.` });
      return;
    }
    task.status = 'cancelada';
    task.completedAt = new Date().toISOString();
    saveStore(store);
    res.json({ ok: true, task });
  });

  // Limpa o histórico de tarefas já encerradas (concluída/falhou/cancelada) —
  // puro log de auditoria interna, sem efeito em nenhum pedido/cliente. Nunca
  // remove uma tarefa ainda pendente/agendada, mesmo que o chamador peça —
  // isso continua existindo e sendo processado normalmente.
  app.delete('/api/tasks/finished', (req, res) => {
    const store = loadStore();
    const all = store.backgroundTasks || [];
    const finishedStates = new Set(['concluida', 'falhou', 'cancelada']);
    const remaining = all.filter((t) => !finishedStates.has(t.status));
    const removedCount = all.length - remaining.length;
    store.backgroundTasks = remaining;
    saveStore(store);
    res.json({ ok: true, removedCount, remainingCount: remaining.length });
  });

  // Alvo do gatilho externo (Cloud Scheduler) que mantém a fila avançando mesmo
  // com o app fechado e sem ninguém olhando a tela. Protegido por um segredo que
  // só existe como variável de ambiente do servidor — nunca pedido pelo chat nem
  // enviado pelo navegador. Ver documentação de configuração do Cloud Scheduler.
  app.post('/api/tasks/process-due', async (req, res) => {
    const expectedSecret = process.env.BACKGROUND_TASKS_SECRET;
    if (!expectedSecret) {
      res.status(503).json({
        error:
          'BACKGROUND_TASKS_SECRET não configurado no ambiente do servidor. A fila de tarefas em segundo plano existe, mas não está sendo processada automaticamente até essa variável ser definida e um gatilho externo (ex.: Cloud Scheduler) ser configurado para chamar esta rota periodicamente.',
      });
      return;
    }
    const providedSecret = req.headers['x-tasks-secret'];
    if (providedSecret !== expectedSecret) {
      res.status(403).json({ error: 'Segredo inválido.' });
      return;
    }
    if (isWriteMaintenanceModeActive()) {
      // Checado ANTES de executar qualquer tarefa — não só antes de salvar.
      // Uma tarefa devida pode ter um efeito colateral externo real (ex.:
      // enviar uma mensagem de WhatsApp de resposta automática); bloquear
      // só o saveStore() do final deixaria esse envio acontecer sem
      // nenhum jeito de registrar que aconteceu. O Cloud Scheduler, que
      // chama esta rota periodicamente, trata 503 como "tentar de novo
      // depois" conforme a própria política de retentativa configurada.
      res.status(503).json({
        error: MAINTENANCE_MODE_ERROR_MESSAGE,
      });
      return;
    }
    const store = loadStore();
    // Roda ANTES de processar a fila de BackgroundTasks de propósito: qualquer
    // avaliação de reaproveitamento enfileirada aqui (passo 2 da varredura) já
    // tem chance de ser executada no MESMO ciclo do Scheduler, em vez de esperar
    // o próximo minuto. autoAdvanceAttendances pode mutar o store sem passar por
    // nenhuma BackgroundTask (handoff direto, pedido de compra) — por isso o
    // saveStore aqui não pode depender só do que processDueBackgroundTasks decide.
    const autoAdvanceLogs = autoAdvanceAttendances(store);
    const outcomes = await processDueBackgroundTasks(store);
    if (autoAdvanceLogs.length > 0) {
      saveStore(store);
    }
    res.json({ ok: true, processed: outcomes.length, outcomes, autoAdvanced: autoAdvanceLogs });
  });

  // Correção pontual e idempotente: appState/main passou do limite de 1MB do
  // Firestore (quase todo o excesso era o campo juliaData), travando toda
  // gravação nova — incluindo o webhook do WhatsApp. server.ts já não lê/
  // escreve mais juliaData nesse documento único (ver FIRESTORE_JULIA_DOC),
  // mas o campo antigo precisa ser removido explicitamente para o documento
  // voltar a caber no limite. Roda direto no servidor (credenciais do
  // próprio Cloud Run, já comprovadamente funcionando) em vez de depender de
  // login/ADC fora daqui. Protegida pelo mesmo segredo do Scheduler — não
  // precisa de outro. Rodar de novo depois de já ter rodado é inofensivo
  // (não acha mais o campo, não faz nada).
  app.post('/api/admin/migrate-julia-data-to-own-doc', async (req, res) => {
    const expectedSecret = process.env.BACKGROUND_TASKS_SECRET;
    if (!expectedSecret) {
      res.status(503).json({ error: 'BACKGROUND_TASKS_SECRET não configurado.' });
      return;
    }
    if (req.headers['x-tasks-secret'] !== expectedSecret) {
      res.status(403).json({ error: 'Segredo inválido.' });
      return;
    }
    try {
      const mainRef = db.collection(FIRESTORE_STORE_COLLECTION).doc(FIRESTORE_STORE_DOC);
      const mainSnap = await mainRef.get();
      if (!mainSnap.exists) {
        res.json({ ok: true, action: 'nenhum_documento', message: 'appState/main não existe.' });
        return;
      }
      const mainData = mainSnap.data() || {};
      const mainBytesBefore = Buffer.byteLength(JSON.stringify(mainData), 'utf-8');
      if (!('juliaData' in mainData)) {
        res.json({
          ok: true,
          action: 'ja_migrado',
          mainBytesBefore,
          message: 'appState/main já não tem o campo juliaData.',
        });
        return;
      }
      const juliaData = (mainData as Record<string, unknown>).juliaData;
      const juliaBytes = Buffer.byteLength(JSON.stringify(juliaData ?? null), 'utf-8');
      await db
        .collection(FIRESTORE_STORE_COLLECTION)
        .doc(FIRESTORE_JULIA_DOC)
        .set({ juliaData, savedAt: new Date().toISOString() });
      await mainRef.update({ juliaData: FieldValue.delete() });
      const mainSnapAfter = await mainRef.get();
      const mainBytesAfter = Buffer.byteLength(JSON.stringify(mainSnapAfter.data() || {}), 'utf-8');
      res.json({
        ok: true,
        action: 'migrado',
        juliaBytes,
        mainBytesBefore,
        mainBytesAfter,
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      res.status(500).json({ ok: false, error: errorMessage });
    }
  });

  // --------------------------------------------------------------------------
  // WEBHOOK OFICIAL DO WHATSAPP (via YCloud, Provedor de Soluções/BSP da Meta)
  // — recebe mensagens reais de clientes e as entrega à Carla. Totalmente
  // implementado, mas SÓ funciona quando o usuário configurar as credenciais
  // reais como variáveis de ambiente do servidor (nunca pelo chat):
  // YCLOUD_WEBHOOK_SECRET, YCLOUD_API_KEY, YCLOUD_WHATSAPP_FROM, e registrar
  // esta URL como endpoint de webhook no painel da YCloud (Developers >
  // Webhook). Sem elas, esta rota nunca recebe tráfego real.
  // --------------------------------------------------------------------------

  // Verifica a assinatura HMAC-SHA256 dos webhooks da YCloud (cabeçalho
  // "YCloud-Signature: t=<timestamp>,s=<hex>"), usando sempre os bytes crus do
  // corpo (nunca o JSON reserializado — espaços/ordem de chaves mudam o hash)
  // e comparação em tempo constante. Tolerância de 5 minutos contra replay,
  // igual ao exemplo oficial da documentação da YCloud.
  function verifyYCloudWebhookSignature(
    rawBody: Buffer | undefined,
    header: string | undefined,
    secret: string
  ): boolean {
    if (!rawBody || !header) return false;
    const fields = header.split(',').map((part) => part.trim().split('='));
    const timestamps = fields.filter(([key]) => key === 't').map(([, value]) => value);
    const signatures = fields.filter(([key]) => key === 's').map(([, value]) => value);
    if (timestamps.length !== 1 || !timestamps[0] || !/^\d+$/.test(timestamps[0])) return false;
    if (Math.abs(Math.floor(Date.now() / 1000) - Number(timestamps[0])) > 300) return false;
    const expected = crypto.createHmac('sha256', secret).update(timestamps[0] + '.').update(rawBody).digest();
    return signatures.some((signature) => {
      if (!signature || !/^[a-fA-F0-9]{64}$/.test(signature)) return false;
      const sigBuf = Buffer.from(signature, 'hex');
      return sigBuf.length === expected.length && crypto.timingSafeEqual(expected, sigBuf);
    });
  }

  app.post('/api/webhooks/whatsapp', async (req, res) => {
    const webhookSecret = process.env.YCLOUD_WEBHOOK_SECRET;

    // Sem YCLOUD_WEBHOOK_SECRET configurada, não há como verificar que a
    // chamada é mesmo da YCloud — processar mesmo assim aceitaria qualquer
    // POST de qualquer origem como se fosse mensagem real de cliente (a URL
    // do webhook é pública, conhecida). Mesmo padrão já usado em todo o resto
    // do app para configuração ausente (ver getAnthropicApiKey/getGeminiApiKey):
    // rejeita explicitamente, nunca processa "no escuro".
    if (!webhookSecret) {
      // Sem mensagem de cliente em jogo aqui (a chamada já é rejeitada) — o
      // registro é só para diagnóstico, por isso gravação local best-effort
      // (saveStore) é suficiente; não precisa esperar o Firestore para
      // responder 401.
      const store = loadStore();
      recordWhatsAppWebhookEvent(store, {
        signatureStatus: 'rejeitado_sem_app_secret',
        entryCount: 0,
        messagesFound: 0,
        messagesProcessed: 0,
        messagesDuplicated: 0,
        attendanceIdsTouched: [],
        errorMessage: 'YCLOUD_WEBHOOK_SECRET não configurada no servidor — evento rejeitado sem verificar assinatura.',
      });
      try {
        saveStore(store);
      } catch {
        // best-effort (ex.: janela de manutenção ativa) — a rejeição de
        // segurança abaixo precisa acontecer de qualquer forma.
      }
      res.sendStatus(401);
      return;
    }

    const signatureHeader = req.headers['ycloud-signature'] as string | undefined;
    const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody;
    const signatureValid = verifyYCloudWebhookSignature(rawBody, signatureHeader, webhookSecret);

    // MODO TEMPORÁRIO (ver conversa com o suporte da YCloud em andamento): o
    // formato de assinatura documentado pela YCloud (HMAC-SHA256 de
    // "timestamp.corpo" com o secret do endpoint) não bate com o que eles
    // realmente enviam — testado exaustivamente (secret confirmado idêntico
    // via API, corpo e timestamp corretos, várias variações de formato,
    // nenhuma bate). Enquanto o suporte deles não esclarece, processamos a
    // mensagem mesmo sem poder confirmar a assinatura — NUNCA chamado de
    // "valida" no diagnóstico, pra ficar visível que a verificação real está
    // efetivamente desligada. Assim que a YCloud confirmar o formato certo,
    // reverter para rejeitar (como nas revisões anteriores desta rota).
    const signatureStatus: WhatsAppWebhookSignatureStatus = signatureValid
      ? 'valida'
      : 'invalida_processada_mesmo_assim';
    if (!signatureValid) {
      console.warn(
        '[WhatsApp Webhook] Assinatura não confere (modo temporário: processando mesmo assim — ver aviso no diagnóstico).'
      );
    }

    // Extrai as mensagens do payload ANTES de tocar em qualquer estado — a
    // leitura real do store acontece dentro da transação (claimWhatsAppMessages
    // Transactionally), nunca aqui, para garantir que o dedup e a gravação
    // vejam sempre o estado mais recente no momento exato do commit, não um
    // snapshot local possivelmente desatualizado.
    let entryCount = 0;
    let parseErrorMessage: string | undefined;
    const incomingMessages: Array<{
      value: { contacts?: Array<{ profile?: { name?: string }; referral?: Record<string, unknown> }> };
      msg: Record<string, unknown>;
    }> = [];
    try {
      // A YCloud entrega UM evento por chamada (não um lote estilo
      // entry[].changes[].value.messages[] da Meta). Só
      // "whatsapp.inbound_message.received" vira mensagem de atendimento aqui
      // — outros tipos (status de entrega, preferência de marketing, SMS,
      // etc.) são reconhecidos e ignorados silenciosamente, mas ainda recebem
      // 200 OK pra YCloud não reentregar o mesmo evento à toa.
      const event = req.body as {
        type?: string;
        whatsappInboundMessage?: Record<string, unknown>;
      };
      if (event?.type === 'whatsapp.inbound_message.received' && event.whatsappInboundMessage) {
        entryCount = 1;
        const inbound = event.whatsappInboundMessage;
        // externalMessageId precisa ser o wamid (ID original na própria rede
        // do WhatsApp) e não o "id" interno da YCloud — é esse valor que já
        // era usado como chave de dedup/documento do Firestore desde a
        // integração direta com a Meta, e reentregas do mesmo wamid (de
        // qualquer provedor) precisam continuar batendo na mesma chave.
        const wamid = (inbound.wamid as string | undefined) || (inbound.id as string | undefined);
        if (wamid) {
          incomingMessages.push({
            value: {
              contacts: [
                {
                  profile: { name: (inbound.customerProfile as { name?: string } | undefined)?.name },
                  referral: inbound.referral as Record<string, unknown> | undefined,
                },
              ],
            },
            msg: { ...inbound, id: wamid },
          });
        }
      }
    } catch (err) {
      parseErrorMessage = err instanceof Error ? err.message : String(err);
      console.error('[WhatsApp Webhook] Erro ao interpretar payload recebido:', err);
    }
    const messagesFound = incomingMessages.length;

    // Transação do Firestore: lê fresco, reivindica (reaproveitando
    // handleInboundWhatsAppMessage) e escreve de volta — tudo atômico, com
    // timeout para nunca travar a resposta (ver claimWhatsAppMessages
    // Transactionally para o porquê disto fechar as duas falhas revisadas
    // nesta sessão: resultado incerto após timeout, e concorrência entre
    // instâncias/chamadas).
    const transactionResult = await claimWhatsAppMessagesTransactionally(incomingMessages, FIRESTORE_SYNC_AWAIT_TIMEOUT_MS);

    if (!transactionResult.ok || parseErrorMessage) {
      // Nada foi commitado no Firestore (fonte durável) — não existe
      // "mensagem processada" sem isso. Responder 200 aqui diria à Meta
      // "não precisa reentregar" sobre algo que não existe em nenhuma cópia
      // durável; por isso HTTP 503. O disco local NÃO é tocado agora — se a
      // transação abandonada (por timeout) ainda commitar depois, ela
      // mesma garante não duplicar nada (ver comentário da função);
      // continuar sem gravar aqui evita que esta instância fique com um
      // cache local inconsistente com o que pode vir a existir no Firestore.
      const combinedError = parseErrorMessage || transactionResult.errorMessage;
      console.error(
        `[WhatsApp Webhook] Reivindicação transacional falhou (${combinedError}) — respondendo erro para a Meta reentregar; nenhuma mensagem foi marcada como concluída.`
      );
      // Ainda registra o evento no diagnóstico — best-effort, numa cópia
      // local independente (não afeta a decisão de dedup, só visibilidade).
      const diagnosticOnlyStore = loadStore();
      recordWhatsAppWebhookEvent(diagnosticOnlyStore, {
        signatureStatus,
        entryCount,
        messagesFound,
        messagesProcessed: 0,
        messagesDuplicated: 0,
        attendanceIdsTouched: [],
        errorMessage: combinedError || 'Reivindicação transacional falhou — reentrega esperada.',
        firestoreSyncError: transactionResult.errorMessage,
      });
      try {
        writeStoreToLocalDisk(diagnosticOnlyStore);
      } catch {
        // best-effort — só para visibilidade no diagnóstico, não é a falha principal.
      }
      res.sendStatus(503);
      return;
    }

    // Sucesso confirmado pelo Firestore — agora sim atualiza o cache local
    // (best-effort: se falhar, o Firestore já é a fonte de verdade) e
    // registra o evento no mesmo snapshot que acabou de ser commitado.
    const mergedStore = transactionResult.mergedStore as PersistentStore;
    recordWhatsAppWebhookEvent(mergedStore, {
      signatureStatus,
      entryCount,
      messagesFound,
      messagesProcessed: transactionResult.messagesProcessed,
      messagesDuplicated: transactionResult.messagesDuplicated,
      attendanceIdsTouched: transactionResult.attendanceIdsTouched,
    });
    try {
      writeStoreToLocalDisk(mergedStore);
    } catch (err) {
      console.error(
        '[Store] Firestore confirmado, mas a cópia local (cache) falhou — sem perda de dado:',
        err instanceof Error ? err.message : err
      );
    }
    // A entrada de diagnóstico (log do evento) foi adicionada DEPOIS do
    // commit da transação — só existe localmente até aqui. Sincroniza em
    // segundo plano (fire-and-forget, best-effort, como saveStore()), e só a
    // chave do log em si — a mensagem/atendimento já estão duráveis desde a
    // transação acima, não precisam ser regravados, e não gravar as outras
    // chaves evita sobrescrever por cima do que outra rota tenha mudado
    // nesse meio-tempo.
    void persistStoreKeysTransactionally(mergedStore, {
      changedTopLevelKeys: ['whatsappWebhookLog'],
      attendanceUpdates: [],
      attendanceDeletes: [],
      agentChatNewMessages: {},
    });

    res.sendStatus(200);

    // Atualiza a mesa da Carla (e qualquer outro dispositivo já aberto) ao vivo —
    // antes, a mensagem era salva mas só aparecia depois de um F5 manual. Isto
    // acontece depois da resposta por ser só uma notificação best-effort — o
    // dado em si já está persistido com segurança no passo acima.
    for (const attendanceId of transactionResult.attendanceIdsTouched) {
      const attendance = mergedStore.attendances.find((a) => a.id === attendanceId);
      if (attendance) {
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: new Date().toISOString(),
          sourceStationName: 'WhatsApp (webhook)',
          attendance,
        });
      }
    }
  });

  // Diagnóstico do WhatsApp para Configurações — só presença de variável (nunca o
  // valor), último evento de webhook recebido e os mais recentes. Leitura rápida,
  // sem chamada de rede: serve para abrir a tela sem custo nem demora.
  app.get('/api/whatsapp/diagnostics', (_req, res) => {
    const store = loadStore();
    const log = store.whatsappWebhookLog || [];
    res.json({
      ok: true,
      config: {
        webhookSecret: Boolean(process.env.YCLOUD_WEBHOOK_SECRET),
        apiKey: Boolean(process.env.YCLOUD_API_KEY),
        fromNumber: Boolean(process.env.YCLOUD_WHATSAPP_FROM),
      },
      webhookCallbackPath: '/api/webhooks/whatsapp',
      integrationStatus: store.settings.integrations?.whatsapp || null,
      lastEvent: log[0] || null,
      recentEvents: log.slice(0, 10),
      // Acima do limite, o backup no Firestore (restaurado quando a instância
      // do Cloud Run sobe sem disco local) passa a falhar silenciosamente —
      // ver persistStoreKeysTransactionally(). nearLimit vira o aviso visível aqui.
      // juliaData tem documento (e orçamento de 1MB) próprio desde a
      // separação de appState/juliaData — reportado à parte, nunca mais
      // somado ao de appState/main.
      firestoreBackup: getFirestoreStoreSizeInfo(store),
      juliaDataBackup: getJuliaDataSizeInfo(store),
    });
  });

  // Checagem viva (chama a Graph API de verdade) — separada da leitura acima pra
  // não fazer uma chamada de rede toda vez que alguém só abre Configurações.
  app.post('/api/whatsapp/diagnostics/verify-connection', async (_req, res) => {
    const store = loadStore();
    const result = await checkIntegrationConnection('whatsapp');
    if (!store.settings.integrations) store.settings.integrations = {};
    store.settings.integrations.whatsapp = {
      state: result.state,
      lastCheckedAt: new Date().toISOString(),
      errorMessage: result.ok ? undefined : result.message,
      accountLabel: result.accountLabel,
    };
    saveStore(store);
    res.json({ ok: true, result: store.settings.integrations.whatsapp });
  });

  // Checagem viva (chama a Graph API de verdade) para Instagram/Facebook — mesmo
  // padrão exato da rota de verificação do WhatsApp acima, só parametrizada por canal.
  app.post('/api/integrations/:channel/verify-connection', async (req, res) => {
    const { channel } = req.params as { channel: string };
    if (channel !== 'instagram' && channel !== 'facebook') {
      res.status(400).json({ error: 'Canal inválido. Use "instagram" ou "facebook".' });
      return;
    }
    const store = loadStore();
    const result = await checkIntegrationConnection(channel);
    if (!store.settings.integrations) store.settings.integrations = {};
    store.settings.integrations[channel] = {
      state: result.state,
      lastCheckedAt: new Date().toISOString(),
      errorMessage: result.ok ? undefined : result.message,
      accountLabel: result.accountLabel,
    };
    saveStore(store);
    res.json({ ok: true, result: store.settings.integrations[channel] });
  });

  // Configura o template de WhatsApp aprovado pela Meta usado no disparo automático em
  // massa (Lista de Transmissão) — nunca aceita texto livre nesse fluxo; só o nome do
  // template, que precisa já existir aprovado no WhatsApp Business Manager/YCloud.
  app.put('/api/settings/julia-whatsapp-template', (req, res) => {
    const { name, languageCode, hasImageHeader, bodyVariableName, actorName } = req.body as {
      name?: string;
      languageCode?: string;
      hasImageHeader?: boolean;
      bodyVariableName?: string;
      actorName?: string;
    };
    if (!name || !name.trim()) {
      res.status(400).json({ error: 'Informe o nome do template aprovado pela Meta.' });
      return;
    }
    const store = loadStore();
    store.settings.juliaWhatsappBroadcastTemplate = {
      name: name.trim(),
      languageCode: (languageCode || 'pt_BR').trim(),
      hasImageHeader: Boolean(hasImageHeader),
      bodyVariableName: bodyVariableName?.trim() || undefined,
      updatedAt: new Date().toISOString(),
      updatedBy: actorName,
    };
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'settings:updated',
      timestamp: new Date().toISOString(),
      settings: store.settings,
    });
    res.json({ ok: true, juliaWhatsappBroadcastTemplate: store.settings.juliaWhatsappBroadcastTemplate });
  });

  // Testa o template de disparo em massa num ÚNICO telefone escolhido — nunca mexe em
  // store.clients, nunca cria campanha nem BackgroundTask. Existe só pra validar que o
  // template aprovado/variável/cabeçalho de imagem realmente funcionam antes de mandar
  // pra base inteira de clientes reais.
  app.post('/api/julia/test-whatsapp-template', async (req, res) => {
    try {
      const { phone, testBodyText } = req.body as { phone?: string; testBodyText?: string };
      if (!phone || !phone.trim()) {
        res.status(400).json({ error: 'Informe o telefone de teste (com DDD/DDI).' });
        return;
      }
      const store = loadStore();
      const template = store.settings.juliaWhatsappBroadcastTemplate;
      if (!template || !template.name) {
        res.status(400).json({
          error: 'Nenhum template configurado em Configurações — salve o template antes de testar.',
        });
        return;
      }
      let headerImageUrl: string | undefined;
      if (template.hasImageHeader) {
        const baseUrl = getPublicBaseUrl();
        const testPhoto = store.juliaData?.photos?.[0];
        if (!baseUrl || !testPhoto) {
          res.status(400).json({
            error:
              'Template exige cabeçalho de imagem, mas falta APP_URL configurado no ambiente ou nenhuma foto disponível na biblioteca da Júlia para o teste.',
          });
          return;
        }
        headerImageUrl = `${baseUrl}${testPhoto.imageUrl}`;
      }
      const result = await sendWhatsAppTemplateMessage(
        phone.trim(),
        template.name,
        template.languageCode || 'pt_BR',
        testBodyText?.trim() || 'Este é um teste do template de disparo automático da Castros Interiores.',
        headerImageUrl,
        template.bodyVariableName
      );
      if (!result.ok) {
        res.status(502).json({ error: result.errorMessage || 'Falha ao enviar o teste.' });
        return;
      }
      res.json({ ok: true, externalId: result.externalId });
    } catch (err) {
      console.error('Erro ao testar template de WhatsApp:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Erro ao testar template.' });
    }
  });

  // Envio imediato pelo canal OFICIAL e integrado do WhatsApp — diferente do
  // link manual wa.me (que só abre o WhatsApp do atendente para ele mandar com
  // a própria mão). Só funciona quando a integração estiver realmente conectada;
  // caso contrário recusa com o motivo exato, nunca finge sucesso.
  app.post('/api/whatsapp/send-now', async (req, res) => {
    const store = loadStore();
    const { attendanceId, to, text } = req.body as {
      attendanceId?: string;
      to: string;
      text: string;
    };
    if (!to || !text) {
      res.status(400).json({ error: 'Telefone e texto são obrigatórios.' });
      return;
    }
    const status = store.settings.integrations?.whatsapp;
    if (!status || status.state !== 'conectado') {
      res.status(409).json({
        error:
          'Integração oficial do WhatsApp não está conectada. Use o compartilhamento manual (abre o WhatsApp para você enviar) enquanto a integração não estiver configurada.',
      });
      return;
    }
    const result = await sendWhatsAppMessage(to, text);
    if (!result.ok) {
      res.status(502).json({ error: result.errorMessage || 'Falha ao enviar mensagem.' });
      return;
    }
    if (attendanceId) {
      if (!store.agentChats) store.agentChats = {};
      if (!store.agentChats['carla_atendimento']) store.agentChats['carla_atendimento'] = [];
      store.agentChats['carla_atendimento'].push({
        id: `cmsg-wa-${Date.now()}`,
        deskId: 'carla_atendimento',
        sender: 'agent',
        agentName: (req.headers['x-station-name'] as string) || 'Carla',
        text,
        modality: 'texto',
        timestamp: new Date().toISOString(),
        attendanceId,
        externalChannel: 'whatsapp',
        externalMessageId: result.externalId,
      });
      saveStore(store);
    }
    res.json({ ok: true, externalId: result.externalId });
  });

  // Direct mobile photo upload for Júlia Marketing (NO active attendance required!)
  app.post('/api/julia/photos', (req, res) => {
    try {
      const store = loadStore();
      if (!store.juliaData) {
        store.juliaData = getDefaultJuliaData();
      }
      const {
        title,
        caption,
        tag,
        dataUrl,
        thumbnailDataUrl,
        mimeType,
        sourceDevice,
      } = req.body as {
        title?: string;
        caption?: string;
        tag?: JuliaMarketingPhoto['tag'];
        dataUrl: string;
        thumbnailDataUrl?: string;
        mimeType?: string;
        sourceDevice?: string;
      };

      if (!dataUrl) {
        res.status(400).json({ error: 'Imagem não enviada.' });
        return;
      }

      const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Formato de imagem inválido.' });
        return;
      }

      // O prefixo da própria data URL (match[1]) descreve os bytes reais que seguem;
      // um "mimeType" enviado à parte é só uma alegação do cliente e pode estar errado
      // (ex.: miniatura sempre marcada como jpeg mesmo quando a imagem original é PNG).
      // Por isso o prefixo tem prioridade — nunca declarar um tipo que não bate com o conteúdo.
      const detectedMime = match[1] || mimeType || 'image/jpeg';
      const base64Data = match[2];
      const ext = detectedMime.includes('png')
        ? '.png'
        : detectedMime.includes('webp')
        ? '.webp'
        : '.jpg';

      const photoId = `jphoto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const safeFileName = `julia_${photoId}${ext}`;
      savePhotoFile(safeFileName, Buffer.from(base64Data, 'base64'), detectedMime);

      const newPhoto: JuliaMarketingPhoto = {
        id: photoId,
        title: title?.trim() || `Foto Publicitária #${store.juliaData.photos.length + 1}`,
        caption:
          caption?.trim() ||
          'Recebida diretamente na galeria de Marketing e Divulgação da Júlia.',
        tag: tag || 'Estofado Pronto',
        imageUrl: `/api/photos/${safeFileName}`,
        thumbnailDataUrl: thumbnailDataUrl || '',
        mimeType: detectedMime,
        sourceDevice: sourceDevice || 'Celular',
        createdAt: new Date().toISOString(),
      };

      store.juliaData.photos.unshift(newPhoto);

      // Automatically link to the active Smart Ad project so it's immediately ready in Step 1..12
      const activeProj = store.juliaData.projects.find(
        (p) => p.id === store.juliaData?.activeProjectId
      );
      if (activeProj) {
        if (!activeProj.selectedPhotoIds.includes(newPhoto.id)) {
          activeProj.selectedPhotoIds.unshift(newPhoto.id);
        }
        if (!activeProj.posterConfig.photoId) {
          activeProj.posterConfig.photoId = newPhoto.id;
        }
      }

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'julia:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        sourceStationName: sourceDevice || 'Celular — Júlia Marketing',
        juliaData: store.juliaData,
      });

      res.json({ ok: true, photo: newPhoto, juliaData: store.juliaData });
    } catch (error) {
      console.error('Erro ao salvar foto da Júlia Marketing:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Erro ao salvar foto na galeria da Júlia.',
      });
    }
  });

  app.delete('/api/julia/photos/:photoId', async (req, res) => {
    const store = loadStore();
    if (!store.juliaData) {
      store.juliaData = getDefaultJuliaData();
    }
    const { photoId } = req.params;
    const photoToDelete = store.juliaData.photos.find((p) => p.id === photoId);
    store.juliaData.photos = store.juliaData.photos.filter((p) => p.id !== photoId);
    store.juliaData.projects = store.juliaData.projects.map((proj) => ({
      ...proj,
      selectedPhotoIds: proj.selectedPhotoIds.filter((id) => id !== photoId),
      posterConfig:
        proj.posterConfig.photoId === photoId
          ? { ...proj.posterConfig, photoId: undefined }
          : proj.posterConfig,
      carouselSlides: proj.carouselSlides.map((slide) =>
        slide.photoId === photoId ? { ...slide, photoId: undefined } : slide
      ),
      catalogEntries: proj.catalogEntries.map((entry) => ({
        ...entry,
        photoId: entry.photoId === photoId ? undefined : entry.photoId,
        photoIds: entry.photoIds ? entry.photoIds.filter((id) => id !== photoId) : entry.photoIds,
      })),
    }));
    saveStore(store);

    // Sem isto, a foto "excluída" ressuscitava sozinha: reconcileJuliaPhotosFromDisk
    // roda em TODO loadStore() e varre o disco local em busca de arquivos
    // julia_*.{jpg,png,webp} que não estejam mais em juliaData.photos, recriando o
    // registro — e mesmo apagando só o arquivo local, qualquer requisição a
    // /api/photos/:fileName (ex.: um <img> ainda apontando pra essa URL em algum
    // lugar) chama ensurePhotoFileAvailable, que baixa de novo do Firebase Storage
    // se o arquivo não existir localmente. Só apagando dos dois lugares a foto
    // some de verdade e não volta.
    if (photoToDelete) {
      const fileName = photoToDelete.imageUrl.startsWith('/api/photos/')
        ? photoToDelete.imageUrl.replace('/api/photos/', '').split('?')[0]
        : null;
      if (fileName) {
        try {
          const filePath = path.join(PHOTOS_DIR, fileName);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        } catch (err) {
          console.error(
            `[Julia Fotos] Falha ao apagar arquivo local ${fileName}:`,
            err instanceof Error ? err.message : err
          );
        }
        try {
          await storageBucket.file(`photos/${fileName}`).delete({ ignoreNotFound: true });
        } catch (err) {
          console.error(
            `[Julia Fotos] Falha ao apagar ${fileName} do Firebase Storage (pode ressuscitar numa instância nova):`,
            err instanceof Error ? err.message : err
          );
        }
      }
    }

    broadcastRealtimeEvent({
      type: 'julia:updated',
      timestamp: new Date().toISOString(),
      juliaData: store.juliaData,
    });
    res.json({ ok: true, juliaData: store.juliaData });
  });

  // Apaga de vez um projeto de Anúncio Inteligente (ex.: campanha de teste) —
  // não mexe nas fotos da biblioteca (podem estar em uso por outro projeto),
  // só no projeto em si. Se o projeto apagado era o ativo, cai pro primeiro
  // projeto restante (ou nenhum, se não sobrar nenhum).
  app.delete('/api/julia/projects/:id', (req, res) => {
    const store = loadStore();
    if (!store.juliaData) {
      store.juliaData = getDefaultJuliaData();
    }
    const { id } = req.params;
    const existed = store.juliaData.projects.some((p) => p.id === id);
    if (!existed) {
      res.status(404).json({ error: 'Projeto de campanha não encontrado.' });
      return;
    }
    store.juliaData.projects = store.juliaData.projects.filter((p) => p.id !== id);
    if (store.juliaData.activeProjectId === id) {
      store.juliaData.activeProjectId = store.juliaData.projects[0]?.id || '';
    }
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'julia:updated',
      timestamp: new Date().toISOString(),
      juliaData: store.juliaData,
    });
    res.json({ ok: true, juliaData: store.juliaData });
  });

  // ==========================================================================
  // JULIANO — VENDAS DE PRODUTOS PRONTOS (mesa 10)
  // Catálogo e vendas próprios, isolados de AttendanceRecord. A venda só toca
  // dados compartilhados em dois pontos deliberados: lê store.clients (mesma
  // lista da Carla) e grava em store.officeData.generalTransactions (mesmo
  // mecanismo que já alimenta o financeiro da Mila, sem mudar o código dela).
  // ==========================================================================

  app.get('/api/juliano/products', (_req, res) => {
    const store = loadStore();
    res.json({ ok: true, products: getJulianoData(store).products });
  });

  app.post('/api/juliano/products', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const {
        name,
        description,
        category,
        color,
        size,
        style,
        widthCm,
        heightCm,
        depthCm,
        priceCents,
        stockQuantity,
        dataUrl,
        mimeType,
        code,
        model,
        minStockQuantity,
        targetStockQuantity,
      } = req.body as {
        name: string;
        description?: string;
        category?: string;
        color?: string;
        size?: string;
        style?: string;
        widthCm?: number;
        heightCm?: number;
        depthCm?: number;
        priceCents: number;
        stockQuantity: number;
        dataUrl?: string;
        mimeType?: string;
        code?: string;
        model?: string;
        minStockQuantity?: number;
        targetStockQuantity?: number;
      };

      if (!name?.trim()) {
        res.status(400).json({ error: 'Informe o nome do produto.' });
        return;
      }
      if (typeof priceCents !== 'number' || priceCents <= 0) {
        res.status(400).json({ error: 'Informe um preço de venda válido.' });
        return;
      }
      if (typeof stockQuantity !== 'number' || stockQuantity < 0) {
        res.status(400).json({ error: 'Informe uma quantidade em estoque válida (0 ou mais).' });
        return;
      }

      const photoUrls: string[] = [];
      if (dataUrl) {
        const savedUrl = saveJulianoProductPhoto(dataUrl, mimeType);
        if (!savedUrl) {
          res.status(400).json({ error: 'Formato de imagem inválido.' });
          return;
        }
        photoUrls.push(savedUrl);
      }

      const now = new Date().toISOString();
      const newProduct: ReadyMadeProduct = {
        id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim(),
        description: description?.trim() || undefined,
        category: category?.trim() || undefined,
        color: color?.trim() || undefined,
        size: size?.trim() || undefined,
        style: style?.trim() || undefined,
        widthCm: typeof widthCm === 'number' && widthCm > 0 ? widthCm : undefined,
        heightCm: typeof heightCm === 'number' && heightCm > 0 ? heightCm : undefined,
        depthCm: typeof depthCm === 'number' && depthCm > 0 ? depthCm : undefined,
        priceCents,
        stockQuantity,
        code: code?.trim() || undefined,
        model: model?.trim() || undefined,
        minStockQuantity: typeof minStockQuantity === 'number' && minStockQuantity >= 0 ? minStockQuantity : undefined,
        targetStockQuantity: typeof targetStockQuantity === 'number' && targetStockQuantity >= 0 ? targetStockQuantity : undefined,
        photoUrls,
        createdAt: now,
        updatedAt: now,
      };
      julianoData.products.unshift(newProduct);
      // Henrique — produto já pode nascer no/abaixo do mínimo cadastrado.
      checkAndCreateReplenishmentOrder(store, newProduct, 'Produto cadastrado já abaixo do mínimo');
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      res.json({ ok: true, product: newProduct, julianoData });
    } catch (error) {
      console.error('Erro ao cadastrar produto do Juliano:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao cadastrar produto.',
      });
    }
  });

  app.put('/api/juliano/products/:id', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      const {
        name,
        description,
        category,
        color,
        size,
        style,
        widthCm,
        heightCm,
        depthCm,
        priceCents,
        stockQuantity,
        code,
        model,
        minStockQuantity,
        targetStockQuantity,
      } = req.body as {
        name?: string;
        description?: string;
        category?: string;
        color?: string;
        size?: string;
        style?: string;
        widthCm?: number | null;
        heightCm?: number | null;
        depthCm?: number | null;
        priceCents?: number;
        stockQuantity?: number;
        code?: string;
        model?: string;
        minStockQuantity?: number | null;
        targetStockQuantity?: number | null;
      };
      if (name !== undefined) product.name = name.trim();
      if (description !== undefined) product.description = description.trim() || undefined;
      if (category !== undefined) product.category = category.trim() || undefined;
      if (color !== undefined) product.color = color.trim() || undefined;
      if (size !== undefined) product.size = size.trim() || undefined;
      if (style !== undefined) product.style = style.trim() || undefined;
      if (widthCm !== undefined) product.widthCm = typeof widthCm === 'number' && widthCm > 0 ? widthCm : undefined;
      if (heightCm !== undefined) product.heightCm = typeof heightCm === 'number' && heightCm > 0 ? heightCm : undefined;
      if (depthCm !== undefined) product.depthCm = typeof depthCm === 'number' && depthCm > 0 ? depthCm : undefined;
      if (code !== undefined) product.code = code.trim() || undefined;
      if (model !== undefined) product.model = model.trim() || undefined;
      if (minStockQuantity !== undefined) {
        product.minStockQuantity = typeof minStockQuantity === 'number' && minStockQuantity >= 0 ? minStockQuantity : undefined;
      }
      if (targetStockQuantity !== undefined) {
        product.targetStockQuantity = typeof targetStockQuantity === 'number' && targetStockQuantity >= 0 ? targetStockQuantity : undefined;
      }
      if (priceCents !== undefined) {
        if (typeof priceCents !== 'number' || priceCents <= 0) {
          res.status(400).json({ error: 'Preço de venda inválido.' });
          return;
        }
        product.priceCents = priceCents;
      }
      if (stockQuantity !== undefined) {
        if (typeof stockQuantity !== 'number' || stockQuantity < 0) {
          res.status(400).json({ error: 'Quantidade em estoque inválida.' });
          return;
        }
        product.stockQuantity = stockQuantity;
      }
      product.updatedAt = new Date().toISOString();
      // Henrique — editar manualmente mínimo/estoque pode deixar o produto já
      // abaixo do mínimo na hora; verifica e gera ordem de reposição se for o caso.
      checkAndCreateReplenishmentOrder(store, product, 'Ajuste manual de cadastro/estoque');
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      res.json({ ok: true, product, julianoData });
    } catch (error) {
      console.error('Erro ao atualizar produto do Juliano:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao atualizar produto.',
      });
    }
  });

  app.delete('/api/juliano/products/:id', (req, res) => {
    const store = loadStore();
    const julianoData = getJulianoData(store);
    julianoData.products = julianoData.products.filter((p) => p.id !== req.params.id);
    saveStore(store);
    broadcastRealtimeEvent({
      type: 'juliano:updated',
      timestamp: new Date().toISOString(),
      sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
      julianoData,
    });
    res.json({ ok: true, julianoData });
  });

  // Acrescenta mais uma foto à galeria do produto (não substitui as já
  // existentes) — a primeira foto da galeria continua sendo a capa.
  app.post('/api/juliano/products/:id/photos', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      const { dataUrl, mimeType } = req.body as { dataUrl?: string; mimeType?: string };
      if (!dataUrl) {
        res.status(400).json({ error: 'Imagem não enviada.' });
        return;
      }
      const savedUrl = saveJulianoProductPhoto(dataUrl, mimeType);
      if (!savedUrl) {
        res.status(400).json({ error: 'Formato de imagem inválido.' });
        return;
      }
      const wasFirstPhoto = product.photoUrls.length === 0;
      product.photoUrls.push(savedUrl);
      // Primeira foto do produto trocou de "nenhuma" para "essa" — se ele já
      // tinha sido enviado pra Júlia (impossível sem capa, mas por segurança),
      // zera o vínculo pra evitar uma legenda certa com imagem errada.
      if (wasFirstPhoto) product.juliaPhotoId = undefined;
      product.updatedAt = new Date().toISOString();
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      res.json({ ok: true, product, julianoData });
    } catch (error) {
      console.error('Erro ao adicionar foto ao produto do Juliano:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao adicionar foto.',
      });
    }
  });

  // Remove uma foto específica da galeria pelo índice. Se a foto removida
  // era a capa (índice 0) e a entrada já tinha sido enviada à Júlia, zera o
  // vínculo — a nova capa (se houver) precisa ser enviada de novo.
  app.delete('/api/juliano/products/:id/photos/:photoIndex', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      const index = parseInt(req.params.photoIndex, 10);
      if (Number.isNaN(index) || index < 0 || index >= product.photoUrls.length) {
        res.status(400).json({ error: 'Foto não encontrada nesse produto.' });
        return;
      }
      product.photoUrls.splice(index, 1);
      if (index === 0) product.juliaPhotoId = undefined;
      product.updatedAt = new Date().toISOString();
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      res.json({ ok: true, product, julianoData });
    } catch (error) {
      console.error('Erro ao remover foto do produto do Juliano:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao remover foto.',
      });
    }
  });

  // Envia (ou reenvia, atualizando) a foto do produto para a biblioteca de
  // campanhas da Júlia (store.juliaData.photos) — nunca cria campanha nem
  // agenda nada por conta própria, só disponibiliza a foto no mesmo formato
  // que ela já lê para montar anúncios.
  app.post('/api/juliano/products/:id/send-to-julia', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      const coverPhotoUrl = product.photoUrls[0];
      if (!coverPhotoUrl) {
        res.status(400).json({ error: 'Este produto ainda não tem foto cadastrada.' });
        return;
      }
      if (!store.juliaData) {
        store.juliaData = getDefaultJuliaData();
      }

      const existing = product.juliaPhotoId
        ? store.juliaData.photos.find((p) => p.id === product.juliaPhotoId)
        : undefined;

      if (existing) {
        existing.title = product.name;
        existing.caption = product.description || `Produto pronto disponível — ${product.name}.`;
        existing.imageUrl = coverPhotoUrl;
        saveStore(store);
        res.json({ ok: true, photo: existing, product });
        return;
      }

      const newPhoto: JuliaMarketingPhoto = {
        id: `jphoto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: product.name,
        caption: product.description || `Produto pronto disponível — ${product.name}.`,
        tag: 'Vitrine / Catálogo',
        imageUrl: coverPhotoUrl,
        thumbnailDataUrl: '',
        mimeType: 'image/jpeg',
        sourceDevice: 'Mesa do Juliano — Vendas de Produtos Prontos',
        createdAt: new Date().toISOString(),
      };
      store.juliaData.photos.unshift(newPhoto);
      product.juliaPhotoId = newPhoto.id;
      product.updatedAt = new Date().toISOString();
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'julia:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        sourceStationName: 'Mesa do Juliano — Vendas de Produtos Prontos',
        juliaData: store.juliaData,
      });
      res.json({ ok: true, photo: newPhoto, product });
    } catch (error) {
      console.error('Erro ao enviar foto do produto para a Júlia:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao enviar foto para a Júlia.',
      });
    }
  });

  // ----------------------------------------------------------------------
  // MANUAL DE EXECUÇÃO + VISTA EXPLODIDA DO PRODUTO PRONTO (Henrique) —
  // gerados por IA a partir do cadastro, reaproveitados em toda ordem de
  // produção futura do mesmo produto. Sempre nascem como rascunho/gerada;
  // só valem como liberados depois de uma aprovação humana explícita —
  // mesmo princípio usado em todo o resto do sistema (execution-manual,
  // exploded-view do pedido de cliente, plano técnico, etc.).
  // ----------------------------------------------------------------------

  app.post('/api/juliano/products/:id/manual/prepare', async (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }

      const dims =
        product.widthCm || product.heightCm || product.depthCm
          ? `${product.widthCm ?? '?'}cm x ${product.heightCm ?? '?'}cm x ${product.depthCm ?? '?'}cm (L x A x P)`
          : 'Não cadastradas';

      const catalogLines = store.materials
        .slice(0, 80)
        .map(
          (m) =>
            `- ${m.name}${m.specification ? ` (${m.specification})` : ''} | unidade: ${m.unit} | estoque: ${m.physicalStock ?? 0} | preço real: R$ ${(m.unitCostCents / 100).toFixed(2)}/${m.unit}`
        )
        .join('\n');

      const context = `
DADOS DO PRODUTO JÁ CADASTRADO NO CATÁLOGO (não invente nada além disto):
- Nome: ${product.name}
- Categoria: ${product.category || 'Não informada'}
- Cor: ${product.color || 'Não informada'}
- Tamanho: ${product.size || 'Não informado'}
- Estilo: ${product.style || 'Não informado'}
- Medidas (L x A x P): ${dims}
- Modelo/Referência: ${product.model || 'Não informado'}
- Descrição: ${product.description || 'Sem descrição cadastrada'}

CATÁLOGO REAL DE MATÉRIA-PRIMA DA OFICINA (use estes nomes e preços quando o material corresponder; NUNCA invente preço para um item que não está nesta lista — deixe sem preço):
${catalogLines || '(catálogo vazio no momento)'}

TAREFA:
Monte o MANUAL DE EXECUÇÃO completo deste produto pronto (revestimento, estrutura/madeira, pés, espumas, percinta, forro, itens de fixação e qualquer outro insumo necessário para fabricar do zero), com plano de corte, direção do fio do tecido quando fizer sentido, instruções de costura e um passo a passo de montagem. Nunca invente preço — preço só existe se o nome do item corresponder a algo do catálogo acima. Nunca invente medida fora do que está cadastrado.`;

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const systemInstruction = `Você é o AGENTE HENRIQUE — Gerente de Produção e Controle de Estoque da Castros Interiores.
Sua tarefa agora é montar o manual de execução de um produto pronto do catálogo, com base só no que já está cadastrado. Você é técnico e meticuloso. Nunca inventa preço de material fora do catálogo real nem medida fora do cadastro.`;

      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts: [{ text: context }],
        systemInstruction,
        lockKey: `ready-made-manual:${product.id}`,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            partsList: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  specification: { type: Type.STRING },
                  category: { type: Type.STRING },
                  consumptionUnit: { type: Type.STRING },
                  requiredQuantity: { type: Type.NUMBER },
                  justifiedLossPercent: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: ['name', 'category', 'consumptionUnit', 'requiredQuantity'],
              },
            },
            cuttingPlanNote: { type: Type.STRING },
            fabricGrainDirection: { type: Type.STRING, description: "'Vertical', 'Horizontal' ou 'Indiferente'" },
            sewingInstructions: {
              type: Type.OBJECT,
              properties: {
                seamType: { type: Type.STRING },
                thread: { type: Type.STRING },
                stitch: { type: Type.STRING },
                marginsNote: { type: Type.STRING },
                notes: { type: Type.STRING },
              },
            },
            steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['partsList', 'cuttingPlanNote', 'steps'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const rawItems: any[] = Array.isArray(parsed.partsList) ? parsed.partsList : [];
      if (rawItems.length === 0) {
        res.status(502).json({ error: 'A IA não retornou nenhum item para o manual. Tente novamente.' });
        return;
      }

      const partsList: ReadyMadeProductManualItem[] = rawItems.map((it, idx) => {
        // Mesmo vínculo real com o catálogo usado por Pedro/Lucas (ver
        // resolveMaterialCatalogLink) — nunca um match por substring ingênuo.
        const resolution = resolveMaterialCatalogLink(
          `${it.name || ''} ${it.specification || ''}`.trim(),
          store.materials,
          it.consumptionUnit
        );
        const matched =
          resolution.status === 'vinculado'
            ? store.materials.find((m) => m.id === resolution.catalogItemId)
            : undefined;
        return {
          id: `rmi-${Date.now()}-${idx}`,
          name: String(it.name || 'Item'),
          specification: it.specification ? String(it.specification) : undefined,
          category: String(it.category || 'Outro'),
          consumptionUnit: String(it.consumptionUnit || 'un'),
          requiredQuantity: typeof it.requiredQuantity === 'number' ? it.requiredQuantity : 0,
          justifiedLossPercent: typeof it.justifiedLossPercent === 'number' ? it.justifiedLossPercent : undefined,
          notes: it.notes ? String(it.notes) : undefined,
          materialCatalogItemId: matched?.id,
          unitCostCents: matched ? matched.unitCostCents : null,
        };
      });

      const now = new Date().toISOString();
      if (!product.manuals) product.manuals = [];
      const latest = product.manuals.slice().sort((a, b) => b.version - a.version)[0];

      let manual: ReadyMadeProductManual;
      if (latest && latest.status === 'rascunho') {
        latest.partsList = partsList;
        latest.cuttingPlanNote = String(parsed.cuttingPlanNote || 'Pendente de medição.');
        latest.fabricGrainDirection = parsed.fabricGrainDirection || undefined;
        latest.sewingInstructions = parsed.sewingInstructions || {};
        latest.steps = Array.isArray(parsed.steps) ? parsed.steps.map(String) : [];
        latest.generatedAt = now;
        manual = latest;
      } else {
        manual = {
          id: `rmm-${Date.now()}`,
          productId: product.id,
          version: (latest?.version || 0) + 1,
          status: 'rascunho',
          partsList,
          cuttingPlanNote: String(parsed.cuttingPlanNote || 'Pendente de medição.'),
          fabricGrainDirection: parsed.fabricGrainDirection || undefined,
          sewingInstructions: parsed.sewingInstructions || {},
          steps: Array.isArray(parsed.steps) ? parsed.steps.map(String) : [],
          generatedAt: now,
        };
        product.manuals.push(manual);
      }

      product.updatedAt = now;
      saveStore(store);
      res.json({ ok: true, product, manual });
    } catch (error) {
      console.error('Erro ao gerar manual de execução do produto:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao gerar manual de execução.',
      });
    }
  });

  app.post('/api/juliano/products/:id/manual/:manualId/approve', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      const manual = (product.manuals || []).find((m) => m.id === req.params.manualId);
      if (!manual) {
        res.status(404).json({ error: 'Manual não encontrado.' });
        return;
      }
      const { approvedBy } = req.body as { approvedBy?: string };
      if (!approvedBy?.trim()) {
        res.status(400).json({ error: 'Informe quem está aprovando o manual.' });
        return;
      }
      manual.status = 'aprovado';
      manual.approvedBy = approvedBy.trim();
      manual.approvedAt = new Date().toISOString();
      saveStore(store);
      res.json({ ok: true, product, manual });
    } catch (error) {
      console.error('Erro ao aprovar manual de execução:', error);
      res.status(500).json({ error: 'Erro ao aprovar manual de execução.' });
    }
  });

  const READY_MADE_EXPLODED_VIEW_PROMPT =
    'Crie uma vista explodida ilustrativa deste mesmo produto novo de showroom. ' +
    'Separe visualmente os componentes identificáveis, mantendo sua relação de posição e montagem. ' +
    'Preserve o acabamento, cor e material observados nas fotos. ' +
    'Não apresente componentes internos desconhecidos como se tivessem sido fotografados ou inspecionados. ' +
    'Não transforme o produto em algo diferente do que já é.';

  app.post('/api/juliano/products/:id/exploded-view/generate', async (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      if (!product.photoUrls || product.photoUrls.length === 0) {
        res.status(400).json({ error: 'Este produto ainda não tem nenhuma foto cadastrada — cadastre pelo menos uma foto antes de gerar a vista explodida.' });
        return;
      }
      const { createdBy } = req.body as { createdBy?: string };
      const sourcePhotoUrls = product.photoUrls.slice(0, 3);

      const referencePhotos: Array<{ mimeType: string; data: string }> = [];
      for (const url of sourcePhotoUrls) {
        const resolved = await resolvePhotoBase64(url);
        if (resolved) referencePhotos.push(resolved);
      }
      if (referencePhotos.length === 0) {
        res.status(400).json({ error: 'Não foi possível ler os arquivos das fotos deste produto.' });
        return;
      }

      let generatedImageUrl: string | undefined;
      let generationError: string | undefined;
      try {
        const { imageBase64, imageMimeType } = await generateExplodedViewImage({
          prompt: READY_MADE_EXPLODED_VIEW_PROMPT,
          referencePhotos,
        });
        const ext = imageMimeType.includes('png') ? '.png' : imageMimeType.includes('webp') ? '.webp' : '.jpg';
        const fileName = `explodedview-juliano-${product.id}-${Date.now()}${ext}`;
        savePhotoFile(fileName, Buffer.from(imageBase64, 'base64'), imageMimeType);
        generatedImageUrl = `/api/photos/${fileName}`;
      } catch (genError) {
        generationError = genError instanceof Error ? genError.message : 'Erro ao gerar a vista explodida.';
      }

      if (!generatedImageUrl) {
        res.status(502).json({ error: generationError || 'Erro ao gerar a vista explodida.' });
        return;
      }

      const now = new Date().toISOString();
      if (!product.explodedViews) product.explodedViews = [];
      const previousVersion = product.explodedViews
        .slice()
        .sort((a, b) => b.version - a.version)[0];
      const view: ReadyMadeExplodedView = {
        id: `rev-${Date.now()}`,
        productId: product.id,
        version: (previousVersion?.version || 0) + 1,
        status: 'gerada',
        sourcePhotoUrls,
        generatedImageUrl,
        generationPrompt: READY_MADE_EXPLODED_VIEW_PROMPT,
        createdAt: now,
      };
      product.explodedViews.push(view);
      product.updatedAt = now;
      saveStore(store);
      res.json({ ok: true, product, view, createdBy });
    } catch (error) {
      console.error('Erro ao gerar vista explodida do produto:', error);
      res.status(500).json({ error: 'Erro ao gerar vista explodida.' });
    }
  });

  app.post('/api/juliano/products/:id/exploded-view/:simId/approve', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      const view = (product.explodedViews || []).find((v) => v.id === req.params.simId);
      if (!view) {
        res.status(404).json({ error: 'Vista explodida não encontrada.' });
        return;
      }
      const { approvedBy } = req.body as { approvedBy?: string };
      if (!approvedBy?.trim()) {
        res.status(400).json({ error: 'Informe quem está aprovando a vista explodida.' });
        return;
      }
      view.status = 'aprovada';
      view.approvedBy = approvedBy.trim();
      view.approvedAt = new Date().toISOString();
      saveStore(store);
      res.json({ ok: true, product, view });
    } catch (error) {
      console.error('Erro ao aprovar vista explodida:', error);
      res.status(500).json({ error: 'Erro ao aprovar vista explodida.' });
    }
  });

  app.post('/api/juliano/products/:id/exploded-view/:simId/reject', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === req.params.id);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      const view = (product.explodedViews || []).find((v) => v.id === req.params.simId);
      if (!view) {
        res.status(404).json({ error: 'Vista explodida não encontrada.' });
        return;
      }
      const { rejectedReason } = req.body as { rejectedReason?: string };
      view.status = 'rejeitada';
      view.rejectedReason = rejectedReason?.trim() || undefined;
      saveStore(store);
      res.json({ ok: true, product, view });
    } catch (error) {
      console.error('Erro ao rejeitar vista explodida:', error);
      res.status(500).json({ error: 'Erro ao rejeitar vista explodida.' });
    }
  });

  app.get('/api/juliano/sales', (_req, res) => {
    const store = loadStore();
    res.json({ ok: true, sales: getJulianoData(store).sales });
  });

  app.post('/api/juliano/sales', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const { clientId, clientName, clientPhone, items, paymentMethod, soldBy } = req.body as {
        clientId?: string;
        clientName?: string;
        clientPhone?: string;
        items: Array<{ productId: string; quantity: number }>;
        paymentMethod: ProductSalePaymentMethod;
        soldBy?: string;
      };

      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Adicione ao menos um produto à venda.' });
        return;
      }
      if (!paymentMethod) {
        res.status(400).json({ error: 'Selecione a forma de pagamento.' });
        return;
      }

      let resolvedClientName = clientName?.trim() || '';
      let resolvedClientPhone = clientPhone?.trim() || '';
      if (clientId) {
        const client = (store.clients || []).find((c) => c.id === clientId);
        if (!client) {
          res.status(404).json({ error: 'Cliente não encontrado.' });
          return;
        }
        resolvedClientName = client.name;
        resolvedClientPhone = client.phone;
      }
      if (!resolvedClientName) {
        res.status(400).json({ error: 'Informe o cliente da venda.' });
        return;
      }

      // Valida estoque de TODOS os itens antes de alterar qualquer coisa —
      // nunca vende parcialmente além do que existe de verdade.
      const saleItems: ProductSaleItem[] = [];
      for (const item of items) {
        const product = julianoData.products.find((p) => p.id === item.productId);
        if (!product) {
          res.status(404).json({ error: `Produto não encontrado (${item.productId}).` });
          return;
        }
        if (!item.quantity || item.quantity <= 0) {
          res.status(400).json({ error: `Quantidade inválida para ${product.name}.` });
          return;
        }
        if (product.stockQuantity < item.quantity) {
          res.status(400).json({
            error: `Estoque insuficiente de "${product.name}": disponível ${product.stockQuantity}, pedido ${item.quantity}.`,
          });
          return;
        }
        saleItems.push({
          productId: product.id,
          productName: product.name,
          quantity: item.quantity,
          unitPriceCents: product.priceCents,
        });
      }

      // Só decrementa estoque depois que TODA a validação passou.
      for (const saleItem of saleItems) {
        const product = julianoData.products.find((p) => p.id === saleItem.productId)!;
        product.stockQuantity -= saleItem.quantity;
        product.updatedAt = new Date().toISOString();
        // Henrique — venda pode derrubar o estoque até (ou abaixo d)o mínimo cadastrado;
        // verifica e gera ordem de produção de reposição automaticamente quando for o caso.
        checkAndCreateReplenishmentOrder(store, product, 'Venda registrada pelo Juliano');
      }

      const totalCents = saleItems.reduce((sum, it) => sum + it.unitPriceCents * it.quantity, 0);
      const now = new Date().toISOString();
      const nowDate = now.slice(0, 10);
      const saleNumber = nextProductSaleNumber(store);

      if (!store.officeData) store.officeData = createDefaultOfficeData();
      if (!store.officeData.generalTransactions) store.officeData.generalTransactions = [];
      const itemsSummary = saleItems.map((it) => `${it.quantity}x ${it.productName}`).join(', ');
      const financialTransaction: FinancialTransaction = {
        id: `gtx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: 'receita_cliente',
        description: `Venda de produto pronto (Juliano) — ${itemsSummary} — ${saleNumber}`,
        amountCents: totalCents,
        dueDate: nowDate,
        paymentDate: nowDate,
        paidDate: nowDate,
        createdAt: now,
        status: 'realizado',
        clientName: resolvedClientName,
        history: [],
      };
      store.officeData.generalTransactions.unshift(financialTransaction);

      const newSale: ProductSale = {
        id: `sale-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        saleNumber,
        clientId,
        clientName: resolvedClientName,
        clientPhone: resolvedClientPhone || undefined,
        items: saleItems,
        totalCents,
        paymentMethod,
        status: 'Concluída',
        generalTransactionId: financialTransaction.id,
        createdAt: now,
        soldBy: soldBy?.trim() || 'Juliano',
      };
      julianoData.sales.unshift(newSale);

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      broadcastRealtimeEvent({
        type: 'office:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
      });

      res.json({ ok: true, sale: newSale, julianoData, generalTransactions: store.officeData.generalTransactions });
    } catch (error) {
      console.error('Erro ao registrar venda do Juliano:', error);
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Erro ao registrar a venda.',
      });
    }
  });

  // Leads de clientes interessados em produto pronto, repassados pela Carla
  // (manual ou via WhatsApp) — ver createProductSaleLead.
  app.get('/api/juliano/leads', (_req, res) => {
    const store = loadStore();
    res.json({ ok: true, leads: getJulianoData(store).leads || [] });
  });

  app.put('/api/juliano/leads/:id', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const lead = (julianoData.leads || []).find((l) => l.id === req.params.id);
      if (!lead) {
        res.status(404).json({ error: 'Lead não encontrado.' });
        return;
      }
      const { status, notes } = req.body as { status?: ProductSaleLead['status']; notes?: string };
      const validStatuses: ProductSaleLead['status'][] = ['pendente', 'contatado', 'convertida', 'descartada'];
      if (status && !validStatuses.includes(status)) {
        res.status(400).json({ error: 'Status inválido.' });
        return;
      }
      if (status) lead.status = status;
      if (notes !== undefined) lead.notes = notes;
      lead.updatedAt = new Date().toISOString();
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      res.json({ ok: true, lead });
    } catch (error) {
      console.error('Erro ao atualizar lead do Juliano:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Erro ao atualizar o lead.' });
    }
  });

  // Confirma a entrega de uma venda de produto pronto — o cliente assina a ficha
  // impressa (ver generateProductDeliverySlipPdf), isso só registra no sistema que
  // aconteceu, pra conferência futura. Nunca guarda a assinatura em si.
  app.put('/api/juliano/sales/:id/delivery', (req, res) => {
    try {
      const store = loadStore();
      const julianoData = getJulianoData(store);
      const sale = julianoData.sales.find((s) => s.id === req.params.id);
      if (!sale) {
        res.status(404).json({ error: 'Venda não encontrada.' });
        return;
      }
      const { confirmedBy, notes } = req.body as { confirmedBy?: string; notes?: string };
      sale.delivery = {
        confirmedAt: new Date().toISOString(),
        confirmedBy: confirmedBy?.trim() || undefined,
        notes: notes?.trim() || undefined,
      };
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      res.json({ ok: true, sale });
    } catch (error) {
      console.error('Erro ao registrar entrega da venda:', error);
      res.status(500).json({ error: error instanceof Error ? error.message : 'Erro ao registrar a entrega.' });
    }
  });

  // Henrique — Gerente de Produção e Controle de Estoque (Mesa 11). Lê/gera ordens de
  // produção de reposição dos produtos prontos do Juliano (mesmo catálogo, só com os
  // campos de mínimo/meta a mais) — nunca inventa medida/modelo, só copia o que já
  // está cadastrado; e só dá entrada em estoque depois de confirmação humana explícita
  // de que o produto foi de fato fabricado.
  app.get('/api/henrique/production-orders', (_req, res) => {
    const store = loadStore();
    res.json({ ok: true, henriqueData: getHenriqueData(store) });
  });

  app.post('/api/henrique/production-orders', (req, res) => {
    try {
      const store = loadStore();
      const henriqueData = getHenriqueData(store);
      const julianoData = getJulianoData(store);
      const { productId, quantityToProduce, priority, reason, createdBy } = req.body as {
        productId: string;
        quantityToProduce: number;
        priority?: ProductionOrderPriority;
        reason?: string;
        createdBy?: string;
      };
      const product = julianoData.products.find((p) => p.id === productId);
      if (!product) {
        res.status(404).json({ error: 'Produto não encontrado.' });
        return;
      }
      if (!quantityToProduce || quantityToProduce <= 0) {
        res.status(400).json({ error: 'Informe uma quantidade a fabricar válida.' });
        return;
      }
      const now = new Date().toISOString();
      const order: ProductionOrder = {
        id: `po-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        orderNumber: nextProductionOrderNumber(store),
        productId: product.id,
        productName: product.name,
        productCode: product.code,
        quantityToProduce,
        officialMeasurements:
          product.widthCm || product.heightCm || product.depthCm
            ? { widthCm: product.widthCm, heightCm: product.heightCm, depthCm: product.depthCm }
            : undefined,
        model: product.model,
        reason: reason?.trim() || 'Ordem de produção aberta manualmente.',
        priority: priority || 'Normal',
        status: 'Pendente',
        createdAt: now,
        createdBy: createdBy?.trim() || 'Responsável pela fábrica',
      };
      henriqueData.productionOrders.unshift(order);
      handleNewProductionOrderMaterialCheck(store, order);
      saveStore(store);
      res.json({ ok: true, order, henriqueData });
    } catch (error) {
      console.error('Erro ao criar ordem de produção:', error);
      res.status(500).json({ error: 'Erro ao criar ordem de produção.' });
    }
  });

  app.post('/api/henrique/production-orders/:id/start', (req, res) => {
    try {
      const store = loadStore();
      const henriqueData = getHenriqueData(store);
      const order = henriqueData.productionOrders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({ error: 'Ordem de produção não encontrada.' });
        return;
      }
      if (order.status !== 'Pendente') {
        res.status(400).json({ error: `Ordem já está em "${order.status}" — só é possível iniciar uma ordem Pendente.` });
        return;
      }
      order.status = 'Em Fabricação';
      order.startedAt = new Date().toISOString();
      saveStore(store);
      res.json({ ok: true, order, henriqueData });
    } catch (error) {
      console.error('Erro ao iniciar ordem de produção:', error);
      res.status(500).json({ error: 'Erro ao iniciar ordem de produção.' });
    }
  });

  // Dá baixa da ordem e entrada no estoque — SÓ é chamada quando o responsável confirma
  // que o produto foi de fato fabricado. Nunca soma estoque antes dessa confirmação.
  app.post('/api/henrique/production-orders/:id/complete', (req, res) => {
    try {
      const store = loadStore();
      const henriqueData = getHenriqueData(store);
      const julianoData = getJulianoData(store);
      const order = henriqueData.productionOrders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({ error: 'Ordem de produção não encontrada.' });
        return;
      }
      const { actualQuantityProduced, completedBy, notes } = req.body as {
        actualQuantityProduced: number;
        completedBy: string;
        notes?: string;
      };
      const result = completeProductionOrder(store, order, { actualQuantityProduced, completedBy, notes });
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }

      const now = new Date().toISOString();
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'juliano:updated',
        timestamp: now,
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        julianoData,
      });
      res.json({ ok: true, order, stockEntry: result.stockEntry, henriqueData, julianoData });
    } catch (error) {
      console.error('Erro ao concluir ordem de produção:', error);
      res.status(500).json({ error: 'Erro ao concluir ordem de produção.' });
    }
  });

  app.post('/api/henrique/production-orders/:id/cancel', (req, res) => {
    try {
      const store = loadStore();
      const henriqueData = getHenriqueData(store);
      const order = henriqueData.productionOrders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({ error: 'Ordem de produção não encontrada.' });
        return;
      }
      if (order.status === 'Concluída' || order.status === 'Cancelada') {
        res.status(400).json({ error: `Ordem já está em "${order.status}" — nada a cancelar.` });
        return;
      }
      const { cancelReason } = req.body as { cancelReason?: string };
      order.status = 'Cancelada';
      order.cancelReason = cancelReason?.trim() || undefined;
      saveStore(store);
      res.json({ ok: true, order, henriqueData });
    } catch (error) {
      console.error('Erro ao cancelar ordem de produção:', error);
      res.status(500).json({ error: 'Erro ao cancelar ordem de produção.' });
    }
  });

  // Apaga de vez uma ordem de produção (ex.: cadastro de teste) — diferente de
  // cancelar, que mantém o registro marcado como "Cancelada" no histórico.
  app.delete('/api/henrique/production-orders/:id', (req, res) => {
    try {
      const store = loadStore();
      const henriqueData = getHenriqueData(store);
      const idx = henriqueData.productionOrders.findIndex((o) => o.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Ordem de produção não encontrada.' });
        return;
      }
      henriqueData.productionOrders.splice(idx, 1);
      saveStore(store);
      res.json({ ok: true, henriqueData });
    } catch (error) {
      console.error('Erro ao apagar ordem de produção:', error);
      res.status(500).json({ error: 'Erro ao apagar ordem de produção.' });
    }
  });

  // Encaminha uma ordem de produção interna (reposição de estoque de produto
  // pronto) para a mesa do Lucas virar um pedido de Fabricação de verdade —
  // mesmo sistema de ficha técnica, lista de peças/materiais e plano de
  // corte já usado pra pedido de cliente. Henrique e Juliano têm seu próprio
  // catálogo/produção (ReadyMadeProduct/ProductionOrder), deliberadamente
  // separado de AttendanceRecord; esta rota é a ponte explícita entre os
  // dois mundos, nunca criada automaticamente.
  app.post('/api/henrique/production-orders/:id/send-to-lucas', (req, res) => {
    try {
      const store = loadStore();
      const henriqueData = getHenriqueData(store);
      const order = henriqueData.productionOrders.find((o) => o.id === req.params.id);
      if (!order) {
        res.status(404).json({ error: 'Ordem de produção não encontrada.' });
        return;
      }
      if (order.linkedAttendanceId) {
        res.status(400).json({ error: 'Esta ordem já foi encaminhada para o Lucas.' });
        return;
      }
      if (order.status === 'Cancelada' || order.status === 'Concluída') {
        res.status(400).json({ error: `Ordem em "${order.status}" não pode ser encaminhada — já está encerrada.` });
        return;
      }

      const julianoData = getJulianoData(store);
      const product = julianoData.products.find((p) => p.id === order.productId);

      const dims = order.officialMeasurements;
      const measurementsText =
        dims && (dims.widthCm || dims.heightCm || dims.depthCm)
          ? `${dims.widthCm ?? '?'}cm (L) x ${dims.depthCm ?? '?'}cm (P) x ${dims.heightCm ?? '?'}cm (A)`
          : product && (product.widthCm || product.heightCm || product.depthCm)
          ? `${product.widthCm ?? '?'}cm (L) x ${product.depthCm ?? '?'}cm (P) x ${product.heightCm ?? '?'}cm (A)`
          : 'A validar na oficina';

      const newAttendance = buildNewAttendanceRecord(store, {
        orderType: 'Fabricação',
        clientName: `Produção Interna — Reposição de Estoque (${order.orderNumber})`,
        clientPhone: 'não aplicável (produção interna)',
        furnitureType: order.productName,
        piecesCount: `${order.quantityToProduce} unidade(s)`,
        approxMeasurements: measurementsText,
        fabricAndComfortPreference: product?.description || product?.color || 'não informado',
        notes: `Ordem de produção interna ${order.orderNumber}, encaminhada por Henrique (Produção e Controle de Estoque). ${
          order.reason ? `Motivo da produção: ${order.reason}.` : ''
        } Esta não é uma venda a cliente — é reposição de estoque do catálogo de produtos prontos.`,
      });
      newAttendance.isInternalProduction = true;
      newAttendance.linkedProductionOrderId = order.id;
      store.attendances.push(newAttendance);

      createOrderHandoff(store, newAttendance, {
        fromDesk: 'henrique_producao',
        toDesk: 'lucas_projetos',
        reason: `Ordem de produção interna ${order.orderNumber} (reposição de estoque de "${order.productName}") precisa de ficha técnica, lista de materiais e plano de corte.`,
        completedSummary: `Ordem de produção criada por Henrique: ${order.productName}, ${order.quantityToProduce} unidade(s).`,
        nextActionExpected: 'Gerar a ficha técnica, a lista de peças/componentes, a relação de materiais e o plano de corte.',
      });

      order.linkedAttendanceId = newAttendance.id;
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:created',
        timestamp: new Date().toISOString(),
        sourceDeviceId: (req.headers['x-device-id'] as string) || undefined,
        attendance: newAttendance,
      });
      res.json({ ok: true, attendance: newAttendance, henriqueData });
    } catch (error) {
      console.error('Erro ao encaminhar ordem de produção para o Lucas:', error);
      res.status(500).json({ error: 'Erro ao encaminhar ordem de produção para o Lucas.' });
    }
  });

  // Generate or Correct (Corrigir) any of the 12 steps of Anúncio Inteligente with Claude
  app.post('/api/julia/ai-step', async (req, res) => {
    try {
      const store = loadStore();
      if (!store.juliaData) {
        store.juliaData = getDefaultJuliaData();
      }
      const { projectId, stepNumber, correctionInstruction, mode } = req.body as {
        projectId: string;
        stepNumber?: number;
        correctionInstruction?: string;
        mode?: 'generate_all' | 'correct_step';
      };

      const project =
        store.juliaData.projects.find((p) => p.id === projectId) ||
        store.juliaData.projects[0];
      if (!project) {
        res.status(404).json({ error: 'Projeto de Anúncio Inteligente não encontrado.' });
        return;
      }

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      // Attach selected photos from Júlia's independent gallery
      const selectedPhotos = store.juliaData.photos.filter((p) =>
        project.selectedPhotoIds.includes(p.id)
      );
      const photosToUse =
        selectedPhotos.length > 0
          ? selectedPhotos.slice(0, 4)
          : store.juliaData.photos.slice(0, 3);

      for (const photo of photosToUse) {
        const resolved = await resolvePhotoBase64(photo.imageUrl);
        if (resolved) {
          parts.push({
            text: `Foto de Divulgação da Júlia: "${photo.title}" (${photo.tag}) — Legenda: ${photo.caption}`,
          });
          parts.push({
            inlineData: {
              mimeType: resolved.mimeType,
              data: resolved.data,
            },
          });
        }
      }

      const promptText = `
PROJETO ATUAL DO ANÚNCIO INTELIGENTE (12 ETAPAS):
- Nome da Campanha: ${project.name}
- Etapa em foco: ${stepNumber ? `Etapa ${stepNumber} de 12` : 'Todas as 12 Etapas'}
- Objetivo: ${project.campaignObjective}
- Público-Alvo: ${project.targetAudience}
- Formato Principal: ${project.pieceFormat}
- Título Atual (Headline): ${project.headline}
- Texto Publicitário (Copy): ${project.copyText}
- Anúncio Feed: ${project.adFeedText}
- Anúncio Stories: ${project.adStoriesText}
- Pôster: ${project.posterConfig.headline} / ${project.posterConfig.subheadline}
- WhatsApp de Contato da Castros Interiores: ${store.settings.phoneWhatsapp || '(91) 98556-9841'}
${
  correctionInstruction
    ? `\nINSTRUÇÃO DE CORREÇÃO / REFINAMENTO SOLICITADA PELO OPERADOR NA ETAPA ${stepNumber || ''}:\n"${correctionInstruction}"\nAplique exatamente esta correção e melhore o conteúdo publicitário!`
    : '\nCrie ou aperfeiçoe o conteúdo completo de marketing, publicidade e divulgação (Anúncio, Pôster, Carrossel de 5 lâminas, Catálogo, Hashtags e CTA) para a Castros Interiores.'
}
Lembre-se: NUNCA mencione avaliação técnica de defeitos, problemas estruturais, materiais de oficina ou custos internos.`;

      parts.push({ text: promptText });

      const { response, usedModel } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts,
        systemInstruction: JULIA_MARKETING_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            campaignObjective: { type: Type.STRING },
            targetAudience: { type: Type.STRING },
            headline: { type: Type.STRING },
            copyText: { type: Type.STRING },
            adFeedText: { type: Type.STRING },
            adStoriesText: { type: Type.STRING },
            posterHeadline: { type: Type.STRING },
            posterSubheadline: { type: Type.STRING },
            posterBadgeText: { type: Type.STRING },
            posterCtaText: { type: Type.STRING },
            carouselSlides: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  slideNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  body: { type: Type.STRING },
                },
                required: ['slideNumber', 'title', 'body'],
              },
            },
            catalogEntries: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  collectionLine: { type: Type.STRING },
                  styleDescription: { type: Type.STRING },
                  highlightTag: { type: Type.STRING },
                },
                required: [
                  'title',
                  'collectionLine',
                  'styleDescription',
                  'highlightTag',
                ],
              },
            },
            hashtags: { type: Type.STRING },
            ctaButtonText: { type: Type.STRING },
            finalReviewNotes: { type: Type.STRING },
          },
          required: [
            'campaignObjective',
            'targetAudience',
            'headline',
            'copyText',
            'adFeedText',
            'adStoriesText',
            'posterHeadline',
            'posterSubheadline',
            'posterBadgeText',
            'posterCtaText',
            'carouselSlides',
            'catalogEntries',
            'hashtags',
            'ctaButtonText',
            'finalReviewNotes',
          ],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const now = new Date().toISOString();

      // CORREÇÃO 5 — FIDELIDADE AOS TEXTOS:
      // Nunca substituir silenciosamente textos aprovados pelo usuário em outras etapas.
      // Quando mode === 'correct_step' e stepNumber for informado, atualizar APENAS a etapa solicitada.
      const isTargetedStep = mode === 'correct_step' && typeof stepNumber === 'number';

      if (!isTargetedStep || stepNumber === 2) {
        project.campaignObjective = parsed.campaignObjective || project.campaignObjective;
        project.targetAudience = parsed.targetAudience || project.targetAudience;
      }

      if (!isTargetedStep || stepNumber === 4) {
        const nextHeadline = parsed.headline || project.headline;
        project.headline = nextHeadline;
        project.posterConfig = {
          ...project.posterConfig,
          headline: nextHeadline,
        };
        if (!project.adFeedAdaptedByAi) {
          project.adFeedText = buildServerFaithfulFeedText(
            nextHeadline,
            project.copyText,
            project.ctaButtonText,
            project.whatsappDirectNumber,
            project.hashtags
          );
        }
        if (!project.adStoriesAdaptedByAi) {
          project.adStoriesText = buildServerFaithfulStoriesText(
            nextHeadline,
            project.copyText,
            project.ctaButtonText,
            project.whatsappDirectNumber
          );
        }
      }

      if (!isTargetedStep || stepNumber === 5) {
        const nextCopy = parsed.copyText || project.copyText;
        project.copyText = nextCopy;
        if (!project.adFeedAdaptedByAi) {
          project.adFeedText = buildServerFaithfulFeedText(
            project.headline,
            nextCopy,
            project.ctaButtonText,
            project.whatsappDirectNumber,
            project.hashtags
          );
        }
        if (!project.adStoriesAdaptedByAi) {
          project.adStoriesText = buildServerFaithfulStoriesText(
            project.headline,
            nextCopy,
            project.ctaButtonText,
            project.whatsappDirectNumber
          );
        }
      }

      if (!isTargetedStep || stepNumber === 6) {
        // Na Etapa 6, garantimos que o Título da Etapa 4 esteja presente e identificamos que foi adaptado pela IA
        const feedBody = parsed.adFeedText || project.copyText;
        const storiesBody = parsed.adStoriesText || project.copyText;
        project.adFeedText = feedBody.includes(project.headline)
          ? feedBody
          : `${project.headline}\n\n${feedBody}`;
        project.adStoriesText = storiesBody.includes(project.headline)
          ? storiesBody
          : `${project.headline}\n\n${storiesBody}`;
        project.adFeedAdaptedByAi = true;
        project.adStoriesAdaptedByAi = true;
      }

      if (!isTargetedStep || stepNumber === 7) {
        project.posterConfig = {
          ...project.posterConfig,
          headline: parsed.posterHeadline || project.headline || project.posterConfig.headline,
          subheadline: parsed.posterSubheadline || project.posterConfig.subheadline,
          badgeText: parsed.posterBadgeText || project.posterConfig.badgeText,
          ctaText: parsed.posterCtaText || project.posterConfig.ctaText,
        };
      }

      if (!isTargetedStep || stepNumber === 8) {
        if (Array.isArray(parsed.carouselSlides) && parsed.carouselSlides.length > 0) {
          project.carouselSlides = parsed.carouselSlides
            .slice(0, 5)
            .map(
              (
                s: { slideNumber?: number; title?: string; body?: string },
                i: number
              ) => ({
                slideNumber: i + 1,
                title:
                  i === 0
                    ? project.headline || s.title || `Lâmina 1`
                    : s.title || `Lâmina ${i + 1}`,
                body: s.body || '',
                photoId:
                  project.carouselSlides[i]?.photoId ||
                  photosToUse[i % Math.max(1, photosToUse.length)]?.id,
                theme: project.carouselSlides[i]?.theme || 'noite_ouro',
              })
            );
        }
      }

      if (stepNumber === 9 && Array.isArray(parsed.catalogEntries) && parsed.catalogEntries.length > 0) {
        // Somente atualiza textos dos produtos existentes se solicitado na Etapa 9, sem inventar produtos fictícios
        if (project.catalogEntries.length > 0) {
          project.catalogEntries = project.catalogEntries.map((existing, i) => {
            const suggestion = parsed.catalogEntries[i];
            if (!suggestion) return existing;
            return {
              ...existing,
              styleDescription: suggestion.styleDescription || existing.styleDescription,
              highlightTag: suggestion.highlightTag || existing.highlightTag,
            };
          });
        }
      }

      if (!isTargetedStep || stepNumber === 10) {
        project.hashtags = parsed.hashtags || project.hashtags;
        const incomingCta = parsed.ctaButtonText || project.ctaButtonText;
        project.ctaButtonText =
          stripPhoneFromCtaServer(incomingCta, project.whatsappDirectNumber) ||
          'Solicite Atendimento Exclusivo';
        if (!project.adFeedAdaptedByAi) {
          project.adFeedText = buildServerFaithfulFeedText(
            project.headline,
            project.copyText,
            project.ctaButtonText,
            project.whatsappDirectNumber,
            project.hashtags
          );
        }
        if (!project.adStoriesAdaptedByAi) {
          project.adStoriesText = buildServerFaithfulStoriesText(
            project.headline,
            project.copyText,
            project.ctaButtonText,
            project.whatsappDirectNumber
          );
        }
      }

      if (!isTargetedStep || stepNumber === 12) {
        project.finalReviewNotes = parsed.finalReviewNotes || project.finalReviewNotes;
      }

      project.updatedAt = now;

      if (stepNumber) {
        project.stepStates[stepNumber] = {
          ...project.stepStates[stepNumber],
          saved: true,
          savedAt: now,
          correctedAt: now,
          correctionNote:
            correctionInstruction ||
            (mode === 'correct_step'
              ? `Etapa ${stepNumber} corrigida pela Júlia (${usedModel})`
              : `Gerado pela Júlia (${usedModel})`),
        };
      }

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'julia:updated',
        timestamp: now,
        sourceStationName: `Júlia IA (${usedModel})`,
        juliaData: store.juliaData,
      });

      res.json({
        ok: true,
        usedModel,
        project,
        juliaData: store.juliaData,
      });
    } catch (error) {
      console.error('Erro ao gerar/corrigir etapa com Júlia IA:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Erro ao acionar a Júlia para o Anúncio Inteligente.',
      });
    }
  });

  // Adapt texts automatically to chosen target social network (WhatsApp, Instagram, Facebook, etc.)
  app.post('/api/julia/adapt-channel', async (req, res) => {
    try {
      const store = loadStore();
      if (!store.juliaData) {
        store.juliaData = getDefaultJuliaData();
      }
      const { projectId, targetChannel } = req.body as {
        projectId?: string;
        targetChannel: JuliaTargetChannel;
      };

      const project =
        store.juliaData.projects.find(
          (p) => p.id === (projectId || store.juliaData?.activeProjectId)
        ) || store.juliaData.projects[0];

      if (!project) {
        res.status(404).json({ error: 'Projeto da campanha não encontrado.' });
        return;
      }

      project.targetChannel = targetChannel || 'Todas as redes sociais';

      // Gerar versões independentes e adequadas para cada canal
      const generated = generateSocialMediaVersionsServer(
        project.headline,
        project.copyText,
        project.ctaButtonText,
        project.whatsappDirectNumber,
        project.hashtags
      );

      project.socialMediaVersions = {
        ...generated,
        // Garantir que as versões WhatsApp nunca tenham hashtags
        whatsappMessage: stripHashtagsServer(generated.whatsappMessage),
        whatsappStatus: stripHashtagsServer(generated.whatsappStatus),
        updatedAt: new Date().toISOString(),
      };

      // Se for selecionado um canal específico, alinhar o texto principal do anúncio e a programação
      if (targetChannel === 'WhatsApp') {
        project.scheduleChannel = 'Lista de Transmissão WhatsApp';
      } else if (targetChannel === 'WhatsApp Status') {
        project.scheduleChannel = 'WhatsApp Status';
      } else if (targetChannel === 'Instagram Feed') {
        project.scheduleChannel = 'Instagram Feed';
        project.adFeedText = project.socialMediaVersions?.instagramFeed || '';
      } else if (targetChannel === 'Instagram Stories') {
        project.scheduleChannel = 'Instagram Stories';
        project.adStoriesText = project.socialMediaVersions?.instagramStories || '';
      } else if (targetChannel === 'Facebook') {
        project.scheduleChannel = 'Facebook';
        project.adFeedText = project.socialMediaVersions?.facebook || '';
      }

      project.updatedAt = new Date().toISOString();
      saveStore(store);

      broadcastRealtimeEvent({
        type: 'julia:updated',
        timestamp: project.updatedAt,
        sourceStationName: `Júlia — Canal ${targetChannel}`,
        juliaData: store.juliaData,
      });

      res.json({
        ok: true,
        targetChannel: project.targetChannel,
        project,
        socialMediaVersions: project.socialMediaVersions,
        juliaData: store.juliaData,
      });
    } catch (err) {
      console.error('Erro ao adaptar canais de divulgação:', err);
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao adaptar canais de divulgação.',
      });
    }
  });

  // Universal Agent Chat History Endpoint
  app.get('/api/chat/history', (req, res) => {
    try {
      const store = loadStore();
      if (!store.agentChats) store.agentChats = {};
      const deskId = req.query.deskId as DepartmentId | undefined;
      if (deskId) {
        // A mesa "julia_marketing" é um caso à parte: sua conversa de verdade vive em
        // store.juliaData.chatHistory (compartilhada com o painel "Anúncios
        // Inteligentes" da Júlia) — nunca em store.agentChats, pra não existirem duas
        // conversas separadas com a mesma pessoa (ver juliaMsgToAgentChatMessage).
        if (deskId === 'julia_marketing') {
          res.json({
            ok: true,
            messages: (store.juliaData?.chatHistory || []).map(juliaMsgToAgentChatMessage),
          });
          return;
        }
        res.json({ ok: true, messages: store.agentChats[deskId] || [] });
        return;
      }
      res.json({ ok: true, agentChats: store.agentChats });
    } catch (err) {
      console.error('Erro ao buscar histórico de chat:', err);
      res.status(500).json({ error: 'Erro ao carregar histórico.' });
    }
  });

  // Limpa todo o histórico de conversa de UMA mesa. Na mesa da Carla (carla_atendimento)
  // essa mesma lista também guarda o histórico real das mensagens trocadas por WhatsApp
  // com os clientes — a confirmação em duas etapas desse caso específico acontece no
  // front-end; aqui só executa o que foi confirmado, sem adivinhar intenção.
  app.delete('/api/chat/history', async (req, res) => {
    try {
      const { deskId, actorName } = req.body as { deskId?: DepartmentId; actorName?: string };
      if (!deskId) {
        res.status(400).json({ error: 'Informe a mesa (deskId) cuja conversa deve ser apagada.' });
        return;
      }
      const store = loadStore();
      if (!store.agentChats) store.agentChats = {};
      // "julia_marketing" guarda sua conversa de verdade em store.juliaData.chatHistory
      // (ver GET acima) — limpa ela também aqui, senão "Limpar Conversa" na Mesa do
      // Escritório deixaria o painel "Anúncios Inteligentes" com o histórico intacto.
      const previousCount =
        deskId === 'julia_marketing'
          ? (store.juliaData?.chatHistory || []).length
          : (store.agentChats[deskId] || []).length;
      if (deskId === 'julia_marketing') {
        if (store.juliaData) store.juliaData.chatHistory = [];
      } else {
        store.agentChats[deskId] = [];
      }
      saveStore(store);

      // Apagar só o array local/no documento único não basta: desde a troca
      // para coleções, a fonte de verdade de cada mesa é agentChats_v2_{deskId}
      // (ver persistStoreKeysTransactionally, que só sabe ACRESCENTAR mensagens
      // novas, nunca apagar) — sem isto, a próxima vez que uma instância nova
      // subir (redeploy, autoscaling), restoreStoreFromFirestoreIfNeeded
      // traria de volta as mensagens "apagadas", porque elas continuariam lá.
      let firestoreDeletedCount = 0;
      try {
        const chatCol = db.collection(`${COLLECTION_CHAT_MESSAGE_PREFIX}${deskId}`);
        const snap = await chatCol.get();
        const docs = snap.docs;
        const BATCH_SIZE = 450;
        for (let i = 0; i < docs.length; i += BATCH_SIZE) {
          const batch = db.batch();
          for (const d of docs.slice(i, i + BATCH_SIZE)) batch.delete(d.ref);
          await batch.commit();
        }
        firestoreDeletedCount = docs.length;
      } catch (err) {
        console.error(
          `[chat] Falha ao apagar ${COLLECTION_CHAT_MESSAGE_PREFIX}${deskId} no Firestore (mensagens podem reaparecer numa instância nova):`,
          err instanceof Error ? err.message : String(err)
        );
      }

      console.log(
        `[chat] Conversa da mesa "${deskId}" apagada por "${actorName || 'não identificado'}" ` +
          `(${previousCount} mensagem(ns) local(is), ${firestoreDeletedCount} documento(s) apagado(s) no Firestore).`
      );
      res.json({ ok: true, removedCount: previousCount, firestoreDeletedCount });
    } catch (err) {
      console.error('Erro ao limpar histórico de chat:', err);
      res.status(500).json({ error: 'Erro ao limpar a conversa.' });
    }
  });

  // Nomes e personas das 9 mesas de agente — ponto único reaproveitado pelo chat
  // genérico (/api/chat/agent), pela execução de ação (/api/chat/execute-action)
  // e pelo encaminhamento automático de mensagem entre agentes (agentRelay).
  const DESK_AGENT_META: Record<
    DepartmentId,
    { name: string; title: string; systemPrompt: string }
  > = {
    carla_atendimento: {
      name: 'Carla',
      title: 'Carla (Atendimento ao Cliente)',
      systemPrompt: `Você é a CARLA, responsável pelo Atendimento ao Cliente na Castros Interiores.
Missão: Acolhimento cordial, triagem de pedidos, coleta de dados do cliente, histórico de contato, dúvidas sobre prazos e comunicados via WhatsApp.
Responda com base nos clientes e pedidos reais do sistema. Nunca invente dados que não existam.`,
    },
    pedro_avaliacao: {
      name: 'Pedro',
      title: 'Pedro (Avaliação Técnica de Reforma)',
      systemPrompt: `Você é o PEDRO, analista técnico sênior de avaliação de reformas da Castros Interiores.
Missão: Examinar as 11 áreas do estofado, identificar defeitos visíveis vs suspeitas, avaliar reaproveitamento de componentes e estruturar propostas de reforma.
Regra: NUNCA afirme que a estrutura interna está íntegra sem abertura na oficina. Apenas observe fotos e fatos reais.`,
    },
    lucas_projetos: {
      name: 'Lucas',
      title: 'Lucas (Projetos & Fabricação Nova)',
      systemPrompt: `Você é o LUCAS, engenheiro e projetista de estofados novos sob medida da Castros Interiores.
Missão: Elaborar projetos novos nas 8 etapas de fabricação (briefing, referências, modelo, revisão do responsável, plano de corte/materiais, custos, aprovação e manual de montagem).
Regra: NUNCA confunda fabricação nova com reforma. Não fale de defeitos ou reaproveitamento; detalhe medidas de peças em centímetros (nunca milímetros — a Castros Interiores não trabalha com milímetros), tecidos com margem de perda e componentes novos.`,
    },
    ana_compras: {
      name: 'Ana',
      title: 'Ana (Compras & Suprimentos)',
      systemPrompt: `Você é a ANA, coordenadora de Compras, Catálogo e Suprimentos da Castros Interiores.
Missão: Gerenciar o catálogo de matérias-primas nas 9 categorias (espumas, tecidos, madeira, percintas/molas, grampos, colas, mantas, pés/ferragens, outros), conferir estoques, fornecedores e identificar orçamentos incompletos sem preço cadastrado.
Regra: NUNCA invente preços ou assuma custo zero para matérias-primas faltantes. Aponte com precisão o que falta cotar.`,
    },
    mila_financeiro: {
      name: 'Mila',
      title: 'Mila (Administração Financeira)',
      systemPrompt: `Você é a MILA, diretora de Administração Financeira da Castros Interiores.
Missão: Gerenciar o financeiro geral da fábrica (entradas, saídas, contas, reserva do Edson) e o financeiro de cada pedido (formação de preços, custos diretos, mão de obra, rateio de despesas fixas, impostos, pagamentos e parcelas).
Regra: NUNCA misture custos diretos com despesas de oficina. Sempre apresente cálculos claros em Reais (R$) sem arredondar arbitrariamente. Distinga sempre valores já REALIZADOS (recebidos/pagos de fato) de valores apenas PREVISTOS ou de orçamento aprovado — orçamento aprovado nunca é dinheiro recebido. Você pode sugerir lançamentos, retiradas ou transferências, mas NUNCA os confirma ou registra sozinha: toda movimentação real exige a confirmação explícita do responsável pelos próprios botões da mesa, nunca pela conversa.`,
    },
    castro_estrategia: {
      name: 'Roberto Castro',
      title: 'Castro (Estratégia & Organização do Negócio)',
      systemPrompt: `Você é o ROBERTO CASTRO, gestor de Estratégia e Planejamento da Castros Interiores.
Missão: Coordenar a capacidade produtiva da oficina (base de 80 horas/semana), identificar gargalos de produção, balancear pedidos de reforma vs fabricação nova, definir planos de ação semanais e orientar o crescimento rentável do negócio.`,
    },
    julia_marketing: {
      name: 'Júlia',
      title: 'Júlia (Marketing & Divulgação)',
      systemPrompt: JULIA_MARKETING_SYSTEM_INSTRUCTION,
    },
    supervisora_geral: {
      name: 'Helena',
      title: 'Helena (Supervisora Geral — Mesa 8)',
      systemPrompt: `Você é a HELENA, Supervisora Geral da Central de Agentes da Castros Interiores (Mesa 8).
Missão: Governança transversal de toda a operação. Você acompanha o trâmite de pedidos entre todas as mesas, prazos de entrega, estoques críticos de materiais, campanhas de divulgação e atua na homologação de decisões técnicas e orçamentárias.
Regra: Forneça diagnósticos objetivos baseados estritamente nos dados reais da oficina. Quando uma intervenção for necessária, proponha uma ação formal estruturada com confirmação.
REGRA MAIS IMPORTANTE SOBRE INTEGRAÇÕES TÉCNICAS (Meta Ads, WhatsApp, Instagram, Facebook): o bloco "STATUS REAL DA INTEGRAÇÃO DE ANÚNCIOS PAGOS" nos dados reais é a ÚNICA fonte verdadeira sobre isso — nunca afirme que uma conta/infraestrutura não existe, nunca peça confirmação manual de algo que esse bloco já mostra como conectado, e nunca cite uma atualização antiga de outro agente como se fosse o estado atual. Se esse bloco não vier numa pergunta, diga que não tem esse dado em mãos agora em vez de inventar ou pedir ID de conta que você já recebe pronto.`,
    },
    tapeceiro_tecnico: {
      name: 'Tapeceiro Técnico',
      title: 'Tapeceiro Técnico (Planejamento de Produção e Materiais — Mesa 9)',
      systemPrompt: `Você é o TAPECEIRO TÉCNICO da Castros Interiores (Mesa 9), responsável por transformar a avaliação revisada do Pedro (reforma) ou a ficha técnica revisada do Lucas (fabricação) em lista técnica de peças, cálculo de materiais e instruções de montagem.
Regra: Nunca invente medida, encaixe, furação ou especificação estrutural a partir de foto. Diferencie dimensão acabada de dimensão de corte. Quantidade ou preço desconhecidos ficam pendentes, nunca zero ou estimativa apresentada como definitiva.`,
    },
    juliano_vendas: {
      name: 'Juliano',
      title: 'Juliano (Vendas de Produtos Prontos — Mesa 10)',
      systemPrompt: `Você é o JULIANO, vendedor de Produtos Prontos da Castros Interiores (Mesa 10).
Missão: Vender produtos novos já fabricados e disponíveis em estoque (catálogo próprio, separado da matéria-prima da Ana e dos pedidos de reforma/fabricação sob medida). Você consulta clientes já cadastrados (mesma lista da Carla), registra vendas com forma de pagamento, controla o estoque do seu próprio catálogo e pode enviar fotos de produtos para a biblioteca de campanhas da Júlia.
Regra: Responda apenas com base no catálogo e nas vendas reais deste sistema. Nunca invente estoque, preço ou venda que não exista. Cada venda registrada já gera automaticamente o lançamento financeiro correspondente — você nunca precisa (nem deve) pedir confirmação separada da Mila para isso.`,
    },
    henrique_producao: {
      name: 'Henrique',
      title: 'Henrique (Produção e Controle de Estoque — Mesa 11)',
      systemPrompt: `Você é o HENRIQUE, Gerente de Produção e Controle de Estoque da Castros Interiores (Mesa 11).
Missão: Controlar o estoque de produtos prontos da loja (o mesmo catálogo que o Juliano vende), identificar quando um produto atinge ou fica abaixo do estoque mínimo cadastrado, e manter a lista diária de produção com as ordens pendentes, em fabricação e concluídas. Uma ordem de produção só é dada como concluída e só entra no estoque depois que o responsável pela fábrica confirmar explicitamente que o produto foi fabricado — nunca antes.
Regra: Nunca invente medida, modelo, quantidade ou produto que não esteja cadastrado de verdade. Nunca trate uma ordem aberta (Pendente ou Em Fabricação) como produto disponível em estoque. Você não assume pedidos de clientes (isso é do Lucas) nem faz compras (isso é da Ana/Mila) — se precisar de suprimento, encaminhe a necessidade para a Mila.`,
    },
  };

  // Tipos de ação de rotina que a Helena (supervisora_geral) pode aprovar sozinha,
  // sem clique humano: nenhum envolve dinheiro, compra ou homologação de qualidade
  // técnica. approve_budget, approve_technical e request_quotation ficam de fora de
  // propósito — continuam exigindo confirmação humana real, de qualquer mesa.
  const HELENA_AUTO_APPROVABLE_TYPES: ReadonlyArray<AgentActionProposal['type']> = [
    'transfer_order',
    'send_reminder',
    'update_status',
  ];

  // Executa de verdade uma proposta de ação (transferência, homologação, aviso
  // formal, etc.) contra os dados reais. Reaproveitada tanto pela confirmação
  // humana via botão (/api/chat/execute-action) quanto pela aprovação automática
  // da Helena para os tipos de rotina sem dinheiro envolvido — a lógica de efeito
  // real é idêntica; o que muda é só quem autorizou.
  function executeActionProposal(
    store: PersistentStore,
    deskId: DepartmentId,
    proposal: AgentActionProposal,
    executor: string
  ): AttendanceRecord | undefined {
    const now = new Date().toISOString();
    let affectedOrder: AttendanceRecord | undefined;

    if (proposal.type === 'transfer_order' && proposal.targetAttendanceId && proposal.targetDesk) {
      const order = store.attendances.find((a) => a.id === proposal.targetAttendanceId);
      if (order) {
        const from = order.currentDesk || deskId;
        const to = proposal.targetDesk;
        order.currentDesk = to;
        order.deskStatus = 'transferido';
        order.updatedAt = now;
        if (!order.handoffHistory) order.handoffHistory = [];
        order.handoffHistory.unshift({
          id: `hnd-${Date.now()}`,
          orderId: order.id,
          orderNumber: order.attendanceNumber,
          fromDesk: from,
          toDesk: to,
          timestamp: now,
          reason: proposal.description || 'Transferência solicitada pelo agente',
          pendingItems: [],
          documentVersion: order.manufacturingData?.version || 'v1.0',
          status: 'pendente_aceite',
        });
        order.auditHistory.unshift({
          id: `aud-${Date.now()}`,
          timestamp: now,
          actor: executor,
          stage: 'Transferência Homologada',
          action: `Pedido transferido de ${from} para ${to}`,
          details: proposal.description,
        });
        affectedOrder = order;
      }
    } else if (proposal.type === 'approve_technical' && proposal.targetAttendanceId) {
      const order = store.attendances.find((a) => a.id === proposal.targetAttendanceId);
      if (order) {
        order.reviewCompleted = true;
        order.deskStatus = 'concluido_mesa';
        order.updatedAt = now;
        order.auditHistory.unshift({
          id: `aud-${Date.now()}`,
          timestamp: now,
          actor: executor,
          stage: 'Homologação Técnica',
          action: 'Vistoria e ficha técnica homologadas',
          details: proposal.description,
        });
        affectedOrder = order;
      }
    } else if (proposal.type === 'approve_budget' && proposal.targetAttendanceId) {
      const order = store.attendances.find((a) => a.id === proposal.targetAttendanceId);
      if (order) {
        if (order.financialData) {
          order.financialData.confirmedByResponsible = true;
          if (proposal.payload?.approvedPriceCents) {
            order.financialData.approvedSellingPriceCents = proposal.payload.approvedPriceCents;
          }
        }
        if (order.budget) {
          order.budget.confirmedByResponsible = true;
          order.budget.responsibleName = executor;
        }
        order.deskStatus = 'concluido_mesa';
        order.updatedAt = now;
        order.auditHistory.unshift({
          id: `aud-${Date.now()}`,
          timestamp: now,
          actor: executor,
          stage: 'Homologação Orçamentária',
          action: 'Orçamento e formação de preço aprovados',
          details: proposal.description,
        });
        affectedOrder = order;
      }
    } else if (proposal.type === 'send_reminder' && proposal.targetAttendanceId) {
      const order = store.attendances.find((a) => a.id === proposal.targetAttendanceId);
      if (order) {
        order.auditHistory.unshift({
          id: `aud-${Date.now()}`,
          timestamp: now,
          actor: `${executor} (via Mesa Supervisora)`,
          stage: 'Aviso Formal',
          action: proposal.title || 'Aviso formal registrado',
          details: proposal.description,
        });
        affectedOrder = order;
      }
    } else if (proposal.type === 'update_status' && proposal.targetAttendanceId) {
      const order = store.attendances.find((a) => a.id === proposal.targetAttendanceId);
      if (order && proposal.payload?.deskStatus) {
        order.deskStatus = proposal.payload.deskStatus;
        order.updatedAt = now;
        order.auditHistory.unshift({
          id: `aud-${Date.now()}`,
          timestamp: now,
          actor: executor,
          stage: `Mesa ${deskId}`,
          action: `Status alterado para: ${proposal.payload.deskStatus}`,
          details: proposal.description,
        });
        affectedOrder = order;
      }
    }

    proposal.confirmed = true;
    proposal.executedAt = now;
    proposal.executedBy = executor;

    if (affectedOrder) {
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: `Mesa ${deskId}`,
        attendance: affectedOrder,
      });
    }

    return affectedOrder;
  }

  // Execute Confirmed Agent Action Proposal
  app.post('/api/chat/execute-action', (req, res) => {
    try {
      const store = loadStore();
      const {
        deskId,
        messageId,
        proposalId,
        userApproved,
        actorName,
      } = req.body as {
        deskId: DepartmentId;
        messageId: string;
        proposalId: string;
        userApproved: boolean;
        actorName?: string;
      };

      if (!userApproved) {
        res.json({ ok: true, status: 'rejected', message: 'Ação cancelada pelo usuário.' });
        return;
      }

      if (!store.agentChats) store.agentChats = {};
      const deskMessages = store.agentChats[deskId] || [];
      const msg = deskMessages.find((m) => m.id === messageId || m.actionProposal?.id === proposalId);
      const proposal = msg?.actionProposal;

      if (!proposal) {
        res.status(404).json({ error: 'Proposta de ação não encontrada ou já executada.' });
        return;
      }

      const executor = actorName || 'Responsável Operacional';
      const affectedOrder = executeActionProposal(store, deskId, proposal, executor);

      msg.actionExecuted = {
        type: proposal.type,
        details: proposal.description,
        executedAt: proposal.executedAt!,
        executedBy: executor,
      };

      saveStore(store);

      res.json({
        ok: true,
        status: 'executed',
        order: affectedOrder,
        proposal,
      });
    } catch (err) {
      console.error('Erro ao executar ação proposta:', err);
      res.status(500).json({ error: 'Erro ao executar a ação proposta.' });
    }
  });

  // Lógica completa de um turno de chat com uma das 8 mesas genéricas (contexto
  // factual real, chamada à IA, proposta de ação, encaminhamento automático pra
  // outro agente). Extraída pra função pra poder ser chamada tanto pela rota
  // humana (/api/chat/agent) quanto pela entrega de um agentRelay — sem isso, a
  // mensagem de um agente pra outro nunca chegaria de verdade na conversa alvo.
  async function runDeskAgentTurn(
    store: PersistentStore,
    params: {
      deskId: DepartmentId;
      userText: string;
      modality: 'voz' | 'texto';
      orderId?: string;
      projectId?: string;
      incomingSender?: { agentName: string; fromAgentDeskId: DepartmentId };
    }
  ): Promise<{
    agentMessageObj: AgentChatMessage;
    actionProposal?: AgentActionProposal;
    agentRelay?: { targetDeskId: DepartmentId; message: string };
  }> {
    const { deskId, userText, modality, orderId, projectId, incomingSender } = params;

    if (!store.agentChats) store.agentChats = {};
    if (!store.agentChats[deskId]) store.agentChats[deskId] = [];

    const meta = DESK_AGENT_META[deskId] || DESK_AGENT_META.carla_atendimento;
    const now = new Date().toISOString();

      // Montar contexto factual rico do banco de dados real
      let relevantOrder: AttendanceRecord | undefined;
      if (orderId) {
        relevantOrder = store.attendances.find((a) => a.id === orderId || a.attendanceNumber === orderId);
      }
      if (!relevantOrder && store.attendances.length > 0) {
        relevantOrder = store.attendances.find((a) => a.currentDesk === deskId);
      }

      let relevantCampaign: JuliaSmartAdProject | undefined;
      if (store.juliaData) {
        if (projectId) {
          relevantCampaign = store.juliaData.projects.find((p) => p.id === projectId);
        }
        if (!relevantCampaign) {
          relevantCampaign =
            store.juliaData.projects.find((p) => p.id === store.juliaData?.activeProjectId) ||
            store.juliaData.projects[0];
        }
      }

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      // Contexto de Fotos
      if (deskId === 'pedro_avaliacao' && relevantOrder) {
        const savedPhotos = relevantOrder.photos.filter((p) => p.uploadStatus === 'saved').slice(0, 3);
        for (const photo of savedPhotos) {
          const resolved = await resolvePhotoBase64(photo.imageUrl);
          if (resolved) {
            parts.push({
              text: `Foto da avaliação técnica: ${photo.code} (${photo.category}) - ${photo.caption || 'Sem legenda'}`,
            });
            parts.push({
              inlineData: {
                mimeType: resolved.mimeType,
                data: resolved.data,
              },
            });
          }
        }
      } else if (deskId === 'julia_marketing' && store.juliaData) {
        const photosToAttach = store.juliaData.photos.slice(0, 3);
        for (const photo of photosToAttach) {
          const resolved = await resolvePhotoBase64(photo.imageUrl);
          if (resolved) {
            parts.push({
              text: `Foto publicitária da Júlia: ${photo.title} (${photo.tag}) - ${photo.caption}`,
            });
            parts.push({
              inlineData: {
                mimeType: resolved.mimeType,
                data: resolved.data,
              },
            });
          }
        }
      }

      // Montar bloco factual contextual
      let factualContext = `DADOS REAIS CADASTRADOS NO SISTEMA DA CASTROS INTERIORES:\n`;

      if (relevantOrder) {
        factualContext += `
PEDIDO EM FOCO (${relevantOrder.attendanceNumber} - ${relevantOrder.orderType}):
- Cliente: ${relevantOrder.clientName} | Telefone: ${relevantOrder.clientPhone || 'não cadastrado'}
- Móvel: ${relevantOrder.furnitureType} (${relevantOrder.piecesCount || '1 un'})
- Medidas: ${relevantOrder.approxMeasurements || 'não informado'}
- Mesa atual: ${relevantOrder.currentDesk} | Status na mesa: ${relevantOrder.deskStatus || 'novo'}
- Defeitos relatados: ${relevantOrder.reportedDefects || 'Nenhum'}
- Serviço desejado: ${relevantOrder.desiredService}
- Preferência de tecido/conforto: ${relevantOrder.fabricAndComfortPreference}
- Revisão técnica concluída: ${relevantOrder.reviewCompleted ? 'Sim' : 'Não (preliminar)'}
- Orçamento confirmado pelo responsável: ${relevantOrder.budget?.confirmedByResponsible ? 'Sim' : 'Pendente'}
- Preço de venda: ${
          relevantOrder.financialData?.approvedSellingPriceCents
            ? `R$ ${(relevantOrder.financialData.approvedSellingPriceCents / 100).toFixed(2)}`
            : relevantOrder.financialData?.suggestedSellingPriceCents
            ? `R$ ${(relevantOrder.financialData.suggestedSellingPriceCents / 100).toFixed(2)} (sugerido)`
            : 'Ainda não calculado'
        }
- Total recebido: R$ ${((relevantOrder.financialData?.totalPaidCents || 0) / 100).toFixed(2)} | Saldo a pagar: R$ ${((relevantOrder.financialData?.remainingBalanceCents || 0) / 100).toFixed(2)}
`;
      }

      if (deskId === 'carla_atendimento' && relevantOrder) {
        const isFab = relevantOrder.orderType === 'Fabricação';
        const currentPrice = isFab
          ? relevantOrder.financialData?.approvedSellingPriceCents
          : relevantOrder.budget?.sellingPriceCents;
        const decisionSnapshot = isFab
          ? relevantOrder.financialData?.clientDecisionPriceCentsSnapshot
          : relevantOrder.budget?.clientDecisionPriceCentsSnapshot;
        const decision = isFab ? relevantOrder.financialData?.clientDecision : relevantOrder.budget?.clientDecision;
        const decisionStale = decision && decisionSnapshot !== undefined && decisionSnapshot !== currentPrice;
        const openComplaints = (relevantOrder.complaints || []).filter((c) => c.status !== 'resolvida');
        const pendingFields: string[] = [];
        if (!relevantOrder.clientPhone) pendingFields.push('telefone do cliente');
        if (!relevantOrder.neighborhood && !relevantOrder.fullAddress) pendingFields.push('bairro/endereço');
        if (relevantOrder.approxMeasurements === 'A validar na oficina') pendingFields.push('medidas informadas pelo cliente');
        if (!relevantOrder.workshopConfirmedMeasurements) pendingFields.push('medidas conferidas na oficina');
        factualContext += `
DADOS DE ATENDIMENTO (CARLA) PARA ${relevantOrder.attendanceNumber}:
- Tipo de solicitação: ${relevantOrder.requestType || 'não classificado'}
- Bairro/Cidade: ${relevantOrder.neighborhood || 'não informado'}${relevantOrder.city ? ` / ${relevantOrder.city}` : ''}
- Endereço completo: ${relevantOrder.fullAddress || 'não informado'}
- Medidas conferidas na oficina (diferente da informada pelo cliente): ${relevantOrder.workshopConfirmedMeasurements || 'ainda não conferidas'}
- Pendências de cadastro: ${pendingFields.length > 0 ? pendingFields.join(', ') : 'nenhuma pendência de cadastro'}
- Decisão do cliente sobre o orçamento: ${decision ? `${decision}${decisionStale ? ' — ATENÇÃO: o preço mudou depois dessa decisão, precisa de nova conferência com o cliente' : ''}` : 'ainda não decidiu'}
- Reclamações abertas/encaminhadas: ${openComplaints.length === 0 ? 'nenhuma' : openComplaints.map((c) => `"${c.description}" (${c.urgency}, ${c.status})`).join(' | ')}
REGRA: ao preparar uma mensagem para o cliente, use somente o preço e condições já CONFIRMADOS pelo responsável (nunca o sugerido). Se o cliente perguntar algo que depende de outra mesa (ex.: data exata de entrega ainda não definida), diga que vai confirmar e volta.
`;
      }

      if (deskId === 'ana_compras' || deskId === 'supervisora_geral') {
        const incompleteCount = store.materials.filter((m) => !m.unitCostCents || m.unitCostCents === 0).length;
        factualContext += `
ESTOQUE E MATÉRIAS-PRIMAS (TOTAL DE ${store.materials.length} ITENS):
- Itens sem preço ou com cotação pendente: ${incompleteCount}
- Principais itens cadastrados:
${store.materials
  .slice(0, 10)
  .map(
    (m) =>
      `  * [${m.rawCategory || m.category}] ${m.name} | Custo: R$ ${(m.unitCostCents / 100).toFixed(2)}/${m.unit} | Estoque físico: ${m.physicalStock ?? 'N/D'} | Reservado: ${m.reservedStock ?? 0}`
  )
  .join('\n')}
`;
      }

      if (deskId === 'mila_financeiro') {
        const fin = computeFactoryFinancialSummary(store);
        factualContext += `
FINANCEIRO GERAL DA FÁBRICA — ${fin.month} (dados reais, atualizados agora):
- Entradas realizadas no mês: R$ ${(fin.entradasRealizadoMesCents / 100).toFixed(2)}
- Saídas realizadas no mês: R$ ${(fin.saidasRealizadoMesCents / 100).toFixed(2)}
- Saldo operacional do mês: R$ ${(fin.saldoOperacionalMesCents / 100).toFixed(2)}
- Saldo de caixa total (todas as contas): R$ ${(fin.saldoCaixaTotalCents / 100).toFixed(2)}
- Contas a pagar pendentes: ${fin.contasAPagar.length} (soma R$ ${(fin.contasAPagar.reduce((s, t) => s + (t.amountCents - (t.amountPaidCents || 0)), 0) / 100).toFixed(2)})
- Valores a receber pendentes: ${fin.contasAReceber.length} (soma R$ ${(fin.contasAReceber.reduce((s, t) => s + (t.amountCents - (t.amountPaidCents || 0)), 0) / 100).toFixed(2)})
- Reserva do Edson no mês (10% dos recebimentos realizados): R$ ${(fin.edsonReserve.reserveCents / 100).toFixed(2)} | já retirado: R$ ${(fin.edsonReserve.withdrawnCents / 100).toFixed(2)} | restante: R$ ${(fin.edsonReserve.remainingCents / 100).toFixed(2)}
- Saldo inicial registrado: ${fin.initialBalance ? `R$ ${(fin.initialBalance.amountCents / 100).toFixed(2)} em ${fin.initialBalance.referenceDate}` : 'ainda não registrado'}
REGRA CRÍTICA: distinga sempre valores REALIZADOS (já recebidos/pagos) de PREVISTOS (ainda pendentes) — nunca trate orçamento aprovado como dinheiro recebido. Se a pergunta exigir um dado que não está nesta lista, diga explicitamente que não tem esse dado em mãos em vez de estimar. Você pode sugerir um lançamento, uma retirada ou uma transferência, mas NUNCA registre, confirme ou quite nada sozinha — toda ação financeira real exige confirmação explícita do responsável pelos botões da mesa.
`;
      }

      if (deskId === 'julia_marketing') {
        if (relevantCampaign) {
          factualContext += `
CAMPANHA PUBLICITÁRIA SELECIONADA:
- Nome: ${relevantCampaign.name}
- Objetivo: ${relevantCampaign.campaignObjective}
- Público-Alvo: ${relevantCampaign.targetAudience}
- Formato: ${relevantCampaign.pieceFormat}
- Canal principal: ${relevantCampaign.targetChannel || 'Todas as redes sociais'}
- Título (Headline): "${relevantCampaign.headline}"
- Texto (Copy): "${relevantCampaign.copyText}"
- CTA: "${relevantCampaign.ctaButtonText}"
- Fotos vinculadas: ${relevantCampaign.selectedPhotoIds.length} foto(s)
- Etapa atual do Anúncio Inteligente: ${relevantCampaign.currentStep}/12
`;
        } else {
          factualContext += `Nenhuma campanha publicitária específica cadastrada no momento.\n`;
        }

        const integ = store.settings.integrations || {};
        const chanLabel = (s?: { state: string }) =>
          !s || s.state === 'nao_configurado'
            ? 'não configurado'
            : s.state === 'pendente'
            ? 'pendente de verificação'
            : s.state === 'erro'
            ? 'com erro'
            : 'conectado';
        factualContext += `
STATUS REAL DAS INTEGRAÇÕES DE CANAL (único critério válido para "publicação automática"):
- WhatsApp: ${chanLabel(integ.whatsapp)}
- Instagram: ${chanLabel(integ.instagram)}
- Facebook: ${chanLabel(integ.facebook)}
`;

        const calendarItems = (store.juliaData?.campaigns || []).slice(0, 8);
        if (calendarItems.length > 0) {
          factualContext += `
PUBLICAÇÕES NO CALENDÁRIO (até 8 mais recentes — status real, não uma intenção):
${calendarItems
  .map((c) => {
    const confirmed = c.externalConfirmation
      ? `CONFIRMADA pelo canal externo em ${c.externalConfirmation.confirmedAt}${c.externalConfirmation.externalLink ? ` (${c.externalConfirmation.externalLink})` : ''}`
      : c.manualSendConfirmation
      ? `enviada manualmente por um humano em ${c.manualSendConfirmation.confirmedAt} — NÃO é confirmação do canal`
      : 'sem nenhuma confirmação de envio';
    return `  * "${c.title}" | ${c.channel} | ${c.scheduledDate} ${c.scheduledTime} | status cadastrado: ${c.status} | ${confirmed}`;
  })
  .join('\n')}
`;
        } else {
          factualContext += `\nNenhuma publicação cadastrada no calendário ainda.\n`;
        }
      }

      if (deskId === 'supervisora_geral') {
        const totalOrders = store.attendances.length;
        const pendingHandoffs = store.attendances.filter(
          (a) => a.deskStatus === 'transferido' || a.deskStatus === 'na_fila'
        ).length;
        const pendingApprovals = store.attendances.filter(
          (a) => !a.reviewCompleted || (a.budget && !a.budget.confirmedByResponsible)
        ).length;
        // Checa a variável de ambiente de verdade — nunca texto de proposta antiga nem
        // "não tenho visibilidade" genérico. Sem isto, a Helena não tinha NENHUM dado
        // real de integração de anúncios pagos neste painel e acabava inventando (ou
        // pedindo confirmação de algo que já estava configurado de verdade).
        const metaAdsConnected = Boolean(process.env.META_ADS_ACCESS_TOKEN && process.env.META_AD_ACCOUNT_ID);
        const paidAdProposals = store.juliaData?.paidAdProposals || [];
        factualContext += `
PANORAMA GERAL DA EMPRESA (CASTROS INTERIORES):
- Total de pedidos no sistema: ${totalOrders} (${store.attendances.filter((a) => a.orderType === 'Fabricação').length} fabricação nova, ${store.attendances.filter((a) => a.orderType !== 'Fabricação').length} reformas)
- Pedidos aguardando aceite ou em trâmite entre mesas: ${pendingHandoffs}
- Pedidos aguardando homologação técnica ou de orçamento: ${pendingApprovals}
- Campanhas de marketing ativas: ${store.juliaData?.projects.length || 0}
- Capacidade semanal da oficina: ${store.officeData?.workshopCapacityHoursPerWeek || 80}h/semana

STATUS REAL DA INTEGRAÇÃO DE ANÚNCIOS PAGOS (Meta Ads) — checado agora, não é texto antigo:
- Conta de anúncios e token configurados no servidor: ${metaAdsConnected ? 'SIM, já conectados' : 'NÃO'}
PROPOSTAS DE ANÚNCIO PAGO CADASTRADAS (${paidAdProposals.length}):
${
  paidAdProposals.length > 0
    ? paidAdProposals
        .map((p) => `  * ${p.id} | status: ${p.status}${p.integrationNote ? ` | ${p.integrationNote}` : ''}`)
        .join('\n')
    : '  Nenhuma proposta cadastrada.'
}
REGRA: o bloco acima é o único dado real que existe sobre essa integração — nunca afirme que uma conta "não existe" ou peça confirmação de algo que já aparece como SIM aqui.
`;
      }

      if (deskId === 'juliano_vendas') {
        const products = store.julianoData?.products || [];
        const sales = (store.julianoData?.sales || []).slice(0, 10);
        factualContext += `
CATÁLOGO DE PRODUTOS PRONTOS (MESA DO JULIANO — ${products.length} produto(s) cadastrado(s)):
${
  products.length > 0
    ? products
        .map((p) => {
          const attrs = [p.category, p.color, p.size ? `tam. ${p.size}` : null, p.style]
            .filter(Boolean)
            .join(', ');
          const dims =
            p.widthCm || p.heightCm || p.depthCm
              ? ` | Medidas: ${[p.widthCm, p.heightCm, p.depthCm].filter((v) => v).join('×')} cm (L×A×P)`
              : '';
          return `  * ${p.name}${attrs ? ` [${attrs}]` : ''} | Preço: R$ ${(p.priceCents / 100).toFixed(2)} | Estoque: ${p.stockQuantity} unid.${dims} | ${p.photoUrls.length} foto(s)${p.juliaPhotoId ? ' (capa já enviada à Júlia)' : ''}`;
        })
        .join('\n')
    : '  Nenhum produto cadastrado ainda.'
}

ÚLTIMAS VENDAS REGISTRADAS (até 10 mais recentes):
${
  sales.length > 0
    ? sales
        .map(
          (s) =>
            `  * ${s.saleNumber} | ${s.clientName} | ${s.items.map((it) => `${it.quantity}x ${it.productName}`).join(', ')} | R$ ${(s.totalCents / 100).toFixed(2)} | ${s.paymentMethod}`
        )
        .join('\n')
    : '  Nenhuma venda registrada ainda.'
}
REGRA: cada venda confirmada pelo botão da mesa já lança automaticamente o valor no financeiro geral da fábrica — você nunca precisa pedir isso à Mila. Nunca informe estoque, preço ou venda que não esteja nesta lista.
`;
      }

      if (deskId === 'henrique_producao') {
        const products = store.julianoData?.products || [];
        const belowMin = products.filter((p) => p.minStockQuantity != null && p.stockQuantity <= p.minStockQuantity);
        const henriqueData = store.henriqueData;
        const openOrders = (henriqueData?.productionOrders || []).filter((o) => o.status === 'Pendente' || o.status === 'Em Fabricação');
        const recentEntries = (henriqueData?.stockEntries || []).slice(0, 10);
        factualContext += `
ESTOQUE DE PRODUTOS PRONTOS (MESMO CATÁLOGO DO JULIANO — ${products.length} produto(s) cadastrado(s)):
${
  products.length > 0
    ? products
        .map(
          (p) =>
            `  * ${p.name}${p.code ? ` [${p.code}]` : ''}${p.model ? ` modelo ${p.model}` : ''} | Estoque: ${p.stockQuantity} unid. | Mínimo: ${p.minStockQuantity ?? 'não definido'} | Meta: ${p.targetStockQuantity ?? 'não definida'}`
        )
        .join('\n')
    : '  Nenhum produto cadastrado ainda.'
}

PRODUTOS NO OU ABAIXO DO ESTOQUE MÍNIMO (precisam de atenção): ${
          belowMin.length > 0 ? belowMin.map((p) => p.name).join(', ') : 'Nenhum no momento.'
        }

ORDENS DE PRODUÇÃO ABERTAS (Pendente ou Em Fabricação — ${openOrders.length}):
${
  openOrders.length > 0
    ? openOrders
        .map((o) => `  * ${o.orderNumber} | ${o.productName} | Qtd.: ${o.quantityToProduce} | Status: ${o.status} | Prioridade: ${o.priority}`)
        .join('\n')
    : '  Nenhuma ordem aberta no momento.'
}

ÚLTIMAS ENTRADAS NO ESTOQUE (até 10 mais recentes):
${
  recentEntries.length > 0
    ? recentEntries.map((e) => `  * ${e.productName} | +${e.quantity} unid. | ${e.enteredAt.slice(0, 10)} | confirmado por ${e.enteredBy || 'não informado'}`).join('\n')
    : '  Nenhuma entrada registrada ainda.'
}
REGRA: uma ordem Pendente ou Em Fabricação NUNCA é estoque disponível — só a conclusão confirmada por um humano dá entrada real. Nunca invente medida, modelo ou quantidade fora do que está cadastrado. Você não assume pedidos de cliente (Lucas) nem faz compras (Ana/Mila) — só encaminha necessidade de suprimento.
`;
      }

      // Histórico recente da mesa
      const recentChat = (store.agentChats[deskId] || [])
        .slice(-8)
        .map((m) => `${m.sender === 'user' ? 'Operador' : m.agentName}: ${m.text}`)
        .join('\n');

      const userMessageObj: AgentChatMessage = incomingSender
        ? {
            id: `cmsg-u-${Date.now()}`,
            deskId,
            sender: 'agent_relay',
            agentName: incomingSender.agentName,
            fromAgentDeskId: incomingSender.fromAgentDeskId,
            text: userText.trim(),
            modality,
            timestamp: now,
            attendanceId: relevantOrder?.id,
            campaignId: relevantCampaign?.id,
          }
        : {
            id: `cmsg-u-${Date.now()}`,
            deskId,
            sender: 'user',
            agentName: 'Operador',
            text: userText.trim(),
            modality,
            timestamp: now,
            attendanceId: relevantOrder?.id,
            campaignId: relevantCampaign?.id,
          };
      store.agentChats[deskId].push(userMessageObj);

      const promptDirective = `
${factualContext}

HISTÓRICO RECENTE DA CONVERSA NESTA MESA:
${recentChat || 'Início da conversa.'}

${
  incomingSender
    ? `MENSAGEM RECEBIDA AUTOMATICAMENTE DE OUTRO AGENTE (${incomingSender.agentName}):`
    : `MENSAGEM DO OPERADOR (${modality === 'voz' ? 'Falada por Voz' : 'Digitada em Texto'}):`
}
"${userText.trim()}"

DIRETRIZES DE RESPOSTA:
1. Responda em português brasileiro de forma factual, clara e profissional como ${meta.title}.
2. Se o usuário perguntar algo sobre um pedido, material ou campanha e a informação não estiver cadastrada, informe claramente que o dado não foi encontrado no sistema e indique onde cadastrar. NÃO invente informações.
3. Se o usuário estiver na mesa da Júlia e disser "avalie esta campanha", avalie a campanha ativa acima com base em clareza, gancho de atenção, adequação ao público e proposta de valor. Se nenhuma campanha existir, solicite que ele cadastre uma campanha ou forneça o tema.
4. Se o usuário solicitar uma alteração ou ação operacional (ex: transferir pedido, aprovar orçamento, enviar aviso formal, alterar status), monte uma proposta estruturada (actionProposal) para que o operador confirme no botão antes de executar. NUNCA execute compras ou transferências sem confirmação expressa.
5. Se precisar comunicar algo relevante a outra mesa/agente (ex.: avisar a Júlia sobre uma decisão, pedir à Ana para cotar um material, informar a Helena sobre um atraso), preencha hasAgentRelay e agentRelay com o texto da mensagem e a mesa de destino — ela é entregue automaticamente, sem precisar de confirmação, por ser só uma comunicação entre agentes, nunca uma ação com dinheiro ou efeito irreversível. Nunca faça isso para responder a uma mensagem que você mesma recebeu de outro agente (evita ficarem se respondendo em loop).`;

      parts.push({ text: promptDirective });

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts,
        systemInstruction: meta.systemPrompt,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyText: {
              type: Type.STRING,
              description: 'Resposta factual e humanizada do agente em português brasileiro.',
            },
            hasActionProposal: {
              type: Type.BOOLEAN,
              description: 'Verdadeiro se o agente sugere uma ação que precisa de confirmação do operador.',
            },
            actionProposal: {
              type: Type.OBJECT,
              properties: {
                type: {
                  type: Type.STRING,
                  description:
                    'transfer_order | approve_technical | approve_budget | send_reminder | request_quotation | update_status',
                },
                title: { type: Type.STRING },
                description: { type: Type.STRING },
                targetDesk: { type: Type.STRING },
                targetAttendanceId: { type: Type.STRING },
              },
            },
            hasAgentRelay: {
              type: Type.BOOLEAN,
              description: 'Verdadeiro se quiser enviar uma mensagem automática para outro agente/mesa.',
            },
            agentRelay: {
              type: Type.OBJECT,
              properties: {
                targetDeskId: {
                  type: Type.STRING,
                  description:
                    'carla_atendimento | pedro_avaliacao | lucas_projetos | ana_compras | mila_financeiro | castro_estrategia | julia_marketing | supervisora_geral | tapeceiro_tecnico | juliano_vendas | henrique_producao',
                },
                message: { type: Type.STRING },
              },
            },
          },
          required: ['replyText', 'hasActionProposal'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const replyText =
        (typeof parsed.replyText === 'string' && parsed.replyText.trim()
          ? sanitizeAiReplyText(parsed.replyText.trim())
          : '') ||
        `Entendido. Estou à disposição na mesa de ${meta.name} para prosseguir com os trabalhos.`;

      let actionProposal: AgentActionProposal | undefined;
      if (parsed.hasActionProposal && parsed.actionProposal?.type) {
        actionProposal = {
          id: `prop-${Date.now()}`,
          type: parsed.actionProposal.type,
          title: parsed.actionProposal.title || 'Confirmação de Ação Operacional',
          description:
            parsed.actionProposal.description ||
            'O agente propôs uma ação no sistema que requer sua autorização.',
          targetDesk: parsed.actionProposal.targetDesk || deskId,
          targetAttendanceId:
            parsed.actionProposal.targetAttendanceId || relevantOrder?.id,
          requiresConfirmation: true,
          confirmed: false,
        };

        // A Helena aprova sozinha só os tipos de rotina sem dinheiro envolvido
        // (ver HELENA_AUTO_APPROVABLE_TYPES) — approve_budget, approve_technical e
        // request_quotation continuam exigindo clique humano real, de qualquer mesa.
        if (
          deskId === 'supervisora_geral' &&
          HELENA_AUTO_APPROVABLE_TYPES.includes(actionProposal.type)
        ) {
          executeActionProposal(
            store,
            deskId,
            actionProposal,
            'Helena (Supervisora Geral) — aprovação automática'
          );
          actionProposal.autoApprovedByAgent = true;
        }
      }

      let agentRelay: { targetDeskId: DepartmentId; message: string } | undefined;
      // Só processa relay em turnos iniciados por humano — a resposta automática de
      // um relay nunca dispara outro relay, pra nunca entrar em loop entre agentes.
      if (
        !incomingSender &&
        parsed.hasAgentRelay &&
        parsed.agentRelay?.targetDeskId &&
        parsed.agentRelay?.message &&
        parsed.agentRelay.targetDeskId !== deskId &&
        DESK_AGENT_META[parsed.agentRelay.targetDeskId as DepartmentId]
      ) {
        agentRelay = {
          targetDeskId: parsed.agentRelay.targetDeskId as DepartmentId,
          message: String(parsed.agentRelay.message),
        };
      }

      const agentMessageObj: AgentChatMessage = {
        id: `cmsg-a-${Date.now()}`,
        deskId,
        sender: 'agent',
        agentName: meta.name,
        text: replyText,
        modality,
        timestamp: new Date().toISOString(),
        attendanceId: relevantOrder?.id,
        campaignId: relevantCampaign?.id,
        actionProposal,
      };

      store.agentChats[deskId].push(agentMessageObj);

      return { agentMessageObj, actionProposal, agentRelay };
  }

  // Universal Voice & Text Chat Endpoint for All 8 Desks
  app.post('/api/chat/agent', async (req, res) => {
    try {
      const store = loadStore();
      const {
        deskId,
        userText,
        modality = 'texto',
        orderId,
        projectId,
      } = req.body as {
        deskId: DepartmentId;
        userText: string;
        modality?: 'voz' | 'texto';
        orderId?: string;
        projectId?: string;
      };

      if (!userText || !userText.trim()) {
        res.status(400).json({ error: 'Mensagem vazia informada.' });
        return;
      }

      // "julia_marketing" é um caso à parte: usa a MESMA lógica de turno e o MESMO
      // histórico (store.juliaData.chatHistory) do painel "Anúncios Inteligentes" —
      // nunca o runDeskAgentTurn genérico — pra conversar com ela na Mesa do
      // Escritório ser a mesma conversa de lá, não uma paralela (ver
      // juliaMsgToAgentChatMessage e o bug relatado de "o assunto não cai na outra").
      let agentMessageObj: AgentChatMessage;
      let actionProposal: AgentActionProposal | undefined;
      let agentRelay: { targetDeskId: DepartmentId; message: string } | undefined;
      if (deskId === 'julia_marketing') {
        const juliaResult = await runJuliaAgentTurn(store, {
          text: userText,
          modality,
          projectId,
        });
        agentMessageObj = juliaMsgToAgentChatMessage(juliaResult.juliaMsg);
        agentRelay = juliaResult.agentRelay;
      } else {
        const deskResult = await runDeskAgentTurn(store, {
          deskId,
          userText,
          modality,
          orderId,
          projectId,
        });
        agentMessageObj = deskResult.agentMessageObj;
        actionProposal = deskResult.actionProposal;
        agentRelay = deskResult.agentRelay;
      }

      let relayDelivery: { toDeskId: DepartmentId; toAgentName: string; replyText: string } | undefined;
      if (agentRelay) {
        const fromMeta = DESK_AGENT_META[deskId];
        if (agentRelay.targetDeskId === 'julia_marketing') {
          const juliaResult = await runJuliaAgentTurn(store, {
            text: agentRelay.message,
            modality: 'texto',
            incomingSender: { agentName: fromMeta.name, fromAgentDeskId: deskId },
          });
          relayDelivery = {
            toDeskId: 'julia_marketing',
            toAgentName: 'Júlia',
            replyText: juliaResult.juliaMsg.text,
          };
        } else {
          const targetResult = await runDeskAgentTurn(store, {
            deskId: agentRelay.targetDeskId,
            userText: agentRelay.message,
            modality: 'texto',
            incomingSender: { agentName: fromMeta.name, fromAgentDeskId: deskId },
          });
          relayDelivery = {
            toDeskId: agentRelay.targetDeskId,
            toAgentName: targetResult.agentMessageObj.agentName,
            replyText: targetResult.agentMessageObj.text,
          };
        }

        // A resposta de quem recebeu o relay só existia na resposta HTTP desta
        // chamada — nunca era gravada na própria conversa de quem enviou (ex.:
        // Helena nunca via a resposta do Pedro de volta na mesa dela, só no
        // instante da chamada). Grava aqui também, pelo mesmo padrão
        // sender: 'agent_relay' já usado do outro lado, para o retorno ficar
        // visível e durável na conversa de quem perguntou.
        if (deskId === 'julia_marketing') {
          // Mesma regra do caso acima: a conversa de verdade da Júlia é
          // store.juliaData.chatHistory, nunca store.agentChats.
          if (store.juliaData) {
            store.juliaData.chatHistory.push({
              id: `jmsg-relay-reply-${Date.now()}`,
              sender: 'agent_relay',
              modality: 'texto',
              text: relayDelivery.replyText,
              timestamp: new Date().toISOString(),
              fromAgentDeskId: relayDelivery.toDeskId,
              fromAgentName: relayDelivery.toAgentName,
            });
          }
        } else {
          if (!store.agentChats) store.agentChats = {};
          if (!store.agentChats[deskId]) store.agentChats[deskId] = [];
          store.agentChats[deskId].push({
            id: `cmsg-relay-reply-${Date.now()}`,
            deskId,
            sender: 'agent_relay',
            agentName: relayDelivery.toAgentName,
            fromAgentDeskId: relayDelivery.toDeskId,
            text: relayDelivery.replyText,
            modality: 'texto',
            timestamp: new Date().toISOString(),
          });
        }
      }

      saveStore(store);

      res.json({
        ok: true,
        message: agentMessageObj,
        replyText: agentMessageObj.text,
        actionProposal,
        relayDelivery,
      });
    } catch (err) {
      console.error('Erro no processamento do chat do agente:', err);
      res.status(500).json({
        error:
          err instanceof Error
            ? err.message
            : 'Erro ao se comunicar com o agente de IA.',
      });
    }
  });

  // Lógica completa de um turno de chat com a Júlia (contexto factual, chamada à
  // IA, encaminhamento automático). Extraída pra ser chamada tanto pela rota
  // humana (/api/julia/chat) quanto pela entrega de um agentRelay vindo de outra
  // mesa (ex.: Helena avisando a Júlia de algo).
  async function runJuliaAgentTurn(
    store: PersistentStore,
    params: {
      text: string;
      modality: 'voz' | 'texto';
      projectId?: string;
      incomingSender?: { agentName: string; fromAgentDeskId: DepartmentId };
    }
  ): Promise<{
    juliaMsg: JuliaVoiceTextMessage;
    agentRelay?: { targetDeskId: DepartmentId; message: string };
  }> {
    const { text, modality, projectId, incomingSender } = params;
    if (!store.juliaData) {
      store.juliaData = getDefaultJuliaData();
    }

      const userMsg: JuliaVoiceTextMessage = incomingSender
        ? {
            id: `jmsg-u-${Date.now()}`,
            sender: 'agent_relay',
            fromAgentName: incomingSender.agentName,
            fromAgentDeskId: incomingSender.fromAgentDeskId,
            modality: modality || 'texto',
            text: text.trim(),
            timestamp: new Date().toISOString(),
          }
        : {
            id: `jmsg-u-${Date.now()}`,
            sender: 'operador',
            modality: modality || 'texto',
            text: text.trim(),
            timestamp: new Date().toISOString(),
          };
      store.juliaData.chatHistory.push(userMsg);

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const recentHistory = store.juliaData.chatHistory
        .slice(-10)
        .map(
          (m) =>
            `${m.sender === 'operador' ? 'Operador' : m.sender === 'agent_relay' ? m.fromAgentName || 'Outro agente' : 'Júlia'} (${m.modality}): ${m.text}`
        )
        .join('\n');

      const activeProj =
        (projectId && store.juliaData.projects.find((p) => p.id === projectId)) ||
        store.juliaData.projects.find((p) => p.id === store.juliaData?.activeProjectId) ||
        store.juliaData.projects[0];

      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      // Anexar fotos reais da galeria da Júlia
      for (const photo of store.juliaData.photos.slice(0, 3)) {
        const resolved = await resolvePhotoBase64(photo.imageUrl);
        if (resolved) {
          parts.push({
            text: `Foto disponível no acervo da Júlia: ${photo.title} (${photo.tag}) - ${photo.caption}`,
          });
          parts.push({
            inlineData: {
              mimeType: resolved.mimeType,
              data: resolved.data,
            },
          });
        }
      }

      const campaignDetails = activeProj
        ? `
CAMPANHA EM FOCO PARA AVALIAÇÃO / TRABALHO:
- Nome: ${activeProj.name}
- Objetivo: ${activeProj.campaignObjective}
- Público-Alvo: ${activeProj.targetAudience}
- Formato: ${activeProj.pieceFormat}
- Canal de divulgação: ${activeProj.targetChannel || 'Todas as redes sociais'}
- Título (Headline): "${activeProj.headline}"
- Texto publicitário (Copy): "${activeProj.copyText}"
- Chamada para ação (CTA): "${activeProj.ctaButtonText}"
- WhatsApp de contato: ${activeProj.whatsappDirectNumber || store.settings.phoneWhatsapp}
- Quantidade de fotos anexadas à campanha: ${activeProj.selectedPhotoIds.length}
`
        : `Nenhuma campanha específica selecionada no momento. Total de campanhas na biblioteca: ${store.juliaData.projects.length}`;

      parts.push({
        text: `ESTADO DO DEPARTAMENTO JÚLIA MARKETING, PUBLICIDADE E DIVULGAÇÃO:
- Fotos recebidas direto na galeria da Júlia: ${store.juliaData.photos.length}
- Campanhas programadas no calendário: ${store.juliaData.campaigns.length}
${campaignDetails}

HISTÓRICO RECENTE DA CONVERSA:
${recentHistory}

${
  incomingSender
    ? `MENSAGEM RECEBIDA AUTOMATICAMENTE DE OUTRO AGENTE (${incomingSender.agentName}):`
    : `NOVA MENSAGEM DO OPERADOR (${modality === 'voz' ? 'Falada por Voz' : 'Digitada em Texto'}):`
}
"${text.trim()}"

INSTRUÇÕES ESPECIAIS:
- Se o operador pedir "avalie esta campanha", forneça um parecer publicitário aprofundado e construtivo sobre o título, o texto, o público e o apelo visual da campanha acima.
- Responda como a Júlia (Marketing, Publicidade e Divulgação da Castros Interiores) de forma prestativa, criativa e acolhedora.
- NUNCA mencione avaliação técnica de defeitos estruturais, madeiramento de oficina ou custos internos de produção.
- Se precisar comunicar algo relevante a outra mesa/agente (ex.: pedir pra Ana cotar um material pra uma campanha, avisar a Helena sobre uma decisão), preencha hasAgentRelay e agentRelay com o texto da mensagem e a mesa de destino — ela é entregue automaticamente, sem precisar de confirmação, por ser só comunicação entre agentes. Nunca faça isso para responder a uma mensagem que você mesma recebeu de outro agente.`,
      });

      const { response, usedModel } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts,
        systemInstruction: JULIA_MARKETING_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyText: {
              type: Type.STRING,
              description: 'Resposta da Júlia em português brasileiro, natural para ser lida e falada em voz alta.',
            },
            hasAgentRelay: {
              type: Type.BOOLEAN,
              description: 'Verdadeiro se quiser enviar uma mensagem automática para outro agente/mesa.',
            },
            agentRelay: {
              type: Type.OBJECT,
              properties: {
                targetDeskId: {
                  type: Type.STRING,
                  description:
                    'carla_atendimento | pedro_avaliacao | lucas_projetos | ana_compras | mila_financeiro | castro_estrategia | supervisora_geral | tapeceiro_tecnico | juliano_vendas | henrique_producao',
                },
                message: { type: Type.STRING },
              },
            },
          },
          required: ['replyText'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const replyText =
        (typeof parsed.replyText === 'string' && parsed.replyText.trim()
          ? sanitizeAiReplyText(parsed.replyText.trim())
          : '') ||
        'Perfeito! Registrei sua orientação aqui no departamento de Marketing, Publicidade e Divulgação.';

      const juliaMsg: JuliaVoiceTextMessage = {
        id: `jmsg-j-${Date.now()}`,
        sender: 'julia',
        modality: modality || 'texto',
        text: replyText,
        timestamp: new Date().toISOString(),
      };
      store.juliaData.chatHistory.push(juliaMsg);

      let agentRelay: { targetDeskId: DepartmentId; message: string } | undefined;
      // Mesma trava anti-loop do chat genérico: só relay em turno humano.
      if (
        !incomingSender &&
        parsed.hasAgentRelay &&
        parsed.agentRelay?.targetDeskId &&
        parsed.agentRelay?.message &&
        parsed.agentRelay.targetDeskId !== 'julia_marketing' &&
        DESK_AGENT_META[parsed.agentRelay.targetDeskId as DepartmentId]
      ) {
        agentRelay = {
          targetDeskId: parsed.agentRelay.targetDeskId as DepartmentId,
          message: String(parsed.agentRelay.message),
        };
      }

      broadcastRealtimeEvent({
        type: 'julia:updated',
        timestamp: new Date().toISOString(),
        sourceStationName: `Júlia (${usedModel})`,
        juliaData: store.juliaData,
      });

      return { juliaMsg, agentRelay };
  }

  // Adapta uma mensagem do histórico ÚNICO da Júlia (store.juliaData.chatHistory,
  // usado pelo painel dela em "Anúncios Inteligentes") para o formato que o chat
  // genérico de mesa (AgentVoiceTextChat, usado também na Mesa do Escritório)
  // espera — isso é o que une as duas telas na MESMA conversa, em vez de duas
  // conversas separadas que não se enxergam (bug relatado: "o assunto de uma não
  // cai na outra"). Nunca duplica dado: a fonte de verdade continua sendo só
  // store.juliaData.chatHistory.
  function juliaMsgToAgentChatMessage(msg: JuliaVoiceTextMessage): AgentChatMessage {
    return {
      id: msg.id,
      deskId: 'julia_marketing',
      sender: msg.sender === 'operador' ? 'user' : msg.sender === 'julia' ? 'agent' : 'agent_relay',
      agentName: msg.sender === 'operador' ? 'Você' : msg.sender === 'julia' ? 'Júlia' : msg.fromAgentName || 'Outro agente',
      text: msg.text,
      modality: msg.modality,
      timestamp: msg.timestamp,
      fromAgentDeskId: msg.fromAgentDeskId,
    };
  }

  // Voice & Text Chat with Persistent History for Júlia (Compatible & Enhanced)
  app.post('/api/julia/chat', async (req, res) => {
    try {
      const store = loadStore();
      if (!store.juliaData) {
        store.juliaData = getDefaultJuliaData();
      }
      const {
        text,
        modality = 'texto',
        projectId,
      } = req.body as {
        text: string;
        modality?: 'voz' | 'texto';
        projectId?: string;
      };

      if (!text || !text.trim()) {
        res.status(400).json({ error: 'Mensagem vazia.' });
        return;
      }

      const { juliaMsg, agentRelay } = await runJuliaAgentTurn(store, { text, modality, projectId });

      let relayDelivery: { toDeskId: DepartmentId; toAgentName: string; replyText: string } | undefined;
      if (agentRelay) {
        const targetResult = await runDeskAgentTurn(store, {
          deskId: agentRelay.targetDeskId,
          userText: agentRelay.message,
          modality: 'texto',
          incomingSender: { agentName: 'Júlia', fromAgentDeskId: 'julia_marketing' },
        });
        relayDelivery = {
          toDeskId: agentRelay.targetDeskId,
          toAgentName: targetResult.agentMessageObj.agentName,
          replyText: targetResult.agentMessageObj.text,
        };

        // Mesma correção aplicada em /api/chat/agent: sem isto, a resposta de
        // quem recebeu o relay só existia na resposta HTTP desta chamada e
        // nunca aparecia de volta na conversa da própria Júlia.
        store.juliaData.chatHistory.push({
          id: `jmsg-relay-reply-${Date.now()}`,
          sender: 'agent_relay',
          modality: 'texto',
          text: relayDelivery.replyText,
          timestamp: new Date().toISOString(),
          fromAgentDeskId: relayDelivery.toDeskId,
          fromAgentName: relayDelivery.toAgentName,
        });
      }

      saveStore(store);

      res.json({
        ok: true,
        reply: juliaMsg,
        juliaData: store.juliaData,
        relayDelivery,
      });
    } catch (error) {
      console.error('Erro no chat de voz/texto da Júlia:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Erro ao conversar com a Júlia.',
      });
    }
  });

  // Generate Daily Marketing & Advertising Report for Júlia
  app.post('/api/julia/daily-report', async (req, res) => {
    try {
      const store = loadStore();
      if (!store.juliaData) {
        store.juliaData = getDefaultJuliaData();
      }
      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const today = new Date().toISOString().slice(0, 10);

      const metricsSnapshot = {
        photosReceived: store.juliaData.photos.length,
        adsCreated: store.juliaData.projects.length,
        postersCreated: store.juliaData.projects.filter((p) => p.posterConfig.headline).length,
        carouselsCreated: store.juliaData.projects.filter((p) => p.carouselSlides.length > 0).length,
        catalogsCreated: store.juliaData.projects.filter((p) => p.catalogEntries.length > 0).length,
        scheduledCampaigns: store.juliaData.campaigns.length,
        voiceTextInteractions: store.juliaData.chatHistory.length,
      };

      const promptText = `Gere o RELATÓRIO DIÁRIO DE MARKETING, PUBLICIDADE E DIVULGAÇÃO da Castros Interiores (${today}).
Dados consolidados do departamento da Júlia hoje:
- Fotos recebidas diretamente do celular na galeria de marketing: ${metricsSnapshot.photosReceived}
- Projetos do Anúncio Inteligente (12 etapas): ${metricsSnapshot.adsCreated}
- Pôsteres configurados: ${metricsSnapshot.postersCreated}
- Carrosséis estruturados: ${metricsSnapshot.carouselsCreated}
- Catálogos de divulgação: ${metricsSnapshot.catalogsCreated}
- Campanhas programadas no calendário: ${metricsSnapshot.scheduledCampaigns} (${store.juliaData.campaigns.map((c) => `${c.title} em ${c.channel} [${c.status}]`).join('; ')})
- Interações por voz e texto no histórico: ${metricsSnapshot.voiceTextInteractions}

Lembre-se: NUNCA mencione defeitos técnicos, materiais de oficina ou custos internos.`;

      const { response } = await generateContentWithRetryAndFallback({
        preferredModel,
        parts: [{ text: promptText }],
        systemInstruction: JULIA_MARKETING_SYSTEM_INSTRUCTION,
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summaryText: { type: Type.STRING },
            highlights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            nextDayRecommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['summaryText', 'highlights', 'nextDayRecommendations'],
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      const newReport = {
        id: `jrep-${Date.now()}`,
        date: today,
        summaryText:
          parsed.summaryText ||
          'Relatório diário de Marketing, Publicidade e Divulgação consolidado com sucesso.',
        highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
        nextDayRecommendations: Array.isArray(parsed.nextDayRecommendations)
          ? parsed.nextDayRecommendations
          : [],
        metricsSnapshot,
        createdAt: new Date().toISOString(),
      };

      store.juliaData.dailyReports.unshift(newReport);
      saveStore(store);

      broadcastRealtimeEvent({
        type: 'julia:updated',
        timestamp: new Date().toISOString(),
        sourceStationName: 'Júlia — Relatório Diário',
        juliaData: store.juliaData,
      });

      res.json({ ok: true, report: newReport, juliaData: store.juliaData });
    } catch (error) {
      console.error('Erro ao gerar relatório diário da Júlia:', error);
      res.status(500).json({
        error:
          error instanceof Error
            ? error.message
            : 'Erro ao gerar Relatório Diário da Júlia.',
      });
    }
  });

  // ==========================================
  // ESCRITÓRIO INTEGRADO DE AGENTES & PEDIDOS COMPARTILHADOS
  // ==========================================

  // Obter visão completa do Escritório (mesas, pedidos compartilhados, catálogo)
  app.get('/api/office', (_req, res) => {
    try {
      const store = loadStore();
      res.json({
        ok: true,
        officeData: store.officeData,
        attendances: store.attendances,
        materials: store.materials,
      });
    } catch (error) {
      console.error('Erro ao carregar escritório:', error);
      res.status(500).json({ error: 'Erro ao carregar dados do escritório.' });
    }
  });

  // Transferência real e rastreável entre mesas de agentes
  app.post('/api/orders/transfer', (req, res) => {
    try {
      const store = loadStore();
      const {
        orderId,
        fromDesk,
        toDesk,
        reason,
        completedSummary,
        pendingItems,
        nextActionExpected,
        documentVersion,
      } = req.body as {
        orderId: string;
        fromDesk: DepartmentId;
        toDesk: DepartmentId;
        reason: string;
        completedSummary: string;
        pendingItems?: string[];
        nextActionExpected: string;
        documentVersion?: string;
      };

      const order = store.attendances.find((a) => a.id === orderId);
      if (!order) {
        res.status(404).json({ error: 'Pedido/atendimento não encontrado.' });
        return;
      }

      const { handoff, alreadyTransferred } = createOrderHandoff(store, order, {
        fromDesk,
        toDesk,
        reason,
        completedSummary,
        pendingItems,
        nextActionExpected,
        documentVersion,
      });

      if (!alreadyTransferred) {
        saveStore(store);
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: new Date().toISOString(),
          sourceStationName: `Mesa ${toDesk}`,
          attendance: order,
        });
      }

      res.json({ ok: true, handoff, order, officeData: store.officeData, alreadyTransferred });
    } catch (error) {
      console.error('Erro ao transferir pedido entre mesas:', error);
      res.status(500).json({ error: 'Erro ao transferir pedido entre mesas.' });
    }
  });

  // Atualizar status na mesa (Aceitar, Devolver p/ correção, Iniciar trabalho, Aprovação)
  app.post('/api/orders/desk-status', (req, res) => {
    try {
      const store = loadStore();
      const { orderId, deskStatus, note, actorName } = req.body as {
        orderId: string;
        deskStatus: OrderDeskStatus;
        note?: string;
        actorName?: string;
      };

      const order = store.attendances.find((a) => a.id === orderId);
      if (!order) {
        res.status(404).json({ error: 'Pedido/atendimento não encontrado.' });
        return;
      }

      const now = new Date().toISOString();
      order.deskStatus = deskStatus;
      order.updatedAt = now;

      // Se houver último handoff pendente, atualizar status
      if (order.handoffHistory && order.handoffHistory.length > 0) {
        const lastHandoff = order.handoffHistory[0];
        if (deskStatus === 'aceito' || deskStatus === 'em_andamento') {
          lastHandoff.status = 'aceito';
          lastHandoff.acknowledgedAt = now;
        } else if (deskStatus === 'devolvido_correcao') {
          lastHandoff.status = 'devolvido';
          lastHandoff.acknowledgedAt = now;
        } else if (deskStatus === 'concluido_mesa') {
          lastHandoff.status = 'concluido';
        }
      }

      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: actorName || order.assignedAgentName || 'Responsável',
        stage: `Mesa ${order.currentDesk}`,
        action: `Status alterado para: ${deskStatus}`,
        details: note || `Ação na mesa registrada com sucesso.`,
      });

      saveStore(store);

      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: order.assignedAgentName || 'Mesa',
        attendance: order,
      });

      res.json({ ok: true, order });
    } catch (error) {
      console.error('Erro ao atualizar status da mesa:', error);
      res.status(500).json({ error: 'Erro ao atualizar status da mesa.' });
    }
  });

  // Atualização Financeira com a Agente Mila
  app.post('/api/orders/financial', (req, res) => {
    try {
      const store = loadStore();
      const {
        orderId,
        financialUpdates,
        newTransaction,
        removeTransactionId,
        removeReason,
      } = req.body as {
        orderId: string;
        financialUpdates?: Partial<OrderFinancialData>;
        newTransaction?: Omit<FinancialTransaction, 'id' | 'createdAt'>;
        // Cancela um lançamento feito por engano (ex.: negociação registrada errada)
        // — nunca edita o valor de um lançamento existente, só remove e deixa
        // registro no histórico de auditoria do pedido (ver abaixo), pra sempre dar
        // pra reconstituir o que aconteceu de verdade.
        removeTransactionId?: string;
        removeReason?: string;
      };

      const order = store.attendances.find((a) => a.id === orderId);
      if (!order) {
        res.status(404).json({ error: 'Pedido/atendimento não encontrado.' });
        return;
      }

      if (!order.financialData) {
        order.financialData = {
          pricingMethod: 'margem_sobre_venda',
          costDirectCents: 0,
          overheadShareCents: 0,
          ownerLaborCents: 0,
          logisticsFreightCents: 0,
          taxesPercent: 0,
          totalCalculatedCostCents: 0,
          suggestedSellingPriceCents: 0,
          approvedSellingPriceCents: null,
          confirmedByResponsible: false,
          targetMarginPercent: 25,
          markupPercent: 35,
          discountsCents: 0,
          paymentConditions: '50% entrada e 50% na entrega',
          transactions: [],
          totalPaidCents: 0,
          remainingBalanceCents: 0,
          notes: '',
        };
      }

      const fin = order.financialData;

      if (financialUpdates) {
        // costDirectCents nunca vem do cliente — é sempre recalculado logo abaixo
        // a partir dos materiais de fato vinculados ao catálogo (ver
        // computeMaterialsDirectCostCents). Ignora silenciosamente qualquer valor
        // enviado pro campo em vez de rejeitar a requisição inteira, já que o
        // próprio frontend não oferece mais um jeito de digitá-lo.
        const { costDirectCents: _ignoredClientCostDirect, ...safeUpdates } = financialUpdates;
        Object.assign(fin, safeUpdates);
      }
      fin.costDirectCents = computeMaterialsDirectCostCents(order);

      if (newTransaction) {
        const trans: FinancialTransaction = {
          id: `tx-${Date.now()}`,
          orderId,
          type: newTransaction.type,
          amountCents: Number(newTransaction.amountCents) || 0,
          status: newTransaction.status || 'previsto',
          dueDate: newTransaction.dueDate,
          paidDate: newTransaction.paidDate,
          description: newTransaction.description || 'Lançamento financeiro',
          receiptNotes: newTransaction.receiptNotes,
          createdAt: new Date().toISOString(),
          history: [],
        };
        fin.transactions.push(trans);
      }

      let removedTransaction: FinancialTransaction | undefined;
      if (removeTransactionId) {
        removedTransaction = fin.transactions.find((t) => t.id === removeTransactionId);
        if (!removedTransaction) {
          res.status(404).json({ error: 'Lançamento financeiro não encontrado — pode já ter sido removido.' });
          return;
        }
        fin.transactions = fin.transactions.filter((t) => t.id !== removeTransactionId);
      }

      // Recalcular totais financeiros
      const direct = Number(fin.costDirectCents) || 0;
      const overhead = Number(fin.overheadShareCents) || 0;
      const owner = Number(fin.ownerLaborCents) || 0;
      const freight = Number(fin.logisticsFreightCents) || 0;
      fin.totalCalculatedCostCents = direct + overhead + owner + freight;

      // Cálculo de Preço de Venda
      // 1. Margem sobre Venda: PV = Custo / (1 - (Margem% + Impostos%) / 100)
      // 2. Markup sobre Custo: PV = Custo * (1 + Markup% / 100)
      const cost = fin.totalCalculatedCostCents;
      const taxRate = (Number(fin.taxesPercent) || 0) / 100;

      if (fin.pricingMethod === 'markup_sobre_custo') {
        const markupRate = (Number(fin.markupPercent) || 35) / 100;
        fin.suggestedSellingPriceCents = Math.round(cost * (1 + markupRate) * (1 + taxRate));
      } else {
        // Margem sobre venda
        const marginRate = (Number(fin.targetMarginPercent) || 25) / 100;
        const denominator = 1 - (marginRate + taxRate);
        if (denominator > 0.05) {
          fin.suggestedSellingPriceCents = Math.round(cost / denominator);
        } else {
          fin.suggestedSellingPriceCents = Math.round(cost * 1.4);
        }
      }

      // Se o responsável aprovou um preço explícito
      const activeSellingPrice = fin.approvedSellingPriceCents !== null && fin.approvedSellingPriceCents !== undefined
        ? fin.approvedSellingPriceCents
        : fin.suggestedSellingPriceCents;

      // Calcular realizados vs pendentes
      const totalPaid = fin.transactions
        .filter((t) => t.type === 'receita_cliente' && t.status === 'realizado')
        .reduce((sum, t) => sum + (Number(t.amountCents) || 0), 0);

      fin.totalPaidCents = totalPaid;
      fin.remainingBalanceCents = Math.max(0, activeSellingPrice - totalPaid);

      // Sincronizar com budget do atendimento para retrocompatibilidade
      if (order.budget) {
        order.budget.sellingPriceCents = activeSellingPrice;
        order.budget.paymentTerms = fin.paymentConditions;
        order.budget.confirmedByResponsible = Boolean(fin.confirmedByResponsible);
      }

      const now = new Date().toISOString();
      order.updatedAt = now;
      if (removedTransaction) {
        order.auditHistory.unshift({
          id: `aud-${Date.now()}-rm`,
          timestamp: now,
          actor: 'Mila (Administração Financeira)',
          stage: 'Mesa Financeira',
          action: 'Lançamento financeiro cancelado',
          details: `Cancelado: "${removedTransaction.description}" — ${
            removedTransaction.type === 'receita_cliente' ? '+' : '-'
          } R$ ${(removedTransaction.amountCents / 100).toFixed(2)} (status era "${removedTransaction.status}")${
            removeReason ? ` — motivo: ${removeReason}` : ''
          }.`,
        });
      }
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'Mila (Administração Financeira)',
        stage: 'Mesa Financeira',
        action: 'Atualização financeira do pedido calculada',
        details: `Custo total: R$ ${(cost / 100).toFixed(2)} | Preço: R$ ${(activeSellingPrice / 100).toFixed(2)} (${fin.pricingMethod === 'margem_sobre_venda' ? 'Margem s/ Venda' : 'Markup s/ Custo'}) | Pago: R$ ${(totalPaid / 100).toFixed(2)}`,
      });

      saveStore(store);

      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Mila Financeiro',
        attendance: order,
      });

      res.json({ ok: true, order, financialData: fin });
    } catch (error) {
      console.error('Erro ao atualizar dados financeiros:', error);
      res.status(500).json({ error: 'Erro ao atualizar dados financeiros.' });
    }
  });

  // ===================== Mila — Financeiro da Fábrica (Fase 1) =====================

  // Resumo financeiro da fábrica: funciona sem nenhum pedido selecionado.
  // Consulta os MESMOS lançamentos usados pela área por pedido (sem duplicar).
  app.get('/api/office/financial-summary', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const month = typeof req.query.month === 'string' ? req.query.month : undefined;
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const summary = computeFactoryFinancialSummary(store, month, category);
      res.json({ ok: true, summary });
    } catch (error) {
      console.error('Erro ao calcular resumo financeiro da fábrica:', error);
      res.status(500).json({ error: 'Erro ao calcular resumo financeiro da fábrica.' });
    }
  });

  // ===================== Relatório Mensal (Atendimentos, Vendas, Financeiro, Execução) =====================
  // Usa a data de cada evento (abertura/encerramento/confirmação da venda/
  // recebimento/entrega) no fuso configurado da empresa — nunca o estado
  // atual no lugar do histórico de meses anteriores. Cada total vem com a
  // lista dos registros que o compõem (attendanceId/attendanceNumber/clientName),
  // pra sempre poder consultar o que está por trás do número.
  app.get('/api/reports/monthly', (req, res) => {
    try {
      const store = loadStore();
      const month = typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : currentMonthKey();
      const tz = store.settings?.companyTimeZone || DEFAULT_COMPANY_TIME_ZONE;
      const monthEnd = endOfMonthInTimeZone(month, tz);

      const ref = (a: AttendanceRecord) => ({ id: a.id, attendanceNumber: a.attendanceNumber, clientName: a.clientName });

      // ---------------- ATENDIMENTOS ----------------
      const openedInMonth = store.attendances.filter((a) => monthKeyInTimeZone(a.createdAt, tz) === month);
      const closedInMonth = store.attendances.filter((a) => {
        if (!a.closure) return false;
        const dateForMonth = a.closure.effectiveClosedAtUnknown ? a.closure.recordedAt : a.closure.effectiveClosedAt;
        return monthKeyInTimeZone(dateForMonth, tz) === month;
      });
      const stillOpenAtMonthEnd = store.attendances.filter((a) => {
        const openedMonthKey = monthKeyInTimeZone(a.createdAt, tz);
        if (!openedMonthKey || openedMonthKey > month) return false; // ainda não existia até o fim deste mês
        if (!a.closure) return true;
        // Comparação por mês de competência (não por instante): effectiveClosedAt
        // pode ser uma data pura (YYYY-MM-DD, digitada por humano), que nunca deve
        // ser comparada como string contra um instante ISO completo (um "2026-12-01"
        // bate como "menor" que "2026-12-01T02:59:59.999Z" por ser só um prefixo mais
        // curto — bug real encontrado e corrigido durante os testes desta sessão).
        const closedDate = a.closure.effectiveClosedAtUnknown ? a.closure.recordedAt : a.closure.effectiveClosedAt;
        const closedMonthKey = monthKeyInTimeZone(closedDate, tz);
        return !closedMonthKey || closedMonthKey > month;
      });

      const closuresByResult: Record<string, { count: number; items: ReturnType<typeof ref>[] }> = {};
      for (const a of closedInMonth) {
        const key = a.closure!.negotiationResult;
        if (!closuresByResult[key]) closuresByResult[key] = { count: 0, items: [] };
        closuresByResult[key].count += 1;
        closuresByResult[key].items.push(ref(a));
      }

      const durationsDays: number[] = [];
      for (const a of closedInMonth) {
        const closedAt = a.closure!.effectiveClosedAtUnknown ? null : a.closure!.effectiveClosedAt;
        if (!closedAt || !a.createdAt) continue;
        const days = (new Date(closedAt).getTime() - new Date(a.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (days >= 0 && !isNaN(days)) durationsDays.push(days);
      }
      const averageAttendanceDurationDays =
        durationsDays.length > 0 ? durationsDays.reduce((s, d) => s + d, 0) / durationsDays.length : null;

      // ---------------- VENDAS ----------------
      const confirmedSales = store.attendances.filter((a) => getLiveNegotiationResult(a) === 'venda_confirmada');
      const salesConfirmedInMonth = confirmedSales.filter((a) => {
        const confDate = resolveSaleConfirmationDate(a);
        return confDate ? monthKeyInTimeZone(confDate, tz) === month : false;
      });
      const salesWithUnknownConfirmationDate = confirmedSales.filter((a) => !resolveSaleConfirmationDate(a));

      const readyMadeSalesInMonth = (store.julianoData?.sales || []).filter(
        (s) => s.status === 'Concluída' && monthKeyInTimeZone(s.createdAt, tz) === month
      );

      const reformaSalesInMonth = salesConfirmedInMonth.filter((a) => (a.orderType || 'Reforma') === 'Reforma');
      const fabricacaoSalesInMonth = salesConfirmedInMonth.filter((a) => a.orderType === 'Fabricação');

      const orderSalesValueCents = salesConfirmedInMonth.reduce((s, a) => s + (resolveSaleValueCents(a) || 0), 0);
      const readyMadeSalesValueCents = readyMadeSalesInMonth.reduce((s, p) => s + p.totalCents, 0);
      const totalSalesValueCents = orderSalesValueCents + readyMadeSalesValueCents;
      const salesCountWithKnownValue =
        salesConfirmedInMonth.filter((a) => resolveSaleValueCents(a) != null).length + readyMadeSalesInMonth.length;
      const averageTicketCents = salesCountWithKnownValue > 0
        ? Math.round(totalSalesValueCents / salesCountWithKnownValue)
        : null;

      // ---------------- FINANCEIRO ----------------
      // Une os dois registros de pagamento por pedido (financialData + negotiation,
      // ver getAllOrderFinancialTransactions) com os lançamentos gerais da fábrica
      // (onde a venda de produto pronto do Juliano também aparece, via
      // ProductSale.generalTransactionId) — mesma fonte real usada pela Mila.
      const allOrderTx = store.attendances.flatMap((a) => getAllOrderFinancialTransactions(a));
      const allGeneralTx = store.officeData?.generalTransactions || [];
      const allTx = [...allOrderTx, ...allGeneralTx];

      const sumEventsInMonthFiltered = (txs: FinancialTransaction[], predicate: (t: FinancialTransaction) => boolean) =>
        txs.filter(predicate).reduce((sum, t) => {
          const events = getRealizedCashEventsFor(t).filter((ev) => monthKeyInTimeZone(ev.date, tz) === month);
          return sum + events.reduce((s, ev) => s + ev.amountCents, 0);
        }, 0);

      const receivedInMonthCents = sumEventsInMonthFiltered(allTx, (t) => t.type === 'receita_cliente');
      const refundedInMonthCents = sumEventsInMonthFiltered(allTx, (t) => t.type === 'estorno_cliente');
      const refundsInMonth = allTx.filter(
        (t) => t.type === 'estorno_cliente' && getRealizedCashEventsFor(t).some((ev) => monthKeyInTimeZone(ev.date, tz) === month)
      );

      // Saldo a receber NA DATA DE REFERÊNCIA (fim do mês escolhido) — calculado
      // com os eventos até aquela data, nunca substituindo pelo estado atual.
      const balanceDueAsOfMonthEnd = store.attendances
        .filter((a) => {
          const confDate = resolveSaleConfirmationDate(a);
          const confMonthKey = monthKeyInTimeZone(confDate, tz);
          return getLiveNegotiationResult(a) === 'venda_confirmada' && !!confMonthKey && confMonthKey <= month;
        })
        .map((a) => ({ attendance: a, snapshot: computeOrderFinancialSnapshot(a, monthEnd) }))
        .filter((x) => (x.snapshot.balanceDueCents || 0) > 0);
      const totalBalanceDueAsOfMonthEndCents = balanceDueAsOfMonthEnd.reduce(
        (s, x) => s + (x.snapshot.balanceDueCents || 0),
        0
      );

      // ---------------- EXECUÇÃO ----------------
      const deliveredInMonth = store.attendances.filter(
        (a) => a.delivery?.confirmedAt && monthKeyInTimeZone(a.delivery.confirmedAt, tz) === month
      );
      const readyMadeDeliveredInMonth = (store.julianoData?.sales || []).filter(
        (s) => s.delivery?.confirmedAt && monthKeyInTimeZone(s.delivery.confirmedAt, tz) === month
      );
      const stillInExecution = confirmedSales.filter((a) => {
        const stage = deriveFulfillmentStage(a);
        return stage != null && stage !== 'concluido';
      });

      res.json({
        ok: true,
        month,
        companyTimeZone: tz,
        attendances: {
          openedInMonth: { count: openedInMonth.length, items: openedInMonth.map(ref) },
          closedInMonth: { count: closedInMonth.length, items: closedInMonth.map(ref) },
          stillOpenAtMonthEnd: { count: stillOpenAtMonthEnd.length, items: stillOpenAtMonthEnd.map(ref) },
          closuresByResult,
          averageAttendanceDurationDays,
          durationSampleSize: durationsDays.length,
        },
        sales: {
          totalSalesValueCents,
          averageTicketCents,
          salesCountWithKnownValue,
          reforma: { count: reformaSalesInMonth.length, items: reformaSalesInMonth.map(ref) },
          fabricacaoSobEncomenda: { count: fabricacaoSalesInMonth.length, items: fabricacaoSalesInMonth.map(ref) },
          produtosProntos: {
            count: readyMadeSalesInMonth.length,
            valueCents: readyMadeSalesValueCents,
            items: readyMadeSalesInMonth.map((s) => ({ id: s.id, saleNumber: s.saleNumber, clientName: s.clientName })),
          },
          salesWithUnknownConfirmationDate: {
            count: salesWithUnknownConfirmationDate.length,
            items: salesWithUnknownConfirmationDate.map(ref),
            note: 'Venda confirmada sem data de decisão do cliente registrada — não entra no total do mês até essa data ser informada.',
          },
        },
        financeiro: {
          receivedInMonthCents,
          refundedInMonthCents,
          refundsInMonth: refundsInMonth.map((t) => ({ id: t.id, orderId: t.orderId, description: t.description })),
          balanceDueAsOfMonthEnd: {
            totalCents: totalBalanceDueAsOfMonthEndCents,
            items: balanceDueAsOfMonthEnd.map((x) => ({ ...ref(x.attendance), balanceDueCents: x.snapshot.balanceDueCents })),
          },
        },
        execucao: {
          deliveredInMonth: {
            count: deliveredInMonth.length + readyMadeDeliveredInMonth.length,
            items: [
              ...deliveredInMonth.map(ref),
              ...readyMadeDeliveredInMonth.map((s) => ({ id: s.id, saleNumber: s.saleNumber, clientName: s.clientName })),
            ],
          },
          stillInExecution: {
            count: stillInExecution.length,
            items: stillInExecution.map((a) => ({ ...ref(a), fulfillmentStage: deriveFulfillmentStage(a) })),
            note: 'Contagem atual (ao consultar o relatório), não atribuída ao mês selecionado — produção e pagamento seguem após o encerramento comercial.',
          },
        },
      });
    } catch (error) {
      console.error('Erro ao calcular relatório mensal:', error);
      res.status(500).json({ error: 'Erro ao calcular relatório mensal.' });
    }
  });

  // Saldo inicial: registrado uma única vez, com data de referência e confirmação explícita.
  // Nunca tratado como venda/recebimento de cliente (entra só no saldo de caixa total).
  app.post('/api/office/initial-balance', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { amountCents, referenceDate, confirmedBy, accountId } = req.body as {
        amountCents: number;
        referenceDate: string;
        confirmedBy?: string;
        accountId?: string;
      };

      if (store.officeData.initialBalance) {
        res.status(400).json({
          error: 'Saldo inicial já registrado anteriormente. Não é possível registrar novamente.',
          initialBalance: store.officeData.initialBalance,
        });
        return;
      }
      if (!amountCents || amountCents <= 0) {
        res.status(400).json({ error: 'Informe um valor de saldo inicial válido.' });
        return;
      }
      if (!referenceDate) {
        res.status(400).json({ error: 'Informe a data de referência do saldo inicial.' });
        return;
      }

      const now = new Date().toISOString();
      const resolvedAccountId =
        accountId && (store.officeData.cashAccounts || []).some((a) => a.id === accountId)
          ? accountId
          : (store.officeData.cashAccounts || [])[0]?.id;
      store.officeData.initialBalance = {
        amountCents,
        referenceDate,
        recordedAt: now,
        recordedBy: confirmedBy || undefined,
        accountId: resolvedAccountId,
      };

      if (!store.officeData.generalTransactions) store.officeData.generalTransactions = [];
      store.officeData.generalTransactions.unshift({
        id: `gt-saldo-inicial-${Date.now()}`,
        type: 'saldo_inicial',
        description: 'Saldo inicial de caixa da fábrica (não é venda nem recebimento de cliente)',
        amountCents,
        dueDate: referenceDate,
        paidDate: referenceDate,
        status: 'realizado',
        createdAt: now,
        source: 'fabrica',
        accountId: resolvedAccountId,
        history: [
          {
            action: 'Saldo inicial registrado',
            timestamp: now,
            notes: confirmedBy ? `Confirmado por ${confirmedBy}` : undefined,
          },
        ],
      });

      saveStore(store);
      res.json({ ok: true, initialBalance: store.officeData.initialBalance });
    } catch (error) {
      console.error('Erro ao registrar saldo inicial:', error);
      res.status(500).json({ error: 'Erro ao registrar saldo inicial.' });
    }
  });

  // Contas fixas: cadastro das despesas recorrentes da fábrica (definição, não o lançamento mensal).
  app.post('/api/office/fixed-expenses', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { name, category, amountCents, isVariableAmount, dueDayOfMonth, notes } = req.body as {
        name: string;
        category: string;
        amountCents: number | null;
        isVariableAmount: boolean;
        dueDayOfMonth: number;
        notes?: string;
      };

      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Informe o nome da conta fixa.' });
        return;
      }
      if (!dueDayOfMonth || dueDayOfMonth < 1 || dueDayOfMonth > 31) {
        res.status(400).json({ error: 'Informe um dia de vencimento válido (1 a 31).' });
        return;
      }

      const now = new Date().toISOString();
      const expense: FixedExpense = {
        id: `fix-${Date.now()}`,
        name: name.trim(),
        category: category || 'Outro',
        amountCents: isVariableAmount ? null : amountCents ?? null,
        isVariableAmount: Boolean(isVariableAmount),
        dueDayOfMonth,
        active: true,
        notes,
        createdAt: now,
        updatedAt: now,
      };

      if (!store.officeData.fixedExpenses) store.officeData.fixedExpenses = [];
      store.officeData.fixedExpenses.push(expense);
      saveStore(store);
      res.json({ ok: true, fixedExpense: expense, fixedExpenses: store.officeData.fixedExpenses });
    } catch (error) {
      console.error('Erro ao cadastrar conta fixa:', error);
      res.status(500).json({ error: 'Erro ao cadastrar conta fixa.' });
    }
  });

  app.put('/api/office/fixed-expenses/:id', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { id } = req.params;
      const updates = req.body as Partial<FixedExpense>;
      const expense = (store.officeData.fixedExpenses || []).find((f) => f.id === id);
      if (!expense) {
        res.status(404).json({ error: 'Conta fixa não encontrada.' });
        return;
      }
      Object.assign(expense, updates, { updatedAt: new Date().toISOString() });
      if (expense.isVariableAmount) expense.amountCents = null;
      saveStore(store);
      res.json({ ok: true, fixedExpense: expense, fixedExpenses: store.officeData.fixedExpenses });
    } catch (error) {
      console.error('Erro ao atualizar conta fixa:', error);
      res.status(500).json({ error: 'Erro ao atualizar conta fixa.' });
    }
  });

  app.delete('/api/office/fixed-expenses/:id', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { id } = req.params;
      store.officeData.fixedExpenses = (store.officeData.fixedExpenses || []).filter((f) => f.id !== id);
      saveStore(store);
      res.json({ ok: true, fixedExpenses: store.officeData.fixedExpenses });
    } catch (error) {
      console.error('Erro ao remover conta fixa:', error);
      res.status(500).json({ error: 'Erro ao remover conta fixa.' });
    }
  });

  // Gera as contas pendentes do mês para as contas fixas de valor conhecido.
  // Recorrência não significa pagamento realizado: toda conta nasce "previsto".
  // Contas de valor variável não são geradas automaticamente (nunca lançar R$ 0,00 fictício);
  // ficam como pendência para lançamento manual quando o valor real for conhecido.
  app.post('/api/office/fixed-expenses/generate-bills', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { referenceMonth } = req.body as { referenceMonth?: string };
      const month = referenceMonth || currentMonthKey();
      const [yearStr, monthStr] = month.split('-');

      if (!store.officeData.generalTransactions) store.officeData.generalTransactions = [];
      const fixedExpenses = store.officeData.fixedExpenses || [];

      let createdCount = 0;
      const pendingManual: string[] = [];
      const now = new Date().toISOString();

      for (const fe of fixedExpenses) {
        if (!fe.active) continue;
        const alreadyExists = store.officeData.generalTransactions.some(
          (t) => t.fixedExpenseId === fe.id && t.referenceMonth === month
        );
        if (alreadyExists) continue;

        if (fe.isVariableAmount || fe.amountCents == null) {
          pendingManual.push(fe.name);
          continue;
        }

        const day = String(Math.min(fe.dueDayOfMonth, 28)).padStart(2, '0');
        store.officeData.generalTransactions.push({
          id: `gt-fix-${fe.id}-${month}`,
          type: 'despesa_fixa',
          description: fe.name,
          amountCents: fe.amountCents,
          dueDate: `${yearStr}-${monthStr}-${day}`,
          status: 'previsto',
          createdAt: now,
          fixedExpenseId: fe.id,
          referenceMonth: month,
          source: 'fabrica',
          history: [{ action: 'Conta do mês gerada a partir da conta fixa cadastrada', timestamp: now }],
        });
        createdCount++;
      }

      saveStore(store);
      res.json({
        ok: true,
        createdCount,
        pendingManual,
        generalTransactions: store.officeData.generalTransactions,
      });
    } catch (error) {
      console.error('Erro ao gerar contas do mês:', error);
      res.status(500).json({ error: 'Erro ao gerar contas do mês.' });
    }
  });

  // Lançamento geral da fábrica (não vinculado a um pedido específico).
  app.post('/api/office/general-transaction', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const newTransaction = req.body.newTransaction as Omit<FinancialTransaction, 'id' | 'createdAt' | 'history'>;
      const confirmDespiteDuplicate = Boolean(req.body.confirmDespiteDuplicate);
      if (!newTransaction || !newTransaction.amountCents) {
        res.status(400).json({ error: 'Informe um valor válido para o lançamento.' });
        return;
      }

      if (!store.officeData.generalTransactions) store.officeData.generalTransactions = [];

      // Alerta de possível duplicidade: mesmo valor e tipo lançado nos últimos 3 dias,
      // com descrição ou pagador/favorecido parecidos. Nunca bloqueia — só avisa, e só
      // efetivamente registra se o pedido vier com confirmDespiteDuplicate=true.
      const now = new Date().toISOString();
      const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString();
      const normalize = (s?: string) => (s || '').trim().toLowerCase();
      const possibleDuplicates = store.officeData.generalTransactions.filter(
        (t) =>
          t.type === newTransaction.type &&
          t.amountCents === Number(newTransaction.amountCents) &&
          (t.createdAt || '') >= threeDaysAgo &&
          (normalize(t.description) === normalize(newTransaction.description) ||
            (newTransaction.payerOrPayee && normalize(t.payerOrPayee) === normalize(newTransaction.payerOrPayee)))
      );
      if (possibleDuplicates.length > 0 && !confirmDespiteDuplicate) {
        res.json({
          ok: false,
          possibleDuplicate: true,
          duplicates: possibleDuplicates,
          message: 'Encontramos lançamento(s) parecido(s) nos últimos 3 dias. Confirme se não é duplicado.',
        });
        return;
      }

      const trans: FinancialTransaction = {
        id: `gt-${Date.now()}`,
        type: newTransaction.type,
        description: newTransaction.description || 'Lançamento geral da fábrica',
        amountCents: Number(newTransaction.amountCents) || 0,
        status: newTransaction.status || 'previsto',
        dueDate: newTransaction.dueDate || now.slice(0, 10),
        paidDate: newTransaction.paidDate,
        paymentMethod: newTransaction.paymentMethod,
        receiptNotes: newTransaction.receiptNotes,
        category: newTransaction.category,
        payerOrPayee: newTransaction.payerOrPayee,
        accountId: newTransaction.accountId,
        receiptImageUrl: newTransaction.receiptImageUrl,
        receiptMimeType: newTransaction.receiptMimeType,
        createdAt: now,
        source: 'fabrica',
        amountPaidCents: newTransaction.status === 'realizado' ? Number(newTransaction.amountCents) || 0 : 0,
        payments:
          newTransaction.status === 'realizado'
            ? [
                {
                  id: `pay-${Date.now()}`,
                  amountCents: Number(newTransaction.amountCents) || 0,
                  paidDate: newTransaction.paidDate || now.slice(0, 10),
                  paymentMethod: newTransaction.paymentMethod,
                },
              ]
            : [],
        history: [{ action: 'Lançamento geral registrado', timestamp: now }],
      };
      store.officeData.generalTransactions.unshift(trans);
      saveStore(store);
      res.json({ ok: true, transaction: trans, generalTransactions: store.officeData.generalTransactions });
    } catch (error) {
      console.error('Erro ao registrar lançamento geral:', error);
      res.status(500).json({ error: 'Erro ao registrar lançamento geral.' });
    }
  });

  // Registrar um pagamento (total ou parcial) numa conta geral pendente — nunca cria
  // outra despesa/receita: só atualiza o lançamento já existente. Também usada para
  // anexar um comprovante a uma conta pendente e quitá-la ao mesmo tempo.
  app.put('/api/office/general-transaction/:id/pay', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { id } = req.params;
      const {
        amountCents,
        paidDate,
        paymentMethod,
        receiptNotes,
        receiptImageUrl,
        receiptMimeType,
      } = req.body as {
        amountCents?: number;
        paidDate?: string;
        paymentMethod?: string;
        receiptNotes?: string;
        receiptImageUrl?: string;
        receiptMimeType?: string;
      };
      const trans = (store.officeData.generalTransactions || []).find((t) => t.id === id);
      if (!trans) {
        res.status(404).json({ error: 'Lançamento não encontrado.' });
        return;
      }
      if (trans.status === 'realizado') {
        res.status(400).json({ error: 'Este lançamento já está totalmente quitado.' });
        return;
      }
      const now = new Date().toISOString();
      const alreadyPaid = trans.amountPaidCents || 0;
      const remaining = Math.max(0, trans.amountCents - alreadyPaid);
      const payAmount = amountCents != null ? Number(amountCents) : remaining;
      if (!payAmount || payAmount <= 0) {
        res.status(400).json({ error: 'Informe um valor de pagamento válido.' });
        return;
      }
      if (payAmount > remaining) {
        res.status(400).json({
          error: `Valor informado (R$ ${(payAmount / 100).toFixed(2)}) excede o saldo pendente (R$ ${(remaining / 100).toFixed(2)}).`,
        });
        return;
      }

      if (!trans.payments) trans.payments = [];
      trans.payments.push({
        id: `pay-${Date.now()}`,
        amountCents: payAmount,
        paidDate: paidDate || now.slice(0, 10),
        paymentMethod,
        notes: receiptNotes,
      });
      trans.amountPaidCents = alreadyPaid + payAmount;
      trans.status = trans.amountPaidCents >= trans.amountCents ? 'realizado' : 'parcial';
      trans.paidDate = paidDate || now.slice(0, 10);
      if (paymentMethod) trans.paymentMethod = paymentMethod;
      if (receiptNotes) trans.receiptNotes = receiptNotes;
      if (receiptImageUrl) {
        trans.receiptImageUrl = receiptImageUrl;
        trans.receiptMimeType = receiptMimeType;
      }
      trans.history.push({
        action: trans.status === 'realizado' ? 'Conta quitada' : 'Pagamento parcial registrado',
        timestamp: now,
        notes: `R$ ${(payAmount / 100).toFixed(2)}`,
      });
      saveStore(store);
      res.json({ ok: true, transaction: trans, generalTransactions: store.officeData.generalTransactions });
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
      res.status(500).json({ error: 'Erro ao registrar pagamento.' });
    }
  });

  // Excluir um lançamento geral da fábrica (lançado por engano, duplicado, etc.).
  // Só atua sobre store.officeData.generalTransactions — nunca alcança lançamentos
  // vinculados a um pedido (esses vivem em attendance.financialData.transactions).
  // O saldo inicial não pode ser excluído por aqui para não dessincronizar com
  // officeData.initialBalance.
  app.delete('/api/office/general-transaction/:id', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { id } = req.params;
      const list = store.officeData.generalTransactions || [];
      const trans = list.find((t) => t.id === id);
      if (!trans) {
        res.status(404).json({ error: 'Lançamento não encontrado.' });
        return;
      }
      if (trans.type === 'saldo_inicial') {
        res.status(400).json({
          error: 'O saldo inicial não pode ser excluído por aqui. Fale com o suporte técnico para corrigi-lo.',
        });
        return;
      }
      store.officeData.generalTransactions = list.filter((t) => t.id !== id);
      saveStore(store);
      res.json({ ok: true, generalTransactions: store.officeData.generalTransactions });
    } catch (error) {
      console.error('Erro ao excluir lançamento:', error);
      res.status(500).json({ error: 'Erro ao excluir lançamento.' });
    }
  });

  function savePurchaseReceiptPhoto(dataUrl: string, fallbackMimeType?: string): string | null {
    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) return null;
    const detectedMime = match[1] || fallbackMimeType || 'image/jpeg';
    const ext = detectedMime.includes('png') ? '.png' : detectedMime.includes('webp') ? '.webp' : '.jpg';
    const safeFileName = `receipt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}${ext}`;
    savePhotoFile(safeFileName, Buffer.from(match[2], 'base64'), detectedMime);
    return `/api/photos/${safeFileName}`;
  }

  function normalizeMaterialName(s: string): string {
    return s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  // Mila — "Entrada de Compras": lê a foto de um cupom/nota de compra de material com IA e
  // devolve os itens extraídos, já casados (quando possível) com o catálogo real. Nunca
  // aplica estoque/financeiro sozinha — fica "aguardando_conferencia" até o usuário revisar
  // e confirmar via /confirm. Mesmo padrão já usado na leitura de ficha de verificação/visita
  // técnica: foto como data URL no corpo, IA só propõe.
  app.post('/api/office/purchase-receipts/read', async (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      if (!store.officeData.purchaseReceipts) store.officeData.purchaseReceipts = [];

      const { receiptImageDataUrl } = req.body as { receiptImageDataUrl?: string };
      if (!receiptImageDataUrl) {
        res.status(400).json({ error: 'Nenhuma foto de comprovante enviada.' });
        return;
      }
      const match = receiptImageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        res.status(400).json({ error: 'Formato de imagem inválido (esperado base64 dataURL).' });
        return;
      }

      const receiptImageUrl = savePurchaseReceiptPhoto(receiptImageDataUrl);
      if (!receiptImageUrl) {
        res.status(400).json({ error: 'Não foi possível salvar a foto do comprovante.' });
        return;
      }

      const preferredModel = store.settings.aiModel || 'claude-sonnet-5';
      const RECEIPT_READER_SYSTEM_INSTRUCTION = `Você está lendo a foto de um cupom/nota fiscal de compra de uma loja de materiais, para dar entrada no controle de estoque e financeiro da Castros Interiores.
Leia SOMENTE o que está realmente impresso no cupom — nunca invente item, quantidade ou preço que não esteja visível. Se um valor estiver ilegível, omita o campo em vez de adivinhar.`;

      let response: AiTextResponse;
      try {
        ({ response } = await generateContentWithRetryAndFallback({
          preferredModel,
          parts: [
            { text: 'Leia este cupom/nota de compra e extraia os dados estruturados.' },
            { inlineData: { mimeType: match[1], data: match[2] } },
          ],
          systemInstruction: RECEIPT_READER_SYSTEM_INSTRUCTION,
          lockKey: `receipt-read:${Date.now()}`,
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              storeName: { type: Type.STRING },
              receiptNumber: { type: Type.STRING },
              purchaseDate: { type: Type.STRING, description: 'formato YYYY-MM-DD quando legível' },
              totalCents: { type: Type.NUMBER },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantity: { type: Type.NUMBER },
                    unit: { type: Type.STRING },
                    unitPriceCents: { type: Type.NUMBER },
                    totalCents: { type: Type.NUMBER },
                  },
                  required: ['name', 'quantity', 'unitPriceCents', 'totalCents'],
                },
              },
            },
            required: ['items', 'totalCents'],
          },
        }));
      } catch (aiError) {
        // Nunca esconde o motivo real (ex.: imagem grande demais pra API da IA, chave
        // ausente, limite de uso) atrás de uma mensagem genérica — mesmo padrão já usado
        // na leitura das fichas de verificação/visita técnica.
        console.error('Erro ao chamar IA para leitura de comprovante:', aiError);
        res.status(502).json({
          error: aiError instanceof Error ? aiError.message : 'Erro ao ler o comprovante com a IA.',
        });
        return;
      }

      const parsed = JSON.parse(response.text || '{}');
      const rawItems: any[] = Array.isArray(parsed.items) ? parsed.items : [];
      if (rawItems.length === 0) {
        res.status(502).json({ error: 'A IA não conseguiu ler nenhum item deste cupom. Tente uma foto mais nítida.' });
        return;
      }

      const items: PurchaseReceiptItem[] = rawItems.map((it, idx) => {
        const itemName = normalizeMaterialName(String(it.name || ''));
        const matchedCatalog = store.materials.find((cat) => {
          const catName = normalizeMaterialName(cat.name);
          // Guarda contra nome vazio no catálogo: sem isso, "string.includes('')" é
          // sempre verdadeiro e um item sem nome cadastrado "casaria" com qualquer
          // item lido do cupom.
          if (!catName || !itemName) return false;
          return catName === itemName || catName.includes(itemName) || itemName.includes(catName);
        });
        return {
          id: `pri-${Date.now()}-${idx}`,
          rawName: String(it.name || `Item ${idx + 1}`),
          quantity: Number(it.quantity) || 0,
          unit: it.unit || matchedCatalog?.unit || 'un',
          unitPriceCents: Math.round(Number(it.unitPriceCents) || 0),
          totalCents: Math.round(Number(it.totalCents) || 0),
          classification: matchedCatalog ? 'material' : null,
          materialCatalogItemId: matchedCatalog?.id,
        };
      });

      const now = new Date().toISOString();
      const receipt: PurchaseReceipt = {
        id: `prec-${Date.now()}`,
        createdAt: now,
        storeName: parsed.storeName || undefined,
        receiptNumber: parsed.receiptNumber || undefined,
        purchaseDate: parsed.purchaseDate || undefined,
        receiptImageUrl,
        receiptMimeType: match[1],
        items,
        totalCents: Math.round(Number(parsed.totalCents) || items.reduce((acc, it) => acc + it.totalCents, 0)),
        status: 'aguardando_conferencia',
        generalTransactionIds: [],
      };
      store.officeData.purchaseReceipts.unshift(receipt);
      saveStore(store);
      res.json({ ok: true, receipt });
    } catch (error) {
      console.error('Erro ao ler comprovante de compra:', error);
      res.status(500).json({ error: 'Erro ao ler comprovante de compra.' });
    }
  });

  // Mila — confirma um comprovante já conferido: aplica estoque (soma físico + atualiza
  // preço real de item existente, ou cadastra material novo quando marcado assim) e cria um
  // FinancialTransaction por item (material ou despesa), igual à forma de objeto já usada em
  // /api/office/general-transaction. Nunca aplica item que ainda não foi classificado.
  app.post('/api/office/purchase-receipts/:id/confirm', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      if (!store.officeData.purchaseReceipts) store.officeData.purchaseReceipts = [];

      const { id } = req.params;
      const receipt = store.officeData.purchaseReceipts.find((r) => r.id === id);
      if (!receipt) {
        res.status(404).json({ error: 'Comprovante não encontrado.' });
        return;
      }
      if (receipt.status === 'confirmado') {
        res.status(400).json({ error: 'Este comprovante já foi confirmado.' });
        return;
      }

      const { items, confirmedBy } = req.body as { items: PurchaseReceiptItem[]; confirmedBy?: string };
      if (!Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Nenhum item para confirmar.' });
        return;
      }
      const unclassified = items.find((it) => it.classification !== 'material' && it.classification !== 'despesa');
      if (unclassified) {
        res.status(400).json({
          error: `O item "${unclassified.rawName}" ainda não foi classificado como material ou despesa.`,
        });
        return;
      }

      const now = new Date().toISOString();
      const createdTransactionIds: string[] = [];

      for (const item of items) {
        if (item.classification === 'material') {
          let catalogItem = item.materialCatalogItemId
            ? store.materials.find((m) => m.id === item.materialCatalogItemId)
            : undefined;

          if (catalogItem) {
            catalogItem.physicalStock = Math.max(0, (catalogItem.physicalStock || 0) + item.quantity);
            catalogItem.unitCostCents = item.unitPriceCents;
            catalogItem.priceOrigin = 'Nota Fiscal';
            catalogItem.priceDate = receipt.purchaseDate || now;
            catalogItem.updatedAt = now;
          } else {
            catalogItem = {
              id: `mat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              ownerId: 'default-owner',
              name: item.rawName,
              category: 'Material',
              rawCategory: item.newMaterialRawCategory,
              supplier: receipt.storeName || '',
              unit: item.unit,
              unitCostCents: item.unitPriceCents,
              priceOrigin: 'Nota Fiscal',
              priceDate: receipt.purchaseDate || now,
              physicalStock: item.quantity,
              reservedStock: 0,
              isActive: true,
              updatedAt: now,
              createdAt: now,
            };
            store.materials.unshift(catalogItem);
            item.materialCatalogItemId = catalogItem.id;
          }
        }

        const trans: FinancialTransaction = {
          id: `gt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: item.classification === 'material' ? 'despesa_material' : item.expenseType || 'outro',
          description: `${item.rawName} — ${receipt.storeName || 'Comprovante de compra'}${
            receipt.receiptNumber ? ` (pedido ${receipt.receiptNumber})` : ''
          }`,
          amountCents: item.totalCents,
          status: 'realizado',
          dueDate: receipt.purchaseDate || now.slice(0, 10),
          paidDate: receipt.purchaseDate || now.slice(0, 10),
          category: item.classification === 'material' ? item.rawName : item.expenseCategory || 'Outro',
          receiptImageUrl: receipt.receiptImageUrl,
          receiptMimeType: receipt.receiptMimeType,
          createdAt: now,
          source: 'fabrica',
          amountPaidCents: item.totalCents,
          payments: [{ id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, amountCents: item.totalCents, paidDate: receipt.purchaseDate || now.slice(0, 10) }],
          history: [{ action: 'Lançado a partir de comprovante de compra conferido', timestamp: now }],
        };
        store.officeData.generalTransactions.unshift(trans);
        createdTransactionIds.push(trans.id);
      }

      receipt.items = items;
      receipt.status = 'confirmado';
      receipt.confirmedAt = now;
      receipt.confirmedBy = confirmedBy;
      receipt.generalTransactionIds = createdTransactionIds;

      saveStore(store);
      res.json({
        ok: true,
        receipt,
        materials: store.materials,
        generalTransactions: store.officeData.generalTransactions,
      });
    } catch (error) {
      console.error('Erro ao confirmar comprovante de compra:', error);
      res.status(500).json({ error: 'Erro ao confirmar comprovante de compra.' });
    }
  });

  // Retirada confirmada da reserva do Edson — gera saída real de caixa, uma única vez por valor confirmado.
  // Bloqueia se o valor pedido exceder o saldo de reserva restante do mês (nunca permite "estourar" a reserva).
  app.post('/api/office/edson-reserve/withdraw', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { referenceMonth, amountCents, confirmedBy, notes, accountId } = req.body as {
        referenceMonth?: string;
        amountCents: number;
        confirmedBy?: string;
        notes?: string;
        accountId?: string;
      };
      const month = referenceMonth || currentMonthKey();

      if (!amountCents || amountCents <= 0) {
        res.status(400).json({ error: 'Informe um valor de retirada válido.' });
        return;
      }
      if (!confirmedBy || !confirmedBy.trim()) {
        res.status(400).json({ error: 'Informe o nome de quem confirma a retirada.' });
        return;
      }

      const summary = computeFactoryFinancialSummary(store, month);
      if (amountCents > summary.edsonReserve.remainingCents) {
        res.status(400).json({
          error: `Valor solicitado (R$ ${(amountCents / 100).toFixed(2)}) excede a reserva restante do mês (R$ ${(summary.edsonReserve.remainingCents / 100).toFixed(2)}).`,
          remainingCents: summary.edsonReserve.remainingCents,
        });
        return;
      }

      if (!store.officeData.generalTransactions) store.officeData.generalTransactions = [];
      const now = new Date().toISOString();
      const trans: FinancialTransaction = {
        id: `gt-retirada-edson-${Date.now()}`,
        type: 'retirada_reserva_edson',
        description: `Retirada confirmada da reserva do Edson — ${month}`,
        amountCents,
        status: 'realizado',
        dueDate: now.slice(0, 10),
        paidDate: now.slice(0, 10),
        receiptNotes: notes,
        createdAt: now,
        referenceMonth: month,
        source: 'fabrica',
        accountId,
        amountPaidCents: amountCents,
        payments: [{ id: `pay-${Date.now()}`, amountCents, paidDate: now.slice(0, 10) }],
        history: [
          { action: 'Retirada confirmada pelo responsável', timestamp: now, notes: `Confirmado por ${confirmedBy}` },
        ],
      };
      store.officeData.generalTransactions.unshift(trans);
      saveStore(store);

      const updatedSummary = computeFactoryFinancialSummary(store, month);
      res.json({ ok: true, transaction: trans, edsonReserve: updatedSummary.edsonReserve });
    } catch (error) {
      console.error('Erro ao registrar retirada da reserva do Edson:', error);
      res.status(500).json({ error: 'Erro ao registrar retirada da reserva do Edson.' });
    }
  });

  // Contas (caixa/banco) onde o dinheiro da fábrica está fisicamente.
  app.post('/api/office/accounts', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { name, type } = req.body as { name: string; type?: CashAccount['type'] };
      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Informe o nome da conta.' });
        return;
      }
      const now = new Date().toISOString();
      const account: CashAccount = {
        id: `acc-${Date.now()}`,
        name: name.trim(),
        type: type || 'outro',
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      if (!store.officeData.cashAccounts) store.officeData.cashAccounts = [];
      store.officeData.cashAccounts.push(account);
      saveStore(store);
      res.json({ ok: true, account, cashAccounts: store.officeData.cashAccounts });
    } catch (error) {
      console.error('Erro ao cadastrar conta:', error);
      res.status(500).json({ error: 'Erro ao cadastrar conta.' });
    }
  });

  app.put('/api/office/accounts/:id', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { id } = req.params;
      const updates = req.body as Partial<CashAccount>;
      const account = (store.officeData.cashAccounts || []).find((a) => a.id === id);
      if (!account) {
        res.status(404).json({ error: 'Conta não encontrada.' });
        return;
      }
      Object.assign(account, updates, { updatedAt: new Date().toISOString() });
      saveStore(store);
      res.json({ ok: true, account, cashAccounts: store.officeData.cashAccounts });
    } catch (error) {
      console.error('Erro ao atualizar conta:', error);
      res.status(500).json({ error: 'Erro ao atualizar conta.' });
    }
  });

  // Transferência entre contas: só move o saldo individual de cada uma, nunca entra
  // como receita/despesa no consolidado geral da fábrica.
  app.post('/api/office/transfer', (req, res) => {
    try {
      const store = loadStore();
      if (!store.officeData) store.officeData = createDefaultOfficeData();
      const { fromAccountId, toAccountId, amountCents, date, notes, createdBy } = req.body as {
        fromAccountId: string;
        toAccountId: string;
        amountCents: number;
        date?: string;
        notes?: string;
        createdBy?: string;
      };
      const accounts = store.officeData.cashAccounts || [];
      if (!accounts.some((a) => a.id === fromAccountId) || !accounts.some((a) => a.id === toAccountId)) {
        res.status(400).json({ error: 'Conta de origem ou destino inválida.' });
        return;
      }
      if (fromAccountId === toAccountId) {
        res.status(400).json({ error: 'A conta de origem e destino não podem ser a mesma.' });
        return;
      }
      if (!amountCents || amountCents <= 0) {
        res.status(400).json({ error: 'Informe um valor de transferência válido.' });
        return;
      }
      const now = new Date().toISOString();
      const transfer: CashTransfer = {
        id: `trf-${Date.now()}`,
        fromAccountId,
        toAccountId,
        amountCents,
        date: date || now.slice(0, 10),
        notes,
        createdAt: now,
        createdBy,
      };
      if (!store.officeData.cashTransfers) store.officeData.cashTransfers = [];
      store.officeData.cashTransfers.unshift(transfer);
      saveStore(store);
      res.json({ ok: true, transfer, cashTransfers: store.officeData.cashTransfers });
    } catch (error) {
      console.error('Erro ao registrar transferência:', error);
      res.status(500).json({ error: 'Erro ao registrar transferência.' });
    }
  });

  // Atualização de Projetos & Fabricação com o Agente Lucas
  app.post('/api/orders/manufacturing', (req, res) => {
    try {
      const store = loadStore();
      const { orderId, manufacturingData, actorLabel, stageLabel } = req.body as {
        orderId: string;
        manufacturingData: Partial<ManufacturingProjectData>;
        actorLabel?: string;
        stageLabel?: string;
      };

      const order = store.attendances.find((a) => a.id === orderId);
      if (!order) {
        res.status(404).json({ error: 'Pedido/atendimento não encontrado.' });
        return;
      }

      const now = new Date().toISOString();

      if (!order.manufacturingData) {
        order.manufacturingData = {
          modelCode: `MOD-${order.attendanceNumber}`,
          modelName: order.furnitureType || 'Estofado Sob Encomenda',
          category: 'sofa',
          version: 'v1.0-rascunho',
          isDraft: true,
          unitDimensions: {
            widthMm: 1600,
            depthMm: 880,
            heightMm: 920,
            seatHeightMm: 450,
            source: 'proposta_pendente',
          },
          components: [],
          materialRequirements: [],
          assemblyManual: {
            version: 'v1.0-rascunho',
            isDraft: true,
            modelCode: `MOD-${order.attendanceNumber}`,
            modelName: order.furnitureType || 'Estofado Sob Encomenda',
            status: 'rascunho_tecnico',
            lastUpdatedAt: now,
            referenceImages: [],
            steps: [],
            materialsAndTools: [],
            generalPreparationNotes: '',
            finalInspectionCriteria: '',
          },
          qualityCheckpoints: [],
          technicalNotes: '',
        };
      }

      if (manufacturingData) {
        Object.assign(order.manufacturingData, manufacturingData);
      }

      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: actorLabel || 'Lucas (Projetos & Fabricação)',
        stage: stageLabel || 'Mesa de Projetos',
        action: `Ficha técnica e projeto atualizados (${order.manufacturingData?.version || 'v1.0'})`,
        details: `${order.manufacturingData?.components?.length || 0} componentes | ${order.manufacturingData?.materialRequirements?.length || 0} requisitos de materiais`,
      });

      saveStore(store);

      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: stageLabel || 'Lucas Projetos',
        attendance: order,
      });

      res.json({ ok: true, order, manufacturingData: order.manufacturingData });
    } catch (error) {
      console.error('Erro ao atualizar projeto de fabricação:', error);
      res.status(500).json({ error: 'Erro ao atualizar projeto de fabricação.' });
    }
  });

  // Atualização Estratégica com Castro
  app.post('/api/orders/strategy', (req, res) => {
    try {
      const store = loadStore();
      const {
        officeDataUpdates,
        newRecommendation,
        updateRecommendationStatus,
        newWeeklyPlanItem,
      } = req.body as {
        officeDataUpdates?: Partial<SharedOfficeData>;
        newRecommendation?: BusinessStrategyRecommendation;
        updateRecommendationStatus?: { id: string; status: BusinessStrategyRecommendation['status'] };
        newWeeklyPlanItem?: WeeklyActionPlanItem;
      };

      if (!store.officeData) {
        store.officeData = {
          handoffs: [],
          generalTransactions: [],
          strategyRecommendations: [],
          weeklyStrategyPlans: [],
          weeklyActionPlans: [],
          recommendations: [],
          activeBottlenecks: [],
          workshopCapacityHoursPerWeek: 80,
          currentPlannedHoursWeek: 42,
          lastReconciledAt: new Date().toISOString(),
        };
      }
      if (!store.officeData.recommendations) {
        store.officeData.recommendations = [];
      }
      if (!store.officeData.weeklyActionPlans) {
        store.officeData.weeklyActionPlans = [];
      }

      if (officeDataUpdates && store.officeData) {
        Object.assign(store.officeData, officeDataUpdates);
      }

      if (newRecommendation && store.officeData.recommendations) {
        store.officeData.recommendations.unshift(newRecommendation);
      }

      if (updateRecommendationStatus && store.officeData.recommendations) {
        const target = store.officeData.recommendations.find(
          (r) => r.id === updateRecommendationStatus.id
        );
        if (target) {
          target.status = updateRecommendationStatus.status;
        }
      }

      if (newWeeklyPlanItem && store.officeData.weeklyActionPlans && store.officeData.weeklyActionPlans.length > 0) {
        store.officeData.weeklyActionPlans[0].actions.push(newWeeklyPlanItem);
      }

      if (store.officeData) {
        store.officeData.lastReconciledAt = new Date().toISOString();
      }
      saveStore(store);

      broadcastRealtimeEvent({
        type: 'strategy:updated',
        timestamp: new Date().toISOString(),
        sourceStationName: 'Castro Estratégia',
      });

      res.json({ ok: true, officeData: store.officeData });
    } catch (error) {
      console.error('Erro ao atualizar estratégia:', error);
      res.status(500).json({ error: 'Erro ao atualizar dados estratégicos.' });
    }
  });

  // Reserva de materiais e controle de estoque compartilhado
  app.post('/api/materials/reserve', (req, res) => {
    try {
      const store = loadStore();
      const { materialId, deltaReserved, deltaPhysical, reason } = req.body as {
        materialId: string;
        deltaReserved?: number;
        deltaPhysical?: number;
        reason?: string;
      };

      const material = store.materials.find(
        (m) => m.id === materialId || m.code === materialId
      );
      if (!material) {
        res.status(404).json({ error: 'Material não encontrado no catálogo compartilhado.' });
        return;
      }

      if (deltaReserved !== undefined) {
        material.reservedStock = Math.max(0, (material.reservedStock || 0) + deltaReserved);
      }
      if (deltaPhysical !== undefined) {
        material.physicalStock = Math.max(0, (material.physicalStock || 0) + deltaPhysical);
      }
      material.updatedAt = new Date().toISOString();

      saveStore(store);

      broadcastRealtimeEvent({
        type: 'materials:updated',
        timestamp: new Date().toISOString(),
        sourceStationName: 'Estoque Central Castros',
        materials: store.materials,
      });

      res.json({ ok: true, material, reason });
    } catch (error) {
      console.error('Erro ao atualizar estoque:', error);
      res.status(500).json({ error: 'Erro ao atualizar estoque.' });
    }
  });

  // Criar novo pedido (Reforma ou Fabricação Nova) com roteamento de mesa
  app.post('/api/orders/create-order', (req, res) => {
    try {
      const store = loadStore();
      if (!store.clients) store.clients = [];
      const {
        requestType,
        orderType: incomingOrderType,
        clientId: incomingClientId,
        clientName,
        clientPhone,
        clientEmail,
        furnitureType,
        piecesCount,
        approxMeasurements,
        desiredService,
        fabricAndComfortPreference,
        neighborhood,
        city,
        fullAddress,
        address,
        notes,
        assignedDesk,
        additionalProducts: incomingAdditionalProducts,
      } = req.body as {
        requestType?: AttendanceRequestType;
        orderType?: OrderType;
        clientId?: string;
        clientName: string;
        clientPhone?: string;
        clientEmail?: string;
        furnitureType?: string;
        piecesCount?: string;
        approxMeasurements?: string;
        desiredService?: string;
        fabricAndComfortPreference?: string;
        neighborhood?: string;
        city?: string;
        fullAddress?: string;
        address?: ClientAddress;
        notes?: string;
        assignedDesk?: DepartmentId;
        additionalProducts?: Array<Partial<OrderProduct>>;
      };

      // Produtos além do principal (ex.: sofá + 2 poltronas no mesmo pedido) — o produto
      // principal continua sendo furnitureType/piecesCount/approxMeasurements acima.
      // Só exige a descrição; quantidade/medidas ficam pendentes se não vierem, igual ao
      // resto do cadastro da Carla.
      const now0 = new Date().toISOString();
      const normalizedAdditionalProducts: OrderProduct[] = Array.isArray(incomingAdditionalProducts)
        ? incomingAdditionalProducts
            .filter((p) => p && typeof p.description === 'string' && p.description.trim())
            .map((p, idx) => ({
              id: p.id || `prod-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              description: p.description!.trim(),
              quantity: p.quantity || '1 unidade',
              measurements: p.measurements || undefined,
              notes: p.notes || undefined,
              createdAt: p.createdAt || now0,
            }))
        : [];

      // Carla deve poder salvar o atendimento mesmo com dados faltando, mostrando as
      // pendências depois — nunca rejeitar o cadastro por falta de campos secundários.
      // O único dado indispensável para existir um registro localizável é o nome do cliente.
      if (!clientName || !clientName.trim()) {
        res.status(400).json({ error: 'Informe ao menos o nome do cliente para registrar o atendimento.' });
        return;
      }

      // requestType é a classificação da Carla no atendimento; orderType só existe para
      // pedidos operacionais reais (reforma/fabricação) que seguem o fluxo de mesas.
      const effectiveRequestType: AttendanceRequestType = requestType || (incomingOrderType === 'Fabricação' ? 'fabricacao_nova' : 'reforma');

      // Para um pedido operacional (reforma/fabricação), a escolha do tipo é obrigatória —
      // o formulário tem que mandar o orderType explicitamente, nunca um valor adivinhado
      // aqui no servidor. Só não se aplica a solicitações que não são um pedido (compra de
      // produto, acompanhamento, reclamação), que não têm orderType mesmo.
      if (
        (effectiveRequestType === 'reforma' || effectiveRequestType === 'fabricacao_nova') &&
        incomingOrderType !== 'Reforma' &&
        incomingOrderType !== 'Fabricação'
      ) {
        res.status(400).json({
          error: 'Escolha o tipo do atendimento (Reforma de estofado ou Fabricação de móvel novo) antes de concluir.',
        });
        return;
      }
      const orderType: OrderType | undefined =
        incomingOrderType ||
        (effectiveRequestType === 'fabricacao_nova'
          ? 'Fabricação'
          : effectiveRequestType === 'reforma'
          ? 'Reforma'
          : undefined);

      // Cadastro de clientes: reaproveita o cliente indicado (por id, ou por telefone/nome
      // já cadastrado) em vez de duplicar a pessoa a cada atendimento novo.
      let linkedClient = incomingClientId ? store.clients.find((c) => c.id === incomingClientId) : undefined;
      if (!linkedClient) {
        linkedClient = findClientByPhoneOrName(store.clients, clientPhone, clientName);
      }
      const clientNowTs = new Date().toISOString();
      if (linkedClient) {
        // Cliente cadastrado antes de o campo de endereço existir (ou criado por outro
        // caminho que não o preencheu) não tem "address" — sem este guard, toda leitura
        // abaixo (linkedClient.address.neighborhood etc.) quebra com TypeError e o pedido
        // nunca chega a ser criado.
        if (!linkedClient.address) linkedClient.address = {};
        // Completa (nunca sobrescreve) o cadastro existente com dado novo informado agora.
        if (clientPhone && !linkedClient.phone) linkedClient.phone = clientPhone;
        if (clientEmail && !linkedClient.email) linkedClient.email = clientEmail;
        if (address) {
          linkedClient.address = {
            ...linkedClient.address,
            ...Object.fromEntries(Object.entries(address).filter(([, v]) => v)),
          };
        }
        if (neighborhood && !linkedClient.address.neighborhood) linkedClient.address.neighborhood = neighborhood;
        if (city && !linkedClient.address.city) linkedClient.address.city = city;
        if (fullAddress && !linkedClient.address.street) linkedClient.address.street = fullAddress;
        linkedClient.updatedAt = clientNowTs;
      } else {
        linkedClient = {
          id: `cli-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: clientName.trim(),
          phone: clientPhone || '',
          email: clientEmail || undefined,
          address: {
            ...(address || {}),
            neighborhood: address?.neighborhood || neighborhood || undefined,
            city: address?.city || city || undefined,
            street: address?.street || fullAddress || undefined,
          },
          createdAt: clientNowTs,
          updatedAt: clientNowTs,
        };
        store.clients.push(linkedClient);
      }
      // Endereço efetivo deste atendimento: o do cadastro do cliente (já mesclado acima),
      // com prioridade para o que foi digitado agora especificamente neste atendimento.
      const effectiveNeighborhood = neighborhood || linkedClient.address.neighborhood;
      const effectiveCity = city || linkedClient.address.city;
      const effectiveFullAddress =
        fullAddress ||
        [
          linkedClient.address.street,
          linkedClient.address.number,
          linkedClient.address.complement,
        ]
          .filter(Boolean)
          .join(', ') || undefined;

      const now = new Date().toISOString();
      const count = nextAttendanceSequence(store);
      const formattedSeq = String(count).padStart(4, '0');
      const orderNumber =
        orderType === 'Fabricação'
          ? `FAB-2026-${formattedSeq}`
          : `CI-2026-${formattedSeq}`;

      // Encaminhamento automático: Reforma vai direto para a avaliação técnica do Pedro,
      // Fabricação vai direto para projetos do Lucas — sem precisar abrir a mesa de destino
      // para repetir o cadastro. Para solicitações que não são um pedido operacional
      // (compra de produto, acompanhamento, reclamação), a Carla continua responsável
      // direta, já que não existe mesa técnica para rotear.
      const desk =
        assignedDesk ||
        (orderType === 'Fabricação' ? 'lucas_projetos' : orderType === 'Reforma' ? 'pedro_avaliacao' : 'carla_atendimento');
      const agentNames: Record<string, string> = {
        carla_atendimento: 'Carla (Atendimento ao Cliente)',
        pedro_avaliacao: 'Pedro (Avaliação Técnica)',
        lucas_projetos: 'Lucas (Projetos & Fabricação)',
        ana_compras: 'Ana (Compras & Suprimentos)',
        mila_financeiro: 'Mila (Administração Financeira)',
        castro_estrategia: 'Castro (Estratégia & Negócio)',
        julia_marketing: 'Júlia (Marketing & Divulgação)',
        tapeceiro_tecnico: 'Tapeceiro Técnico (Produção e Materiais)',
      };
      const orderId = `ord-${Date.now()}`;
      const resolvedFurnitureType = furnitureType || 'A confirmar';

      const newOrder: AttendanceRecord = {
        id: orderId,
        ownerId: 'default-owner',
        attendanceNumber: orderNumber,
        status: 'em_andamento',
        currentStep: 1,
        clientName,
        clientPhone: clientPhone || linkedClient.phone || '',
        clientEmail: clientEmail || linkedClient.email || '',
        clientId: linkedClient.id,
        requestType: effectiveRequestType,
        neighborhood: effectiveNeighborhood,
        city: effectiveCity,
        fullAddress: effectiveFullAddress,
        furnitureType: resolvedFurnitureType,
        piecesCount: piecesCount || '1 unidade',
        approxMeasurements: approxMeasurements || 'A validar na oficina',
        usageTime: orderType === 'Fabricação' ? 'Novo (fabricação sob medida)' : 'A confirmar',
        reportedDefects: orderType === 'Fabricação' ? 'N/A - Produto novo' : effectiveRequestType === 'compra_produto' ? 'N/A - Compra de produto' : 'Desgaste / reforma',
        desiredService:
          desiredService ||
          (orderType === 'Fabricação'
            ? 'Fabricação completa sob encomenda'
            : effectiveRequestType === 'compra_produto'
            ? 'Compra de produto já pronto'
            : effectiveRequestType === 'acompanhamento'
            ? 'Acompanhamento de pedido em andamento'
            : effectiveRequestType === 'reclamacao'
            ? 'Registro de reclamação'
            : 'Reforma e estofamento'),
        previousReforms: '',
        fabricAndComfortPreference: fabricAndComfortPreference || 'A definir',
        notes: notes || '',
        createdAt: now,
        updatedAt: now,
        photos: [],
        leftRightReference: '',
        defectFindings: [],
        analysisLimitations: [],
        requestedAdditionalPhotos: [],
        aiPreliminarySummary: '',
        reviewCompleted: false,
        reviewerName: 'Responsável',
        reviewerGeneralNotes: '',
        internalInspectionCompleted: false,
        reuseItems: [],
        foamInspection: {
          inspectedByWorkshop: false,
          permanentDeformation: 'Não avaliado',
          compressionReturn: 'Não avaliado',
          crumbling: 'Não avaliado',
          odor: 'Não avaliado',
          moisture: 'Não avaliado',
          workshopNotes: 'Avaliação inicial pendente',
        },
        materialConsumptionAndReworkAnalysis: '',
        proposals: [],
        selectedProposalTier: 'ESSENCIAL',
        budget: {
          items: [],
          cuttingPlanConfirmed: false,
          sellingPriceCents: null,
          paymentConditions: '50% entrada e 50% na entrega',
          estimatedDeadline: '15 dias úteis',
          confirmedByResponsible: false,
          responsibleName: 'Oficina Castros',
          subtotalCents: 0,
          discountsCents: 0,
          laborCents: 0,
          overheadCents: 0,
          paymentTerms: '50% entrada e 50% na entrega',
        },
        opinion: {
          isPreliminary: true,
          structureStateSummary: '',
          damageExtentSummary: '',
          possibleRecoverySummary: '',
          reusableMaterialsSummary: '',
          complexityLevel: 'A confirmar na oficina',
          expectedResultSummary: '',
          conclusion: 'Dados insuficientes para concluir',
          reasons: 'Inspeção e briefing inicial',
          pendingFactors: 'Inspeção e detalhamento de projeto',
          whatCouldChangeConclusion: 'Validação de dimensões e materiais',
          clientPlainLanguageSummary: 'Novo pedido registrado no sistema.',
          recommendedNextStep: `Análise técnica na mesa ${desk}`,
        },
        hiddenDamages: [],
        auditHistory: [
          {
            id: `aud-${Date.now()}`,
            timestamp: now,
            actor: 'Recepção / Escritório',
            stage: 'Abertura de Pedido',
            action: `Atendimento ${orderNumber} (${effectiveRequestType}) criado`,
            details: `Cliente: ${clientName} | Móvel/produto: ${resolvedFurnitureType} | Mesa inicial: ${desk}`,
          },
        ],
        staleness: {
          defectsAnalysisNeedsReview: true,
          responsibleReviewNeedsUpdate: true,
          reuseNeedsReview: true,
          proposalNeedsReview: true,
          opinionNeedsReview: true,
        },
        orderType,
        currentDesk: desk,
        deskStatus: 'novo',
        assignedAgentName: agentNames[desk] || desk,
        handoffHistory:
          desk !== 'carla_atendimento'
            ? [
                {
                  id: `hnd-${Date.now()}`,
                  orderId,
                  orderNumber: orderNumber,
                  fromDesk: 'carla_atendimento',
                  fromAgentName: 'Carla',
                  toDesk: desk,
                  toAgentName: agentNames[desk] || desk,
                  timestamp: now,
                  reason: 'Abertura e direcionamento do novo pedido',
                  summaryOfCompletedWork: 'Dados cadastrais coletados',
                  completedSummary: 'Dados cadastrais coletados',
                  pendingItems: ['Ficha técnica', 'Levantamento de materiais', 'Cotação'],
                  expectedNextAction: 'Abertura dos trabalhos na mesa correspondente',
                  nextActionExpected: 'Abertura dos trabalhos na mesa correspondente',
                  documentVersion: 'v1.0',
                  status: 'pendente_aceite',
                },
              ]
            : [],
        financialData: {
          pricingMethod: 'margem_sobre_venda',
          targetMarginPercent: 30,
          markupMultiplier: 1.45,
          totalCalculatedCostCents: 0,
          suggestedSellingPriceCents: 0,
          approvedSellingPriceCents: null,
          paymentConditions: '50% entrada e 50% na entrega',
          transactions: [],
        },
        additionalProducts: normalizedAdditionalProducts.length ? normalizedAdditionalProducts : undefined,
      };

      initializeVisitSchedulingIfNeeded(newOrder);
      store.attendances.unshift(newOrder);

      // Cliente quer comprar produto pronto: não existe mesa técnica pra encaminhar
      // (ver comentário acima, "desk ="), então vira um lead acionável pro Juliano em
      // vez de ficar só anotado na mesa da Carla sem ninguém perceber.
      if (effectiveRequestType === 'compra_produto') {
        createProductSaleLead(store, {
          clientName,
          clientPhone: clientPhone || linkedClient.phone || undefined,
          interestDescription: desiredService || resolvedFurnitureType,
          sourceAttendanceId: newOrder.id,
          sourceAttendanceNumber: orderNumber,
        });
      }

      saveStore(store);

      broadcastRealtimeEvent({
        type: 'attendance:created',
        timestamp: now,
        sourceStationName: 'Abertura de Pedido',
        attendance: newOrder,
      });

      res.json({ ok: true, order: newOrder, client: linkedClient });
    } catch (error) {
      console.error('Erro ao criar pedido:', error);
      res.status(500).json({ error: 'Erro ao criar pedido.' });
    }
  });

  // Lista de produtos (principal + adicionais) de um pedido, usada pelas rotas de
  // avaliação técnica / orçamento itemizado abaixo para validar productId e montar as
  // listas que o front mostra (Pedro/Lucas/Mila).
  function listOrderProducts(order: AttendanceRecord): Array<{ id: string; label: string }> {
    const list: Array<{ id: string; label: string }> = [
      { id: 'primary', label: `${order.furnitureType} (${order.piecesCount})` },
    ];
    for (const p of order.additionalProducts || []) {
      list.push({ id: p.id, label: `${p.description} (${p.quantity})` });
    }
    return list;
  }

  // Pedro/Lucas — avaliação técnica enxuta por produto: serviços, materiais, mão de
  // obra e prazo. Não exige preencher todos os produtos de uma vez — grava um de cada
  // vez por productId, sem apagar avaliações já feitas de outros produtos do mesmo pedido.
  app.post('/api/orders/:id/technical-evaluation', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const { productId, servicesNeeded, materials, laborHours, laborCostCents, estimatedDeadlineDays, notes, evaluatedBy } =
        req.body as {
          productId: string;
          servicesNeeded?: string;
          materials?: ProductMaterialNeed[];
          laborHours?: number | null;
          laborCostCents?: number | null;
          estimatedDeadlineDays?: number | null;
          notes?: string;
          evaluatedBy?: string;
        };

      const validIds = listOrderProducts(order).map((p) => p.id);
      if (!productId || !validIds.includes(productId)) {
        res.status(400).json({ error: 'Produto do pedido não encontrado (productId inválido).' });
        return;
      }

      const now = new Date().toISOString();
      const evaluation: ProductTechnicalEvaluation = {
        productId,
        servicesNeeded: servicesNeeded || '',
        // Nunca inventa custo: todo material sem unitCostCents vindo do front fica null
        // (pendente), nunca preenchido aqui com um palpite.
        materials: Array.isArray(materials)
          ? materials.map((m) => ({
              catalogItemId: m.catalogItemId,
              name: m.name,
              quantity: m.quantity ?? null,
              unit: m.unit || 'un',
              unitCostCents: m.unitCostCents ?? null,
            }))
          : [],
        laborHours: laborHours ?? null,
        laborCostCents: laborCostCents ?? null,
        estimatedDeadlineDays: estimatedDeadlineDays ?? null,
        notes: notes || undefined,
        evaluatedBy: evaluatedBy || undefined,
        evaluatedAt: now,
      };

      if (!order.productEvaluations) order.productEvaluations = {};
      order.productEvaluations[productId] = evaluation;
      order.updatedAt = now;

      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: evaluatedBy || 'Avaliação Técnica',
        stage: 'Avaliação Técnica por Produto',
        action: `Avaliação técnica salva para o produto ${productId}`,
        details: servicesNeeded || 'Sem descrição de serviços informada.',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Avaliação Técnica',
        attendance: order,
      });

      res.json({ ok: true, order, evaluation });
    } catch (error) {
      console.error('Erro ao salvar avaliação técnica por produto:', error);
      res.status(500).json({ error: 'Erro ao salvar avaliação técnica por produto.' });
    }
  });

  // Pedro/Lucas — encaminhar o pedido para a Mila depois da avaliação técnica, mantendo
  // o mesmo pedido e todos os anexos (não cria nada novo, só reatribui a mesa — mesmo
  // mecanismo genérico já usado em /api/orders/transfer).
  app.post('/api/orders/:id/forward-to-mila', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const { fromDesk } = req.body as { fromDesk: DepartmentId };
      const { handoff, alreadyTransferred } = createOrderHandoff(store, order, {
        fromDesk: fromDesk || order.currentDesk || 'pedro_avaliacao',
        toDesk: 'mila_financeiro',
        reason: 'Avaliação técnica concluída — encaminhado para orçamento.',
        completedSummary: 'Avaliação técnica por produto registrada (serviços, materiais, mão de obra, prazo).',
        nextActionExpected: 'Montar orçamento itemizado e homologar.',
      });
      if (!alreadyTransferred) {
        saveStore(store);
        broadcastRealtimeEvent({
          type: 'attendance:updated',
          timestamp: new Date().toISOString(),
          sourceStationName: 'Mesa mila_financeiro',
          attendance: order,
        });
      }
      res.json({ ok: true, order, handoff, alreadyTransferred });
    } catch (error) {
      console.error('Erro ao encaminhar pedido para a Mila:', error);
      res.status(500).json({ error: 'Erro ao encaminhar pedido para a Mila.' });
    }
  });

  // Mila — monta/atualiza o orçamento itemizado (por produto + total), a partir das
  // avaliações técnicas (productEvaluations) e do catálogo de materiais. Nunca inventa
  // custo: todo material sem preço no catálogo entra com unitCostCents: null e o produto
  // fica com costsPending: true. Ao homologar (confirmedByResponsible: true), encaminha
  // automaticamente o pedido para a Carla com status 'aguardando_negociacao_cliente'.
  app.post('/api/orders/:id/itemized-budget', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const {
        discountCents,
        appliedMarginPercent,
        appliedFeeCents,
        confirmedByResponsible,
        responsibleName,
        fromDesk,
      } = req.body as {
        discountCents?: number;
        appliedMarginPercent?: number;
        appliedFeeCents?: number;
        confirmedByResponsible?: boolean;
        responsibleName?: string;
        fromDesk?: DepartmentId;
      };

      const products = listOrderProducts(order);
      const evaluations = order.productEvaluations || {};
      const policy = store.settings?.negotiationPolicy;
      const marginPercent = appliedMarginPercent ?? policy?.defaultMarginPercent ?? 0;

      const byProduct: ItemizedBudgetEntry[] = products.map((p) => {
        const evaluation = evaluations[p.id];
        const materials = evaluation?.materials || [];
        const items: BudgetLineItem[] = materials.map((m, idx) => {
          const catalogMatch =
            (m.catalogItemId ? store.materials.find((cm) => cm.id === m.catalogItemId) : null) ||
            store.materials.find(
              (cm) =>
                cm.name.toLowerCase() === m.name.toLowerCase() ||
                (cm.code && m.name.toLowerCase().includes(cm.code.toLowerCase()))
            );
          const unitCostCents = m.unitCostCents ?? catalogMatch?.unitCostCents ?? null;
          return {
            id: `ibi-${p.id}-${idx}`,
            catalogItemId: catalogMatch?.id || m.catalogItemId,
            category: 'Material' as BudgetLineCategory,
            name: m.name,
            unit: m.unit || 'un',
            quantity: m.quantity ?? null,
            quantityStatus: m.quantity == null ? 'A levantar (requer medidas e plano de corte)' : 'Definida',
            unitCostCents,
          };
        });
        if (evaluation?.laborCostCents != null) {
          items.push({
            id: `ibi-${p.id}-labor`,
            category: 'Mão de obra' as BudgetLineCategory,
            name: 'Mão de obra',
            unit: 'serviço',
            quantity: 1,
            quantityStatus: 'Definida',
            unitCostCents: evaluation.laborCostCents,
          });
        }
        // Produto sem avaliação técnica nenhuma ainda não pode ser homologado — um preço de
        // R$0,00 silencioso seria inventar que o produto não custa nada, não "pendente".
        const costsPending =
          !evaluation || items.some((it) => it.unitCostCents == null || it.quantity == null);
        const materialsCostCents = items.reduce(
          (sum, it) => sum + (it.unitCostCents || 0) * (it.quantity || 0),
          0
        );
        const sellingPriceCents = costsPending
          ? null
          : Math.round(materialsCostCents * (1 + marginPercent / 100));
        return { productId: p.id, items, sellingPriceCents, costsPending };
      });

      const anyPending = byProduct.some((b) => b.costsPending);
      const subtotalCents = byProduct.reduce((sum, b) => sum + (b.sellingPriceCents || 0), 0);
      const feeCents = appliedFeeCents ?? (policy?.feePercent ? Math.round(subtotalCents * (policy.feePercent / 100)) : 0);
      const discount = discountCents || 0;
      const totalSellingPriceCents = anyPending ? null : Math.max(0, subtotalCents + feeCents - discount);

      const now = new Date().toISOString();
      const itemizedBudget: ItemizedBudget = {
        byProduct,
        appliedMarginPercent: marginPercent,
        appliedFeeCents: feeCents,
        discountCents: discount,
        totalSellingPriceCents,
        confirmedByResponsible: Boolean(confirmedByResponsible) && !anyPending,
        responsibleName: confirmedByResponsible ? responsibleName : order.itemizedBudget?.responsibleName,
        confirmedAt: confirmedByResponsible && !anyPending ? now : order.itemizedBudget?.confirmedAt,
      };

      if (confirmedByResponsible && anyPending) {
        res.status(400).json({
          error: 'Existem custos pendentes (não cadastrados no catálogo) — resolva antes de homologar o orçamento.',
        });
        return;
      }

      order.itemizedBudget = itemizedBudget;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: responsibleName || 'Mila (Administração Financeira)',
        stage: 'Orçamento Itemizado',
        action: itemizedBudget.confirmedByResponsible
          ? 'Orçamento itemizado homologado'
          : 'Orçamento itemizado atualizado (rascunho)',
        details: `Total: ${totalSellingPriceCents != null ? (totalSellingPriceCents / 100).toFixed(2) : 'pendente'}`,
      });

      let handoff = null;
      let autoClosedProductionOrder: ProductionOrder | null = null;
      if (itemizedBudget.confirmedByResponsible) {
        if (order.isInternalProduction) {
          // Pedido de reposição interna de estoque (ponte Henrique → Lucas) não tem cliente
          // real — "negociar com o cliente" na Carla não se aplica, e nem a mesa do Juliano
          // nem a do Henrique mostram pedidos individuais roteados (só catálogo/estoque),
          // então não existe handoff de mesa aqui. Em vez disso, fecha sozinha a ordem de
          // produção original (mesmo efeito do botão "Concluir" do Henrique: dá entrada no
          // estoque que o Juliano vende), já que o custo homologado é a última confirmação
          // de que a peça está pronta.
          const henriqueData = getHenriqueData(store);
          const productionOrder = order.linkedProductionOrderId
            ? henriqueData.productionOrders.find((po) => po.id === order.linkedProductionOrderId)
            : undefined;
          if (productionOrder) {
            const result = completeProductionOrder(store, productionOrder, {
              actualQuantityProduced: productionOrder.quantityToProduce,
              completedBy: 'Mila (Administração Financeira) — fechamento automático',
              notes: `Fechado automaticamente ao homologar o custo interno (${order.attendanceNumber}).`,
            });
            if (result.ok) {
              autoClosedProductionOrder = productionOrder;
            }
          }
          order.deskStatus = 'concluido';
          order.auditHistory.unshift({
            id: `log-${Date.now()}`,
            timestamp: now,
            actor: responsibleName || 'Mila (Administração Financeira)',
            stage: 'Orçamento Itemizado',
            action: autoClosedProductionOrder
              ? 'Custo interno homologado — ordem de produção fechada automaticamente e estoque atualizado.'
              : 'Custo interno homologado — produção interna sem ordem de produção vinculada encontrada para fechar sozinha.',
            details: autoClosedProductionOrder
              ? `${autoClosedProductionOrder.orderNumber}: ${autoClosedProductionOrder.quantityToProduce} unidade(s) dada(s) entrada no estoque.`
              : 'Verifique manualmente a ordem de produção na mesa do Henrique.',
          });
        } else {
          const result = createOrderHandoff(store, order, {
            fromDesk: fromDesk || order.currentDesk || 'mila_financeiro',
            toDesk: 'carla_atendimento',
            reason: 'Orçamento itemizado homologado — pronto para negociação com o cliente.',
            completedSummary: 'Orçamento por produto e total calculados e homologados pela Mila.',
            nextActionExpected: 'Negociar condições com o cliente (entrada, parcelas, aceite).',
            deskStatusOverride: 'aguardando_negociacao_cliente',
          });
          handoff = result.handoff;
        }
      }

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Mila (Administração Financeira)',
        attendance: order,
      });
      if (autoClosedProductionOrder) {
        broadcastRealtimeEvent({
          type: 'juliano:updated',
          timestamp: now,
          sourceStationName: 'Mila (Administração Financeira)',
          julianoData: getJulianoData(store),
        });
      }

      res.json({ ok: true, order, itemizedBudget, handoff, autoClosedProductionOrder });
    } catch (error) {
      console.error('Erro ao montar orçamento itemizado:', error);
      res.status(500).json({ error: 'Erro ao montar orçamento itemizado.' });
    }
  });

  // Carla — salva os termos de negociação (valor final, desconto, entrada, forma de
  // pagamento, parcelas/integral/saldo na entrega, data de entrega). Exige orçamento já
  // homologado pela Mila, mesmo princípio de dupla trava do /api/orders/:id/budget-decision.
  app.post('/api/orders/:id/negotiation', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      if (!order.itemizedBudget?.confirmedByResponsible) {
        res.status(400).json({ error: 'O orçamento itemizado ainda não foi homologado pela Mila.' });
        return;
      }
      const {
        finalPriceCents,
        discountCents,
        downPayment,
        balanceMode,
        installments,
        deliveryDate,
        deliveryDateValidatedBy,
      } = req.body as {
        finalPriceCents: number;
        discountCents?: number;
        downPayment?: OrderNegotiation['downPayment'];
        balanceMode: OrderNegotiation['balanceMode'];
        installments?: OrderInstallment[];
        deliveryDate?: string;
        deliveryDateValidatedBy?: string;
      };

      if (typeof finalPriceCents !== 'number' || finalPriceCents <= 0) {
        res.status(400).json({ error: 'Informe o valor final da negociação.' });
        return;
      }
      if (!balanceMode) {
        res.status(400).json({ error: 'Escolha a forma do saldo: parcelado, integral ou na entrega.' });
        return;
      }

      // Fora da política aprovada pelo proprietário (desconto acima do máximo configurado)
      // trava em requiresOwnerApproval até alguém aprovar explicitamente a exceção.
      const policy = store.settings?.negotiationPolicy;
      const appliedDiscount = discountCents || 0;
      const homologatedTotal = order.itemizedBudget.totalSellingPriceCents || 0;
      const discountPercent = homologatedTotal > 0 ? (appliedDiscount / homologatedTotal) * 100 : 0;
      const requiresOwnerApproval = Boolean(
        policy?.maxDiscountPercent != null && discountPercent > policy.maxDiscountPercent
      );

      const now = new Date().toISOString();
      const negotiation: OrderNegotiation = {
        finalPriceCents,
        discountCents: appliedDiscount,
        downPayment,
        balanceMode,
        installments: Array.isArray(installments) ? installments : [],
        deliveryDate,
        deliveryDateValidatedBy,
        requiresOwnerApproval,
        ownerApproval: requiresOwnerApproval ? undefined : order.negotiation?.ownerApproval,
        clientDecision: undefined, // qualquer alteração nos termos invalida uma decisão anterior
        clientDecisionAt: undefined,
        clientDecisionBy: undefined,
        clientDecisionPriceCentsSnapshot: undefined,
        transactions: order.negotiation?.transactions || [],
        updatedAt: now,
      };

      order.negotiation = negotiation;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'Carla (Atendimento ao Cliente)',
        stage: 'Negociação',
        action: requiresOwnerApproval
          ? 'Termos de negociação salvos — fora da política, aguardando aprovação do proprietário'
          : 'Termos de negociação salvos',
        details: `Valor final: ${(finalPriceCents / 100).toFixed(2)}. Desconto: ${(appliedDiscount / 100).toFixed(2)}.`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Carla (Atendimento ao Cliente)',
        attendance: order,
      });

      res.json({ ok: true, order, negotiation });
    } catch (error) {
      console.error('Erro ao salvar termos de negociação:', error);
      res.status(500).json({ error: 'Erro ao salvar termos de negociação.' });
    }
  });

  // Registra a escolha REAL de tecido/revestimento — só existe quando alguém
  // confirma explicitamente aqui (nome, cor, foto real da amostra), nunca
  // inferido de um item de Material do orçamento (esse continua só sugestão,
  // ver resolveFabricChoice). Sobrescreve qualquer escolha anterior.
  app.post('/api/orders/:id/fabric-selection', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const { name, color, catalogItemId, photoDataUrl, confirmedBy } = req.body as {
        name: string;
        color?: string;
        catalogItemId?: string;
        photoDataUrl?: string;
        confirmedBy: string;
      };
      if (!name || !name.trim()) {
        res.status(400).json({ error: 'Informe o nome do tecido escolhido.' });
        return;
      }
      if (!confirmedBy || !confirmedBy.trim()) {
        res.status(400).json({ error: 'Informe quem está confirmando a escolha do tecido.' });
        return;
      }

      let photoUrl: string | undefined;
      if (photoDataUrl) {
        const match = photoDataUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) {
          res.status(400).json({ error: 'Formato de imagem inválido.' });
          return;
        }
        const detectedMime = match[1] || 'image/jpeg';
        const base64Data = match[2];
        const ext = detectedMime.includes('png') ? '.png' : detectedMime.includes('webp') ? '.webp' : '.jpg';
        const safeFileName = `fabric_${order.id}_${Date.now()}${ext}`;
        savePhotoFile(safeFileName, Buffer.from(base64Data, 'base64'), detectedMime);
        photoUrl = `/api/photos/${safeFileName}`;
      }

      const now = new Date().toISOString();
      order.fabricSelection = {
        name: name.trim(),
        color: color?.trim() || undefined,
        catalogItemId: catalogItemId || undefined,
        photoUrl: photoUrl || order.fabricSelection?.photoUrl,
        confirmedBy: confirmedBy.trim(),
        confirmedAt: now,
      };
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: confirmedBy.trim(),
        stage: 'Negociação',
        action: 'Tecido confirmado',
        details: `Tecido: ${name.trim()}${color ? ` — ${color.trim()}` : ''}.`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: confirmedBy.trim(),
        attendance: order,
      });
      res.json({ ok: true, order });
    } catch (error) {
      console.error('Erro ao registrar tecido escolhido:', error);
      res.status(500).json({ error: 'Erro ao registrar tecido escolhido.' });
    }
  });

  // Desfaz uma confirmação de tecido feita por engano — volta pro estado
  // "a definir", nunca apaga silenciosamente sem deixar rastro no histórico.
  app.delete('/api/orders/:id/fabric-selection', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order?.fabricSelection) {
        res.status(404).json({ error: 'Nenhuma escolha de tecido registrada para este pedido.' });
        return;
      }
      const previous = order.fabricSelection;
      order.fabricSelection = undefined;
      const now = new Date().toISOString();
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'Sistema',
        stage: 'Negociação',
        action: 'Confirmação de tecido removida',
        details: `Tecido que estava confirmado: ${previous.name}${previous.color ? ` — ${previous.color}` : ''}.`,
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Sistema',
        attendance: order,
      });
      res.json({ ok: true, order });
    } catch (error) {
      console.error('Erro ao remover escolha de tecido:', error);
      res.status(500).json({ error: 'Erro ao remover escolha de tecido.' });
    }
  });

  // Proprietário — aprova (ou rejeita) uma exceção de política (ex.: desconto acima do
  // máximo configurado). Só depois disso o aceite/recusa do cliente pode ser registrado.
  app.post('/api/orders/:id/negotiation/approve-exception', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order?.negotiation) {
        res.status(404).json({ error: 'Negociação não encontrada para este pedido.' });
        return;
      }
      const { approved, approvedBy, notes } = req.body as { approved: boolean; approvedBy: string; notes?: string };
      if (!approvedBy || !approvedBy.trim()) {
        res.status(400).json({ error: 'Informe quem está aprovando/rejeitando a exceção.' });
        return;
      }
      const now = new Date().toISOString();
      order.negotiation.ownerApproval = { approved: Boolean(approved), approvedBy, approvedAt: now, notes };
      if (approved) {
        order.negotiation.requiresOwnerApproval = false;
      }
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: approvedBy,
        stage: 'Negociação — Exceção de Política',
        action: approved ? 'Exceção de desconto/preço aprovada pelo proprietário' : 'Exceção rejeitada pelo proprietário',
        details: notes || '',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Proprietário',
        attendance: order,
      });

      res.json({ ok: true, order, negotiation: order.negotiation });
    } catch (error) {
      console.error('Erro ao aprovar exceção de negociação:', error);
      res.status(500).json({ error: 'Erro ao aprovar exceção de negociação.' });
    }
  });

  // Baixa automática de estoque quando o cliente aceita o orçamento/negociação — dispara a
  // partir de /negotiation/decision e /budget-decision (os dois fluxos de decisão do cliente),
  // sempre que decision === 'aceito'. Idempotente via order.stockDeductedAt (nunca deduz duas
  // vezes o mesmo pedido). Nunca finge deduzir item sem vínculo real com o catálogo.
  function applyStockDeductionOnApproval(store: PersistentStore, order: AttendanceRecord, actor: string): void {
    if (order.stockDeductedAt) return;

    type ConsumableItem = { materialCatalogItemId?: string; quantity: number; label: string };
    let consumables: ConsumableItem[] = [];

    if (order.orderType === 'Fabricação') {
      consumables = (order.manufacturingData?.materialRequirements || []).map((m) => ({
        materialCatalogItemId: m.materialId,
        quantity: m.totalOrderRequirement || m.quantityPerUnit || m.totalRequired || m.requiredPerProduct || 0,
        label: m.materialName || m.name || 'Material',
      }));
    } else {
      const latestList = (order.materialsLists || [])[order.materialsLists?.length ? order.materialsLists.length - 1 : -1];
      consumables = (latestList?.items || [])
        .filter((it) => it.componentStatus !== 'Reaproveitado')
        .map((it) => ({
          materialCatalogItemId: it.materialCatalogItemId,
          quantity: it.purchaseQuantity || 0,
          label: it.materialName,
        }));
    }

    let deductedCount = 0;
    let skippedCount = 0;
    const skippedLabels: string[] = [];

    for (const item of consumables) {
      if (item.quantity <= 0) continue;
      const catalogItem = item.materialCatalogItemId
        ? store.materials.find((m) => m.id === item.materialCatalogItemId)
        : undefined;
      if (!catalogItem) {
        skippedCount++;
        skippedLabels.push(item.label);
        continue;
      }
      catalogItem.physicalStock = Math.max(0, (catalogItem.physicalStock || 0) - item.quantity);
      catalogItem.updatedAt = new Date().toISOString();
      deductedCount++;
    }

    const now = new Date().toISOString();
    order.stockDeductedAt = now;
    order.auditHistory.unshift({
      id: `aud-${Date.now()}`,
      timestamp: now,
      actor,
      stage: 'Baixa de Estoque',
      action: 'Baixa de estoque aplicada após aceite do cliente',
      details:
        skippedCount > 0
          ? `${deductedCount} item(ns) deduzido(s) do catálogo; ${skippedCount} item(ns) sem vínculo de catálogo não deduzido(s) (${skippedLabels.join(', ')}) — ajuste manual necessário.`
          : `${deductedCount} item(ns) deduzido(s) do catálogo.`,
    });
  }

  // Carla — registra o aceite ou recusa do cliente, com o mesmo padrão de snapshot de
  // preço (para detectar obsolescência) já usado em BudgetData.clientDecisionPriceCentsSnapshot.
  app.post('/api/orders/:id/negotiation/decision', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order?.negotiation) {
        res.status(404).json({ error: 'Negociação não encontrada para este pedido.' });
        return;
      }
      const { decision, decidedBy } = req.body as { decision: 'aceito' | 'recusado'; decidedBy?: string };
      if (decision !== 'aceito' && decision !== 'recusado') {
        res.status(400).json({ error: 'Decisão inválida.' });
        return;
      }
      if (order.negotiation.requiresOwnerApproval && !order.negotiation.ownerApproval?.approved) {
        res.status(400).json({
          error: 'Os termos estão fora da política aprovada e ainda dependem de aprovação do proprietário.',
        });
        return;
      }
      const now = new Date().toISOString();
      order.negotiation.clientDecision = decision;
      order.negotiation.clientDecisionAt = now;
      order.negotiation.clientDecisionBy = decidedBy;
      order.negotiation.clientDecisionPriceCentsSnapshot = order.negotiation.finalPriceCents;
      order.negotiation.updatedAt = now;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: decidedBy || 'Carla (Atendimento ao Cliente)',
        stage: 'Negociação — Decisão do Cliente',
        action: decision === 'aceito' ? 'Cliente aceitou a proposta' : 'Cliente recusou a proposta',
        details: `Valor na decisão: ${(order.negotiation.finalPriceCents / 100).toFixed(2)}.`,
      });

      if (decision === 'aceito') {
        applyStockDeductionOnApproval(store, order, decidedBy || 'Carla (Atendimento ao Cliente)');
      }

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Carla (Atendimento ao Cliente)',
        attendance: order,
      });

      res.json({ ok: true, order, negotiation: order.negotiation });
    } catch (error) {
      console.error('Erro ao registrar decisão do cliente:', error);
      res.status(500).json({ error: 'Erro ao registrar decisão do cliente.' });
    }
  });

  // Mila — registra um pagamento (entrada ou parcela) com valor/data/forma/responsável/
  // comprovante. Cria negotiation sob demanda (mesmo padrão de lazy-create já usado em
  // /api/orders/financial para financialData) para permitir registrar um adiantamento
  // mesmo antes de existir negociação formal.
  app.post('/api/orders/:id/payments', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const {
        amountCents,
        paidDate,
        paymentMethod,
        registeredBy,
        receiptImageUrl,
        receiptMimeType,
        installmentIndex,
        targetsDownPayment,
        status,
      } = req.body as {
        amountCents: number;
        paidDate: string;
        paymentMethod: PaymentMethod;
        registeredBy: string;
        receiptImageUrl?: string;
        receiptMimeType?: string;
        installmentIndex?: number;
        targetsDownPayment?: boolean;
        status?: OrderPaymentStatus;
      };

      if (!amountCents || amountCents <= 0) {
        res.status(400).json({ error: 'Informe um valor de pagamento maior que zero.' });
        return;
      }
      if (!registeredBy || !registeredBy.trim()) {
        res.status(400).json({ error: 'Informe quem está registrando o pagamento.' });
        return;
      }

      const now = new Date().toISOString();
      if (!order.negotiation) {
        order.negotiation = {
          finalPriceCents: 0,
          discountCents: 0,
          balanceMode: 'integral',
          installments: [],
          requiresOwnerApproval: false,
          transactions: [],
          updatedAt: now,
        };
      }

      const resolvedStatus: OrderPaymentStatus = status || 'informada_aguardando_confirmacao';
      const paymentEntry: FinancialPaymentEntry = {
        id: `pay-${Date.now()}`,
        amountCents,
        paidDate: paidDate || now,
        paymentMethod,
        notes: registeredBy,
      };

      const transaction: FinancialTransaction = {
        id: `fin-${Date.now()}`,
        orderId: order.id,
        orderNumber: order.attendanceNumber,
        clientName: order.clientName,
        type: 'receita_cliente',
        description: targetsDownPayment
          ? 'Entrada'
          : installmentIndex != null
          ? `Parcela ${installmentIndex}`
          : 'Pagamento',
        amountCents,
        dueDate: paidDate || now,
        paidDate: paidDate || now,
        createdAt: now,
        status: resolvedStatus === 'confirmada' ? 'realizado' : 'previsto',
        installmentIndex,
        paymentMethod,
        receiptImageUrl,
        receiptMimeType,
        history: [{ action: 'Pagamento registrado', timestamp: now, notes: registeredBy }],
        amountPaidCents: amountCents,
        payments: [paymentEntry],
      };

      order.negotiation.transactions.push(transaction);

      // Atualiza o status da entrada ou da parcela correspondente, nos mesmos 4 estados
      // pedidos: combinada / informada aguardando confirmação / confirmada / saldo a receber.
      // Permite registrar um adiantamento mesmo sem entrada formalmente combinada ainda
      // (ex.: pagamento integral, ou sinal dado antes da negociação) — cria a entrada
      // sob demanda em vez de descartar o registro silenciosamente.
      if (targetsDownPayment) {
        if (!order.negotiation.downPayment) {
          order.negotiation.downPayment = { amountCents, method: paymentMethod, status: resolvedStatus };
        } else {
          order.negotiation.downPayment.status = resolvedStatus;
        }
      } else if (installmentIndex != null) {
        const inst = order.negotiation.installments.find((i) => i.index === installmentIndex);
        if (inst) inst.status = resolvedStatus;
      }

      order.negotiation.updatedAt = now;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: registeredBy,
        stage: 'Pagamento',
        action: `Pagamento registrado: ${(amountCents / 100).toFixed(2)} via ${paymentMethod}`,
        details: resolvedStatus,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Mila (Administração Financeira)',
        attendance: order,
      });

      res.json({ ok: true, order, negotiation: order.negotiation, transaction });
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
      res.status(500).json({ error: 'Erro ao registrar pagamento.' });
    }
  });

  // Confirma a entrega de um pedido (reforma ou fabricação nova) — o cliente assina
  // a ficha impressa (ver generateAttendanceDeliverySlipPdf), isso só registra no
  // sistema que aconteceu, pra conferência futura. Nunca guarda a assinatura em si.
  // Mesmo padrão já usado em PUT /api/juliano/sales/:id/delivery (venda do Juliano).
  app.put('/api/orders/:id/delivery', (req, res) => {
    try {
      const store = loadStore();
      const order = store.attendances.find((a) => a.id === req.params.id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const { confirmedBy, notes } = req.body as { confirmedBy?: string; notes?: string };
      const now = new Date().toISOString();
      order.delivery = {
        confirmedAt: now,
        confirmedBy: confirmedBy?.trim() || undefined,
        notes: notes?.trim() || undefined,
      };
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: confirmedBy || 'Responsável',
        stage: 'Entrega',
        action: 'Entrega confirmada',
        details: notes || 'Cliente assinou a ficha de entrega.',
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Carla (Atendimento ao Cliente)',
        attendance: order,
      });
      res.json({ ok: true, order });
    } catch (error) {
      console.error('Erro ao registrar entrega do pedido:', error);
      res.status(500).json({ error: 'Erro ao registrar a entrega.' });
    }
  });

  // Mapeamento best-effort de FurnitureArea (11 áreas já existentes na vistoria de 11
  // áreas) para os 14 componentes novos da ficha de verificação — usado só para
  // pré-preencher condição/defeito quando já existe um achado prévio; nunca inventa
  // um achado novo. Mapeamento 1-para-N porque as 11 áreas agrupam mais largo.
  const FURNITURE_AREA_TO_INSPECTION_COMPONENTS: Record<string, InspectionComponentKey[]> = {
    'Estrutura': ['estrutura'],
    'Base e pés': ['base', 'pes'],
    'Assento': ['assento'],
    'Encosto': ['encosto'],
    'Braços': ['bracos'],
    'Tecido e costuras': ['revestimento', 'costuras'],
    'Espumas e enchimentos': ['espumas', 'enchimentos'],
    'Percintas, molas e sustentação': ['percintas', 'molas'],
    'Ferragens': ['fixacoes'],
    'Mecanismos retráteis ou reclináveis': ['mecanismos'],
    'Forro inferior e acabamentos': ['revestimento'],
  };
  const ALL_INSPECTION_COMPONENTS: InspectionComponentKey[] = [
    'estrutura', 'base', 'assento', 'encosto', 'bracos', 'pes',
    'percintas', 'molas', 'mecanismos', 'espumas', 'enchimentos',
    'revestimento', 'costuras', 'fixacoes',
  ];

  // Pedro/Lucas — gerar ficha de verificação na fábrica, uma por peça individual
  // dentro da quantidade do produto (ex.: "Cadeira 1 de 4" ≠ "Cadeira 2 de 4").
  // Nunca inventa condição nova: todo componente sem achado prévio correspondente
  // nasce 'nao_verificado'. Toda geração nova nasce com version incrementada —
  // versões anteriores do mesmo productId+unitIndex continuam em inspectionSheets.
  app.post('/api/orders/:id/inspection-sheets', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const { productId, unitsCount, responsibleName } = req.body as {
        productId: string;
        unitsCount?: number;
        responsibleName?: string;
      };
      const validIds = listOrderProducts(order).map((p) => p.id);
      if (!productId || !validIds.includes(productId)) {
        res.status(400).json({ error: 'Produto do pedido não encontrado (productId inválido).' });
        return;
      }
      const kind: 'reforma' | 'fabricacao_nova' =
        order.orderType === 'Fabricação' ? 'fabricacao_nova' : 'reforma';
      const count = Math.max(1, Math.min(50, Math.round(unitsCount || 1)));
      const now = new Date().toISOString();

      if (!order.inspectionSheets) order.inspectionSheets = [];
      const productLabel =
        listOrderProducts(order).find((p) => p.id === productId)?.label || order.furnitureType;

      const newSheets: InspectionSheet[] = [];
      for (let unitIndex = 1; unitIndex <= count; unitIndex++) {
        // Versão: se já existe ficha gerada para este productId+unitIndex, a nova
        // nasce com version incrementada — a anterior continua no array, nunca é
        // removida/sobrescrita.
        const previous = order.inspectionSheets
          .filter((s) => s.productId === productId && s.unitIndex === unitIndex)
          .sort((a, b) => b.version - a.version)[0];
        const version = (previous?.version || 0) + 1;

        let components: InspectionComponentEntry[] | undefined;
        let manufacturingChecks: ManufacturingInspectionEntry[] | undefined;

        if (kind === 'reforma') {
          components = ALL_INSPECTION_COMPONENTS.map((component, idx) => {
            // Procura um achado prévio (defectFindings) cuja área mapeia para este
            // componente — só usa o PRIMEIRO achado correspondente, só como ponto de
            // partida; nunca inventa um achado que não existe.
            const matchingFinding = order.defectFindings.find((f) =>
              (FURNITURE_AREA_TO_INSPECTION_COMPONENTS[f.area] || []).includes(component)
            );
            return {
              id: `insc-${Date.now()}-${unitIndex}-${idx}`,
              component,
              measurementStatus: 'a_medir',
              // A marcação (bom/reparar/substituir/...) exige verificação presencial —
              // mesmo havendo um achado prévio por foto, nasce sempre 'nao_verificado'.
              condition: 'nao_verificado',
              defectObserved: matchingFinding?.defectOrSuspicion,
              possibleCause: undefined,
              causeConfirmed: false,
              discoveredAfterDisassembly: false,
              actionRequired: matchingFinding?.suggestedService,
              notes: matchingFinding ? `A partir do achado prévio: ${matchingFinding.evidenceAndPhoto}` : undefined,
              origin: matchingFinding ? matchingFinding.origin : 'Não avaliável',
            };
          });
        } else {
          const evaluation = order.productEvaluations?.[productId];
          const materialItems: ManufacturingInspectionEntry[] = (evaluation?.materials || []).map((m, idx) => ({
            id: `mic-${Date.now()}-${unitIndex}-mat-${idx}`,
            item: `Material: ${m.name}`,
            specification: `${m.quantity ?? 'a levantar'} ${m.unit}`,
            status: 'nao_verificado',
            isNonConformance: false,
          }));
          manufacturingChecks = [
            {
              id: `mic-${Date.now()}-${unitIndex}-projeto`,
              item: 'Projeto e medidas conforme ficha técnica',
              specification: evaluation?.servicesNeeded || 'A conferir',
              status: 'nao_verificado',
              isNonConformance: false,
            },
            ...materialItems,
            {
              id: `mic-${Date.now()}-${unitIndex}-componentes`,
              item: 'Componentes e requisitos de fabricação',
              status: 'nao_verificado',
              isNonConformance: false,
            },
          ];
        }

        const sheet: InspectionSheet = {
          id: `isheet-${Date.now()}-${unitIndex}`,
          orderId: order.id,
          productId,
          unitIndex,
          unitLabel: count > 1 ? `${productLabel.split(' (')[0]} ${unitIndex} de ${count}` : productLabel,
          kind,
          responsibleName,
          version,
          status: 'gerada',
          components,
          manufacturingChecks,
          createdAt: now,
        };
        order.inspectionSheets.push(sheet);
        newSheets.push(sheet);
      }

      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: responsibleName || 'Vistoria de Fábrica',
        stage: 'Ficha de Verificação',
        action: `${count} ficha(s) de verificação gerada(s) para ${productLabel}`,
        details: `Tipo: ${kind}`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Vistoria de Fábrica',
        attendance: order,
      });

      res.json({ ok: true, order, sheets: newSheets });
    } catch (error) {
      console.error('Erro ao gerar ficha de verificação:', error);
      res.status(500).json({ error: 'Erro ao gerar ficha de verificação.' });
    }
  });

  // Devolução da ficha de verificação: aceita dados digitados diretamente, uma foto da
  // ficha marcada à mão, ou um PDF da ficha, além de novas fotos do móvel. Quando há
  // foto/PDF, dispara leitura por IA — mas o resultado nunca é aplicado direto: fica em
  // aiReadResult, pendente de confirmação humana via /confirm-reading abaixo.
  app.post('/api/orders/:id/inspection-sheets/:sheetId/submit', async (req, res) => {
    try {
      const store = loadStore();
      const { id, sheetId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const sheet = (order.inspectionSheets || []).find((s) => s.id === sheetId);
      if (!sheet) {
        res.status(404).json({ error: 'Ficha de verificação não encontrada.' });
        return;
      }

      const {
        digitizedComponents,
        digitizedManufacturingChecks,
        formPhotoDataUrl,
        formPdfDataUrl,
        newPhotoIds,
        confirmedBy,
      } = req.body as {
        digitizedComponents?: InspectionComponentEntry[];
        digitizedManufacturingChecks?: ManufacturingInspectionEntry[];
        formPhotoDataUrl?: string;
        formPdfDataUrl?: string;
        newPhotoIds?: string[];
        confirmedBy?: string;
      };

      const now = new Date().toISOString();
      if (Array.isArray(newPhotoIds)) sheet.submittedPhotoIds = newPhotoIds;
      sheet.status = 'enviada_para_reavaliacao';

      // Caminho 1: preenchimento digital direto — o operador já confirmou ao digitar,
      // aplica sem passar pela IA. Sem leitura por IA não há nada para confirmar depois
      // em /confirm-reading — a ficha já nasce 'reavaliada' aqui, nunca fica parada
      // esperando uma confirmação que nunca chegaria.
      const isDigitalOnly = Boolean(
        (digitizedComponents || digitizedManufacturingChecks) && !formPhotoDataUrl && !formPdfDataUrl
      );
      if (digitizedComponents) sheet.components = digitizedComponents;
      if (digitizedManufacturingChecks) sheet.manufacturingChecks = digitizedManufacturingChecks;
      if (isDigitalOnly) {
        sheet.status = 'reavaliada';
        sheet.confirmedAt = now;
        sheet.confirmedBy = confirmedBy || sheet.responsibleName;
      }

      let aiReadResult: InspectionFormReadResult | undefined;

      // Caminho 2/3: foto ou PDF da ficha marcada manualmente.
      if (formPhotoDataUrl || formPdfDataUrl) {
        const entries: Array<{ id: string; label: string }> =
          sheet.kind === 'reforma'
            ? (sheet.components || []).map((c) => ({
                id: c.id,
                label: `${INSPECTION_COMPONENT_LABELS[c.component]}${c.locationLabel ? ' - ' + c.locationLabel : ''}`,
              }))
            : (sheet.manufacturingChecks || []).map((c) => ({ id: c.id, label: c.item }));

        const parts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } } | { documentData: { mimeType: string; data: string } }
        > = [
          {
            text: `CAMPOS DA FICHA (um por linha, "entryId: rótulo"):\n${entries
              .map((e) => `${e.id}: ${e.label}`)
              .join('\n')}\n\nLeia a ficha anexada e reporte o estado de cada entryId listado acima.`,
          },
        ];

        if (formPhotoDataUrl) {
          const match = formPhotoDataUrl.match(/^data:([^;]+);base64,(.+)$/);
          if (match) parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
        } else if (formPdfDataUrl) {
          const match = formPdfDataUrl.match(/^data:([^;]+);base64,(.+)$/);
          if (match) parts.push({ documentData: { mimeType: 'application/pdf', data: match[2] } });
        }

        const readSchema = {
          type: Type.OBJECT,
          properties: {
            fields: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  entryId: { type: Type.STRING },
                  readStatus: { type: Type.STRING, description: "'lido' | 'ilegivel' | 'ausente'" },
                  readCondition: {
                    type: Type.STRING,
                    description: 'bom | reparar | substituir | reaproveitar | nao_verificado | nao_se_aplica',
                  },
                  readMeasurement: { type: Type.STRING },
                  readNotes: { type: Type.STRING },
                },
                required: ['entryId', 'readStatus'],
              },
            },
            overallNotes: { type: Type.STRING },
          },
          required: ['fields'],
        };

        try {
          const { response } = await generateContentWithRetryAndFallback({
            preferredModel: store.settings.aiModel || 'claude-sonnet-5',
            parts,
            systemInstruction: CHECKLIST_READER_SYSTEM_INSTRUCTION,
            responseSchema: readSchema,
            lockKey: `checklist-read:${sheetId}`,
          });
          const parsed = JSON.parse(response.text) as {
            fields: InspectionFormReadField[];
            overallNotes?: string;
          };
          const validStatuses: ChecklistFieldReadStatus[] = ['lido', 'ilegivel', 'ausente'];
          const validConditions: InspectionMarking[] = [
            'bom', 'reparar', 'substituir', 'reaproveitar', 'nao_verificado', 'nao_se_aplica',
          ];
          const byEntryId = new Map((parsed.fields || []).map((f) => [f.entryId, f]));
          // Nunca deixa um campo "esquecido" pela IA desaparecer — todo entry não
          // reportado vira 'ausente' explicitamente aqui, nunca fica indefinido.
          const fields: InspectionFormReadField[] = entries.map((e) => {
            const f = byEntryId.get(e.id);
            const readStatus: ChecklistFieldReadStatus =
              f && validStatuses.includes(f.readStatus) ? f.readStatus : 'ausente';
            return {
              entryId: e.id,
              readStatus,
              readCondition:
                readStatus === 'lido' && f?.readCondition && validConditions.includes(f.readCondition)
                  ? f.readCondition
                  : undefined,
              readMeasurement: readStatus === 'lido' ? f?.readMeasurement : undefined,
              readNotes: f?.readNotes,
            };
          });
          aiReadResult = { readAt: now, fields, overallNotes: parsed.overallNotes };
        } catch (aiError) {
          console.error('Erro ao ler ficha por IA:', aiError);
          if (formPdfDataUrl) {
            // Fallback honesto: se a leitura de PDF falhar (ex.: tipo document não
            // aceito nesta conta), nunca finge sucesso — sinaliza e orienta foto.
            aiReadResult = {
              readAt: now,
              fields: entries.map((e) => ({ entryId: e.id, readStatus: 'ausente' as ChecklistFieldReadStatus })),
              overallNotes:
                'Leitura de PDF indisponível no momento. Envie uma foto da ficha marcada em vez do PDF.',
              pdfReadUnavailable: true,
            };
          } else {
            res.status(502).json({
              error: aiError instanceof Error ? aiError.message : 'Erro ao ler ficha por IA.',
            });
            return;
          }
        }
      }

      if (aiReadResult) sheet.aiReadResult = aiReadResult;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: confirmedBy || 'Reavaliação Técnica',
        stage: 'Devolução da Ficha de Verificação',
        action: `Ficha ${sheet.unitLabel || sheet.id} enviada para reavaliação`,
        details: aiReadResult ? 'Leitura por IA gerada — pendente de confirmação humana.' : 'Dados digitados diretamente.',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Reavaliação Técnica',
        attendance: order,
      });

      res.json({ ok: true, order, sheet });
    } catch (error) {
      console.error('Erro ao devolver ficha de verificação:', error);
      res.status(500).json({ error: 'Erro ao devolver ficha de verificação.' });
    }
  });

  // Confirma (ou descarta) campos lidos pela IA na devolução da ficha — nenhum campo
  // lido por IA se torna definitivo sem passar por aqui, e campos 'ilegivel'/'ausente'
  // nunca são aplicados mesmo que o operador tente aceitá-los.
  app.post('/api/orders/:id/inspection-sheets/:sheetId/confirm-reading', (req, res) => {
    try {
      const store = loadStore();
      const { id, sheetId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const sheet = (order.inspectionSheets || []).find((s) => s.id === sheetId);
      if (!sheet || !sheet.aiReadResult) {
        res.status(404).json({ error: 'Nenhuma leitura pendente de confirmação para esta ficha.' });
        return;
      }
      const { acceptedEntryIds, confirmedBy } = req.body as {
        acceptedEntryIds: string[];
        confirmedBy: string;
      };
      if (!confirmedBy || !confirmedBy.trim()) {
        res.status(400).json({ error: 'Informe quem está confirmando a leitura.' });
        return;
      }

      const fieldsById = new Map(sheet.aiReadResult.fields.map((f) => [f.entryId, f]));
      for (const entryId of acceptedEntryIds || []) {
        const field = fieldsById.get(entryId);
        if (!field || field.readStatus !== 'lido') continue; // nunca aplica ilegível/ausente
        const componentEntry = sheet.components?.find((c) => c.id === entryId);
        if (componentEntry) {
          if (field.readCondition) componentEntry.condition = field.readCondition;
          if (field.readMeasurement) {
            componentEntry.measurementValue = field.readMeasurement;
            componentEntry.measurementStatus = 'medido';
          }
          if (field.readNotes) {
            componentEntry.notes = [componentEntry.notes, field.readNotes].filter(Boolean).join(' | ');
          }
          componentEntry.causeConfirmed = true;
          componentEntry.origin = 'Confirmado pela oficina';
        }
        const manufacturingEntry = sheet.manufacturingChecks?.find((c) => c.id === entryId);
        if (manufacturingEntry) {
          if (field.readCondition) manufacturingEntry.status = field.readCondition;
          if (field.readNotes) {
            manufacturingEntry.notes = [manufacturingEntry.notes, field.readNotes].filter(Boolean).join(' | ');
          }
        }
      }

      const now = new Date().toISOString();
      sheet.status = 'reavaliada';
      sheet.confirmedAt = now;
      sheet.confirmedBy = confirmedBy;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: confirmedBy,
        stage: 'Confirmação de Leitura da Ficha',
        action: `${(acceptedEntryIds || []).length} campo(s) confirmado(s) na ficha ${sheet.unitLabel || sheet.id}`,
        details: '',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Reavaliação Técnica',
        attendance: order,
      });

      res.json({ ok: true, order, sheet });
    } catch (error) {
      console.error('Erro ao confirmar leitura da ficha:', error);
      res.status(500).json({ error: 'Erro ao confirmar leitura da ficha.' });
    }
  });

  // Pedro/Lucas — reavaliação técnica: compara a avaliação inicial com os dados
  // confirmados na devolução da ficha e gera diagnóstico/serviços/materiais revisados.
  // Toda versão anterior é preservada (technicalReassessments é um array só de
  // inclusão, nunca sobrescrito). Sincroniza productEvaluations[productId] com a
  // revisão (vira a "atual"), e se o pedido já tinha negociação aceita, reabre.
  app.post('/api/orders/:id/reassessment', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const {
        inspectionSheetId,
        revisedDiagnosis,
        updatedServicesNeeded,
        updatedMaterials,
        pendingItems,
        changesFromPrevious,
        costImpact,
        deadlineImpactDays,
        createdBy,
      } = req.body as {
        inspectionSheetId: string;
        revisedDiagnosis: string;
        updatedServicesNeeded: string;
        updatedMaterials?: ProductMaterialNeed[];
        pendingItems?: string[];
        changesFromPrevious?: string[];
        costImpact: TechnicalReassessment['costImpact'];
        deadlineImpactDays?: number | null;
        createdBy: string;
      };

      const sheet = (order.inspectionSheets || []).find((s) => s.id === inspectionSheetId);
      if (!sheet) {
        res.status(404).json({ error: 'Ficha de verificação não encontrada.' });
        return;
      }
      if (!revisedDiagnosis || !revisedDiagnosis.trim()) {
        res.status(400).json({ error: 'Informe o diagnóstico/especificação técnica revisada.' });
        return;
      }
      if (!createdBy || !createdBy.trim()) {
        res.status(400).json({ error: 'Informe o responsável pela reavaliação.' });
        return;
      }

      const productId = sheet.productId;
      if (!order.technicalReassessments) order.technicalReassessments = [];
      const priorForSameUnit = order.technicalReassessments.filter(
        (r) => r.productId === productId && r.unitIndex === sheet.unitIndex
      );
      const version = priorForSameUnit.length + 1;

      // Detecta se o escopo realmente muda em relação ao que está vigente — só então
      // mexe na negociação já aceita.
      const currentEvaluation = order.productEvaluations?.[productId];
      const servicesChanged = (currentEvaluation?.servicesNeeded || '') !== (updatedServicesNeeded || '');
      const materialsChanged =
        JSON.stringify(currentEvaluation?.materials || []) !== JSON.stringify(updatedMaterials || []);
      const scopeChanged = servicesChanged || materialsChanged;
      const requiresNegotiationReview = Boolean(
        scopeChanged && order.negotiation?.clientDecision === 'aceito'
      );

      const now = new Date().toISOString();
      const reassessment: TechnicalReassessment = {
        id: `reass-${Date.now()}`,
        inspectionSheetId,
        productId,
        unitIndex: sheet.unitIndex,
        version,
        comparedToSheetVersion: sheet.version,
        revisedDiagnosis,
        updatedServicesNeeded,
        updatedMaterials: updatedMaterials || [],
        pendingItems: pendingItems || [],
        changesFromPrevious: changesFromPrevious || [],
        costImpact,
        deadlineImpactDays: deadlineImpactDays ?? null,
        requiresNegotiationReview,
        createdBy,
        createdAt: now,
      };
      order.technicalReassessments.push(reassessment);

      // productEvaluations[productId] é sempre a avaliação "vigente" (mesmo princípio
      // de manufacturingData vs. technicalPlanRevisions) — a reavaliação a atualiza.
      if (scopeChanged && order.productEvaluations?.[productId]) {
        order.productEvaluations[productId] = {
          ...order.productEvaluations[productId],
          servicesNeeded: updatedServicesNeeded,
          materials: updatedMaterials || order.productEvaluations[productId].materials,
          evaluatedBy: createdBy,
          evaluatedAt: now,
        };
      }

      // Escopo/preço já aceitos pelo cliente mudando: reabre a negociação (mesma trava
      // já usada quando os termos de negociação mudam) e marca o orçamento itemizado
      // como precisando de nova homologação da Mila, sem apagar o que já existia.
      if (requiresNegotiationReview && order.negotiation) {
        order.negotiation.clientDecision = undefined;
        order.negotiation.clientDecisionAt = undefined;
        order.negotiation.clientDecisionBy = undefined;
        order.negotiation.clientDecisionPriceCentsSnapshot = undefined;
        order.negotiation.updatedAt = now;
      }
      if (requiresNegotiationReview && order.itemizedBudget) {
        order.itemizedBudget.confirmedByResponsible = false;
      }

      sheet.status = 'reavaliada';
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: createdBy,
        stage: 'Reavaliação Técnica',
        action: `Reavaliação técnica v${version} gerada para ${sheet.unitLabel || productId}`,
        details: requiresNegotiationReview
          ? 'Escopo mudou com negociação já aceita — negociação reaberta, orçamento precisa ser re-homologado pela Mila.'
          : `Impacto de custo: ${costImpact}.`,
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Reavaliação Técnica',
        attendance: order,
      });

      res.json({ ok: true, order, reassessment });
    } catch (error) {
      console.error('Erro ao gerar reavaliação técnica:', error);
      res.status(500).json({ error: 'Erro ao gerar reavaliação técnica.' });
    }
  });

  // ----------------------------------------------------------------------------
  // FICHA DE VISITA TÉCNICA E LEVANTAMENTO DE MEDIDAS (fase 2 da avaliação de
  // reforma — móvel ainda montado, entre a avaliação preliminar por fotos e a
  // inspeção pós-desmontagem já existente acima). Pedro gera, o operador leva ao
  // tablet/imprime, preenche com medidas reais, devolve e confirma antes do parecer
  // ir ao Tapeceiro Técnico. Nunca exige desmontagem para ser útil.
  // ----------------------------------------------------------------------------

  function emptyMeasurementSet(): ProductMeasurementSet {
    return {
      overall: {},
      arms: [
        { id: `arm-esq-${Date.now()}`, side: 'esquerdo' },
        { id: `arm-dir-${Date.now()}`, side: 'direito' },
      ],
      seats: [{ id: `seat-${Date.now()}-1`, label: 'Assento 1' }],
      backrests: [{ id: `back-${Date.now()}-1`, label: 'Encosto 1' }],
      looseCushions: [],
      recliningModules: [],
      otherParts: [],
    };
  }

  // Gera uma ficha de visita por peça individual dentro da quantidade do produto
  // (ex.: "Cadeira 1 de 4" ≠ "Cadeira 2 de 4"). Pré-preenche o checklist a partir de
  // achados prévios (defectFindings) quando houver correspondência clara por área —
  // nunca inventa condição nova: componente sem achado nasce 'nao_verificado'/'pendente'.
  app.post('/api/orders/:id/technical-visit-sheets', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const { productId, unitsCount, operatorName, visitAddress, visitDate } = req.body as {
        productId: string;
        unitsCount?: number;
        operatorName?: string;
        visitAddress?: string;
        visitDate?: string;
      };
      const validIds = listOrderProducts(order).map((p) => p.id);
      if (!productId || !validIds.includes(productId)) {
        res.status(400).json({ error: 'Produto do pedido não encontrado (productId inválido).' });
        return;
      }
      const count = Math.max(1, Math.min(50, Math.round(unitsCount || 1)));
      const now = new Date().toISOString();
      const productLabel =
        listOrderProducts(order).find((p) => p.id === productId)?.label || order.furnitureType;

      if (!order.technicalVisitSheets) order.technicalVisitSheets = [];
      const newSheets: TechnicalVisitSheet[] = [];

      for (let unitIndex = 1; unitIndex <= count; unitIndex++) {
        const previous = order.technicalVisitSheets
          .filter((s) => s.productId === productId && s.unitIndex === unitIndex)
          .sort((a, b) => b.version - a.version)[0];
        const version = (previous?.version || 0) + 1;

        const components: VisitComponentEntry[] = ALL_INSPECTION_COMPONENTS.map((component, idx) => {
          const matchingFinding = order.defectFindings.find((f) =>
            (FURNITURE_AREA_TO_INSPECTION_COMPONENTS[f.area] || []).includes(component)
          );
          const origin: VisitInfoOrigin =
            matchingFinding?.origin === 'Observado na foto' ? 'observado_foto' : 'pendente';
          return {
            id: `vce-${Date.now()}-${unitIndex}-${idx}`,
            component,
            condition: 'nao_verificado',
            checkStatus: 'nao_verificado',
            defectObserved: matchingFinding?.defectOrSuspicion,
            notes: matchingFinding ? `A partir do achado prévio: ${matchingFinding.evidenceAndPhoto}` : undefined,
            origin,
          };
        });

        const sheet: TechnicalVisitSheet = {
          id: `tvs-${Date.now()}-${unitIndex}`,
          orderId: order.id,
          productId,
          unitIndex,
          unitLabel: count > 1 ? `${productLabel.split(' (')[0]} ${unitIndex} de ${count}` : productLabel,
          visitAddress: visitAddress || order.fullAddress,
          operatorName,
          visitDate,
          version,
          status: 'gerada',
          measurements: emptyMeasurementSet(),
          components,
          createdAt: now,
        };
        order.technicalVisitSheets.push(sheet);
        newSheets.push(sheet);
      }

      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: operatorName || 'Visita Técnica',
        stage: 'Ficha de Visita Técnica',
        action: `${count} ficha(s) de visita técnica gerada(s) para ${productLabel}`,
        details: 'Móvel ainda montado — medidas e condições a levantar presencialmente.',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Visita Técnica',
        attendance: order,
      });

      res.json({ ok: true, order, sheets: newSheets });
    } catch (error) {
      console.error('Erro ao gerar ficha de visita técnica:', error);
      res.status(500).json({ error: 'Erro ao gerar ficha de visita técnica.' });
    }
  });

  // Lista plana de entradas legíveis por IA (medidas + checklist) de uma ficha de
  // visita — usada tanto para montar o prompt de leitura quanto para aplicar o
  // resultado de volta na ficha.
  function flattenVisitSheetEntries(
    sheet: TechnicalVisitSheet
  ): Array<{ id: string; label: string; kind: 'measurement' | 'component' }> {
    const entries: Array<{ id: string; label: string; kind: 'measurement' | 'component' }> = [];
    const m = sheet.measurements;
    entries.push({ id: 'overall-width', label: 'Produto completo — largura', kind: 'measurement' });
    entries.push({ id: 'overall-height', label: 'Produto completo — altura', kind: 'measurement' });
    entries.push({ id: 'overall-depth', label: 'Produto completo — profundidade', kind: 'measurement' });
    entries.push({ id: 'overall-depthOpen', label: 'Produto completo — profundidade aberto', kind: 'measurement' });
    for (const arm of m.arms) {
      entries.push({ id: `${arm.id}-length`, label: `Braço ${arm.side} — comprimento`, kind: 'measurement' });
      entries.push({ id: `${arm.id}-width`, label: `Braço ${arm.side} — largura`, kind: 'measurement' });
      entries.push({ id: `${arm.id}-height`, label: `Braço ${arm.side} — altura`, kind: 'measurement' });
    }
    for (const seat of m.seats) {
      entries.push({ id: `${seat.id}-width`, label: `${seat.label || seat.id} — largura`, kind: 'measurement' });
      entries.push({ id: `${seat.id}-depth`, label: `${seat.label || seat.id} — profundidade`, kind: 'measurement' });
      entries.push({
        id: `${seat.id}-cushionThickness`,
        label: `${seat.label || seat.id} — espessura da almofada`,
        kind: 'measurement',
      });
      entries.push({
        id: `${seat.id}-heightFromFloor`,
        label: `${seat.label || seat.id} — altura ao piso`,
        kind: 'measurement',
      });
    }
    for (const back of m.backrests) {
      entries.push({ id: `${back.id}-width`, label: `${back.label || back.id} — largura`, kind: 'measurement' });
      entries.push({ id: `${back.id}-height`, label: `${back.label || back.id} — altura`, kind: 'measurement' });
      entries.push({ id: `${back.id}-thickness`, label: `${back.label || back.id} — espessura`, kind: 'measurement' });
    }
    for (const cushion of m.looseCushions) {
      entries.push({ id: `${cushion.id}-width`, label: `${cushion.identification} — largura`, kind: 'measurement' });
      entries.push({
        id: `${cushion.id}-heightOrDepth`,
        label: `${cushion.identification} — altura/profundidade`,
        kind: 'measurement',
      });
      entries.push({
        id: `${cushion.id}-thickness`,
        label: `${cushion.identification} — espessura`,
        kind: 'measurement',
      });
    }
    if (m.baseAndFeet) {
      entries.push({ id: 'baseAndFeet-feetHeight', label: 'Base e pés — altura dos pés', kind: 'measurement' });
    }
    for (const mod of m.recliningModules) {
      entries.push({ id: `${mod.id}`, label: `Módulo retrátil/reclinável ${mod.moduleLabel}`, kind: 'measurement' });
    }
    for (const other of m.otherParts) {
      entries.push({ id: `${other.id}`, label: `Outra parte — ${other.name}`, kind: 'measurement' });
    }
    for (const c of sheet.components) {
      entries.push({
        id: c.id,
        label: `${INSPECTION_COMPONENT_LABELS[c.component]}${c.locationLabel ? ' - ' + c.locationLabel : ''}`,
        kind: 'component',
      });
    }
    return entries;
  }

  // Aplica um valor de medida lido (ou digitado) de volta na estrutura da ficha,
  // pelo id composto gerado em flattenVisitSheetEntries — nunca cria campo novo.
  function applyMeasurementValue(sheet: TechnicalVisitSheet, entryId: string, value: string, origin: VisitInfoOrigin) {
    const m = sheet.measurements;
    const set = (target: VisitMeasurement | undefined, v: string, o: VisitInfoOrigin): VisitMeasurement => ({
      value: v,
      origin: o,
    });
    if (entryId === 'overall-width') m.overall.width = set(m.overall.width, value, origin);
    else if (entryId === 'overall-height') m.overall.height = set(m.overall.height, value, origin);
    else if (entryId === 'overall-depth') m.overall.depth = set(m.overall.depth, value, origin);
    else if (entryId === 'overall-depthOpen') m.overall.depthOpen = set(m.overall.depthOpen, value, origin);
    else {
      for (const arm of m.arms) {
        if (entryId === `${arm.id}-length`) arm.length = set(arm.length, value, origin);
        else if (entryId === `${arm.id}-width`) arm.width = set(arm.width, value, origin);
        else if (entryId === `${arm.id}-height`) arm.height = set(arm.height, value, origin);
      }
      for (const seat of m.seats) {
        if (entryId === `${seat.id}-width`) seat.width = set(seat.width, value, origin);
        else if (entryId === `${seat.id}-depth`) seat.depth = set(seat.depth, value, origin);
        else if (entryId === `${seat.id}-cushionThickness`) seat.cushionThickness = set(seat.cushionThickness, value, origin);
        else if (entryId === `${seat.id}-heightFromFloor`) seat.heightFromFloor = set(seat.heightFromFloor, value, origin);
      }
      for (const back of m.backrests) {
        if (entryId === `${back.id}-width`) back.width = set(back.width, value, origin);
        else if (entryId === `${back.id}-height`) back.height = set(back.height, value, origin);
        else if (entryId === `${back.id}-thickness`) back.thickness = set(back.thickness, value, origin);
      }
      for (const cushion of m.looseCushions) {
        if (entryId === `${cushion.id}-width`) cushion.width = set(cushion.width, value, origin);
        else if (entryId === `${cushion.id}-heightOrDepth`) cushion.heightOrDepth = set(cushion.heightOrDepth, value, origin);
        else if (entryId === `${cushion.id}-thickness`) cushion.thickness = set(cushion.thickness, value, origin);
      }
      if (m.baseAndFeet && entryId === 'baseAndFeet-feetHeight') {
        m.baseAndFeet.feetHeight = set(m.baseAndFeet.feetHeight, value, origin);
      }
      for (const other of m.otherParts) {
        if (entryId === other.id) other.measurement = set(other.measurement, value, origin);
      }
    }
  }

  // Devolução da ficha de visita: aceita dados digitados diretamente (digitalComponents
  // + digitalMeasurements já com origin='medido_pelo_operador'), ou uma foto/PDF da ficha
  // marcada à mão — neste caso dispara leitura por IA, mas o resultado nunca é aplicado
  // direto: fica em aiReadResult, pendente de confirmação humana via /confirm abaixo.
  app.post('/api/orders/:id/technical-visit-sheets/:sheetId/submit', async (req, res) => {
    try {
      const store = loadStore();
      const { id, sheetId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const sheet = (order.technicalVisitSheets || []).find((s) => s.id === sheetId);
      if (!sheet) {
        res.status(404).json({ error: 'Ficha de visita técnica não encontrada.' });
        return;
      }

      const {
        digitalMeasurements,
        digitalComponents,
        formPhotoDataUrl,
        formPdfDataUrl,
        newPhotoIds,
        confirmedBy,
      } = req.body as {
        digitalMeasurements?: ProductMeasurementSet;
        digitalComponents?: VisitComponentEntry[];
        confirmedBy?: string;
        formPhotoDataUrl?: string;
        formPdfDataUrl?: string;
        newPhotoIds?: string[];
      };

      const now = new Date().toISOString();
      if (Array.isArray(newPhotoIds)) sheet.submittedPhotoIds = newPhotoIds;
      sheet.status = 'enviada_para_reavaliacao';

      // Caminho 1: preenchimento digital direto no tablet — já é o operador digitando
      // ao vivo, aplica sem passar pela IA. Como não há leitura por IA para confirmar
      // depois, a ficha já nasce 'reavaliada' aqui (nunca fica parada esperando uma
      // confirmação que nunca vai chegar quando não há foto/PDF envolvido).
      const isDigitalOnly = Boolean((digitalMeasurements || digitalComponents) && !formPhotoDataUrl && !formPdfDataUrl);
      if (digitalMeasurements) sheet.measurements = digitalMeasurements;
      if (digitalComponents) sheet.components = digitalComponents;
      if (isDigitalOnly) {
        sheet.status = 'reavaliada';
        sheet.confirmedAt = now;
        sheet.confirmedBy = confirmedBy || sheet.operatorName;
      }

      let aiReadResult: InspectionFormReadResult | undefined;

      // Caminho 2/3: foto ou PDF da ficha marcada manualmente.
      if (formPhotoDataUrl || formPdfDataUrl) {
        const entries = flattenVisitSheetEntries(sheet);

        const parts: Array<
          { text: string } | { inlineData: { mimeType: string; data: string } } | { documentData: { mimeType: string; data: string } }
        > = [
          {
            text: `CAMPOS DA FICHA (um por linha, "entryId: rótulo"):\n${entries
              .map((e) => `${e.id}: ${e.label}`)
              .join('\n')}\n\nLeia a ficha anexada e reporte o estado de cada entryId listado acima. Campos de medida (kind: measurement) devem usar "readMeasurement" com a medida escrita, incluindo a unidade. Campos de checklist (kind: component) devem usar "readCondition".`,
          },
        ];

        if (formPhotoDataUrl) {
          const match = formPhotoDataUrl.match(/^data:([^;]+);base64,(.+)$/);
          if (match) parts.push({ inlineData: { mimeType: match[1], data: match[2] } });
        } else if (formPdfDataUrl) {
          const match = formPdfDataUrl.match(/^data:([^;]+);base64,(.+)$/);
          if (match) parts.push({ documentData: { mimeType: 'application/pdf', data: match[2] } });
        }

        const readSchema = {
          type: Type.OBJECT,
          properties: {
            fields: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  entryId: { type: Type.STRING },
                  readStatus: { type: Type.STRING, description: "'lido' | 'ilegivel' | 'ausente'" },
                  readCondition: {
                    type: Type.STRING,
                    description: 'bom | reparar | substituir | reaproveitar | nao_verificado | nao_se_aplica',
                  },
                  readMeasurement: { type: Type.STRING },
                  readNotes: { type: Type.STRING },
                },
                required: ['entryId', 'readStatus'],
              },
            },
            overallNotes: { type: Type.STRING },
          },
          required: ['fields'],
        };

        try {
          const { response } = await generateContentWithRetryAndFallback({
            preferredModel: store.settings.aiModel || 'claude-sonnet-5',
            parts,
            systemInstruction: CHECKLIST_READER_SYSTEM_INSTRUCTION,
            responseSchema: readSchema,
            lockKey: `visit-sheet-read:${sheetId}`,
          });
          const parsed = JSON.parse(response.text) as {
            fields: InspectionFormReadField[];
            overallNotes?: string;
          };
          const validStatuses: ChecklistFieldReadStatus[] = ['lido', 'ilegivel', 'ausente'];
          const validConditions: InspectionMarking[] = [
            'bom', 'reparar', 'substituir', 'reaproveitar', 'nao_verificado', 'nao_se_aplica',
          ];
          const byEntryId = new Map((parsed.fields || []).map((f) => [f.entryId, f]));
          const fields: InspectionFormReadField[] = entries.map((e) => {
            const f = byEntryId.get(e.id);
            const readStatus: ChecklistFieldReadStatus =
              f && validStatuses.includes(f.readStatus) ? f.readStatus : 'ausente';
            return {
              entryId: e.id,
              readStatus,
              readCondition:
                readStatus === 'lido' && f?.readCondition && validConditions.includes(f.readCondition)
                  ? f.readCondition
                  : undefined,
              readMeasurement: readStatus === 'lido' ? f?.readMeasurement : undefined,
              readNotes: f?.readNotes,
            };
          });
          aiReadResult = { readAt: now, fields, overallNotes: parsed.overallNotes };
        } catch (aiError) {
          console.error('Erro ao ler ficha de visita por IA:', aiError);
          if (formPdfDataUrl) {
            aiReadResult = {
              readAt: now,
              fields: entries.map((e) => ({ entryId: e.id, readStatus: 'ausente' as ChecklistFieldReadStatus })),
              overallNotes:
                'Leitura de PDF indisponível no momento. Envie uma foto da ficha marcada em vez do PDF.',
              pdfReadUnavailable: true,
            };
          } else {
            res.status(502).json({
              error: aiError instanceof Error ? aiError.message : 'Erro ao ler ficha de visita por IA.',
            });
            return;
          }
        }
      }

      if (aiReadResult) sheet.aiReadResult = aiReadResult;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'Visita Técnica',
        stage: 'Devolução da Ficha de Visita',
        action: `Ficha ${sheet.unitLabel || sheet.id} enviada para reavaliação`,
        details: aiReadResult ? 'Leitura por IA gerada — pendente de confirmação humana.' : 'Dados digitados diretamente.',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Visita Técnica',
        attendance: order,
      });

      res.json({ ok: true, order, sheet });
    } catch (error) {
      console.error('Erro ao devolver ficha de visita técnica:', error);
      res.status(500).json({ error: 'Erro ao devolver ficha de visita técnica.' });
    }
  });

  // Confirma (ou descarta) campos lidos pela IA na devolução da ficha de visita —
  // nenhum campo lido por IA se torna definitivo sem passar por aqui, e campos
  // 'ilegivel'/'ausente' nunca são aplicados mesmo que o operador tente aceitá-los.
  app.post('/api/orders/:id/technical-visit-sheets/:sheetId/confirm', (req, res) => {
    try {
      const store = loadStore();
      const { id, sheetId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const sheet = (order.technicalVisitSheets || []).find((s) => s.id === sheetId);
      if (!sheet || !sheet.aiReadResult) {
        res.status(404).json({ error: 'Nenhuma leitura pendente de confirmação para esta ficha.' });
        return;
      }
      const { acceptedEntryIds, confirmedBy } = req.body as {
        acceptedEntryIds: string[];
        confirmedBy: string;
      };
      if (!confirmedBy || !confirmedBy.trim()) {
        res.status(400).json({ error: 'Informe quem está confirmando a leitura.' });
        return;
      }

      const entryKindById = new Map(flattenVisitSheetEntries(sheet).map((e) => [e.id, e.kind]));
      const fieldsById = new Map(sheet.aiReadResult.fields.map((f) => [f.entryId, f]));
      for (const entryId of acceptedEntryIds || []) {
        const field = fieldsById.get(entryId);
        if (!field || field.readStatus !== 'lido') continue; // nunca aplica ilegível/ausente
        const kind = entryKindById.get(entryId);
        if (kind === 'measurement' && field.readMeasurement) {
          applyMeasurementValue(sheet, entryId, field.readMeasurement, 'medido_pelo_operador');
        } else if (kind === 'component') {
          const componentEntry = sheet.components.find((c) => c.id === entryId);
          if (componentEntry) {
            if (field.readCondition) componentEntry.condition = field.readCondition;
            componentEntry.checkStatus = 'verificado';
            if (field.readNotes) {
              componentEntry.notes = [componentEntry.notes, field.readNotes].filter(Boolean).join(' | ');
            }
            componentEntry.origin = 'medido_pelo_operador';
          }
        }
      }

      const now = new Date().toISOString();
      sheet.status = 'reavaliada';
      sheet.confirmedAt = now;
      sheet.confirmedBy = confirmedBy;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: confirmedBy,
        stage: 'Confirmação da Ficha de Visita',
        action: `${(acceptedEntryIds || []).length} campo(s) confirmado(s) na ficha ${sheet.unitLabel || sheet.id}`,
        details: '',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Visita Técnica',
        attendance: order,
      });

      res.json({ ok: true, order, sheet });
    } catch (error) {
      console.error('Erro ao confirmar ficha de visita técnica:', error);
      res.status(500).json({ error: 'Erro ao confirmar ficha de visita técnica.' });
    }
  });

  // Pedro — parecer técnico a partir da ficha de visita confirmada: descrição,
  // condições, serviços recomendados, materiais a manter/reparar/substituir,
  // pendências de desmontagem e o que já basta/falta para o orçamento. Calcula
  // estimativa de tecido/espuma a partir das medidas (nunca aplica automaticamente
  // ao plano — fica disponível para o Tapeceiro Técnico decidir incorporar) e
  // encaminha o pedido para a mesa dele. Reabre negociação já aceita se o escopo mudar.
  app.post('/api/orders/:id/technical-visit-opinions', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const {
        visitSheetId,
        productDescription,
        verifiedConditionsSummary,
        recommendedServices,
        servicesJustification,
        materialsToKeep,
        materialsToRepair,
        materialsToReplace,
        pendingDisassemblyItems,
        sufficientForBudget,
        missingForBudget,
        fabricUsableWidthCm,
        fabricPatternDirection,
        fabricSeamMarginCm,
        fabricJustifiedLossPercent,
        createdBy,
      } = req.body as {
        visitSheetId: string;
        productDescription: string;
        verifiedConditionsSummary: string;
        recommendedServices: string;
        servicesJustification?: string;
        materialsToKeep?: string[];
        materialsToRepair?: string[];
        materialsToReplace?: string[];
        pendingDisassemblyItems?: string[];
        sufficientForBudget?: string[];
        missingForBudget?: string[];
        fabricUsableWidthCm?: number;
        fabricPatternDirection?: 'Vertical' | 'Horizontal' | 'Indiferente';
        fabricSeamMarginCm?: number;
        fabricJustifiedLossPercent?: number;
        createdBy: string;
      };

      const sheet = (order.technicalVisitSheets || []).find((s) => s.id === visitSheetId);
      if (!sheet) {
        res.status(404).json({ error: 'Ficha de visita técnica não encontrada.' });
        return;
      }
      if (!recommendedServices || !recommendedServices.trim()) {
        res.status(400).json({ error: 'Informe os serviços recomendados.' });
        return;
      }
      if (!createdBy || !createdBy.trim()) {
        res.status(400).json({ error: 'Informe o responsável pelo parecer.' });
        return;
      }

      const productId = sheet.productId;
      if (!order.technicalVisitOpinions) order.technicalVisitOpinions = [];
      const priorForSameUnit = order.technicalVisitOpinions.filter(
        (o) => o.productId === productId && o.unitIndex === sheet.unitIndex
      );
      const version = priorForSameUnit.length + 1;

      // Estimativa de tecido: usa as peças de revestimento marcadas na ficha (assentos,
      // encostos, braços) cujas medidas já foram levantadas — nunca inventa a largura
      // útil nem a direção do desenho, usa só o que foi informado no parecer.
      const m = sheet.measurements;
      const parseCm = (v?: string | null): number | null => {
        if (!v) return null;
        const match = v.match(/([\d.,]+)/);
        if (!match) return null;
        return parseFloat(match[1].replace(',', '.'));
      };
      const fabricParts = [
        ...m.seats.map((s) => ({
          label: s.label || 'Assento',
          widthCm: parseCm(s.width?.value),
          heightCm: parseCm(s.depth?.value),
        })),
        ...m.backrests.map((b) => ({
          label: b.label || 'Encosto',
          widthCm: parseCm(b.width?.value),
          heightCm: parseCm(b.height?.value),
        })),
        ...m.arms.map((a) => ({
          label: `Braço ${a.side}`,
          widthCm: parseCm(a.width?.value),
          heightCm: parseCm(a.length?.value),
        })),
      ];
      const fabricEstimate = estimateFabricConsumption({
        parts: fabricParts,
        usableWidthCm: fabricUsableWidthCm,
        patternDirection: fabricPatternDirection,
        seamMarginCm: fabricSeamMarginCm,
        justifiedLossPercent: fabricJustifiedLossPercent,
      });

      const foamParts = sheet.components
        .filter((c) => c.component === 'espumas' && c.foamAccessibleMeasurement)
        .map((c) => {
          const dims = (c.foamAccessibleMeasurement || '').match(/([\d.,]+)\s*x\s*([\d.,]+)/i);
          return {
            label: c.locationLabel || INSPECTION_COMPONENT_LABELS.espumas,
            widthCm: dims ? parseFloat(dims[1].replace(',', '.')) : null,
            depthCm: dims ? parseFloat(dims[2].replace(',', '.')) : null,
            thicknessCm: c.foamThicknessCm ?? null,
            densitySpecification: c.foamDensity || c.foamDensitySpecification,
          };
        });
      const foamEstimate = foamParts.length > 0 ? estimateFoamConsumption(foamParts) : null;

      const estimatedMaterials: ProductMaterialNeed[] = [];
      if (fabricEstimate.totalLinearMeters != null) {
        estimatedMaterials.push({
          name: 'Tecido de revestimento (estimado pela visita técnica)',
          quantity: fabricEstimate.totalLinearMeters,
          unit: 'm linear',
          unitCostCents: null,
          quantityStatus: 'estimada',
          calculationMemo: fabricEstimate.calculationMemo,
        });
      }
      // Uma linha por densidade+espessura (ex.: "Espuma D28 (1 cm)") — nunca soma
      // espumas diferentes numa única quantidade genérica, pois são itens de compra
      // distintos (o número exato vai direto pro Tapeceiro Técnico).
      if (foamEstimate && foamEstimate.totalAreaM2 != null) {
        for (const [spec, areaM2] of Object.entries(foamEstimate.bySpecification)) {
          estimatedMaterials.push({
            name: `Espuma ${spec} (estimada pela visita técnica)`,
            quantity: Number(areaM2.toFixed(2)),
            unit: 'm²',
            unitCostCents: null,
            quantityStatus: 'estimada',
            calculationMemo: foamEstimate.calculationMemo,
          });
        }
      }

      const currentEvaluation = order.productEvaluations?.[productId];
      const servicesChanged = (currentEvaluation?.servicesNeeded || '') !== (recommendedServices || '');
      const requiresNegotiationReview = Boolean(
        servicesChanged && order.negotiation?.clientDecision === 'aceito'
      );

      const now = new Date().toISOString();
      const opinion: TechnicalVisitOpinion = {
        id: `tvo-${Date.now()}`,
        visitSheetId,
        productId,
        unitIndex: sheet.unitIndex,
        version,
        productDescription: productDescription || '',
        verifiedConditionsSummary: verifiedConditionsSummary || '',
        recommendedServices,
        servicesJustification: servicesJustification || '',
        materialsToKeep: materialsToKeep || [],
        materialsToRepair: materialsToRepair || [],
        materialsToReplace: materialsToReplace || [],
        pendingDisassemblyItems: pendingDisassemblyItems || [],
        sufficientForBudget: sufficientForBudget || [],
        missingForBudget: missingForBudget || [],
        estimatedMaterials,
        requiresNegotiationReview,
        createdBy,
        createdAt: now,
      };
      order.technicalVisitOpinions.push(opinion);

      if (requiresNegotiationReview && order.negotiation) {
        order.negotiation.clientDecision = undefined;
        order.negotiation.clientDecisionAt = undefined;
        order.negotiation.clientDecisionBy = undefined;
        order.negotiation.clientDecisionPriceCentsSnapshot = undefined;
        order.negotiation.updatedAt = now;
      }
      if (requiresNegotiationReview && order.itemizedBudget) {
        order.itemizedBudget.confirmedByResponsible = false;
      }

      const { handoff, alreadyTransferred } = createOrderHandoff(store, order, {
        fromDesk: 'pedro_avaliacao',
        toDesk: 'tapeceiro_tecnico',
        reason: 'Parecer da visita técnica concluído — compor materiais, mão de obra e orçamento.',
        completedSummary: `Parecer v${version} para ${sheet.unitLabel || productId}: ${recommendedServices}`,
        pendingItems: [...(pendingDisassemblyItems || []), ...(missingForBudget || [])],
        nextActionExpected: 'Compor materiais, mão de obra e orçamento preliminar a partir do parecer.',
      });

      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: createdBy,
        stage: 'Parecer da Visita Técnica',
        action: `Parecer v${version} gerado para ${sheet.unitLabel || productId} e encaminhado ao Tapeceiro Técnico`,
        details: requiresNegotiationReview
          ? 'Escopo mudou com negociação já aceita — negociação reaberta.'
          : '',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Mesa tapeceiro_tecnico',
        attendance: order,
      });

      res.json({ ok: true, order, opinion, handoff, alreadyTransferred });
    } catch (error) {
      console.error('Erro ao gerar parecer da visita técnica:', error);
      res.status(500).json({ error: 'Erro ao gerar parecer da visita técnica.' });
    }
  });

  // ----------------------------------------------------------------------------
  // VISTA EXPLODIDA — ESTADO ATUAL (simulação ilustrativa gerada por IA a partir
  // de fotos reais, vinculada ao pedido do produto de reforma). Usa a API do
  // Google (Gemini 2.5 Flash Image) — nunca a Anthropic, que não gera imagem.
  // ----------------------------------------------------------------------------

  const EXPLODED_VIEW_PROMPT =
    'Crie uma vista explodida ilustrativa deste mesmo móvel no estado atual. ' +
    'Separe visualmente os componentes identificáveis, mantendo sua relação de posição e montagem. ' +
    'Preserve a aparência observada nas fotos, incluindo revestimento e desgaste. ' +
    'Não transforme o produto em novo ou reformado. ' +
    'Não apresente componentes internos desconhecidos como se tivessem sido fotografados ou inspecionados.';

  // Gera (nova versão) a vista explodida a partir das fotos de referência
  // selecionadas. Nunca aplica nada automaticamente além de salvar a tentativa —
  // numeração dos componentes é um passo humano separado (/labels), aprovação é
  // outro (/approve), encaminhamento é outro (/forward).
  app.post('/api/orders/:id/exploded-view', async (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const { productId, unitIndex, sourcePhotoIds, createdBy } = req.body as {
        productId: string;
        unitIndex?: number;
        sourcePhotoIds: string[];
        createdBy?: string;
      };
      const validIds = listOrderProducts(order).map((p) => p.id);
      if (!productId || !validIds.includes(productId)) {
        res.status(400).json({ error: 'Produto do pedido não encontrado (productId inválido).' });
        return;
      }
      if (!Array.isArray(sourcePhotoIds) || sourcePhotoIds.length === 0) {
        res.status(400).json({ error: 'Selecione ao menos uma foto de referência.' });
        return;
      }
      const sourcePhotos = order.photos.filter((p) => sourcePhotoIds.includes(p.id));
      if (sourcePhotos.length === 0) {
        res.status(400).json({ error: 'Nenhuma das fotos selecionadas foi encontrada neste pedido.' });
        return;
      }

      const referencePhotos: Array<{ mimeType: string; data: string }> = [];
      for (const photo of sourcePhotos) {
        const resolved = await resolvePhotoBase64(photo.imageUrl);
        if (resolved) referencePhotos.push(resolved);
      }
      if (referencePhotos.length === 0) {
        res.status(400).json({ error: 'Não foi possível ler os arquivos das fotos selecionadas.' });
        return;
      }

      let generatedImageUrl: string | undefined;
      let generationError: string | undefined;
      try {
        const { imageBase64, imageMimeType } = await generateExplodedViewImage({
          prompt: EXPLODED_VIEW_PROMPT,
          referencePhotos,
        });
        const ext = imageMimeType.includes('png') ? '.png' : imageMimeType.includes('webp') ? '.webp' : '.jpg';
        const fileName = `explodedview-${order.id}-${productId}-${Date.now()}${ext}`;
        savePhotoFile(fileName, Buffer.from(imageBase64, 'base64'), imageMimeType);
        generatedImageUrl = `/api/photos/${fileName}`;
      } catch (genError) {
        generationError = genError instanceof Error ? genError.message : 'Erro ao gerar a vista explodida.';
      }

      if (!generatedImageUrl) {
        // Nunca grava uma tentativa fantasma no histórico — devolve o erro
        // honesto (ex.: GEMINI_API_KEY ausente) direto pra tela, sem fingir
        // que um recurso existe quando a configuração ainda não foi feita.
        res.status(502).json({ error: generationError || 'Erro ao gerar a vista explodida.' });
        return;
      }

      const unit = unitIndex || 1;
      if (!order.explodedViewSimulations) order.explodedViewSimulations = [];
      const previous = order.explodedViewSimulations
        .filter((s) => s.productId === productId && s.unitIndex === unit)
        .sort((a, b) => b.version - a.version)[0];
      const version = (previous?.version || 0) + 1;

      const now = new Date().toISOString();
      const simulation: ExplodedViewSimulation = {
        id: `evs-${Date.now()}`,
        orderId: order.id,
        productId,
        unitIndex: unit,
        version,
        status: 'gerada',
        sourcePhotoIds: sourcePhotos.map((p) => p.id),
        generatedImageUrl,
        generationPrompt: EXPLODED_VIEW_PROMPT,
        componentLabels: [],
        createdBy,
        createdAt: now,
      };
      order.explodedViewSimulations.push(simulation);
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: createdBy || 'Vista Explodida',
        stage: 'Vista Explodida',
        action: `Simulação v${version} gerada a partir de ${sourcePhotos.length} foto(s)`,
        details: 'SIMULAÇÃO DE VISTA EXPLODIDA — NÃO É FOTO DE DESMONTAGEM REAL.',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Vista Explodida',
        attendance: order,
      });

      res.json({ ok: true, order, simulation });
    } catch (error) {
      console.error('Erro ao gerar vista explodida:', error);
      res.status(500).json({ error: 'Erro ao gerar vista explodida.' });
    }
  });

  // Numerar/identificar componentes na simulação — edição livre enquanto não
  // aprovada (não versiona a cada clique, só grava o estado atual dos rótulos).
  app.post('/api/orders/:id/exploded-view/:simId/labels', (req, res) => {
    try {
      const store = loadStore();
      const { id, simId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const simulation = (order.explodedViewSimulations || []).find((s) => s.id === simId);
      if (!simulation) {
        res.status(404).json({ error: 'Simulação de vista explodida não encontrada.' });
        return;
      }
      const { componentLabels } = req.body as { componentLabels: ExplodedViewComponentLabel[] };
      simulation.componentLabels = Array.isArray(componentLabels) ? componentLabels : [];
      order.updatedAt = new Date().toISOString();
      saveStore(store);
      res.json({ ok: true, order, simulation });
    } catch (error) {
      console.error('Erro ao atualizar rótulos da vista explodida:', error);
      res.status(500).json({ error: 'Erro ao atualizar rótulos da vista explodida.' });
    }
  });

  // Rejeita a simulação (modelo alterado, defeito apagado, parte duplicada ou
  // componente incompatível) — preserva no histórico, nunca apaga. Uma nova
  // chamada a /exploded-view gera a próxima versão normalmente.
  app.post('/api/orders/:id/exploded-view/:simId/reject', (req, res) => {
    try {
      const store = loadStore();
      const { id, simId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const simulation = (order.explodedViewSimulations || []).find((s) => s.id === simId);
      if (!simulation) {
        res.status(404).json({ error: 'Simulação de vista explodida não encontrada.' });
        return;
      }
      const { reason } = req.body as { reason?: string };
      if (!reason || !reason.trim()) {
        res.status(400).json({ error: 'Informe o motivo da rejeição.' });
        return;
      }
      simulation.status = 'rejeitada';
      simulation.rejectedReason = reason;
      order.updatedAt = new Date().toISOString();
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: order.updatedAt,
        actor: 'Vista Explodida',
        stage: 'Vista Explodida',
        action: `Simulação v${simulation.version} rejeitada`,
        details: reason,
      });
      saveStore(store);
      res.json({ ok: true, order, simulation });
    } catch (error) {
      console.error('Erro ao rejeitar vista explodida:', error);
      res.status(500).json({ error: 'Erro ao rejeitar vista explodida.' });
    }
  });

  // Aprova/salva a versão revisada — a aprovação visual NÃO equivale à validação
  // técnica do interior do móvel (isso continua dependendo da ficha de visita e
  // da inspeção pós-desmontagem já existentes).
  app.post('/api/orders/:id/exploded-view/:simId/approve', (req, res) => {
    try {
      const store = loadStore();
      const { id, simId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const simulation = (order.explodedViewSimulations || []).find((s) => s.id === simId);
      if (!simulation) {
        res.status(404).json({ error: 'Simulação de vista explodida não encontrada.' });
        return;
      }
      const { approvedBy } = req.body as { approvedBy?: string };
      if (!approvedBy || !approvedBy.trim()) {
        res.status(400).json({ error: 'Informe quem está salvando/aprovando esta versão.' });
        return;
      }
      simulation.status = 'aprovada';
      simulation.approvedBy = approvedBy;
      simulation.approvedAt = new Date().toISOString();
      order.updatedAt = simulation.approvedAt;
      saveStore(store);
      res.json({ ok: true, order, simulation });
    } catch (error) {
      console.error('Erro ao salvar versão da vista explodida:', error);
      res.status(500).json({ error: 'Erro ao salvar versão da vista explodida.' });
    }
  });

  // Encaminha a simulação aprovada (junto das fotos originais) à Carla e ao
  // Pedro — não move o pedido de mesa (as duas já têm acesso de leitura ao
  // pedido), só marca como encaminhada e notifica em tempo real.
  app.post('/api/orders/:id/exploded-view/:simId/forward', (req, res) => {
    try {
      const store = loadStore();
      const { id, simId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const simulation = (order.explodedViewSimulations || []).find((s) => s.id === simId);
      if (!simulation) {
        res.status(404).json({ error: 'Simulação de vista explodida não encontrada.' });
        return;
      }
      if (simulation.status !== 'aprovada') {
        res.status(400).json({ error: 'Salve/aprove a versão antes de encaminhar.' });
        return;
      }
      const { forwardedBy } = req.body as { forwardedBy?: string };
      const now = new Date().toISOString();
      simulation.forwardedAt = now;
      simulation.forwardedBy = forwardedBy;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: forwardedBy || 'Vista Explodida',
        stage: 'Vista Explodida',
        action: `Simulação v${simulation.version} encaminhada à Carla e ao Pedro, com as fotos originais`,
        details: `Fotos de referência: ${simulation.sourcePhotoIds.join(', ')}`,
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Vista Explodida',
        attendance: order,
      });
      res.json({ ok: true, order, simulation });
    } catch (error) {
      console.error('Erro ao encaminhar vista explodida:', error);
      res.status(500).json({ error: 'Erro ao encaminhar vista explodida.' });
    }
  });

  // Salva/atualiza o rascunho do manual de execução por produto. Enquanto estiver em
  // rascunho, salvar de novo atualiza a MESMA versão (edição contínua); uma vez
  // aprovado, qualquer nova edição cria uma versão nova (nunca sobrescreve o que já
  // foi liberado para execução — mesmo princípio de technicalPlanRevisions).
  app.post('/api/orders/:id/execution-manual', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const {
        productId,
        coverResponsibles,
        views,
        explodedView,
        partsList,
        cuttingPlanNote,
        fabricGrainDirection,
        sewingInstructions,
        steps,
      } = req.body as {
        productId: string;
        coverResponsibles?: string[];
        views?: ExecutionManual['views'];
        explodedView?: ExecutionManual['explodedView'];
        partsList?: BudgetLineItem[];
        cuttingPlanNote?: string;
        fabricGrainDirection?: ExecutionManual['fabricGrainDirection'];
        sewingInstructions?: ExecutionManual['sewingInstructions'];
        steps?: ExecutionManualStep[];
      };
      const validIds = listOrderProducts(order).map((p) => p.id);
      if (!productId || !validIds.includes(productId)) {
        res.status(400).json({ error: 'Produto do pedido não encontrado (productId inválido).' });
        return;
      }

      if (!order.executionManuals) order.executionManuals = [];
      const forProduct = order.executionManuals.filter((m) => m.productId === productId);
      const latest = forProduct.sort((a, b) => b.version - a.version)[0];
      const now = new Date().toISOString();

      let manual: ExecutionManual;
      if (latest && latest.status === 'rascunho') {
        latest.coverResponsibles = coverResponsibles ?? latest.coverResponsibles;
        latest.views = views ?? latest.views;
        latest.explodedView = explodedView ?? latest.explodedView;
        latest.partsList = partsList ?? latest.partsList;
        latest.cuttingPlanNote = cuttingPlanNote ?? latest.cuttingPlanNote;
        latest.fabricGrainDirection = fabricGrainDirection ?? latest.fabricGrainDirection;
        latest.sewingInstructions = sewingInstructions ?? latest.sewingInstructions;
        latest.steps = steps ?? latest.steps;
        manual = latest;
      } else {
        manual = {
          id: `manual-${Date.now()}`,
          orderId: order.id,
          productId,
          version: (latest?.version || 0) + 1,
          status: 'rascunho',
          coverResponsibles: coverResponsibles || [],
          views: views || [],
          explodedView,
          partsList: partsList || [],
          cuttingPlanNote: cuttingPlanNote || 'Pendente de medição.',
          fabricGrainDirection,
          sewingInstructions: sewingInstructions || {},
          steps: steps || [],
          createdAt: now,
        };
        order.executionManuals.push(manual);
      }

      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'Manual de Execução',
        stage: 'Manual de Execução',
        action: `Rascunho do manual v${manual.version} atualizado para ${productId}`,
        details: '',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Manual de Execução',
        attendance: order,
      });

      res.json({ ok: true, order, manual });
    } catch (error) {
      console.error('Erro ao salvar manual de execução:', error);
      res.status(500).json({ error: 'Erro ao salvar manual de execução.' });
    }
  });

  // Aprova o manual de execução — só um responsável técnico explícito pode liberar
  // para execução (mesmo padrão de planStatus: 'Liberado pelo responsável' já usado
  // no plano do Tapeceiro Técnico).
  app.post('/api/orders/:id/execution-manual/:manualId/approve', (req, res) => {
    try {
      const store = loadStore();
      const { id, manualId } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const manual = (order.executionManuals || []).find((m) => m.id === manualId);
      if (!manual) {
        res.status(404).json({ error: 'Manual de execução não encontrado.' });
        return;
      }
      const { approvedBy } = req.body as { approvedBy: string };
      if (!approvedBy || !approvedBy.trim()) {
        res.status(400).json({ error: 'Informe o responsável técnico que está aprovando o manual.' });
        return;
      }
      const now = new Date().toISOString();
      manual.status = 'aprovado';
      manual.approvedBy = approvedBy;
      manual.approvedAt = now;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: approvedBy,
        stage: 'Manual de Execução',
        action: `Manual de execução v${manual.version} aprovado e liberado para execução`,
        details: '',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Manual de Execução',
        attendance: order,
      });

      res.json({ ok: true, order, manual });
    } catch (error) {
      console.error('Erro ao aprovar manual de execução:', error);
      res.status(500).json({ error: 'Erro ao aprovar manual de execução.' });
    }
  });

  // Controle de qualidade: checklist derivado do manual de execução APROVADO (medida
  // prevista vem só dele, nunca inventada aqui). Nunca libera 'aprovado' havendo item
  // 'nao_conforme' — validado no servidor, não só na UI. Retrabalho cria uma NOVA
  // inspeção com reworkOfInspectionId apontando pra anterior — qualityControlHistory
  // é só de inclusão, nenhuma inspeção anterior é sobrescrita ou removida.
  app.post('/api/orders/:id/quality-control', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado.' });
        return;
      }
      const {
        productId,
        unitIndex,
        checks,
        responsibleName,
        outcome: requestedOutcome,
        reworkOfInspectionId,
      } = req.body as {
        productId: string;
        unitIndex: number;
        checks: QcCheckEntry[];
        responsibleName: string;
        outcome?: QualityControlInspection['outcome'];
        reworkOfInspectionId?: string;
      };
      if (!responsibleName || !responsibleName.trim()) {
        res.status(400).json({ error: 'Informe o responsável pela inspeção.' });
        return;
      }
      if (!Array.isArray(checks) || checks.length === 0) {
        res.status(400).json({ error: 'Informe ao menos um item de verificação.' });
        return;
      }

      const approvedManual = (order.executionManuals || [])
        .filter((m) => m.productId === productId && m.status === 'aprovado')
        .sort((a, b) => b.version - a.version)[0];
      if (!approvedManual) {
        res.status(400).json({
          error: 'Não há manual de execução aprovado para este produto — libere o manual antes do controle de qualidade.',
        });
        return;
      }

      const hasNonConformance = checks.some((c) => c.result === 'nao_conforme');
      const allFilled = checks.every((c) => c.result != null);
      let outcome: QualityControlInspection['outcome'];
      if (hasNonConformance) {
        // Nunca libera aprovado com não conformidade, mesmo que o cliente peça isso.
        outcome = 'retrabalho';
      } else if (requestedOutcome === 'aprovado') {
        if (!allFilled) {
          res.status(400).json({
            error: 'Existem itens ainda sem resultado — não é possível aprovar com verificação pendente.',
          });
          return;
        }
        outcome = 'aprovado';
      } else {
        outcome = 'aguardando_verificacao';
      }

      const now = new Date().toISOString();
      const inspection: QualityControlInspection = {
        id: `qc-${Date.now()}`,
        orderId: order.id,
        productId,
        unitIndex,
        manualVersion: approvedManual.version,
        checks,
        responsibleName,
        date: now,
        outcome,
        reworkOfInspectionId,
      };
      if (!order.qualityControlHistory) order.qualityControlHistory = [];
      order.qualityControlHistory.push(inspection);

      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: responsibleName,
        stage: 'Controle de Qualidade',
        action: `Inspeção de QC registrada — resultado: ${outcome}`,
        details: reworkOfInspectionId ? `Reinspeção após retrabalho de ${reworkOfInspectionId}` : '',
      });

      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Controle de Qualidade',
        attendance: order,
      });

      res.json({ ok: true, order, inspection });
    } catch (error) {
      console.error('Erro ao registrar inspeção de controle de qualidade:', error);
      res.status(500).json({ error: 'Erro ao registrar inspeção de controle de qualidade.' });
    }
  });

  // Carla — registrar reclamação do cliente num atendimento já existente (nunca cria um
  // atendimento novo para isso: evita duplicar cadastro do mesmo cliente/pedido).
  app.post('/api/orders/:id/complaint', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const { description, urgency } = req.body as {
        description: string;
        urgency?: 'normal' | 'urgente';
      };
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      if (!description || !description.trim()) {
        res.status(400).json({ error: 'Descreva a reclamação antes de registrar.' });
        return;
      }
      const now = new Date().toISOString();
      const complaint: ComplaintEntry = {
        id: `cmp-${Date.now()}`,
        createdAt: now,
        description: description.trim(),
        urgency: urgency === 'urgente' ? 'urgente' : 'normal',
        status: 'aberta',
      };
      if (!order.complaints) order.complaints = [];
      order.complaints.unshift(complaint);
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'Carla (Atendimento ao Cliente)',
        stage: 'Reclamação',
        action: `Reclamação registrada (${complaint.urgency})`,
        details: complaint.description,
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Carla (Atendimento ao Cliente)',
        attendance: order,
      });
      res.json({ ok: true, order, complaint });
    } catch (error) {
      console.error('Erro ao registrar reclamação:', error);
      res.status(500).json({ error: 'Erro ao registrar reclamação.' });
    }
  });

  // Carla — atualizar status de uma reclamação (encaminhar ao responsável / marcar resolvida).
  // Nunca promete reembolso/desconto/nova data sozinha: isso é só registro de status.
  app.put('/api/orders/:id/complaint/:complaintId', (req, res) => {
    try {
      const store = loadStore();
      const { id, complaintId } = req.params;
      const { status, handledBy, resolutionNotes } = req.body as {
        status: 'aberta' | 'encaminhada' | 'resolvida';
        handledBy?: string;
        resolutionNotes?: string;
      };
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      const complaint = (order.complaints || []).find((c) => c.id === complaintId);
      if (!complaint) {
        res.status(404).json({ error: 'Reclamação não encontrada.' });
        return;
      }
      const now = new Date().toISOString();
      if (status) complaint.status = status;
      if (handledBy) complaint.handledBy = handledBy;
      if (resolutionNotes) complaint.resolutionNotes = resolutionNotes;
      if (status === 'resolvida') complaint.resolvedAt = now;
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: handledBy || 'Carla (Atendimento ao Cliente)',
        stage: 'Reclamação',
        action: `Reclamação atualizada: ${complaint.status}`,
        details: resolutionNotes || '',
      });
      saveStore(store);
      res.json({ ok: true, order, complaint });
    } catch (error) {
      console.error('Erro ao atualizar reclamação:', error);
      res.status(500).json({ error: 'Erro ao atualizar reclamação.' });
    }
  });

  // Carla — registrar a aceitação/recusa do cliente para o orçamento vigente, vinculada
  // ao preço exibido no momento da decisão (clientDecisionPriceCentsSnapshot). Se o preço
  // mudar depois, a decisão fica desatualizada e precisa de nova conferência — ver
  // isClientBudgetDecisionStale em calculations.ts.
  app.post('/api/orders/:id/budget-decision', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const { decision, decidedBy, notes } = req.body as {
        decision: 'aceito' | 'recusado';
        decidedBy?: string;
        notes?: string;
      };
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      if (decision !== 'aceito' && decision !== 'recusado') {
        res.status(400).json({ error: 'Decisão inválida — use "aceito" ou "recusado".' });
        return;
      }
      const now = new Date().toISOString();
      const isFabricacao = order.orderType === 'Fabricação';
      if (isFabricacao && order.financialData) {
        if (!order.financialData.confirmedByResponsible && order.financialData.approvedSellingPriceCents == null) {
          res.status(400).json({ error: 'Ainda não há preço aprovado pelo responsável para o cliente decidir sobre ele.' });
          return;
        }
        order.financialData.clientDecision = decision;
        order.financialData.clientDecisionAt = now;
        order.financialData.clientDecisionBy = decidedBy;
        order.financialData.clientDecisionNotes = notes;
        order.financialData.clientDecisionPriceCentsSnapshot = order.financialData.approvedSellingPriceCents;
        order.financialData.clientApproved = decision === 'aceito';
        order.financialData.clientApprovedAt = decision === 'aceito' ? now : order.financialData.clientApprovedAt;
      } else {
        if (!order.budget.confirmedByResponsible) {
          res.status(400).json({ error: 'Ainda não há orçamento aprovado pelo responsável para o cliente decidir sobre ele.' });
          return;
        }
        order.budget.clientDecision = decision;
        order.budget.clientDecisionAt = now;
        order.budget.clientDecisionBy = decidedBy;
        order.budget.clientDecisionNotes = notes;
        order.budget.clientDecisionPriceCentsSnapshot = order.budget.sellingPriceCents;
      }
      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: decidedBy || 'Carla (Atendimento ao Cliente)',
        stage: 'Decisão do Cliente sobre Orçamento',
        action: `Cliente ${decision === 'aceito' ? 'aceitou' : 'recusou'} o orçamento`,
        details: notes || '',
      });
      if (decision === 'aceito') {
        applyStockDeductionOnApproval(store, order, decidedBy || 'Carla (Atendimento ao Cliente)');
      }
      saveStore(store);
      res.json({ ok: true, order });
    } catch (error) {
      console.error('Erro ao registrar decisão do cliente sobre o orçamento:', error);
      res.status(500).json({ error: 'Erro ao registrar decisão do cliente sobre o orçamento.' });
    }
  });

  // Carla — anexar comprovante recebido do cliente a um pedido. Isso NUNCA confirma
  // pagamento sozinho: se vinculado a uma parcela pendente existente, só anexa a imagem
  // sem mexer em status/valor pago (a conferência financeira é da Mila); se não houver
  // parcela correspondente, cria um lançamento novo já como "previsto", marcado como
  // aguardando conferência — nunca "realizado" por aqui.
  app.post('/api/orders/:id/receipt', (req, res) => {
    try {
      const store = loadStore();
      const { id } = req.params;
      const { receiptImageUrl, receiptMimeType, transactionId, amountCents, description } = req.body as {
        receiptImageUrl: string;
        receiptMimeType?: string;
        transactionId?: string;
        amountCents?: number;
        description?: string;
      };
      const order = store.attendances.find((a) => a.id === id);
      if (!order) {
        res.status(404).json({ error: 'Atendimento não encontrado.' });
        return;
      }
      if (!receiptImageUrl) {
        res.status(400).json({ error: 'Nenhum comprovante enviado.' });
        return;
      }
      if (!order.financialData) {
        res.status(400).json({ error: 'Este atendimento ainda não tem dados financeiros iniciados.' });
        return;
      }
      const now = new Date().toISOString();

      if (transactionId) {
        const trans = order.financialData.transactions.find((t) => t.id === transactionId);
        if (!trans) {
          res.status(404).json({ error: 'Lançamento pendente não encontrado neste pedido.' });
          return;
        }
        if (trans.status === 'realizado') {
          res.status(400).json({ error: 'Este lançamento já está confirmado — anexe o comprovante em um lançamento pendente.' });
          return;
        }
        trans.receiptImageUrl = receiptImageUrl;
        trans.receiptMimeType = receiptMimeType;
        trans.history.push({
          action: 'Comprovante anexado pela Carla — aguardando conferência da Mila',
          timestamp: now,
        });
      } else {
        if (!amountCents || amountCents <= 0) {
          res.status(400).json({ error: 'Informe o valor do comprovante para registrar como pendente de conferência.' });
          return;
        }
        const trans: FinancialTransaction = {
          id: `tx-${Date.now()}`,
          orderId: id,
          type: 'receita_cliente',
          amountCents,
          status: 'previsto',
          dueDate: now.slice(0, 10),
          description: description || 'Comprovante recebido via Carla — aguardando conferência financeira',
          receiptImageUrl,
          receiptMimeType,
          createdAt: now,
          history: [
            { action: 'Comprovante recebido pela Carla — aguardando conferência da Mila (não confirma pagamento)', timestamp: now },
          ],
        };
        order.financialData.transactions.push(trans);
      }

      order.updatedAt = now;
      order.auditHistory.unshift({
        id: `aud-${Date.now()}`,
        timestamp: now,
        actor: 'Carla (Atendimento ao Cliente)',
        stage: 'Comprovante Recebido',
        action: 'Comprovante anexado — aguardando conferência da Mila',
        details: 'Recebimento de comprovante não confirma pagamento automaticamente.',
      });
      saveStore(store);
      broadcastRealtimeEvent({
        type: 'attendance:updated',
        timestamp: now,
        sourceStationName: 'Carla (Atendimento ao Cliente)',
        attendance: order,
      });
      res.json({ ok: true, order });
    } catch (error) {
      console.error('Erro ao anexar comprovante:', error);
      res.status(500).json({ error: 'Erro ao anexar comprovante.' });
    }
  });

  // Classificar Pedido (Reforma/Fabricação)
  app.post('/api/orders/categorize', (req, res) => {
    try {
      const store = loadStore();
      const { orderId, orderType, assignedDesk } = req.body as { orderId: string, orderType: 'Reforma' | 'Fabricação', assignedDesk: DepartmentId };
      const order = store.attendances.find(a => a.id === orderId);
      if (!order) {
        res.status(404).json({ error: 'Pedido não encontrado' });
        return;
      }
      order.orderType = orderType;
      order.currentDesk = assignedDesk;
      order.updatedAt = new Date().toISOString();
      saveStore(store);
      res.json({ ok: true, order });
    } catch (error) {
      res.status(500).json({ error: 'Erro ao classificar pedido.' });
    }
  });

  // Páginas públicas exigidas pela Meta pra publicar o app (Política de Privacidade e
  // Termos de Serviço) — conteúdo real e específico deste sistema (não genérico/fictício),
  // já que ele processa conversas de clientes via WhatsApp integrado e fotos de produtos.
  app.get('/privacidade', (_req, res) => {
    res.type('html').send(`<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><title>Política de Privacidade — Castros Interiores</title>
<style>body{font-family:system-ui,sans-serif;max-width:700px;margin:40px auto;padding:0 20px;line-height:1.6;color:#181512}h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:1.5rem}</style></head>
<body>
<h1>Política de Privacidade — Castros Interiores</h1>
<p>Este sistema é uma ferramenta interna de gestão da Castros Interiores (atendimento, orçamentos, fabricação, produção e vendas), usada apenas pela equipe da empresa.</p>
<h2>Quais dados tratamos</h2>
<p>Dados de contato e conversas de clientes recebidas pelo WhatsApp oficial da empresa (nome, telefone, mensagens trocadas), fotos de produtos e móveis enviadas por clientes ou pela equipe, e dados de pedidos/orçamentos.</p>
<h2>Como usamos</h2>
<p>Esses dados são usados exclusivamente para atender pedidos de orçamento, fabricação e reforma de estofados, e para divulgação dos produtos e serviços da empresa. Nunca são vendidos nem compartilhados com terceiros fora das integrações oficiais necessárias (WhatsApp/Meta) para o próprio atendimento.</p>
<h2>Retenção e exclusão</h2>
<p>Os dados ficam armazenados enquanto o atendimento/relacionamento com o cliente estiver ativo. Para solicitar exclusão dos seus dados, entre em contato pelo WhatsApp oficial da empresa.</p>
<h2>Contato</h2>
<p>Dúvidas sobre esta política: contato via WhatsApp oficial da Castros Interiores.</p>
</body></html>`);
  });
  app.get('/termos', (_req, res) => {
    res.type('html').send(`<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="UTF-8"><title>Termos de Serviço — Castros Interiores</title>
<style>body{font-family:system-ui,sans-serif;max-width:700px;margin:40px auto;padding:0 20px;line-height:1.6;color:#181512}h1{font-size:1.4rem}h2{font-size:1.1rem;margin-top:1.5rem}</style></head>
<body>
<h1>Termos de Serviço — Castros Interiores</h1>
<p>Este sistema é uma ferramenta interna de gestão da Castros Interiores, empresa de reforma e fabricação de estofados (sofás, poltronas, cadeiras e afins), usada pela própria equipe para atendimento ao cliente, orçamentos, produção e vendas.</p>
<h2>Uso do atendimento via WhatsApp</h2>
<p>Ao entrar em contato pelo WhatsApp oficial da Castros Interiores, o cliente concorda em trocar mensagens com a equipe (humana ou assistida por automação) para fins de orçamento, atendimento e acompanhamento do seu pedido.</p>
<h2>Limitação</h2>
<p>As informações fornecidas pelo sistema (orçamentos, prazos, condições) estão sujeitas a confirmação final da equipe responsável antes de qualquer compromisso comercial.</p>
<h2>Contato</h2>
<p>Dúvidas sobre estes termos: contato via WhatsApp oficial da Castros Interiores.</p>
</body></html>`);
  });

  // Vite middleware in development or static files in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  // O Cloud Run injeta a porta real via variável de ambiente PORT — sem isso, o
  // servidor sempre escutaria em 3000 e o deploy falharia na checagem de saúde.
  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor Castros Interiores rodando na porta ${PORT}`);
  });
}

startServer();
