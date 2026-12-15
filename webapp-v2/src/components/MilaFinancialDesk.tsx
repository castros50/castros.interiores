import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  FileText,
  CreditCard,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  Download,
  Calendar,
  Lock,
  ArrowUpRight,
  ArrowDownLeft,
  Send,
  HelpCircle,
  Percent,
} from 'lucide-react';
import {
  AttendanceRecord,
  FinancialTransaction,
  OrderFinancialData,
  MaterialCatalogItem,
  WorkshopSettings,
} from '../types';
import { formatCurrencyBRL, findBestCatalogMatch, computeMaterialsDirectCostCents } from '../utils/calculations';
import { AgentPortrait } from './AgentPortrait';
import { generateClientReportPdf, generateInternalReportPdf } from '../utils/pdfGenerator';
import { OrderNegotiationPanel } from './OrderNegotiationPanel';
import { AttendanceClosurePanel } from './AttendanceClosurePanel';

interface MilaFinancialDeskProps {
  order: AttendanceRecord;
  materialsCatalog: MaterialCatalogItem[];
  settings: WorkshopSettings;
  onUpdateOrder: (updated: AttendanceRecord) => void;
  onRequestHandoff: (orderId: string, toDesk: string, reason: string) => void;
}

export const MilaFinancialDesk: React.FC<MilaFinancialDeskProps> = ({
  order,
  materialsCatalog,
  settings,
  onUpdateOrder,
  onRequestHandoff,
}) => {
  const [activeTab, setActiveTab] = useState<'formacao' | 'transacoes' | 'fluxo' | 'itemizado' | 'compras'>('formacao');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Rascunhos locais dos campos de custo/preço — null significa "sem edição em
  // andamento, mostra o valor salvo". Sem isso, cada tecla disparava um salvamento
  // (round-trip ao servidor) que reescrevia o campo com o valor formatado no meio
  // da digitação, fazendo o campo "tremer" e o cursor pular de posição. Agora só
  // salva (e só então reformata) ao sair do campo.
  const [draftOwnerLabor, setDraftOwnerLabor] = useState<string | null>(null);
  const [draftOverhead, setDraftOverhead] = useState<string | null>(null);
  const [draftLogistics, setDraftLogistics] = useState<string | null>(null);
  const [draftMarginOrMarkup, setDraftMarginOrMarkup] = useState<string | null>(null);
  const [draftTaxes, setDraftTaxes] = useState<string | null>(null);
  const [draftPaymentConditions, setDraftPaymentConditions] = useState<string | null>(null);
  const [draftApprovedPrice, setDraftApprovedPrice] = useState<string | null>(null);

  // Formulário de nova transação
  const [newType, setNewType] = useState<'receita_cliente' | 'despesa_material' | 'despesa_mao_de_obra' | 'despesa_frete' | 'retirada_proprietario'>('receita_cliente');
  const [newAmountReais, setNewAmountReais] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDueDate, setNewDueDate] = useState('');
  const [newStatus, setNewStatus] = useState<'previsto' | 'realizado'>('realizado');

  const fin: OrderFinancialData = order.financialData || {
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

  const handleSaveFinancial = async (updates: Partial<OrderFinancialData>) => {
    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch('/api/orders/financial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          financialUpdates: updates,
        }),
      });
      const data = await res.json();
      if (data.ok && data.order) {
        onUpdateOrder(data.order);
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Erro ao salvar dados financeiros:', err);
      alert('Erro ao salvar dados financeiros.');
    } finally {
      setIsSaving(false);
    }
  };

  // Custo Direto de Materiais nunca é digitado — vem sempre da soma real dos
  // materiais já vinculados ao catálogo (ver computeMaterialsDirectCostCents).
  // Calculado aqui pra exibição sempre fresca, mesmo antes de qualquer
  // salvamento acontecer (ex.: Lucas/Pedro mudou os materiais e ninguém ainda
  // reabriu esta tela desde então).
  const liveMaterialsCostCents = computeMaterialsDirectCostCents(order);
  const pendingMaterialsList =
    order.orderType === 'Fabricação'
      ? order.manufacturingData?.materialRequirements || order.manufacturingData?.materials || []
      : (order.materialsLists || [])[(order.materialsLists || []).length - 1]?.items || [];
  const pendingMaterialsCount = pendingMaterialsList.filter(
    (m) => m.catalogLinkStatus === 'pendente_selecao' || m.catalogLinkStatus === 'pendente_cadastro'
  ).length;

  // Mantém o valor salvo (e tudo que depende dele: custo total, preço sugerido)
  // sincronizado sozinho com os materiais reais, sem exigir que a Mila clique
  // em nada — o próprio servidor ignora qualquer costDirectCents enviado e
  // recalcula a partir dos materiais vinculados a cada chamada.
  useEffect(() => {
    if (fin.costDirectCents !== liveMaterialsCostCents) {
      handleSaveFinancial({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order.id, liveMaterialsCostCents]);

  // Orçamento itemizado (produto a produto + total) e negociação — fluxo novo, paralelo
  // ao fin/financialData acima, que continua existindo normalmente.
  const [itemizedMarginPercent, setItemizedMarginPercent] = useState(
    order.itemizedBudget?.appliedMarginPercent ?? settings.negotiationPolicy?.defaultMarginPercent ?? 30
  );
  const [itemizedFeeReais, setItemizedFeeReais] = useState(((order.itemizedBudget?.appliedFeeCents ?? 0) / 100).toString());
  const [itemizedDiscountReais, setItemizedDiscountReais] = useState(((order.itemizedBudget?.discountCents ?? 0) / 100).toString());
  const [itemizedResponsibleName, setItemizedResponsibleName] = useState(order.itemizedBudget?.responsibleName || settings.responsibleDefaultName || '');
  const [isSavingItemized, setIsSavingItemized] = useState(false);
  const [itemizedError, setItemizedError] = useState<string | null>(null);

  const handleSaveItemizedBudget = async (confirm: boolean) => {
    setIsSavingItemized(true);
    setItemizedError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}/itemized-budget`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appliedMarginPercent: itemizedMarginPercent,
          appliedFeeCents: Math.round((parseFloat(itemizedFeeReais) || 0) * 100),
          discountCents: Math.round((parseFloat(itemizedDiscountReais) || 0) * 100),
          confirmedByResponsible: confirm,
          responsibleName: itemizedResponsibleName,
          fromDesk: 'mila_financeiro',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.order) {
        setItemizedError(data.error || 'Erro ao montar orçamento itemizado.');
        return;
      }
      onUpdateOrder(data.order);
    } catch (err) {
      setItemizedError(err instanceof Error ? err.message : 'Erro de comunicação ao montar orçamento itemizado.');
    } finally {
      setIsSavingItemized(false);
    }
  };

  // Aprovação financeira da compra cotada pela Ana — ação humana genuína (nunca
  // automática, mesmo com o resto do fluxo rodando sozinho): exige nome de quem
  // aprova antes de liberar a compra e encaminhar o atendimento para a Helena.
  const [approvingRequestId, setApprovingRequestId] = useState<string | null>(null);
  const [approverName, setApproverName] = useState(settings.responsibleDefaultName || '');
  const [approvalNotes, setApprovalNotes] = useState('');
  const [isApprovingPurchase, setIsApprovingPurchase] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);

  const handleApprovePurchase = async (requestId: string) => {
    if (!approverName.trim()) {
      setApprovalError('Informe seu nome antes de aprovar a compra.');
      return;
    }
    setIsApprovingPurchase(true);
    setApprovalError(null);
    try {
      const res = await fetch(`/api/attendances/${order.id}/purchase-requests/${requestId}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ approvedBy: approverName.trim(), notes: approvalNotes.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        setApprovalError(data.error || 'Erro ao aprovar a compra.');
        return;
      }
      onUpdateOrder(data.attendance);
      setApprovingRequestId(null);
      setApprovalNotes('');
    } catch (err) {
      setApprovalError(err instanceof Error ? err.message : 'Erro de comunicação ao aprovar a compra.');
    } finally {
      setIsApprovingPurchase(false);
    }
  };

  const handleAddTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountCents = Math.round(parseFloat(newAmountReais.replace(',', '.')) * 100);
    if (!amountCents || isNaN(amountCents)) {
      alert('Informe um valor válido.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/orders/financial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          newTransaction: {
            type: newType,
            category: newType === 'receita_cliente' ? 'receita' : 'despesa',
            amountCents,
            status: newStatus,
            dueDate: newDueDate || new Date().toISOString().split('T')[0],
            paidDate: newStatus === 'realizado' ? new Date().toISOString().split('T')[0] : undefined,
            description: newDesc || (newType === 'receita_cliente' ? 'Recebimento de cliente' : 'Pagamento de despesa'),
          },
        }),
      });
      const data = await res.json();
      if (data.ok && data.order) {
        onUpdateOrder(data.order);
        setNewAmountReais('');
        setNewDesc('');
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Erro ao adicionar transação:', err);
      alert('Erro ao registrar lançamento financeiro.');
    } finally {
      setIsSaving(false);
    }
  };

  // Cancelamento de lançamento feito por engano (ex.: negociação registrada
  // errada) — exige confirmação em 2 cliques, mesmo padrão já usado em outras
  // exclusões sensíveis deste app, já que mexe com valores financeiros do pedido.
  const [confirmRemoveTxId, setConfirmRemoveTxId] = useState<string | null>(null);
  const [isRemovingTx, setIsRemovingTx] = useState(false);
  const [removeTxError, setRemoveTxError] = useState<string | null>(null);

  const handleRemoveTransaction = async (transactionId: string) => {
    setIsRemovingTx(true);
    setRemoveTxError(null);
    try {
      const res = await fetch('/api/orders/financial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: order.id, removeTransactionId: transactionId }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.order) {
        onUpdateOrder(data.order);
        setConfirmRemoveTxId(null);
      } else {
        setRemoveTxError(data.error || 'Erro ao cancelar lançamento — tente novamente.');
      }
    } catch (err) {
      setRemoveTxError(err instanceof Error ? err.message : 'Erro de comunicação ao cancelar o lançamento.');
    } finally {
      setIsRemovingTx(false);
    }
  };

  const activeSellingPrice =
    fin.approvedSellingPriceCents !== null && fin.approvedSellingPriceCents !== undefined
      ? fin.approvedSellingPriceCents
      : fin.suggestedSellingPriceCents;

  const totalRevenueRealized = fin.transactions
    .filter((t) => t.type === 'receita_cliente' && t.status === 'realizado')
    .reduce((sum, t) => sum + t.amountCents, 0);

  const totalExpenseRealized = fin.transactions
    .filter((t) => t.type !== 'receita_cliente' && t.status === 'realizado')
    .reduce((sum, t) => sum + t.amountCents, 0);

  const realizedCashBalance = totalRevenueRealized - totalExpenseRealized;

  return (
    <div className="bg-white rounded-xl border border-[#E5DEC9] shadow-sm overflow-hidden">
      {/* Header da Mesa Financeira */}
      <div className="bg-[#181512] text-[#F9F6F0] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <AgentPortrait
              deskId="mila_financeiro"
              name="Mila"
              portraitUpdatedAt={settings.agentPortraitUpdatedAt?.mila_financeiro}
              size="lg"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-[#2E2722] text-[#E5DEC9] border border-[#57534E]">
                  Mesa 5 — Administração Financeira
                </span>
                <span className="text-xs text-[#E5DEC9]">
                  Responsável: <strong>Mila</strong>
                </span>
                {fin.confirmedByResponsible ? (
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                    Orçamento Homologado
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-400/40">
                    Aguardando Aprovação do Responsável
                  </span>
                )}
              </div>
              <h2 className="text-xl font-serif-display font-bold text-white mt-1">
                Controle Financeiro & Formação de Preço
              </h2>
              <p className="text-xs text-[#D6CFC5] mt-0.5">
                Pedido: <strong>{order.attendanceNumber}</strong> | Cliente:{' '}
                <strong>{order.clientName}</strong> | Preço Ativo:{' '}
                <strong className="text-emerald-400 font-mono">
                  {formatCurrencyBRL(activeSellingPrice)}
                </strong>{' '}
                | Recebido Real:{' '}
                <strong className="text-white font-mono">
                  {formatCurrencyBRL(totalRevenueRealized)}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => generateClientReportPdf(order, settings)}
              className="px-3 py-2 rounded-lg bg-[#2E2722] hover:bg-[#3D352E] text-xs font-medium text-white flex items-center gap-1.5 border border-[#57534E]"
            >
              <Download className="w-4 h-4 text-[#E5DEC9]" />
              PDF Orçamento Cliente
            </button>
            <button
              type="button"
              onClick={() => generateInternalReportPdf(order, settings)}
              className="px-3 py-2 rounded-lg bg-[#2E2722] hover:bg-[#3D352E] text-xs font-medium text-white flex items-center gap-1.5 border border-[#57534E]"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              PDF Financeiro Interno
            </button>
            <button
              type="button"
              onClick={() =>
                onRequestHandoff(
                  order.id,
                  'castro_estrategia',
                  'Financeiro consolidado por Mila, pronto para revisão estratégica'
                )
              }
              className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-xs font-semibold text-white flex items-center gap-1.5 shadow"
            >
              <Send className="w-4 h-4" />
              Encaminhar p/ Castro
            </button>
          </div>
        </div>

        {/* Alerta de Rigor Contábil */}
        <div className="mt-4 p-3 rounded-lg bg-[#2E2722] border border-[#57534E] text-xs flex items-start gap-2.5 text-[#E5DEC9]">
          <AlertTriangle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-white">Diretriz Contábil Mila:</strong> Orçamento aprovado NÃO equivale a dinheiro
            recebido. Compra de estoque para o galpão e consumo de material na peça são calculados separadamente
            para não duplicar despesas. Retiradas do proprietário são segregadas de custos operacionais.
          </div>
        </div>
      </div>

      {/* Situação do atendimento (ver Finalização) — encerrar aqui nunca apaga
          cobrança pendente nem marca a venda como quitada: vem do mesmo painel
          usado no fluxo principal, só lê/grava `closure`, nunca `financialData`
          nem `negotiation`. */}
      <div className="p-4 border-b border-[#E5DEC9] bg-[#FAF8F5]">
        <AttendanceClosurePanel
          attendance={order}
          settings={settings}
          defaultOperatorName="Mila (Administração Financeira)"
          onUpdateOrder={onUpdateOrder}
        />
      </div>

      {/* Tabs da Mesa Financeira */}
      <div className="border-b border-[#E5DEC9] bg-[#FAF8F5] px-6 flex flex-wrap gap-2 pt-3">
        {[
          { id: 'formacao', label: '1. Formação de Preço & Custos' },
          { id: 'transacoes', label: `2. Lançamentos & Parcelas (${fin.transactions.length})` },
          { id: 'fluxo', label: '3. Fluxo de Caixa: Previsto vs Realizado' },
          { id: 'itemizado', label: '4. Orçamento Itemizado & Negociação' },
          {
            id: 'compras',
            label: `5. Compras de Materiais (Ana) (${
              (order.purchaseRequests || []).filter((pr) => pr.status === 'cotado').length
            })`,
          },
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

      {/* Conteúdo */}
      <div className="p-6">
        {saveSuccess && (
          <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Cálculos financeiros da Agente Mila recalculados e gravados com sucesso.
          </div>
        )}

        {/* ABA 1: FORMAÇÃO DE PREÇO */}
        {activeTab === 'formacao' && (
          <div className="space-y-6">
            {/* Cards de Resumo */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                <span className="text-[11px] text-[#6B6257] uppercase font-semibold">Custo Total Calculado</span>
                <p className="text-xl font-bold font-mono text-[#181512] mt-1">
                  {formatCurrencyBRL(fin.totalCalculatedCostCents)}
                </p>
                <span className="text-[10px] text-[#6B6257]">Direto + Indireto + Mão de Obra + Frete</span>
              </div>

              <div className="p-4 rounded-xl bg-purple-50/50 border border-purple-200">
                <span className="text-[11px] text-purple-900 uppercase font-semibold">Preço Sugerido (Fórmula)</span>
                <p className="text-xl font-bold font-mono text-purple-900 mt-1">
                  {formatCurrencyBRL(fin.suggestedSellingPriceCents)}
                </p>
                <span className="text-[10px] text-purple-700">
                  Método: {fin.pricingMethod === 'margem_sobre_venda' ? 'Margem s/ Venda' : 'Markup s/ Custo'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-[11px] text-emerald-900 uppercase font-semibold">Preço Aprovado / Ativo</span>
                <p className="text-xl font-bold font-mono text-emerald-900 mt-1">
                  {formatCurrencyBRL(activeSellingPrice)}
                </p>
                <span className="text-[10px] text-emerald-700">
                  {fin.confirmedByResponsible ? 'Validado pelo responsável' : 'Pendente de homologação'}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <span className="text-[11px] text-amber-900 uppercase font-semibold">Saldo Devedor do Cliente</span>
                <p className="text-xl font-bold font-mono text-amber-900 mt-1">
                  {formatCurrencyBRL(fin.remainingBalanceCents)}
                </p>
                <span className="text-[10px] text-amber-800">
                  {formatCurrencyBRL(totalRevenueRealized)} já recebidos
                </span>
              </div>
            </div>

            {/* Painel de Configuração de Formação de Preço */}
            <div className="p-5 rounded-xl border border-[#E5DEC9] bg-white space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-[#EFECE6]">
                <div>
                  <h3 className="font-bold text-sm text-[#181512]">
                    Regras de Precificação & Rateio de Custos
                  </h3>
                  <p className="text-xs text-[#6B6257]">
                    Altere os parâmetros e a fórmula matemática recalcula os resultados automaticamente.
                  </p>
                </div>

                {/* Seletor de Método */}
                <div className="flex items-center gap-2 bg-[#F3EFE6] p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => handleSaveFinancial({ pricingMethod: 'margem_sobre_venda' })}
                    className={`px-3 py-1.5 rounded text-xs font-semibold ${
                      fin.pricingMethod === 'margem_sobre_venda'
                        ? 'bg-[#181512] text-white shadow'
                        : 'text-[#6B6257] hover:text-[#181512]'
                    }`}
                  >
                    Margem sobre Venda
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSaveFinancial({ pricingMethod: 'markup_sobre_custo' })}
                    className={`px-3 py-1.5 rounded text-xs font-semibold ${
                      fin.pricingMethod === 'markup_sobre_custo'
                        ? 'bg-[#181512] text-white shadow'
                        : 'text-[#6B6257] hover:text-[#181512]'
                    }`}
                  >
                    Markup sobre Custo
                  </button>
                </div>
              </div>

              {/* Linhas de Custo Detalhadas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Custo Direto de Materiais (R$)</label>
                  <div className="w-full p-2 rounded-lg border border-[#D6CFC5] bg-[#FAF8F5] font-mono tabular-nums text-[#181512]">
                    {formatCurrencyBRL(liveMaterialsCostCents)}
                  </div>
                  <span className="text-[10px] text-[#6B6257]">
                    Automático — soma dos materiais já vinculados ao catálogo (tecido, espuma, madeira, insumos)
                  </span>
                  {pendingMaterialsCount > 0 && (
                    <p className="text-[10px] text-amber-700 font-semibold mt-0.5">
                      {pendingMaterialsCount} material(is) ainda sem vínculo confirmado com o catálogo não entram
                      nessa soma — resolva na aba de materiais antes de fechar o preço.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Mão de Obra do Proprietário (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={draftOwnerLabor ?? (((fin.ownerLaborCents || 0)) / 100).toFixed(2)}
                    onChange={(e) => setDraftOwnerLabor(e.target.value)}
                    onBlur={(e) => {
                      handleSaveFinancial({ ownerLaborCents: Math.round(parseFloat(e.target.value || '0') * 100) });
                      setDraftOwnerLabor(null);
                    }}
                    className="w-full p-2 rounded-lg border border-[#D6CFC5] font-mono tabular-nums"
                  />
                  <span className="text-[10px] text-[#6B6257]">
                    Custo previsto no orçamento — não é retirada real. A retirada efetiva da reserva do
                    Edson é feita no Financeiro da Fábrica, nunca aqui.
                  </span>
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Rateio de Custos Fixos / Indiretos (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={draftOverhead ?? (((fin.overheadShareCents || 0)) / 100).toFixed(2)}
                    onChange={(e) => setDraftOverhead(e.target.value)}
                    onBlur={(e) => {
                      handleSaveFinancial({ overheadShareCents: Math.round(parseFloat(e.target.value || '0') * 100) });
                      setDraftOverhead(null);
                    }}
                    className="w-full p-2 rounded-lg border border-[#D6CFC5] font-mono tabular-nums"
                  />
                  <span className="text-[10px] text-[#6B6257]">Energia, aluguel, manutenção oficina</span>
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Logística / Transporte (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={draftLogistics ?? (((fin.logisticsFreightCents || 0)) / 100).toFixed(2)}
                    onChange={(e) => setDraftLogistics(e.target.value)}
                    onBlur={(e) => {
                      handleSaveFinancial({ logisticsFreightCents: Math.round(parseFloat(e.target.value || '0') * 100) });
                      setDraftLogistics(null);
                    }}
                    className="w-full p-2 rounded-lg border border-[#D6CFC5] font-mono tabular-nums"
                  />
                  <span className="text-[10px] text-[#6B6257]">Coleta e entrega do estofado</span>
                </div>
              </div>

              {/* Margens e Impostos */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs pt-2">
                <div>
                  <label className="block text-[#57534E] font-medium mb-1">
                    {fin.pricingMethod === 'margem_sobre_venda'
                      ? 'Margem de Lucro Desejada (% s/ Venda)'
                      : 'Markup sobre o Custo (%)'}
                  </label>
                  <input
                    type="number"
                    value={
                      draftMarginOrMarkup ??
                      (fin.pricingMethod === 'margem_sobre_venda'
                        ? fin.targetMarginPercent || 25
                        : fin.markupPercent || 35)
                    }
                    onChange={(e) => setDraftMarginOrMarkup(e.target.value)}
                    onBlur={(e) => {
                      handleSaveFinancial(
                        fin.pricingMethod === 'margem_sobre_venda'
                          ? { targetMarginPercent: parseFloat(e.target.value || '0') }
                          : { markupPercent: parseFloat(e.target.value || '0') }
                      );
                      setDraftMarginOrMarkup(null);
                    }}
                    className="w-full p-2 rounded-lg border border-[#D6CFC5] font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Alíquota de Tributos / Taxas (%)</label>
                  <input
                    type="number"
                    value={draftTaxes ?? (fin.taxesPercent || 0)}
                    onChange={(e) => setDraftTaxes(e.target.value)}
                    onBlur={(e) => {
                      handleSaveFinancial({ taxesPercent: parseFloat(e.target.value || '0') });
                      setDraftTaxes(null);
                    }}
                    className="w-full p-2 rounded-lg border border-[#D6CFC5] font-mono"
                  />
                  <span className="text-[10px] text-[#6B6257]">Simples Nacional / Taxa de cartão</span>
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Condições de Pagamento</label>
                  <input
                    type="text"
                    value={draftPaymentConditions ?? (fin.paymentConditions || '')}
                    onChange={(e) => setDraftPaymentConditions(e.target.value)}
                    onBlur={(e) => {
                      handleSaveFinancial({ paymentConditions: e.target.value });
                      setDraftPaymentConditions(null);
                    }}
                    placeholder="Ex: 50% entrada + 50% entrega"
                    className="w-full p-2 rounded-lg border border-[#D6CFC5]"
                  />
                </div>
              </div>

              {/* Homologação do Preço */}
              <div className="pt-4 border-t border-[#EFECE6] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-[#FAF8F5] p-3.5 rounded-lg">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="confirmResponsible"
                    checked={fin.confirmedByResponsible}
                    onChange={(e) => handleSaveFinancial({ confirmedByResponsible: e.target.checked })}
                    className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                  />
                  <label htmlFor="confirmResponsible" className="text-xs font-semibold text-[#181512] cursor-pointer">
                    Homologar e aprovar preço final de venda para apresentação ao cliente
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-[#6B6257]">Preço Aprovado Manual:</span>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="R$ sugerido"
                    value={
                      draftApprovedPrice ??
                      (fin.approvedSellingPriceCents !== null && fin.approvedSellingPriceCents !== undefined
                        ? (fin.approvedSellingPriceCents / 100).toFixed(2)
                        : '')
                    }
                    onChange={(e) => setDraftApprovedPrice(e.target.value)}
                    onBlur={(e) => {
                      const val = e.target.value.trim();
                      handleSaveFinancial({
                        approvedSellingPriceCents: val ? Math.round(parseFloat(val) * 100) : null,
                      });
                      setDraftApprovedPrice(null);
                    }}
                    className="w-28 p-1.5 rounded border border-[#D6CFC5] text-xs font-mono text-right"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ABA 2: TRANSAÇÕES & PARCELAS */}
        {activeTab === 'transacoes' && (
          <div className="space-y-6">
            {/* Lançar nova transação */}
            <form onSubmit={handleAddTransaction} className="p-4 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] space-y-3">
              <h4 className="font-bold text-xs uppercase tracking-wider text-[#181512]">
                Registrar Movimentação Financeira Vinculada ao Pedido
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Tipo de Lançamento</label>
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as any)}
                    className="w-full p-2 rounded border border-[#D6CFC5] bg-white"
                  >
                    <option value="receita_cliente">Receita: Pagamento Cliente</option>
                    <option value="despesa_material">Despesa: Compra Insumos</option>
                    <option value="despesa_mao_de_obra">Despesa: Mão de Obra Oficina</option>
                    <option value="despesa_frete">Despesa: Transporte / Logística</option>
                    <option value="retirada_proprietario">Retirada Proprietário (Pró-labore)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Valor (R$)</label>
                  <input
                    type="text"
                    required
                    value={newAmountReais}
                    onChange={(e) => setNewAmountReais(e.target.value)}
                    placeholder="Ex: 850,00"
                    className="w-full p-2 rounded border border-[#D6CFC5] font-mono tabular-nums bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Descrição</label>
                  <input
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Ex: Entrada 50% via Pix"
                    className="w-full p-2 rounded border border-[#D6CFC5] bg-white"
                  />
                </div>

                <div>
                  <label className="block text-[#57534E] font-medium mb-1">Status</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as any)}
                    className="w-full p-2 rounded border border-[#D6CFC5] bg-white"
                  >
                    <option value="realizado">Realizado (Efetivado no Caixa)</option>
                    <option value="previsto">Previsto (A vencer)</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full py-2 px-4 rounded bg-[#181512] hover:bg-[#2E2722] text-white font-semibold text-xs flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    Lançar Transação
                  </button>
                </div>
              </div>
            </form>

            {/* Tabela de Lançamentos */}
            {removeTxError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900">
                {removeTxError}
              </div>
            )}
            <div className="overflow-x-auto border border-[#E5DEC9] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#181512] text-[#F9F6F0]">
                    <th className="py-2.5 px-3">Data</th>
                    <th className="py-2.5 px-3">Tipo / Categoria</th>
                    <th className="py-2.5 px-3">Descrição</th>
                    <th className="py-2.5 px-3 text-center">Status</th>
                    <th className="py-2.5 px-3 text-right">Valor</th>
                    <th className="py-2.5 px-3 text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE6]">
                  {fin.transactions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-[#6B6257]">
                        Nenhum lançamento financeiro registrado neste pedido ainda.
                      </td>
                    </tr>
                  ) : (
                    fin.transactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#FAF7F2]">
                        <td className="py-2.5 px-3 font-mono text-[#6B6257]">
                          {tx.paidDate || tx.dueDate || (tx.createdAt ? new Date(tx.createdAt).toLocaleDateString('pt-BR') : '-')}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                              tx.type === 'receita_cliente'
                                ? 'bg-emerald-100 text-emerald-800'
                                : tx.type === 'retirada_proprietario'
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {tx.type === 'receita_cliente' ? (
                              <ArrowDownLeft className="w-3 h-3" />
                            ) : (
                              <ArrowUpRight className="w-3 h-3" />
                            )}
                            {tx.type.replace(/_/g, ' ').toUpperCase()}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-medium text-[#181512]">{tx.description}</td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tx.status === 'realizado'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {tx.status.toUpperCase()}
                          </span>
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-bold ${
                            tx.type === 'receita_cliente' ? 'text-emerald-800' : 'text-red-800'
                          }`}
                        >
                          {tx.type === 'receita_cliente' ? '+' : '-'} {formatCurrencyBRL(tx.amountCents)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {confirmRemoveTxId === tx.id ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                type="button"
                                disabled={isRemovingTx}
                                onClick={() => handleRemoveTransaction(tx.id)}
                                className="px-2 py-1 rounded bg-red-700 hover:bg-red-800 disabled:opacity-50 text-white text-[10px] font-bold"
                              >
                                {isRemovingTx ? 'Cancelando...' : 'Confirmar'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemoveTxId(null)}
                                className="px-2 py-1 rounded border border-[#D6CFC5] text-[#181512] text-[10px] font-semibold"
                              >
                                Voltar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRemoveTxError(null);
                                setConfirmRemoveTxId(tx.id);
                              }}
                              title="Cancelar este lançamento"
                              className="p-1.5 rounded text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ABA 3: FLUXO DE CAIXA PREVISTO VS REALIZADO */}
        {activeTab === 'fluxo' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200">
                <span className="text-xs font-bold text-emerald-900 uppercase">Recebimentos Realizados</span>
                <p className="text-2xl font-bold font-mono text-emerald-800 mt-1">
                  {formatCurrencyBRL(totalRevenueRealized)}
                </p>
                <p className="text-[11px] text-emerald-700 mt-1">Entradas liquidadas no caixa</p>
              </div>

              <div className="p-5 rounded-xl bg-red-50 border border-red-200">
                <span className="text-xs font-bold text-red-900 uppercase">Desembolsos Realizados</span>
                <p className="text-2xl font-bold font-mono text-red-800 mt-1">
                  {formatCurrencyBRL(totalExpenseRealized)}
                </p>
                <p className="text-[11px] text-red-700 mt-1">Materiais e despesas pagos</p>
              </div>

              <div className="p-5 rounded-xl bg-[#FAF8F5] border border-[#E5DEC9]">
                <span className="text-xs font-bold text-[#181512] uppercase">Saldo Operacional do Pedido</span>
                <p
                  className={`text-2xl font-bold font-mono mt-1 ${
                    realizedCashBalance >= 0 ? 'text-emerald-800' : 'text-red-800'
                  }`}
                >
                  {formatCurrencyBRL(realizedCashBalance)}
                </p>
                <p className="text-[11px] text-[#6B6257] mt-1">Caixa líquido efetivo</p>
              </div>
            </div>

            <div className="p-5 rounded-xl border border-[#E5DEC9] bg-white space-y-3">
              <h3 className="font-bold text-sm text-[#181512]">
                Comparativo de Resultado Previsto vs Realizado
              </h3>
              <dl className="divide-y divide-[#EFECE6] text-xs">
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#6B6257]">Preço de Venda Contratado</dt>
                  <dd className="font-mono font-bold text-[#181512]">{formatCurrencyBRL(activeSellingPrice)}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#6B6257]">Custo Total Orçado (Materiais + Mão de Obra + Rateio)</dt>
                  <dd className="font-mono text-[#181512]">{formatCurrencyBRL(fin.totalCalculatedCostCents)}</dd>
                </div>
                <div className="py-2.5 flex justify-between">
                  <dt className="text-[#6B6257]">Lucro Operacional Bruto Previsto</dt>
                  <dd className="font-mono font-bold text-purple-900">
                    {formatCurrencyBRL(Math.max(0, (activeSellingPrice ?? 0) - (fin.totalCalculatedCostCents ?? 0)))}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between bg-emerald-50/50 p-2 rounded">
                  <dt className="text-emerald-950 font-semibold">Saldo Pendente a Receber na Entrega</dt>
                  <dd className="font-mono font-bold text-emerald-900">
                    {formatCurrencyBRL(fin.remainingBalanceCents)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        {/* ABA 4: ORÇAMENTO ITEMIZADO & NEGOCIAÇÃO (produto a produto, pedidos com mais de
            um produto incluídos) */}
        {activeTab === 'itemizado' && (
          <div className="space-y-5">
            <p className="text-xs text-[#6B6257]">
              Monta o orçamento a partir da avaliação técnica de Pedro/Lucas e do catálogo de materiais — todo
              custo sem preço cadastrado fica sinalizado como pendente, nunca inventado. Ao homologar, o pedido
              é encaminhado automaticamente para a Carla negociar com o cliente.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-[#57534E] font-medium mb-1">Margem (%)</label>
                <input type="number" value={itemizedMarginPercent} onChange={(e) => setItemizedMarginPercent(parseFloat(e.target.value) || 0)} className="w-full p-2 rounded border border-[#D6CFC5]" />
              </div>
              <div>
                <label className="block text-[#57534E] font-medium mb-1">Taxa (R$)</label>
                <input type="number" value={itemizedFeeReais} onChange={(e) => setItemizedFeeReais(e.target.value)} className="w-full p-2 rounded border border-[#D6CFC5]" />
              </div>
              <div>
                <label className="block text-[#57534E] font-medium mb-1">Desconto (R$)</label>
                <input type="number" value={itemizedDiscountReais} onChange={(e) => setItemizedDiscountReais(e.target.value)} className="w-full p-2 rounded border border-[#D6CFC5]" />
              </div>
              <div>
                <label className="block text-[#57534E] font-medium mb-1">Responsável</label>
                <input type="text" value={itemizedResponsibleName} onChange={(e) => setItemizedResponsibleName(e.target.value)} className="w-full p-2 rounded border border-[#D6CFC5]" />
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleSaveItemizedBudget(false)}
                disabled={isSavingItemized}
                className="px-3.5 py-2 rounded-lg border border-[#D6CFC5] bg-white hover:bg-[#F3EFE6] text-xs font-semibold text-[#181512]"
              >
                Calcular / Atualizar Rascunho
              </button>
              <button
                type="button"
                onClick={() => handleSaveItemizedBudget(true)}
                disabled={isSavingItemized}
                className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                Homologar Orçamento e Encaminhar p/ Carla
              </button>
            </div>

            {itemizedError && <p className="text-xs text-red-700">{itemizedError}</p>}

            {order.itemizedBudget && (
              <div className="p-4 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-[#181512]">Orçamento por Produto</h4>
                  {order.itemizedBudget.confirmedByResponsible ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">Homologado</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">Rascunho</span>
                  )}
                </div>
                {order.itemizedBudget.byProduct.map((b) => {
                  const label =
                    b.productId === 'primary'
                      ? order.furnitureType
                      : order.additionalProducts?.find((p) => p.id === b.productId)?.description || b.productId;
                  return (
                    <div key={b.productId} className="p-3 rounded-lg bg-white border border-[#E5DEC9] text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#181512]">{label}</span>
                        {b.costsPending && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" /> Custo pendente
                          </span>
                        )}
                      </div>
                      {b.items.map((it) => (
                        <p key={it.id} className="text-[#57534E]">
                          {it.name}: {it.quantity ?? 'a levantar'} {it.unit} × {it.unitCostCents != null ? formatCurrencyBRL(it.unitCostCents) : 'pendente'}
                        </p>
                      ))}
                      <p className="font-bold text-[#181512]">
                        Subtotal: {b.sellingPriceCents != null ? formatCurrencyBRL(b.sellingPriceCents) : 'pendente'}
                      </p>
                    </div>
                  );
                })}
                <p className="font-bold text-sm text-[#181512]">
                  Total: {order.itemizedBudget.totalSellingPriceCents != null ? formatCurrencyBRL(order.itemizedBudget.totalSellingPriceCents) : 'pendente'}
                </p>
              </div>
            )}

            {order.itemizedBudget?.confirmedByResponsible && (
              <div className="space-y-2">
                <h4 className="font-bold text-xs uppercase tracking-wider text-[#181512]">Negociação e Pagamento</h4>
                <OrderNegotiationPanel order={order} settings={settings} materialsCatalog={materialsCatalog} defaultOperatorName={settings.responsibleDefaultName} onUpdateOrder={onUpdateOrder} />
              </div>
            )}
          </div>
        )}

        {/* ABA 5: COMPRAS DE MATERIAIS COTADAS PELA ANA — chegam aqui depois que Ana
            devolve a cotação (ver POST .../purchase-requests/:id/quote). Aprovar é uma
            decisão financeira humana genuína: nunca acontece sozinha, mesmo com o resto
            do fluxo (Carla→Pedro→Ana) rodando automaticamente. */}
        {activeTab === 'compras' && (
          <div className="space-y-4">
            <p className="text-xs text-[#6B6257]">
              Pedidos de compra que a Ana já cotou, aguardando sua aprovação financeira. Depois de aprovado, o
              atendimento segue para a Helena acompanhar a execução.
            </p>
            {(order.purchaseRequests || []).length === 0 ? (
              <p className="text-xs text-[#6B6257] italic">Nenhum pedido de compra chegou da Ana ainda.</p>
            ) : (
              <div className="space-y-3">
                {[...(order.purchaseRequests || [])]
                  .filter((pr) => pr.status === 'cotado' || pr.status === 'aprovado')
                  .reverse()
                  .map((pr) => (
                    <div key={pr.id} className="p-4 rounded-xl border border-[#E5DEC9] bg-[#FAF8F5] space-y-3">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <span className="font-mono text-xs text-[#57534E]">{pr.id}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            pr.status === 'aprovado' ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {pr.status === 'aprovado' ? 'Compra Aprovada' : 'Aguardando Aprovação'}
                        </span>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-[11px]">
                          <thead>
                            <tr className="text-[#57534E] border-b border-[#E5DEC9]">
                              <th className="py-1.5 pr-2">Componente / Material</th>
                              <th className="py-1.5 pr-2">Referência no catálogo</th>
                              <th className="py-1.5 pr-2 text-right">Cotado (Ana)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFECE6]">
                            {pr.items.map((item) => {
                              const catalogMatch = findBestCatalogMatch(item.materialName, materialsCatalog, item.unit);
                              const lineCostCents = pr.quote?.lineCostsCents?.[item.component];
                              return (
                                <tr key={item.component}>
                                  <td className="py-1.5 pr-2 text-[#181512]">
                                    {item.component} — {item.materialName}
                                  </td>
                                  <td className="py-1.5 pr-2">
                                    {catalogMatch ? (
                                      <span className="text-[#44403C]">
                                        {catalogMatch.name} ({catalogMatch.supplier})
                                      </span>
                                    ) : (
                                      <span className="text-amber-700">Pendência de cadastro — não encontrado no catálogo</span>
                                    )}
                                  </td>
                                  <td className="py-1.5 pr-2 text-right font-mono">
                                    {lineCostCents != null ? formatCurrencyBRL(lineCostCents) : '—'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      <div className="flex items-center justify-between pt-1 border-t border-[#E5DEC9]">
                        <span className="text-xs text-[#44403C]">
                          Total cotado por {pr.quote?.quotedBy} em{' '}
                          {pr.quote ? new Date(pr.quote.quotedAt).toLocaleString('pt-BR') : '—'}
                        </span>
                        <span className="text-sm font-bold font-mono text-[#181512]">
                          {formatCurrencyBRL(pr.quote?.totalCostCents)}
                        </span>
                      </div>

                      {pr.status === 'aprovado' && pr.financialApproval && (
                        <p className="text-[11px] text-emerald-800">
                          Aprovado por {pr.financialApproval.approvedBy} em{' '}
                          {new Date(pr.financialApproval.approvedAt).toLocaleString('pt-BR')}
                          {pr.financialApproval.notes ? ` — "${pr.financialApproval.notes}"` : ''}
                        </p>
                      )}

                      {pr.status === 'cotado' && (
                        <>
                          {approvingRequestId === pr.id ? (
                            <div className="p-3 rounded-lg bg-white border border-[#D6CFC5] space-y-2">
                              <input
                                type="text"
                                value={approverName}
                                onChange={(e) => setApproverName(e.target.value)}
                                placeholder="Seu nome (obrigatório)"
                                className="w-full p-2 rounded-lg border border-[#D6CFC5] text-xs"
                              />
                              <textarea
                                value={approvalNotes}
                                onChange={(e) => setApprovalNotes(e.target.value)}
                                placeholder="Observações (opcional)"
                                rows={2}
                                className="w-full p-2 rounded-lg border border-[#D6CFC5] text-xs"
                              />
                              {approvalError && <p className="text-xs text-red-700">{approvalError}</p>}
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => setApprovingRequestId(null)}
                                  className="px-3 py-1.5 rounded-lg border border-[#D6CFC5] text-[#57534E] text-[11px] font-medium"
                                >
                                  Cancelar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleApprovePurchase(pr.id)}
                                  disabled={isApprovingPurchase}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-[11px] font-semibold"
                                >
                                  {isApprovingPurchase ? 'Aprovando...' : 'Confirmar Aprovação'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setApprovingRequestId(pr.id)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Aprovar Compra
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
