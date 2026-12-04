import {
  AttendanceRecord,
  AttendanceStage,
  NegotiationResult,
  FulfillmentStage,
  AttendanceClosureFinancialSnapshot,
  DepartmentId,
  FinancialTransaction,
} from '../types';

// ============================================================================
// Rótulos compartilhados (servidor + frontend) para exibir os novos estados.
// ============================================================================

export const DESK_LABELS: Record<DepartmentId, string> = {
  carla_atendimento: 'Carla (Atendimento)',
  pedro_avaliacao: 'Pedro (Avaliação)',
  lucas_projetos: 'Lucas (Projetos & Fabricação)',
  ana_compras: 'Ana (Compras)',
  mila_financeiro: 'Mila (Financeiro)',
  castro_estrategia: 'Castro (Estratégia)',
  julia_marketing: 'Júlia (Marketing)',
  supervisora_geral: 'Helena (Supervisora)',
  tapeceiro_tecnico: 'Tapeceiro Técnico',
  juliano_vendas: 'Juliano (Vendas)',
  henrique_producao: 'Henrique (Produção)',
};

export const ATTENDANCE_STAGE_LABELS: Record<AttendanceStage, string> = {
  em_andamento: 'Em andamento',
  aguardando_cliente: 'Aguardando cliente',
  aguardando_equipe: 'Aguardando equipe',
  encerrado: 'Encerrado',
};

export const NEGOTIATION_RESULT_LABELS: Record<NegotiationResult, string> = {
  em_negociacao: 'Em negociação',
  venda_confirmada: 'Venda confirmada',
  orcamento_recusado: 'Orçamento recusado',
  cliente_desistiu: 'Cliente desistiu',
  encerrado_sem_venda: 'Encerrado sem venda',
  sem_retorno_encerrado: 'Sem retorno, encerrado conforme regra',
  informativo_sem_negociacao: 'Atendimento informativo, sem negociação',
};

export const FULFILLMENT_STAGE_LABELS: Record<FulfillmentStage, string> = {
  aguardando_aprovacao: 'Aguardando aprovação',
  materiais: 'Materiais',
  producao: 'Produção',
  entrega: 'Entrega',
  concluido: 'Concluído',
};

// Resultados que só existem como classificação escolhida no momento do
// encerramento (nunca aparecem como resultado "vivo" antes disso).
export const CLOSURE_ONLY_NEGOTIATION_RESULTS: NegotiationResult[] = [
  'cliente_desistiu',
  'encerrado_sem_venda',
  'sem_retorno_encerrado',
  'informativo_sem_negociacao',
];

// ============================================================================
// ATENDIMENTO — estágio derivado, nunca armazenado (exceto o próprio
// `closure`, que é a única informação realmente nova).
// ============================================================================

export function deriveAttendanceStage(a: AttendanceRecord): AttendanceStage {
  if (a.closure) return 'encerrado';

  // Aguardando decisão/retorno do cliente — mesmos sinais já usados em
  // BudgetData/OrderNegotiation/OrderFinancialData e no deskStatus.
  const awaitingClientDecision =
    (a.negotiation && !a.negotiation.clientDecision) ||
    (a.budget?.confirmedByResponsible && a.budget.sellingPriceCents != null && !a.budget.clientDecision) ||
    (a.financialData?.confirmedByResponsible && !a.financialData.clientDecision) ||
    a.deskStatus === 'aguardando_negociacao_cliente' ||
    a.deskStatus === 'aguardando_informacao';
  if (awaitingClientDecision) return 'aguardando_cliente';

  // Aguardando alguma mesa interna agir (fila, aprovação interna, devolvido p/ correção).
  if (
    a.deskStatus === 'aguardando_aprovacao' ||
    a.deskStatus === 'na_fila' ||
    a.deskStatus === 'devolvido_correcao' ||
    a.deskStatus === 'novo'
  ) {
    return 'aguardando_equipe';
  }

  return 'em_andamento';
}

