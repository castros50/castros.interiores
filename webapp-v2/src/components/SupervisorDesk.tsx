import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  FolderOpen,
  Calendar,
  Package,
  Megaphone,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Send,
  UserCheck,
  Bell,
  ArrowRight,
  TrendingUp,
  FileCheck,
  RotateCcw,
  RefreshCw,
  Search,
  XCircle,
  PauseCircle,
  PlayCircle,
  ListChecks,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  AttendanceRecord,
  MaterialCatalogItem,
  SharedOfficeData,
  JuliaDepartmentData,
  DepartmentId,
  OrderHandoffEntry,
  WorkshopSettings,
  BackgroundTask,
  AgentChatMessage,
  PaidAdBudgetProposal,
  ProductionOrder,
  ReadyMadeProduct,
} from '../types';
import { formatCurrencyBRL } from '../utils/calculations';
import {
  ATTENDANCE_STAGE_LABELS,
  NEGOTIATION_RESULT_LABELS,
  FULFILLMENT_STAGE_LABELS,
  deriveAttendanceStage,
  getLiveNegotiationResult,
  deriveFulfillmentStage,
} from '../utils/attendanceLifecycle';
import { AgentVoiceTextChat } from './AgentVoiceTextChat';
import { AgentPortrait } from './AgentPortrait';

const DESK_LABELS: Record<DepartmentId, string> = {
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

const TASK_STATUS_LABELS: Record<string, string> = {
  aguardando_aprovacao: 'Aguardando Aprovação',
  na_fila: 'Na Fila',
  executando: 'Executando',
  concluida: 'Concluída',
  falhou: 'Falhou',
  cancelada: 'Cancelada',
};

// Exibição de horários sempre no fuso de Fortaleza (America/Fortaleza), conforme
// pedido — os dados ficam armazenados em ISO/UTC, só a exibição muda.
const formatFortalezaDateTime = (iso?: string): string => {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString('pt-BR', {
      timeZone: 'America/Fortaleza',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
};

// "Há quanto tempo" sem mudança de mesa/status — usa updatedAt, que já existe em
// todo AttendanceRecord. Não precisa de campo novo: só torna visível o que já
// está salvo, pra Helena identificar rápido onde um pedido está parado.
const formatTimeSinceUpdate = (iso?: string): string => {
  if (!iso) return '—';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return '—';
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 60) return `há ${diffMinutes} min`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `há ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `há ${diffDays} dia(s)`;
};

const isTodayInFortaleza = (iso?: string): boolean => {
  if (!iso) return false;
  try {
    const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
    const dateKey = new Date(iso).toLocaleDateString('en-CA', { timeZone: 'America/Fortaleza' });
    return todayKey === dateKey;
  } catch {
    return false;
  }
};

interface SupervisorDeskProps {
  attendances: AttendanceRecord[];
  materialsCatalog: MaterialCatalogItem[];
  settings: WorkshopSettings;
  officeData?: SharedOfficeData | null;
  juliaData?: JuliaDepartmentData | null;
  onUpdateAttendance: (updated: AttendanceRecord) => void;
  onNavigateTab: (tab: any) => void;
  onRequestHandoff?: (orderId: string, toDesk: DepartmentId, reason: string) => void;
  onOpenOrder?: (attendanceId: string) => void;
  onOpenOrderWorkflow?: (attendanceId: string) => void;
  onJumpToStep?: (step: number) => void;
  className?: string;
}

export const SupervisorDesk: React.FC<SupervisorDeskProps> = ({
  attendances,
  materialsCatalog,
  settings,
  officeData,
  juliaData,
  onUpdateAttendance,
  onNavigateTab,
  onRequestHandoff,
  onOpenOrder,
  onOpenOrderWorkflow,
  onJumpToStep,
  className = '',
}) => {
  const handleOpenAttendance = onOpenOrder || onOpenOrderWorkflow;
  const [activeTab, setActiveTab] = useState<
    'painel' | 'pedidos' | 'campanhas' | 'compras' | 'automacao' | 'chat' | 'relatorio'
  >('painel');
  const [searchTerm, setSearchTerm] = useState('');

  // --- Relatório Mensal (ver /api/reports/monthly) — sempre dados reais do
  // servidor, calculados no fuso horário da empresa, nunca o estado atual no
  // lugar do histórico de um mês já encerrado.
  const [reportMonth, setReportMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [monthlyReport, setMonthlyReport] = useState<any>(null);
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [expandedReportSection, setExpandedReportSection] = useState<string | null>(null);

  const loadMonthlyReport = useCallback(async (month: string) => {
    setIsLoadingReport(true);
    setReportError(null);
    try {
      const res = await fetch(`/api/reports/monthly?month=${month}`);
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setReportError(data.error || 'Erro ao carregar o relatório mensal.');
        return;
      }
      setMonthlyReport(data);
    } catch {
      setReportError('Falha de rede ao carregar o relatório mensal.');
    } finally {
      setIsLoadingReport(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'relatorio') {
      loadMonthlyReport(reportMonth);
    }
  }, [activeTab, reportMonth, loadMonthlyReport]);

  // Pendências pós-venda e de confirmação de encerramento — direto dos
  // atendimentos já carregados (sem fetch extra): Helena precisa ver onde o
  // processo está travado, mesmo depois do atendimento comercial encerrado.
  const closurePendencies = attendances.filter((a) => a.closurePendency && !a.closure);
  // Matéria-prima sem vínculo real com o catálogo (ver resolveMaterialCatalogLink
  // em server.ts) — nunca deixa o pedido de compra seguir com preço inventado;
  // Mila precisa cadastrar o item real ou confirmar a correspondência.
  const materialCatalogPendencies = attendances.filter((a) => a.materialCatalogPendency);
  const postSalePendencies = attendances.filter((a) => {
    const stage = deriveFulfillmentStage(a);
    return stage != null && stage !== 'concluido';
  });

  // --- Automação & Tarefas (seção real, nunca simulada — ver /api/tasks e
  // /api/chat/history no servidor) ---
  const [backgroundTasks, setBackgroundTasks] = useState<BackgroundTask[]>([]);
  const [agentChatsByDesk, setAgentChatsByDesk] = useState<Record<string, AgentChatMessage[]>>({});
  const [isLoadingAutomation, setIsLoadingAutomation] = useState(false);
  const [automationSettings, setAutomationSettings] = useState<WorkshopSettings>(settings);
  const [isTogglingAutomation, setIsTogglingAutomation] = useState(false);

  // --- Anúncios pagos aguardando aprovação de orçamento (ver /api/julia/paid-ads/*) ---
  const [paidAdProposals, setPaidAdProposals] = useState<PaidAdBudgetProposal[]>([]);
  const [paidAdActionTarget, setPaidAdActionTarget] = useState<{ id: string; action: 'approve' | 'reject' | 'retry' } | null>(
    null
  );
  const [paidAdActorName, setPaidAdActorName] = useState('');
  const [paidAdActionNotes, setPaidAdActionNotes] = useState('');
  const [isSubmittingPaidAdAction, setIsSubmittingPaidAdAction] = useState(false);

  // --- Henrique (produção pra estoque) — ordens de produção e produtos
  // prontos, sempre dados reais vindos do servidor (nunca simulados aqui).
  const [productionOrders, setProductionOrders] = useState<ProductionOrder[]>([]);
  const [readyMadeProducts, setReadyMadeProducts] = useState<ReadyMadeProduct[]>([]);
  const [isLoadingHenrique, setIsLoadingHenrique] = useState(false);

  useEffect(() => {
    setAutomationSettings(settings);
  }, [settings]);

  const loadHenriqueData = useCallback(async () => {
    setIsLoadingHenrique(true);
    try {
      const [henriqueRes, julianoRes] = await Promise.all([
        fetch('/api/henrique/production-orders'),
        fetch('/api/juliano/products'),
      ]);
      if (henriqueRes.ok) {
        const henriqueJson = await henriqueRes.json();
        if (henriqueJson.ok) setProductionOrders(henriqueJson.henriqueData?.productionOrders || []);
      }
      if (julianoRes.ok) {
        const julianoJson = await julianoRes.json();
        if (julianoJson.ok) setReadyMadeProducts(julianoJson.products || []);
      }
    } catch {
      // painel segue mostrando o último dado carregado — sem fingir sucesso
    } finally {
      setIsLoadingHenrique(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'compras') {
      loadHenriqueData();
    }
  }, [activeTab, loadHenriqueData]);

  const loadAutomationData = useCallback(async () => {
    setIsLoadingAutomation(true);
    try {
      const [tasksRes, chatRes, juliaRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/chat/history'),
        fetch('/api/julia'),
      ]);
      if (tasksRes.ok) {
        const tasksData = await tasksRes.json();
        if (tasksData.ok) setBackgroundTasks(tasksData.tasks || []);
      }
      if (chatRes.ok) {
        const chatData = await chatRes.json();
        if (chatData.ok) setAgentChatsByDesk(chatData.agentChats || {});
      }
      if (juliaRes.ok) {
        const juliaData = await juliaRes.json();
        if (juliaData.ok) setPaidAdProposals(juliaData.juliaData?.paidAdProposals || []);
      }
    } catch {
      // painel segue mostrando o último dado carregado — sem fingir sucesso
    } finally {
      setIsLoadingAutomation(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'automacao') {
      loadAutomationData();
    }
  }, [activeTab, loadAutomationData]);

  const handleCancelTask = async (taskId: string) => {
    try {
      const res = await fetch(`/api/tasks/${taskId}/cancel`, { method: 'POST' });
      if (res.ok) {
        await loadAutomationData();
      }
    } catch {
      // mantém o estado anterior visível em caso de falha de rede
    }
  };

  // Aprovar/rejeitar uma proposta de orçamento de anúncio pago — sempre uma
  // ação humana explícita, com nome de quem decidiu obrigatório; nunca chamado
  // pelo chat da Júlia.
  const handleSubmitPaidAdAction = async () => {
    if (!paidAdActionTarget) return;
    if (!paidAdActorName.trim()) return;
    setIsSubmittingPaidAdAction(true);
    try {
      const endpoint = `/api/julia/paid-ads/${paidAdActionTarget.id}/${paidAdActionTarget.action}`;
      const bodyKey =
        paidAdActionTarget.action === 'approve'
          ? 'approvedBy'
          : paidAdActionTarget.action === 'retry'
          ? 'retriedBy'
          : 'rejectedBy';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [bodyKey]: paidAdActorName.trim(), notes: paidAdActionNotes.trim() }),
      });
      if (res.ok) {
        setPaidAdActionTarget(null);
        setPaidAdActorName('');
        setPaidAdActionNotes('');
        await loadAutomationData();
      }
    } catch {
      // mantém o estado anterior visível em caso de falha de rede
    } finally {
      setIsSubmittingPaidAdAction(false);
    }
  };

  const handleToggleAutomationPaused = async () => {
    setIsTogglingAutomation(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ automationPaused: !automationSettings.automationPaused }),
      });
      const data = await res.json();
      if (res.ok && data.ok) setAutomationSettings(data.settings);
    } finally {
      setIsTogglingAutomation(false);
    }
  };

  const handleToggleCarlaAutoReply = async () => {
    setIsTogglingAutomation(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          carlaAutoReply: {
            ...(automationSettings.carlaAutoReply || {}),
            enabled: !automationSettings.carlaAutoReply?.enabled,
            updatedAt: new Date().toISOString(),
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) setAutomationSettings(data.settings);
    } finally {
      setIsTogglingAutomation(false);
    }
  };

  // Retoma o atendimento automático de UM atendimento específico que foi pausado
  // automaticamente (reclamação detectada, mesmo que falso positivo) — sem isso,
  // a conversa fica travada pra sempre sem nenhuma tela pra desfazer.
  const [resumingConversationId, setResumingConversationId] = useState<string | null>(null);
  const handleResumeConversation = async (attendanceId: string) => {
    setResumingConversationId(attendanceId);
    try {
      const res = await fetch(`/api/settings/carla-auto-reply/resume/${attendanceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumedBy: 'Helena (Mesa Supervisora)' }),
      });
      const data = await res.json();
      if (res.ok && data.ok) setAutomationSettings(data.settings);
    } finally {
      setResumingConversationId(null);
    }
  };

  // Última atividade real por mesa (última mensagem registrada no chat da mesa).
  const lastActivityByDesk = useMemo(() => {
    const result: Partial<Record<DepartmentId, AgentChatMessage>> = {};
    for (const deskId of Object.keys(DESK_LABELS) as DepartmentId[]) {
      const msgs = agentChatsByDesk[deskId] || [];
      if (msgs.length > 0) {
        result[deskId] = msgs[msgs.length - 1];
      }
    }
    return result;
  }, [agentChatsByDesk]);

  // Resumo do dia (fuso America/Fortaleza) a partir de registros reais — nunca
  // inventa atividade quando não houver nada registrado hoje.
  const todaySummary = useMemo(() => {
    const tasksToday = backgroundTasks.filter((t) => isTodayInFortaleza(t.createdAt));
    const completedToday = tasksToday.filter((t) => t.status === 'concluida').length;
    const failedToday = tasksToday.filter((t) => t.status === 'falhou').length;
    const pendingToday = tasksToday.filter((t) => t.status === 'na_fila' || t.status === 'executando').length;
    let messagesToday = 0;
    for (const msgs of Object.values(agentChatsByDesk)) {
      messagesToday += msgs.filter((m) => isTodayInFortaleza(m.timestamp)).length;
    }
    const hasAnyActivity = tasksToday.length > 0 || messagesToday > 0;
    return { completedToday, failedToday, pendingToday, messagesToday, hasAnyActivity, totalTasksToday: tasksToday.length };
  }, [backgroundTasks, agentChatsByDesk]);

  // Cálculos para o Gráfico de Atendimentos por Mês
  const last12MonthsData = useMemo(() => {
    const now = new Date();
    const data: { name: string; count: number }[] = [];
    
    for (let i = 11; i >= 0; i--) {
      const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthName = monthDate.toLocaleString('pt-BR', { month: 'short' });
      
      const count = attendances.filter((a) => {
        const createdAt = new Date(a.createdAt);
        return (
          createdAt.getMonth() === monthDate.getMonth() &&
          createdAt.getFullYear() === monthDate.getFullYear()
        );
      }).length;
      
      data.push({ name: monthName, count });
    }
    return data;
  }, [attendances]);

  // Modal para Cobrar Retorno / Enviar Recado Formal
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [targetOrder, setTargetOrder] = useState<AttendanceRecord | null>(null);
  const [reminderAgent, setReminderAgent] = useState<DepartmentId>('lucas_projetos');
  const [reminderMessage, setReminderMessage] = useState('');
  const [reminderDeadline, setReminderDeadline] = useState('Hoje até 17h');
  const [isSendingReminder, setIsSendingReminder] = useState(false);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // Modal para Homologar / Aprovar Decisão Pendente
  const [approvalModalOpen, setApprovalModalOpen] = useState(false);
  const [orderToApprove, setOrderToApprove] = useState<AttendanceRecord | null>(null);
  const [approvalType, setApprovalType] = useState<'tecnica' | 'orcamento'>('tecnica');
  const [approvalNotes, setApprovalNotes] = useState('');
  const [isApproving, setIsApproving] = useState(false);

  // Cálculos de Status em Tempo Real
  const totalOrders = attendances.length;
  const manufacturingOrders = attendances.filter((a) => a.orderType === 'Fabricação');
  const reformOrders = attendances.filter((a) => a.orderType !== 'Fabricação');

  // Pedidos com aprovações pendentes
  const pendingApprovalOrders = attendances.filter(
    (a) =>
      (a.orderType === 'Fabricação' && !a.manufacturingData?.responsibleApproval?.approved) ||
      (a.budget && !a.budget.confirmedByResponsible) ||
      a.deskStatus === 'aguardando_aprovacao'
  );

  // Materiais com estoque baixo ou a comprar
  const criticalMaterials = materialsCatalog.filter((m) => {
    const available = (m.physicalStock || 0) - (m.reservedStock || 0);
    return available <= 2;
  });

  // Campanhas ativas da Júlia
  const scheduledCampaigns = juliaData?.campaigns || [];

  // Enviar cobrança de retorno formal / recado
  const handleSendReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderMessage.trim()) return;

    setIsSendingReminder(true);
    try {
      const now = new Date().toISOString();
      const order = targetOrder || attendances[0];

      if (order) {
        const handoffNotice: OrderHandoffEntry = {
          id: `rem-${Date.now()}`,
          orderId: order.id,
          orderNumber: order.attendanceNumber,
          fromDesk: 'supervisora_geral',
          fromAgentName: 'Helena (Supervisora)',
          toDesk: reminderAgent,
          toAgentName: reminderAgent.replace(/_/g, ' '),
          timestamp: now,
          reason: `COBRANÇA DE RETORNO / RECADO FORMAL DA SUPERVISÃO: ${reminderMessage}`,
          summaryOfCompletedWork: `Supervisora Helena cobrou retorno com prazo: ${reminderDeadline}`,
          pendingItems: ['Atendimento prioritário solicitado pela supervisão'],
          expectedNextAction: 'Retorno formal ou conclusão da pendência pelo responsável',
          documentVersion: 'v-supervisao',
          status: 'pendente_retorno',
        };

        const updatedHistory = [...(order.handoffHistory || []), handoffNotice];
        const updatedOrder: AttendanceRecord = {
          ...order,
          handoffHistory: updatedHistory,
          updatedAt: now,
        };

        await onUpdateAttendance(updatedOrder);
      }

      setSuccessNotice(`Recado formal e cobrança de retorno registrados para a mesa selecionada.`);
      setTimeout(() => setSuccessNotice(null), 4000);
      setReminderModalOpen(false);
      setReminderMessage('');
    } catch (err) {
      alert(`Falha ao registrar cobrança de retorno: ${err instanceof Error ? err.message : 'Erro'}`);
    } finally {
      setIsSendingReminder(false);
    }
  };

  // Homologar Aprovação Formal da Supervisora
  const handleExecuteApproval = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderToApprove) return;

    setIsApproving(true);
    try {
      const now = new Date().toISOString();
      const order = { ...orderToApprove };

      if (approvalType === 'tecnica' && order.manufacturingData) {
        order.manufacturingData = {
          ...order.manufacturingData,
          technicalDraftStatus: 'aprovado_responsavel',
          responsibleApproval: {
            approved: true,
            approvedBy: 'Helena (Supervisora Geral)',
            approvedAt: now,
            version: order.manufacturingData.version || 'v1.0',
            notes: approvalNotes.trim() || 'Aprovado formalmente pela mesa de Supervisão Geral.',
          },
        };
      }

      if (approvalType === 'orcamento' && order.budget) {
        order.budget = {
          ...order.budget,
          confirmedByResponsible: true,
          responsibleName: 'Helena (Supervisora Geral)',
          confirmedAt: now,
        };
      }

      // Adicionar log na auditoria do pedido
      const auditEntry = {
        id: `aud-sup-${Date.now()}`,
        timestamp: now,
        actor: 'Helena (Supervisora Geral)',
        stage: 'Homologação e Governança',
        action: `Decisão de ${approvalType === 'tecnica' ? 'Projeto Técnico' : 'Orçamento'} Homologada`,
        details: approvalNotes || 'Validação formal concluída sem objeções.',
      };

      order.auditHistory = [...(order.auditHistory || []), auditEntry];
      order.deskStatus = 'em_andamento';
      order.updatedAt = now;

      await onUpdateAttendance(order);
      setSuccessNotice(`Aprovação formal do pedido ${order.attendanceNumber} homologada e registrada.`);
      setTimeout(() => setSuccessNotice(null), 4000);
      setApprovalModalOpen(false);
      setApprovalNotes('');
    } catch (err) {
      alert(`Falha na homologação: ${err instanceof Error ? err.message : 'Erro'}`);
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Banner de Identidade da Mesa Supervisora */}
      <div className="bg-[#181512] text-[#F9F6F0] rounded-xl border border-[#2E2722] p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <AgentPortrait
              deskId="supervisora_geral"
              name="Helena (Supervisora)"
              portraitUpdatedAt={settings.agentPortraitUpdatedAt?.supervisora_geral}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#2E2722] text-[#D8C5A3] border border-[#57534E]">
                  Mesa 8 — Supervisão Geral & Governança
                </span>
                <span className="text-xs text-[#E5DEC9]">
                  Responsável: <strong>Helena (Supervisora Central)</strong>
                </span>
              </div>
              <h2 className="text-xl font-serif-display font-bold text-white mt-1">
                Central de Governança, Prazos & Decisões
              </h2>
              <p className="text-xs text-[#A8A29E] max-w-2xl mt-0.5">
                Supervisão cruzada de todos os pedidos de reforma e fabricação, campanhas da Júlia e compras da Ana.
                Cobrança de retornos com registro auditável e homologação de aprovações técnicas e orçamentárias.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTargetOrder(attendances[0] || null);
                setReminderModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl bg-[#2E2722] hover:bg-[#3D352E] text-xs font-semibold text-white border border-[#57534E] flex items-center gap-1.5 shadow"
            >
              <Bell className="w-3.5 h-3.5 text-[#D8C5A3]" />
              <span>Cobrar Retorno / Enviar Recado</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className="px-4 py-2 rounded-xl bg-[#9A7138] hover:bg-[#845E2B] text-white text-xs font-semibold flex items-center gap-1.5 shadow"
            >
              <span>Conversar com a Supervisora</span>
            </button>
          </div>
        </div>
      </div>

      {/* Notificação de Sucesso */}
      {successNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 shadow-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* Tabs da Mesa Supervisora */}
      <div className="border-b border-[#E5DEC9] bg-[#FAF8F5] px-6 flex flex-wrap gap-2 pt-3 rounded-t-xl">
        {[
          { id: 'painel', label: '1. Painel Panorâmico & Prazos' },
          { id: 'pedidos', label: `2. Todos os Pedidos (${totalOrders})` },
          { id: 'campanhas', label: `3. Campanhas Marketing (${scheduledCampaigns.length})` },
          { id: 'compras', label: `4. Compras & Estoque Crítico (${criticalMaterials.length})` },
          { id: 'automacao', label: `5. Automação & Tarefas (${backgroundTasks.filter((t) => t.status === 'na_fila' || t.status === 'executando').length})` },
          { id: 'relatorio', label: `6. Relatório Mensal & Encerramentos (${closurePendencies.length})` },
          { id: 'chat', label: '7. Chat de Voz & Texto com Helena' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id as any)}
            className={`px-4 py-2.5 text-xs font-semibold rounded-t-lg transition-colors border-t border-x ${
              activeTab === t.id
                ? 'bg-white border-[#E5DEC9] border-b-white text-[#181512] -mb-px'
                : 'border-transparent text-[#6B6257] hover:text-[#181512] hover:bg-[#F3EFE6]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* CONTEÚDO DAS ABAS */}
      <div className="bg-white rounded-b-xl border border-t-0 border-[#E5DEC9] p-6 shadow-sm">
        {/* ABA 1: PAINEL PANORÂMICO */}
        {activeTab === 'painel' && (
          <div className="space-y-6">
            {/* Cartões de Indicadores */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                <span className="text-[10px] font-bold text-[#6B6257] uppercase tracking-wider">Total de Pedidos</span>
                <p className="text-2xl font-bold font-mono text-[#181512] mt-1">{totalOrders}</p>
                <p className="text-[11px] text-[#57534E] mt-1">
                  {manufacturingOrders.length} Fabricação · {reformOrders.length} Reforma
                </p>
              </div>

              <div className="p-5 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-[10px] font-bold text-amber-900 uppercase tracking-wider">Aprovações Pendentes</span>
                <p className="text-2xl font-bold font-mono text-amber-900 mt-1">{pendingApprovalOrders.length}</p>
                <p className="text-[11px] text-amber-800 mt-1">Aguardam homologação técnica ou de preço</p>
              </div>

              <div className="p-5 rounded-xl bg-purple-50 border border-purple-200">
                <span className="text-[10px] font-bold text-purple-900 uppercase tracking-wider">Campanhas no Calendário</span>
                <p className="text-2xl font-bold font-mono text-purple-900 mt-1">{scheduledCampaigns.length}</p>
                <p className="text-[11px] text-purple-800 mt-1">Divulgações programadas pela Júlia</p>
              </div>

              <div className="p-5 rounded-xl bg-red-50 border border-red-200">
                <span className="text-[10px] font-bold text-red-900 uppercase tracking-wider">Insumos em Alerta</span>
                <p className="text-2xl font-bold font-mono text-red-900 mt-1">{criticalMaterials.length}</p>
                <p className="text-[11px] text-red-800 mt-1">Estoque crítico no quadro de suprimentos</p>
              </div>
            </div>

            {/* Gráfico de Atendimentos por Mês */}
            <div className="p-5 rounded-xl bg-white border border-[#E5DEC9] shadow-sm">
              <h3 className="font-bold text-sm text-[#181512] mb-4">Atendimentos Abertos por Mês (Últimos 12 meses)</h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={last12MonthsData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EFECE6" />
                    <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis fontSize={12} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: '#F9F6F0' }}
                      contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    />
                    <Bar dataKey="count" fill="#9A7138" radius={[4, 4, 0, 0]} barSize={32} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Pedidos que aguardam aprovação formal */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-[#181512] flex items-center gap-2">
                <FileCheck className="w-4 h-4 text-[#9A7138]" />
                <span>Pedidos que Requerem Decisão ou Homologação da Supervisão</span>
              </h3>

              {pendingApprovalOrders.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] text-xs text-[#6B6257] text-center">
                  Nenhum pedido pendente de aprovação neste momento. Todos os fluxos estão em conformidade.
                </div>
              ) : (
                <div className="divide-y divide-[#EFECE6] border border-[#E5DEC9] rounded-xl overflow-hidden">
                  {pendingApprovalOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-4 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 hover:bg-[#FAF8F5] transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs text-[#9A7138]">{ord.attendanceNumber}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              ord.orderType === 'Fabricação'
                                ? 'bg-blue-100 text-blue-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {ord.orderType || 'Reforma'}
                          </span>
                          <span className="text-xs font-semibold text-[#181512]">{ord.clientName}</span>
                        </div>
                        <p className="text-xs text-[#57534E]">
                          Móvel: <strong>{ord.furnitureType}</strong> · Mesa atual:{' '}
                          <span className="font-semibold text-[#9A7138]">{ord.currentDesk || 'carla_atendimento'}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {ord.orderType === 'Fabricação' && !ord.manufacturingData?.responsibleApproval?.approved && (
                          <button
                            type="button"
                            onClick={() => {
                              setOrderToApprove(ord);
                              setApprovalType('tecnica');
                              setApprovalModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-xs font-semibold flex items-center gap-1 shadow"
                          >
                            <FileCheck className="w-3.5 h-3.5" />
                            <span>Homologar Ficha Técnica</span>
                          </button>
                        )}

                        {ord.budget && !ord.budget.confirmedByResponsible && (
                          <button
                            type="button"
                            onClick={() => {
                              setOrderToApprove(ord);
                              setApprovalType('orcamento');
                              setApprovalModalOpen(true);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-[#181512] hover:bg-[#2E2722] text-white text-xs font-semibold flex items-center gap-1 shadow"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Homologar Orçamento</span>
                          </button>
                        )}

                        {handleOpenAttendance && (
                          <button
                            type="button"
                            onClick={() => handleOpenAttendance(ord.id)}
                            className="px-3 py-1.5 rounded-lg border border-[#D6CFC5] text-xs font-medium text-[#181512] hover:bg-[#FAF8F5]"
                          >
                            Ver Fluxo Completo
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 2: TODOS OS PEDIDOS & PRAZOS */}
        {activeTab === 'pedidos' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold text-sm text-[#181512]">Auditoria Geral de Pedidos em Aberto</h3>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Filtrar por cliente, número ou móvel..."
                className="w-72 p-2 rounded-lg border border-[#D6CFC5] text-xs bg-[#FAF8F5]"
              />
            </div>

            <div className="border border-[#E5DEC9] rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#181512] text-[#F9F6F0]">
                    <th className="py-2.5 px-3">Pedido</th>
                    <th className="py-2.5 px-3">Cliente & Móvel</th>
                    <th className="py-2.5 px-3">Tipo</th>
                    <th className="py-2.5 px-3">Mesa Atual</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Pendência / Próxima Etapa</th>
                    <th className="py-2.5 px-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {attendances
                    .filter((a) => {
                      if (!searchTerm.trim()) return true;
                      const q = searchTerm.toLowerCase();
                      return (
                        a.attendanceNumber.toLowerCase().includes(q) ||
                        a.clientName.toLowerCase().includes(q) ||
                        a.furnitureType.toLowerCase().includes(q)
                      );
                    })
                    .map((ord) => (
                      <tr key={ord.id} className="hover:bg-[#FAF8F5]">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#9A7138]">{ord.attendanceNumber}</td>
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-[#181512]">{ord.clientName}</p>
                          <p className="text-[11px] text-[#6B6257]">{ord.furnitureType}</p>
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              ord.orderType === 'Fabricação'
                                ? 'bg-blue-100 text-blue-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {ord.orderType || 'Reforma'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-[#181512]">{ord.currentDesk || 'carla_atendimento'}</span>
                          <span className="text-[10px] text-[#6B6257] block">{ord.assignedAgentName || ''}</span>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-stone-100 text-stone-800">
                            {(ord.deskStatus || ord.status).replace(/_/g, ' ')}
                          </span>
                          <span className="text-[10px] text-[#6B6257] block mt-0.5">
                            {formatTimeSinceUpdate(ord.updatedAt)} sem mudança
                          </span>
                        </td>
                        <td className="py-2.5 px-3 max-w-xs">
                          {ord.handoffHistory?.[0] ? (
                            <>
                              <p className="text-[11px] text-[#181512]">
                                {ord.handoffHistory[0].nextActionExpected || ord.handoffHistory[0].expectedNextAction || '—'}
                              </p>
                              {(ord.handoffHistory[0].pendingItems?.length || 0) > 0 && (
                                <p className="text-[10px] text-amber-700 mt-0.5">
                                  Pendente: {ord.handoffHistory[0].pendingItems.join(' • ')}
                                </p>
                              )}
                            </>
                          ) : (
                            <span className="text-[11px] text-[#6B6257] italic">Sem histórico de transferência ainda</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTargetOrder(ord);
                                setReminderModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg border border-[#D6CFC5] hover:bg-[#EFECE6] text-[#181512]"
                              title="Cobrar retorno ou enviar recado formal"
                            >
                              <Bell className="w-3.5 h-3.5" />
                            </button>
                            {handleOpenAttendance && (
                              <button
                                type="button"
                                onClick={() => handleOpenAttendance(ord.id)}
                                className="px-2.5 py-1 rounded-lg bg-[#181512] text-white text-[11px] font-semibold hover:bg-[#2E2722]"
                              >
                                Abrir
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA 3: CAMPANHAS DE MARKETING */}
        {activeTab === 'campanhas' && (
          <div className="space-y-4">
            <h3 className="font-bold text-sm text-[#181512]">Supervisão do Calendário de Divulgação da Júlia</h3>

            {scheduledCampaigns.length === 0 ? (
              <div className="p-6 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] text-xs text-[#6B6257] text-center">
                Nenhuma publicação agendada no calendário de marketing no momento.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {scheduledCampaigns.map((camp) => (
                  <div key={camp.id} className="p-4 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] space-y-2 text-xs">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A7138]">
                          {camp.channel}
                        </span>
                        <h4 className="font-bold text-sm text-[#181512]">{camp.title}</h4>
                      </div>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-purple-100 text-purple-900">
                        {camp.status}
                      </span>
                    </div>
                    <p className="text-[#57534E] line-clamp-2">{camp.captionPreview}</p>
                    <div className="pt-2 border-t border-[#EFECE6] flex justify-between items-center text-[11px] text-[#6B6257]">
                      <span>Programada para: <strong>{camp.scheduledDate} às {camp.scheduledTime}</strong></span>
                      <button
                        type="button"
                        onClick={() => onNavigateTab('agentes')}
                        className="text-[#9A7138] font-semibold hover:underline"
                      >
                        Ver no Marketing ➔
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ABA 4: COMPRAS & ESTOQUE CRÍTICO */}
        {activeTab === 'compras' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-sm text-[#181512]">Auditoria de Suprimentos & Insumos Críticos</h3>
              <button
                type="button"
                onClick={() => onNavigateTab('materiais')}
                className="text-xs font-semibold text-[#9A7138] hover:underline"
              >
                Abrir Catálogo de Matérias-Primas ➔
              </button>
            </div>

            <div className="border border-[#E5DEC9] rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#181512] text-[#F9F6F0]">
                    <th className="py-2.5 px-3">Código</th>
                    <th className="py-2.5 px-3">Material</th>
                    <th className="py-2.5 px-3">Categoria</th>
                    <th className="py-2.5 px-3 text-right">Custo Unitário</th>
                    <th className="py-2.5 px-3 text-right">Estoque Disp.</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {materialsCatalog.map((mat) => {
                    const available = (mat.physicalStock || 0) - (mat.reservedStock || 0);
                    return (
                      <tr key={mat.id} className="hover:bg-[#FAF8F5]">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#9A7138]">{mat.code || 'S/C'}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#181512]">{mat.name}</td>
                        <td className="py-2.5 px-3 text-[#6B6257]">{mat.rawCategory || mat.category}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{formatCurrencyBRL(mat.unitCostCents)}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">
                          <span className={available <= 2 ? 'text-red-700' : 'text-emerald-700'}>
                            {available} {mat.consumptionUnit || mat.unit}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              available <= 2 ? 'bg-red-100 text-red-800' : 'bg-emerald-100 text-emerald-800'
                            }`}
                          >
                            {available <= 2 ? 'Reposição Necessária' : 'Normal'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Henrique (produção pra estoque) — necessidades de reposição, ordens
                abertas e pendências de material, sempre dados reais do servidor
                (ver /api/henrique/production-orders e /api/juliano/products). */}
            <div className="flex justify-between items-center pt-2">
              <h3 className="font-bold text-sm text-[#181512]">
                Henrique — Reposição de Estoque (Produtos Prontos)
                {isLoadingHenrique && <span className="ml-2 text-[10px] text-[#9A7138] font-normal">atualizando…</span>}
              </h3>
            </div>

            {(() => {
              const lowStockProducts = readyMadeProducts.filter(
                (p) => typeof p.minStockQuantity === 'number' && p.stockQuantity <= (p.minStockQuantity as number)
              );
              const openOrders = productionOrders.filter(
                (o) => o.status === 'Pendente' || o.status === 'Em Fabricação'
              );
              const blockedOrders = openOrders.filter(
                (o) => o.materialAvailabilityStatus === 'aguardando_compra' || o.materialAvailabilityStatus === 'sem_bom_cadastrado'
              );
              const recentlyCompleted = productionOrders
                .filter((o) => o.status === 'Concluída')
                .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
                .slice(0, 5);

              const statusBadge = (order: ProductionOrder) => {
                if (order.status === 'Concluída') return { label: 'Concluída', cls: 'bg-emerald-100 text-emerald-800' };
                if (order.status === 'Cancelada') return { label: 'Cancelada', cls: 'bg-[#EFECE6] text-[#6B6257]' };
                if (order.materialAvailabilityStatus === 'sem_bom_cadastrado')
                  return { label: 'Sem manual aprovado', cls: 'bg-amber-100 text-amber-800' };
                if (order.materialAvailabilityStatus === 'aguardando_compra')
                  return { label: 'Aguardando compra (Ana/Mila)', cls: 'bg-red-100 text-red-800' };
                if (order.status === 'Em Fabricação') return { label: 'Em fabricação', cls: 'bg-blue-100 text-blue-800' };
                return { label: 'Pronta para produção', cls: 'bg-emerald-100 text-emerald-800' };
              };

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Produtos em Estoque Crítico</p>
                      <p className="text-xl font-bold font-mono text-[#181512] mt-1">{lowStockProducts.length}</p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Ordens de Produção Abertas</p>
                      <p className="text-xl font-bold font-mono text-[#181512] mt-1">{openOrders.length}</p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-red-200 rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-red-700">Travadas (material/manual)</p>
                      <p className="text-xl font-bold font-mono text-red-900 mt-1">{blockedOrders.length}</p>
                    </div>
                  </div>

                  {lowStockProducts.length > 0 && (
                    <div className="border border-[#E5DEC9] rounded-xl overflow-hidden">
                      <div className="bg-[#181512] text-[#F9F6F0] text-xs font-bold py-2 px-3">
                        Produtos abaixo do estoque mínimo
                      </div>
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#FAF8F5] text-[#6B6257]">
                            <th className="py-2 px-3">Produto</th>
                            <th className="py-2 px-3 text-right">Estoque Atual</th>
                            <th className="py-2 px-3 text-right">Mínimo</th>
                            <th className="py-2 px-3 text-right">Meta</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFECE6]">
                          {lowStockProducts.map((p) => (
                            <tr key={p.id} className="hover:bg-[#FAF8F5]">
                              <td className="py-2 px-3 font-semibold text-[#181512]">
                                {p.name} {p.code ? <span className="text-[#9A7138] font-mono">({p.code})</span> : null}
                              </td>
                              <td className="py-2 px-3 text-right font-mono text-red-700 font-bold">{p.stockQuantity}</td>
                              <td className="py-2 px-3 text-right font-mono">{p.minStockQuantity}</td>
                              <td className="py-2 px-3 text-right font-mono">{p.targetStockQuantity ?? '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="border border-[#E5DEC9] rounded-xl overflow-hidden">
                    <div className="bg-[#181512] text-[#F9F6F0] text-xs font-bold py-2 px-3">
                      Ordens de produção em aberto
                    </div>
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FAF8F5] text-[#6B6257]">
                          <th className="py-2 px-3">Ordem</th>
                          <th className="py-2 px-3">Produto</th>
                          <th className="py-2 px-3 text-right">Qtd.</th>
                          <th className="py-2 px-3">Status</th>
                          <th className="py-2 px-3">Aberta há</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFECE6]">
                        {openOrders.length === 0 && (
                          <tr>
                            <td colSpan={5} className="py-3 px-3 text-center text-[#6B6257]">
                              Nenhuma ordem de produção em aberto.
                            </td>
                          </tr>
                        )}
                        {openOrders.map((order) => {
                          const badge = statusBadge(order);
                          return (
                            <tr key={order.id} className="hover:bg-[#FAF8F5]">
                              <td className="py-2 px-3 font-mono font-bold text-[#9A7138]">{order.orderNumber}</td>
                              <td className="py-2 px-3 font-semibold text-[#181512]">{order.productName}</td>
                              <td className="py-2 px-3 text-right font-mono">{order.quantityToProduce}</td>
                              <td className="py-2 px-3">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${badge.cls}`}>
                                  {badge.label}
                                </span>
                              </td>
                              <td className="py-2 px-3 text-[#6B6257]">{formatTimeSinceUpdate(order.createdAt)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {recentlyCompleted.length > 0 && (
                    <div className="border border-[#E5DEC9] rounded-xl overflow-hidden">
                      <div className="bg-[#181512] text-[#F9F6F0] text-xs font-bold py-2 px-3">
                        Produtos concluídos recentemente
                      </div>
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#FAF8F5] text-[#6B6257]">
                            <th className="py-2 px-3">Ordem</th>
                            <th className="py-2 px-3">Produto</th>
                            <th className="py-2 px-3 text-right">Qtd. Produzida</th>
                            <th className="py-2 px-3">Concluída por</th>
                            <th className="py-2 px-3">Quando</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFECE6]">
                          {recentlyCompleted.map((order) => (
                            <tr key={order.id} className="hover:bg-[#FAF8F5]">
                              <td className="py-2 px-3 font-mono font-bold text-[#9A7138]">{order.orderNumber}</td>
                              <td className="py-2 px-3 font-semibold text-[#181512]">{order.productName}</td>
                              <td className="py-2 px-3 text-right font-mono">{order.actualQuantityProduced ?? '—'}</td>
                              <td className="py-2 px-3 text-[#6B6257]">{order.completedBy || '—'}</td>
                              <td className="py-2 px-3 text-[#6B6257]">{formatTimeSinceUpdate(order.completedAt)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* ABA 5: AUTOMAÇÃO & TAREFAS — dados reais de BackgroundTask e agentChats,
             nunca uma simulação. "Concluída" só aparece quando a própria tarefa
             registrou um resultado comprovado (ver executeBackgroundTask no servidor). */}
        {activeTab === 'automacao' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-bold text-sm text-[#181512]">
                Automação do Escritório — Estado Real do Sistema
              </h3>
              <button
                type="button"
                onClick={loadAutomationData}
                disabled={isLoadingAutomation}
                className="px-3 py-1.5 rounded-lg border border-[#D6CFC5] text-xs font-semibold text-[#181512] hover:bg-[#FAF8F5] flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAutomation ? 'animate-spin' : ''}`} />
                <span>Atualizar</span>
              </button>
            </div>

            {/* Controles de pausa/retomada — nunca reenvia tarefas já concluídas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#181512]">Automação Geral do Escritório</p>
                  <p className="text-[11px] text-[#6B6257] mt-0.5">
                    {automationSettings.automationPaused
                      ? 'Pausada — nenhuma tarefa nova será processada até retomar.'
                      : 'Em funcionamento (depende do gatilho externo estar configurado — ver seção 5 da documentação).'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleAutomationPaused}
                  disabled={isTogglingAutomation}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                    automationSettings.automationPaused
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-[#2E2722] hover:bg-[#3D352E] text-white'
                  }`}
                >
                  {automationSettings.automationPaused ? (
                    <>
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Retomar</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>Pausar</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-4 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#181512]">Resposta Automática da Carla (WhatsApp)</p>
                  <p className="text-[11px] text-[#6B6257] mt-0.5">
                    {automationSettings.carlaAutoReply?.enabled
                      ? 'Ligada — Carla responde sozinha mensagens novas, salvo conversas pausadas para atendimento humano.'
                      : 'Desligada — nenhuma resposta automática é enviada; só o atendimento manual.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleCarlaAutoReply}
                  disabled={isTogglingAutomation}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 ${
                    automationSettings.carlaAutoReply?.enabled
                      ? 'bg-[#2E2722] hover:bg-[#3D352E] text-white'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {automationSettings.carlaAutoReply?.enabled ? (
                    <>
                      <PauseCircle className="w-3.5 h-3.5" />
                      <span>Desligar</span>
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>Ligar</span>
                    </>
                  )}
                </button>
              </div>

              {(automationSettings.carlaAutoReply?.pausedConversationIds?.length || 0) > 0 && (
                <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 space-y-2">
                  <p className="text-xs font-bold text-amber-900">
                    Conversas pausadas para atendimento humano (
                    {automationSettings.carlaAutoReply!.pausedConversationIds!.length})
                  </p>
                  <p className="text-[11px] text-amber-800">
                    A Carla para de responder automaticamente nestas conversas quando detecta uma possível
                    reclamação — mesmo que seja falso positivo. Enquanto não retomar aqui, nenhuma resposta
                    automática sai pra esse cliente, mesmo que a resposta automática geral esteja ligada.
                  </p>
                  <div className="space-y-1.5">
                    {automationSettings.carlaAutoReply!.pausedConversationIds!.map((attendanceId) => {
                      const order = attendances.find((a) => a.id === attendanceId);
                      return (
                        <div
                          key={attendanceId}
                          className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-amber-200"
                        >
                          <span className="text-[11px] text-[#44403C]">
                            {order
                              ? `${order.attendanceNumber} — ${order.clientName}`
                              : `Atendimento ${attendanceId} (não encontrado na lista atual)`}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleResumeConversation(attendanceId)}
                            disabled={resumingConversationId === attendanceId}
                            className="px-2.5 py-1 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-50 text-white text-[11px] font-semibold shrink-0"
                          >
                            {resumingConversationId === attendanceId ? 'Retomando...' : 'Retomar Automático'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Status real das integrações oficiais por canal */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-[#181512] uppercase tracking-wider">Integrações Oficiais por Canal</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['whatsapp', 'instagram', 'facebook'] as const).map((channel) => {
                  const status = automationSettings.integrations?.[channel];
                  const state = status?.state || 'nao_configurado';
                  const badgeClass =
                    state === 'conectado'
                      ? 'bg-emerald-100 text-emerald-900'
                      : state === 'pendente'
                      ? 'bg-amber-100 text-amber-900'
                      : state === 'erro'
                      ? 'bg-red-100 text-red-900'
                      : 'bg-stone-100 text-stone-700';
                  const label =
                    state === 'conectado' ? 'Conectado' : state === 'pendente' ? 'Pendente' : state === 'erro' ? 'Erro' : 'Não Configurado';
                  return (
                    <div key={channel} className="p-3 rounded-xl border border-[#E5DEC9] bg-white">
                      <p className="text-xs font-bold text-[#181512] capitalize">{channel}</p>
                      <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${badgeClass}`}>
                        {label}
                      </span>
                      {status?.lastCheckedAt && (
                        <p className="text-[10px] text-[#6B6257] mt-1">
                          Última verificação: {formatFortalezaDateTime(status.lastCheckedAt)}
                        </p>
                      )}
                      {status?.errorMessage && (
                        <p className="text-[10px] text-red-700 mt-1">{status.errorMessage}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Resumo do dia — sempre a partir de registros reais */}
            <div className="p-4 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5]">
              <h4 className="font-bold text-xs text-[#181512] uppercase tracking-wider mb-2">
                Resumo de Hoje ({new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' })} — horário de Fortaleza)
              </h4>
              {!todaySummary.hasAnyActivity ? (
                <p className="text-xs text-[#6B6257]">Sem atividade registrada hoje.</p>
              ) : (
                <p className="text-xs text-[#57534E]">
                  <strong className="text-emerald-700">{todaySummary.completedToday}</strong> tarefa(s) concluída(s) ·{' '}
                  <strong className="text-red-700">{todaySummary.failedToday}</strong> falhou(aram) ·{' '}
                  <strong className="text-amber-700">{todaySummary.pendingToday}</strong> na fila/executando ·{' '}
                  <strong className="text-[#181512]">{todaySummary.messagesToday}</strong> mensagem(ns) recebida(s)/enviada(s) nos
                  chats dos agentes.
                </p>
              )}
            </div>

            {/* Última atividade por mesa */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-[#181512] uppercase tracking-wider">Última Atividade por Mesa</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(Object.keys(DESK_LABELS) as DepartmentId[]).map((deskId) => {
                  const last = lastActivityByDesk[deskId];
                  return (
                    <div key={deskId} className="p-3 rounded-xl border border-[#E5DEC9] bg-white">
                      <p className="text-xs font-bold text-[#181512]">{DESK_LABELS[deskId]}</p>
                      {last ? (
                        <>
                          <p className="text-[10px] text-[#6B6257] mt-1">{formatFortalezaDateTime(last.timestamp)}</p>
                          <p className="text-[11px] text-[#57534E] mt-0.5 line-clamp-2">
                            {last.sender === 'agent' ? `${last.agentName}: ` : 'Cliente/Usuário: '}
                            {last.text}
                          </p>
                        </>
                      ) : (
                        <p className="text-[11px] text-[#6B6257] mt-1">Sem atividade registrada.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Anúncios pagos aguardando aprovação de orçamento — nunca aprovados pela
                Júlia nem por qualquer automação; só por um humano aqui ou em Castro. */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-[#181512] uppercase tracking-wider flex items-center gap-1.5">
                <Megaphone className="w-4 h-4 text-[#9A7138]" />
                <span>
                  Anúncios Pagos Aguardando Aprovação (
                  {paidAdProposals.filter((p) => p.status === 'aguardando_aprovacao').length})
                </span>
              </h4>
              {paidAdProposals.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] text-xs text-[#6B6257] text-center">
                  Nenhuma proposta de anúncio pago registrada ainda.
                </div>
              ) : (
                <div className="space-y-2">
                  {paidAdProposals.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl border border-[#E5DEC9] bg-white text-xs space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#181512]">
                            {p.objective} · {p.channel} · R$ {(p.budgetCents / 100).toFixed(2)} ({p.budgetPeriod}) ·{' '}
                            {p.durationDays} dia(s)
                          </p>
                          <p className="text-[11px] text-[#57534E] mt-0.5">
                            Público: {p.targetAudienceDescription}
                          </p>
                          <p className="text-[10px] text-[#6B6257] mt-0.5">
                            Proposto por {p.proposedBy} em {formatFortalezaDateTime(p.proposedAt)}
                          </p>
                          {p.approval && (
                            <p className="text-[10px] text-[#6B6257] mt-0.5">
                              {p.approval.approved ? 'Aprovado' : 'Rejeitado'} por {p.approval.approvedBy} em{' '}
                              {formatFortalezaDateTime(p.approval.approvedAt)}
                              {p.approval.notes ? ` — "${p.approval.notes}"` : ''}
                            </p>
                          )}
                          {p.integrationNote && (
                            <p
                              className={`text-[10px] mt-1 p-1.5 rounded ${
                                p.status === 'falhou' ? 'bg-red-50 text-red-900' : 'bg-emerald-50 text-emerald-900'
                              }`}
                            >
                              {p.integrationNote}
                              {p.externalCampaignId && (
                                <span className="block mt-0.5 font-mono opacity-80">
                                  ID da campanha na Meta: {p.externalCampaignId}
                                </span>
                              )}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              p.status === 'aprovado' || p.status === 'em_veiculacao'
                                ? 'bg-emerald-100 text-emerald-900'
                                : p.status === 'rejeitado' || p.status === 'falhou'
                                ? 'bg-red-100 text-red-900'
                                : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {p.status.replace(/_/g, ' ')}
                          </span>
                          {p.status === 'aguardando_aprovacao' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setPaidAdActionTarget({ id: p.id, action: 'approve' })}
                                className="px-2.5 py-1 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-[11px] font-semibold"
                              >
                                Aprovar Orçamento
                              </button>
                              <button
                                type="button"
                                onClick={() => setPaidAdActionTarget({ id: p.id, action: 'reject' })}
                                className="px-2.5 py-1 rounded-lg border border-red-300 text-red-700 hover:bg-red-50 text-[11px] font-semibold"
                              >
                                Rejeitar
                              </button>
                            </>
                          )}
                          {(p.status === 'falhou' || p.status === 'aguardando_integracao') && (
                            <button
                              type="button"
                              onClick={() => setPaidAdActionTarget({ id: p.id, action: 'retry' })}
                              className="px-2.5 py-1 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-[11px] font-semibold"
                            >
                              Tentar Novamente{p.retryCount ? ` (${p.retryCount}ª vez)` : ''}
                            </button>
                          )}
                        </div>
                      </div>

                      {paidAdActionTarget?.id === p.id && (
                        <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DEC9] space-y-2">
                          <p className="text-[11px] font-semibold text-[#181512]">
                            {paidAdActionTarget.action === 'approve'
                              ? 'Confirmar aprovação do orçamento'
                              : paidAdActionTarget.action === 'retry'
                              ? 'Confirmar reprocessamento desta proposta na Meta'
                              : 'Confirmar rejeição da proposta'}
                          </p>
                          <input
                            type="text"
                            value={paidAdActorName}
                            onChange={(e) => setPaidAdActorName(e.target.value)}
                            placeholder="Seu nome (obrigatório)"
                            className="w-full p-2 rounded-lg border border-[#D6CFC5] text-xs"
                          />
                          {paidAdActionTarget.action !== 'retry' && (
                            <textarea
                              value={paidAdActionNotes}
                              onChange={(e) => setPaidAdActionNotes(e.target.value)}
                              placeholder="Observações (opcional)"
                              rows={2}
                              className="w-full p-2 rounded-lg border border-[#D6CFC5] text-xs"
                            />
                          )}
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPaidAdActionTarget(null)}
                              className="px-3 py-1.5 rounded-lg border border-[#D6CFC5] text-[#57534E] text-[11px] font-medium"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              onClick={handleSubmitPaidAdAction}
                              disabled={!paidAdActorName.trim() || isSubmittingPaidAdAction}
                              className="px-3 py-1.5 rounded-lg bg-[#181512] hover:bg-[#2E2722] text-white text-[11px] font-semibold disabled:opacity-40"
                            >
                              {isSubmittingPaidAdAction ? 'Enviando...' : 'Confirmar'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Fila de tarefas em segundo plano */}
            <div className="space-y-2">
              <h4 className="font-bold text-xs text-[#181512] uppercase tracking-wider flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-[#9A7138]" />
                <span>Fila de Tarefas em Segundo Plano ({backgroundTasks.length})</span>
              </h4>
              {backgroundTasks.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9] text-xs text-[#6B6257] text-center">
                  Nenhuma tarefa registrada ainda.
                </div>
              ) : (
                <div className="border border-[#E5DEC9] rounded-xl overflow-hidden overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#181512] text-[#F9F6F0]">
                        <th className="py-2 px-3">Ação</th>
                        <th className="py-2 px-3">Mesa</th>
                        <th className="py-2 px-3">Agendada para</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3">Resultado / Motivo</th>
                        <th className="py-2 px-3 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE6]">
                      {[...backgroundTasks]
                        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                        .map((task) => (
                          <tr key={task.id} className="hover:bg-[#FAF8F5] align-top">
                            <td className="py-2 px-3">
                              <p className="font-semibold text-[#181512]">{task.action}</p>
                              <p className="text-[10px] text-[#6B6257]">{task.authorization}</p>
                            </td>
                            <td className="py-2 px-3">{DESK_LABELS[task.agentId] || task.agentId}</td>
                            <td className="py-2 px-3 whitespace-nowrap">{formatFortalezaDateTime(task.scheduledFor)}</td>
                            <td className="py-2 px-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  task.status === 'concluida'
                                    ? 'bg-emerald-100 text-emerald-900'
                                    : task.status === 'falhou'
                                    ? 'bg-red-100 text-red-900'
                                    : task.status === 'cancelada'
                                    ? 'bg-stone-200 text-stone-700'
                                    : task.status === 'executando'
                                    ? 'bg-blue-100 text-blue-900'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {TASK_STATUS_LABELS[task.status] || task.status}
                              </span>
                              <p className="text-[10px] text-[#6B6257] mt-1">
                                Tentativa {task.attempts}/{task.maxAttempts}
                              </p>
                            </td>
                            <td className="py-2 px-3 max-w-xs">
                              {task.result && <p className="text-emerald-800">{task.result}</p>}
                              {task.errorMessage && <p className="text-red-700">{task.errorMessage}</p>}
                              {!task.result && !task.errorMessage && <span className="text-[#6B6257]">—</span>}
                            </td>
                            <td className="py-2 px-3 text-right">
                              <div className="flex flex-col items-end gap-1">
                                {task.relatedOrderId && handleOpenAttendance && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenAttendance(task.relatedOrderId!)}
                                    className="text-[#9A7138] font-semibold hover:underline text-[11px]"
                                  >
                                    Ver Pedido
                                  </button>
                                )}
                                {(task.status === 'na_fila' || task.status === 'executando') && (
                                  <button
                                    type="button"
                                    onClick={() => handleCancelTask(task.id)}
                                    className="text-red-700 font-semibold hover:underline text-[11px] flex items-center gap-1"
                                  >
                                    <XCircle className="w-3 h-3" />
                                    <span>Cancelar</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 6: RELATÓRIO MENSAL & ENCERRAMENTOS — dados reais do servidor
             (ver /api/reports/monthly), calculados no fuso da empresa; pendências
             direto dos atendimentos já carregados. */}
        {activeTab === 'relatorio' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-bold text-sm text-[#181512]">Relatório Mensal</h3>
              <div className="flex items-center gap-2">
                <input
                  type="month"
                  value={reportMonth}
                  onChange={(e) => setReportMonth(e.target.value)}
                  className="rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => loadMonthlyReport(reportMonth)}
                  className="px-3 py-2 rounded-lg border border-[#D6CFC5] text-xs font-semibold text-[#6B6257] flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Atualizar
                </button>
              </div>
            </div>

            {isLoadingReport && <p className="text-xs text-[#6B6257]">Calculando relatório...</p>}
            {reportError && <p className="text-xs text-red-700">{reportError}</p>}

            {monthlyReport && !isLoadingReport && (
              <div className="space-y-5">
                <p className="text-[11px] text-[#6B6257]">
                  Mês de referência: {monthlyReport.month} · Fuso horário: {monthlyReport.companyTimeZone}
                </p>

                {/* ATENDIMENTOS */}
                <div>
                  <h4 className="text-xs font-bold text-[#9A7138] uppercase mb-2">Atendimentos</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      ['Abertos no mês', monthlyReport.attendances.openedInMonth.count, 'openedInMonth'],
                      ['Encerrados no mês', monthlyReport.attendances.closedInMonth.count, 'closedInMonth'],
                      ['Ainda abertos no fim do mês', monthlyReport.attendances.stillOpenAtMonthEnd.count, 'stillOpenAtMonthEnd'],
                    ].map(([label, count, key]: any) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setExpandedReportSection(expandedReportSection === key ? null : key)}
                        className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3 text-left hover:bg-[#F3EEE3]"
                      >
                        <p className="text-[10px] uppercase font-bold text-[#9A7138]">{label}</p>
                        <p className="text-xl font-bold font-mono text-[#181512] mt-1">{count}</p>
                      </button>
                    ))}
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Tempo médio de atendimento</p>
                      <p className="text-xl font-bold font-mono text-[#181512] mt-1">
                        {monthlyReport.attendances.averageAttendanceDurationDays != null
                          ? `${monthlyReport.attendances.averageAttendanceDurationDays.toFixed(1)} dias`
                          : '—'}
                      </p>
                      <p className="text-[10px] text-[#6B6257]">
                        Amostra: {monthlyReport.attendances.durationSampleSize} com datas válidas
                      </p>
                    </div>
                  </div>

                  {Object.keys(monthlyReport.attendances.closuresByResult || {}).length > 0 && (
                    <div className="mt-3 text-xs">
                      <p className="font-semibold text-[#181512] mb-1">Encerramentos por resultado</p>
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(monthlyReport.attendances.closuresByResult).map(([result, data]: any) => (
                          <span key={result} className="px-2.5 py-1 rounded-full bg-stone-100 text-stone-800 text-[11px] font-semibold">
                            {NEGOTIATION_RESULT_LABELS[result as keyof typeof NEGOTIATION_RESULT_LABELS] || result}: {data.count}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {['openedInMonth', 'closedInMonth', 'stillOpenAtMonthEnd'].includes(expandedReportSection || '') && (
                    <div className="mt-2 border border-[#E5DEC9] rounded-lg p-3 text-[11px] space-y-1 max-h-48 overflow-y-auto">
                      {(monthlyReport.attendances[expandedReportSection!].items || []).map((it: any) => (
                        <div key={it.id} className="flex justify-between">
                          <span className="font-mono">{it.attendanceNumber}</span>
                          <span>{it.clientName}</span>
                        </div>
                      ))}
                      {(monthlyReport.attendances[expandedReportSection!].items || []).length === 0 && (
                        <p className="text-[#6B6257]">Nenhum registro.</p>
                      )}
                    </div>
                  )}
                </div>

                {/* VENDAS */}
                <div>
                  <h4 className="text-xs font-bold text-[#9A7138] uppercase mb-2">Vendas</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Valor Total Vendido</p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">
                        {formatCurrencyBRL(monthlyReport.sales.totalSalesValueCents)}
                      </p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Ticket Médio</p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">
                        {monthlyReport.sales.averageTicketCents != null ? formatCurrencyBRL(monthlyReport.sales.averageTicketCents) : '—'}
                      </p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Reforma</p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">{monthlyReport.sales.reforma.count}</p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Fabricação sob Encomenda</p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">{monthlyReport.sales.fabricacaoSobEncomenda.count}</p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Produtos Prontos</p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">
                        {monthlyReport.sales.produtosProntos.count} ({formatCurrencyBRL(monthlyReport.sales.produtosProntos.valueCents)})
                      </p>
                    </div>
                  </div>
                  {monthlyReport.sales.salesWithUnknownConfirmationDate.count > 0 && (
                    <p className="mt-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                      {monthlyReport.sales.salesWithUnknownConfirmationDate.count} venda(s) confirmada(s) sem data de decisão do
                      cliente registrada — não entram no total deste mês até a data ser informada.
                    </p>
                  )}
                </div>

                {/* FINANCEIRO */}
                <div>
                  <h4 className="text-xs font-bold text-[#9A7138] uppercase mb-2">Financeiro</h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Recebido no Mês</p>
                      <p className="text-lg font-bold font-mono text-emerald-800 mt-1">
                        {formatCurrencyBRL(monthlyReport.financeiro.receivedInMonthCents)}
                      </p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Cancelamentos/Estornos no Mês</p>
                      <p className="text-lg font-bold font-mono text-red-800 mt-1">
                        {formatCurrencyBRL(monthlyReport.financeiro.refundedInMonthCents)}
                      </p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">
                        Saldo a Receber (na data de referência)
                      </p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">
                        {formatCurrencyBRL(monthlyReport.financeiro.balanceDueAsOfMonthEnd.totalCents)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* EXECUÇÃO */}
                <div>
                  <h4 className="text-xs font-bold text-[#9A7138] uppercase mb-2">Execução</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Entregues no Mês</p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">
                        {monthlyReport.execucao.deliveredInMonth.count}
                      </p>
                    </div>
                    <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
                      <p className="text-[10px] uppercase font-bold text-[#9A7138]">Ainda em Execução (agora)</p>
                      <p className="text-lg font-bold font-mono text-[#181512] mt-1">
                        {monthlyReport.execucao.stillInExecution.count}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PENDÊNCIAS — direto dos atendimentos carregados, sem fetch extra */}
            <div className="pt-4 border-t border-[#E5DEC9]">
              <h4 className="text-xs font-bold text-[#9A7138] uppercase mb-2">
                Pendências de Confirmação de Encerramento ({closurePendencies.length})
              </h4>
              {closurePendencies.length === 0 ? (
                <p className="text-xs text-[#6B6257]">Nenhuma pendência de confirmação no momento.</p>
              ) : (
                <div className="space-y-2">
                  {closurePendencies.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => handleOpenAttendance?.(a.id)}
                      className="w-full text-left bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs hover:bg-amber-100"
                    >
                      <p className="font-bold text-[#181512]">
                        {a.attendanceNumber} — {a.clientName}
                      </p>
                      <p className="text-amber-900 mt-0.5">{a.closurePendency!.reason}</p>
                    </button>
                  ))}
                </div>
              )}

              <h4 className="text-xs font-bold text-[#9A7138] uppercase mb-2 mt-5">
                Matéria-Prima Não Cadastrada — Revisão da Mila ({materialCatalogPendencies.length})
              </h4>
              {materialCatalogPendencies.length === 0 ? (
                <p className="text-xs text-[#6B6257]">Nenhum pedido de compra bloqueado por falta de vínculo com o catálogo.</p>
              ) : (
                <div className="space-y-2">
                  {materialCatalogPendencies.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => handleOpenAttendance?.(a.id)}
                      className="w-full text-left bg-red-50 border border-red-200 rounded-lg p-3 text-xs hover:bg-red-100"
                    >
                      <p className="font-bold text-[#181512]">
                        {a.attendanceNumber} — {a.clientName}
                      </p>
                      <ul className="text-red-900 mt-0.5 list-disc pl-4">
                        {a.materialCatalogPendency!.blockingItems.map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                      </ul>
                    </button>
                  ))}
                </div>
              )}

              <h4 className="text-xs font-bold text-[#9A7138] uppercase mb-2 mt-5">
                Pendências Pós-Venda — Execução/Pagamento em Andamento ({postSalePendencies.length})
              </h4>
              {postSalePendencies.length === 0 ? (
                <p className="text-xs text-[#6B6257]">Nenhuma venda confirmada com execução pendente.</p>
              ) : (
                <div className="border border-[#E5DEC9] rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#181512] text-[#F9F6F0]">
                        <th className="py-2 px-3">Atendimento</th>
                        <th className="py-2 px-3">Cliente</th>
                        <th className="py-2 px-3">Situação</th>
                        <th className="py-2 px-3">Execução</th>
                        <th className="py-2 px-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE6]">
                      {postSalePendencies.map((a) => (
                        <tr key={a.id} className="hover:bg-[#FAF8F5]">
                          <td className="py-2 px-3 font-mono font-bold text-[#9A7138]">{a.attendanceNumber}</td>
                          <td className="py-2 px-3 font-semibold text-[#181512]">{a.clientName}</td>
                          <td className="py-2 px-3">{ATTENDANCE_STAGE_LABELS[deriveAttendanceStage(a)]}</td>
                          <td className="py-2 px-3">{FULFILLMENT_STAGE_LABELS[deriveFulfillmentStage(a)!]}</td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenAttendance?.(a.id)}
                              className="text-[#9A7138] font-semibold hover:underline"
                            >
                              Abrir
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ABA 5: CHAT DE VOZ E TEXTO COM HELENA */}
        {activeTab === 'chat' && (
          <div className="space-y-4">
            <AgentVoiceTextChat
              deskId="supervisora_geral"
              agentName="Helena (Supervisora)"
              agentRole="Supervisão Geral de Pedidos, Campanhas e Compras"
              portraitUpdatedAt={settings.agentPortraitUpdatedAt?.supervisora_geral}
              suggestedQuestions={[
                'Qual é a situação geral dos pedidos da oficina?',
                'Existem aprovações técnicas ou financeiras pendentes?',
                'Quais materiais estão com estoque crítico para compra?',
                'Como estão as publicações no calendário de marketing da Júlia?',
              ]}
            />
          </div>
        )}
      </div>

      {/* MODAL COBRAR RETORNO / ENVIAR RECADO */}
      {reminderModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DEC9] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-start pb-3 border-b border-[#EFECE6]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A7138]">Mesa Supervisora</span>
                <h3 className="text-lg font-serif-display font-bold text-[#181512]">
                  Cobrar Retorno / Enviar Recado Formal
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReminderModalOpen(false)}
                className="text-[#6B6257] hover:text-[#181512] font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendReminder} className="space-y-3 text-xs">
              <div>
                <label className="block text-[#57534E] font-medium mb-1">Mesa Destinatária</label>
                <select
                  value={reminderAgent}
                  onChange={(e) => setReminderAgent(e.target.value as DepartmentId)}
                  className="w-full p-2.5 rounded-lg border border-[#D6CFC5] bg-white font-medium"
                >
                  <option value="lucas_projetos">Lucas (Projetos & Fabricação Nova)</option>
                  <option value="pedro_avaliacao">Pedro (Avaliação & Reforma)</option>
                  <option value="ana_compras">Ana (Compras & Suprimentos)</option>
                  <option value="mila_financeiro">Mila (Administração Financeira)</option>
                  <option value="castro_estrategia">Castro (Roberto - Estratégia)</option>
                  <option value="julia_marketing">Júlia (Marketing & Anúncios)</option>
                  <option value="carla_atendimento">Carla (Atendimento & Recepção)</option>
                </select>
              </div>

              <div>
                <label className="block text-[#57534E] font-medium mb-1">Recado / Pendência a Cobrar *</label>
                <textarea
                  rows={3}
                  required
                  value={reminderMessage}
                  onChange={(e) => setReminderMessage(e.target.value)}
                  placeholder="Ex: Favor concluir a relação de materiais do pedido FAB-2026-0001 para liberação de compras..."
                  className="w-full p-2.5 rounded-lg border border-[#D6CFC5]"
                />
              </div>

              <div>
                <label className="block text-[#57534E] font-medium mb-1">Prazo de Resposta Esperado</label>
                <input
                  type="text"
                  value={reminderDeadline}
                  onChange={(e) => setReminderDeadline(e.target.value)}
                  placeholder="Ex: Hoje até 17h, Amanhã cedo"
                  className="w-full p-2.5 rounded-lg border border-[#D6CFC5]"
                />
              </div>

              <div className="pt-3 border-t border-[#EFECE6] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReminderModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D6CFC5] text-[#57534E] font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSendingReminder}
                  className="px-5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white font-semibold flex items-center gap-1.5 shadow"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Registrar Cobrança Formal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL HOMOLOGAR APROVAÇÃO PENDENTE */}
      {approvalModalOpen && orderToApprove && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E5DEC9] max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-start pb-3 border-b border-[#EFECE6]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9A7138]">Supervisão Geral</span>
                <h3 className="text-lg font-serif-display font-bold text-[#181512]">
                  Homologar Decisão do Pedido {orderToApprove.attendanceNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setApprovalModalOpen(false)}
                className="text-[#6B6257] hover:text-[#181512] font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleExecuteApproval} className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DEC9] space-y-1">
                <p className="font-semibold text-[#181512]">Cliente: {orderToApprove.clientName}</p>
                <p className="text-[#6B6257]">Móvel: {orderToApprove.furnitureType}</p>
                <p className="text-[#9A7138] font-bold">
                  Tipo de Homologação: {approvalType === 'tecnica' ? 'Ficha Técnica de Fabricação' : 'Orçamento'}
                </p>
              </div>

              <div>
                <label className="block text-[#57534E] font-medium mb-1">Parecer / Notas de Homologação</label>
                <textarea
                  rows={3}
                  value={approvalNotes}
                  onChange={(e) => setApprovalNotes(e.target.value)}
                  placeholder="Registre as notas de conformidade ou ressalvas técnicas aprovadas..."
                  className="w-full p-2.5 rounded-lg border border-[#D6CFC5]"
                />
              </div>

              <div className="pt-3 border-t border-[#EFECE6] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setApprovalModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D6CFC5] text-[#57534E] font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isApproving}
                  className="px-5 py-2 rounded-lg bg-[#181512] hover:bg-[#2E2722] text-white font-semibold flex items-center gap-1.5 shadow"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Confirmar Homologação Formal</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