// ============================================================================
// RESULTADO DA NEGOCIAÇÃO — antes do encerramento, sempre derivado dos campos
// de decisão já existentes. Depois do encerramento, é a classificação
// congelada escolhida por quem finalizou.
// ============================================================================

export function getLiveNegotiationResult(a: AttendanceRecord): NegotiationResult {
  if (a.closure) return a.closure.negotiationResult;

  const decision = a.negotiation?.clientDecision ?? a.financialData?.clientDecision ?? a.budget?.clientDecision;
  if (decision === 'aceito') return 'venda_confirmada';
  if (decision === 'recusado') return 'orcamento_recusado';
  return 'em_negociacao';
}

// ============================================================================
// EXECUÇÃO DO PEDIDO — só aplicável quando há venda confirmada (viva ou
// congelada no encerramento). Sempre derivada best-effort da mesa atual e da
// confirmação de entrega: nunca um campo próprio, pra não poder ficar
// desatualizada por esquecimento manual.
// ============================================================================

export function deriveFulfillmentStage(a: AttendanceRecord): FulfillmentStage | null {
  const result = getLiveNegotiationResult(a);
  if (result !== 'venda_confirmada') return null;

  if (a.delivery?.confirmedAt) return 'concluido';
  if (a.currentDesk === 'ana_compras' || a.currentDesk === 'mila_financeiro') return 'materiais';
  if (
    a.currentDesk === 'pedro_avaliacao' ||
    a.currentDesk === 'lucas_projetos' ||
    a.currentDesk === 'tapeceiro_tecnico' ||
    a.currentDesk === 'henrique_producao'
  ) {
    return 'producao';
  }
  if (a.currentDesk === 'supervisora_geral') return 'entrega';
  return 'aguardando_aprovacao';
}

// ============================================================================
// SITUAÇÃO FINANCEIRA — une os dois registros reais já existentes
// (OrderFinancialData.transactions, usado pelo relatório da fábrica/Mila, e
// OrderNegotiation.transactions, usado pelo painel de negociação/pagamentos).
// Causa raiz encontrada: um pagamento registrado por um dos dois caminhos
// nunca aparecia no outro — esta função é o ponto único de leitura que
// corrige isso sem apagar nem migrar nenhum dos dois.
// ============================================================================

export function getAllOrderFinancialTransactions(a: AttendanceRecord): FinancialTransaction[] {
  const fromFinancialData = a.financialData?.transactions || [];
  const fromNegotiation = a.negotiation?.transactions || [];
  const seen = new Set<string>();
  const merged: FinancialTransaction[] = [];
  for (const t of [...fromFinancialData, ...fromNegotiation]) {
    if (seen.has(t.id)) continue;
    seen.add(t.id);
    merged.push(t);
  }
  return merged;
}

// Cada "evento de caixa" realizado conta na sua própria data — um lançamento
// com pagamentos parciais conta como vários eventos, um por parcela paga
// (mesmo princípio já usado em getRealizedCashEvents no servidor).
export function getRealizedCashEventsFor(t: FinancialTransaction): Array<{ amountCents: number; date: string | undefined }> {
  if (t.payments && t.payments.length > 0) {
    return t.payments.map((p) => ({ amountCents: p.amountCents, date: p.paidDate }));
  }
  if (t.status === 'realizado') {
    return [{ amountCents: t.amountCents, date: t.paidDate || t.dueDate }];
  }
  return [];
}

// Valor vendido — prioriza o preço explicitamente negociado/aprovado com o
// cliente; nunca inventa um valor quando nenhum dos campos existentes tem um.
export function resolveSaleValueCents(a: AttendanceRecord): number | null {
  if (a.negotiation?.finalPriceCents != null) return a.negotiation.finalPriceCents;
  if (a.financialData?.approvedSellingPriceCents != null) return a.financialData.approvedSellingPriceCents;
  if (a.financialData?.finalContractPriceCents != null) return a.financialData.finalContractPriceCents;
  if (a.budget?.sellingPriceCents != null) return a.budget.sellingPriceCents;
  if (a.itemizedBudget?.totalSellingPriceCents != null) return a.itemizedBudget.totalSellingPriceCents;
  return null;
}

// Data em que a venda foi de fato confirmada pelo cliente — usada pelo
// relatório mensal pra atribuir a venda ao mês certo (nunca o mês da leitura
// atual). Sem essa data conhecida, o relatório marca "data de confirmação
// desconhecida" em vez de chutar o mês corrente.
export function resolveSaleConfirmationDate(a: AttendanceRecord): string | null {
  return (
    a.negotiation?.clientDecisionAt ??
    a.financialData?.clientDecisionAt ??
    a.budget?.clientDecisionAt ??
    (a.closure?.negotiationResult === 'venda_confirmada' ? a.closure.effectiveClosedAt : null) ??
    null
  );
}

export function computeOrderFinancialSnapshot(a: AttendanceRecord, asOfDate?: string): AttendanceClosureFinancialSnapshot {
  // Um orçamento/negociação PROPOSTO só vira "valor vendido" quando realmente
  // aceito (venda_confirmada) ou ainda em negociação aberta (valor proposto,
  // informativo). Uma vez recusado/desistido/encerrado sem venda — vivo ou já
  // congelado no encerramento — o preço proposto nunca mais aparece como se
  // fosse uma venda real, nem gera um falso "saldo a receber".
  const result = a.closure ? a.closure.negotiationResult : getLiveNegotiationResult(a);
  const isConfirmedNonSale = result !== 'venda_confirmada' && result !== 'em_negociacao';
  const saleValueCents = isConfirmedNonSale ? null : resolveSaleValueCents(a);
  const transactions = getAllOrderFinancialTransactions(a);

  const isRevenue = (t: FinancialTransaction) => t.type === 'receita_cliente';
  const isRefund = (t: FinancialTransaction) => t.type === 'estorno_cliente';

  const sumEvents = (txs: FinancialTransaction[]) =>
    txs.reduce((sum, t) => {
      const events = getRealizedCashEventsFor(t);
      const filtered = asOfDate ? events.filter((ev) => !ev.date || ev.date <= asOfDate) : events;
      return sum + filtered.reduce((s, ev) => s + ev.amountCents, 0);
    }, 0);

  const totalReceivedCents = sumEvents(transactions.filter(isRevenue));
  const totalRefundedCents = sumEvents(transactions.filter(isRefund));
  const hasCancellationOrRefund = transactions.some(isRefund) || a.closure?.negotiationResult === 'encerrado_sem_venda';

  const netReceivedCents = Math.max(0, totalReceivedCents - totalRefundedCents);
  const balanceDueCents = saleValueCents != null ? Math.max(0, saleValueCents - netReceivedCents) : null;

  return {
    saleValueCents,
    totalReceivedCents: netReceivedCents,
    balanceDueCents,
    hasCancellationOrRefund,
  };
}

// ============================================================================
// Validação do encerramento — impede encerramentos incompletos, com mensagens
// claras sobre o que falta (nunca um booleano genérico).
// ============================================================================

export interface FinalizeAttendanceInput {
  negotiationResult: NegotiationResult;
  summary: string;
  reason?: string;
  nextAction?: string;
  effectiveClosedAt?: string | null;
  effectiveClosedAtUnknown?: boolean;
  closedBy: string;
}

export function validateFinalizeInput(a: AttendanceRecord, input: FinalizeAttendanceInput): string[] {
  const missing: string[] = [];

  if (!input.negotiationResult) missing.push('Resultado da negociação.');
  if (!input.summary || !input.summary.trim()) missing.push('Resumo de como o atendimento terminou.');
  if (!input.closedBy || !input.closedBy.trim()) missing.push('Responsável pelo encerramento.');

  if (!input.effectiveClosedAtUnknown && (!input.effectiveClosedAt || !input.effectiveClosedAt.trim())) {
    missing.push(
      'Data efetiva do encerramento (ou marque explicitamente que a data real não é conhecida).'
    );
  }

  if (input.negotiationResult !== 'venda_confirmada' && input.negotiationResult !== 'informativo_sem_negociacao') {
    if (!input.reason || !input.reason.trim()) {
      missing.push('Motivo, obrigatório quando não houve venda.');
    }
  }

  if (input.negotiationResult === 'venda_confirmada') {
    if (resolveSaleValueCents(a) == null) {
      missing.push(
        'Valor da venda não encontrado em nenhum orçamento/negociação aprovado. Confirme o orçamento antes de finalizar como venda.'
      );
    }
  }

  return missing;
}

// ============================================================================
// Fuso horário da empresa — mês de competência (YYYY-MM) de uma data ISO,
// calculado no fuso configurado (nunca em UTC puro, que pode jogar um evento
// de fim/início de mês pro mês vizinho).
// ============================================================================

export function monthKeyInTimeZone(dateIso: string | undefined | null, timeZone: string): string | null {
  if (!dateIso) return null;
  // Uma data "pura" (YYYY-MM-DD, sem hora) — como a que vem de <input type="date">
  // ao registrar a data efetiva do encerramento — já é um dia calendário sem
  // ambiguidade de fuso: "2026-12-01" é 1º de dezembro, ponto. Interpretar isso
  // como meia-noite UTC e só então converter pro fuso da empresa jogaria o dia
  // pro mês ANTERIOR em qualquer fuso com offset negativo (ex.: America/Sao_Paulo),
  // que é exatamente o bug que este caso evita.
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) {
    return dateIso.slice(0, 7);
  }
  const d = new Date(dateIso);
  if (isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(d);
  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  if (!year || !month) return null;
  return `${year}-${month}`;
}

// Deslocamento (minutos) tal que horário_local = instante_utc + offsetMinutes.
// Para America/Sao_Paulo (UTC-3), offsetMinutes = -180. Calculado no instante
// aproximado informado — correto pra qualquer fuso sem DST (caso do Brasil,
// que não tem horário de verão desde 2019); não é exato no instante exato de
// uma transição de DST em fusos que ainda a usam.
function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  const asIfLocalDigitsWereUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second')
  );
  return Math.round((asIfLocalDigitsWereUtc - date.getTime()) / 60000);
}

// Converte "meia-noite local do dia informado, no fuso da empresa" pro
// instante UTC real correspondente. month1 é 1-indexado e pode vir >12 (ex.:
// 13 = janeiro do ano seguinte) — Date.UTC normaliza esse overflow sozinho.
function localMidnightToUtc(year: number, month1: number, day: number, timeZone: string): Date {
  const naiveUtc = Date.UTC(year, month1 - 1, day, 0, 0, 0);
  const offsetMinutes = getTimeZoneOffsetMinutes(new Date(naiveUtc), timeZone);
  return new Date(naiveUtc - offsetMinutes * 60000);
}

export function startOfMonthInTimeZone(monthKey: string, timeZone: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  return localMidnightToUtc(Number(yearStr), Number(monthStr), 1, timeZone).toISOString();
}

// Último instante (ISO, UTC) do mês informado, no fuso da empresa — usado pra
// calcular "a situação no encerramento daquele mês" sem substituir o
// histórico pelo estado atual.
export function endOfMonthInTimeZone(monthKey: string, timeZone: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const nextMonthMidnightUtc = localMidnightToUtc(Number(yearStr), Number(monthStr) + 1, 1, timeZone);
  return new Date(nextMonthMidnightUtc.getTime() - 1).toISOString();
}

export const DEFAULT_COMPANY_TIME_ZONE = 'America/Sao_Paulo';
