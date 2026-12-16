import React, { useState } from 'react';
import { CheckCircle2, AlertTriangle, RotateCcw, PhoneCall, X, FileDown } from 'lucide-react';
import { AttendanceRecord, NegotiationResult, WorkshopSettings } from '../types';
import { formatCurrencyBRL } from '../utils/calculations';
import { generateClosingReceiptPdf } from '../utils/pdfGenerator';
import {
  ATTENDANCE_STAGE_LABELS,
  NEGOTIATION_RESULT_LABELS,
  FULFILLMENT_STAGE_LABELS,
  deriveAttendanceStage,
  getLiveNegotiationResult,
  deriveFulfillmentStage,
  computeOrderFinancialSnapshot,
} from '../utils/attendanceLifecycle';

interface AttendanceClosurePanelProps {
  attendance: AttendanceRecord;
  settings: WorkshopSettings;
  defaultOperatorName?: string;
  onUpdateOrder: (updated: AttendanceRecord) => void;
}

const CLOSURE_RESULT_OPTIONS: NegotiationResult[] = [
  'venda_confirmada',
  'orcamento_recusado',
  'cliente_desistiu',
  'encerrado_sem_venda',
  'sem_retorno_encerrado',
  'informativo_sem_negociacao',
];

export const AttendanceClosurePanel: React.FC<AttendanceClosurePanelProps> = ({
  attendance,
  settings,
  defaultOperatorName,
  onUpdateOrder,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isReopenFormOpen, setIsReopenFormOpen] = useState(false);
  const [isContactFormOpen, setIsContactFormOpen] = useState(false);

  const liveResult = getLiveNegotiationResult(attendance);
  const [negotiationResult, setNegotiationResult] = useState<NegotiationResult>(
    liveResult === 'venda_confirmada' || liveResult === 'orcamento_recusado' ? liveResult : 'venda_confirmada'
  );
  const [summary, setSummary] = useState('');
  const [reason, setReason] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [effectiveClosedAt, setEffectiveClosedAt] = useState(new Date().toISOString().slice(0, 10));
  const [dateUnknown, setDateUnknown] = useState(false);
  const [closedBy, setClosedBy] = useState(defaultOperatorName || '');
  const [missing, setMissing] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reopenReason, setReopenReason] = useState('');
  const [reopenedBy, setReopenedBy] = useState(defaultOperatorName || '');
  const [isReopening, setIsReopening] = useState(false);

  const [contactBy, setContactBy] = useState(defaultOperatorName || '');
  const [contactNotes, setContactNotes] = useState('');
  const [isRegisteringContact, setIsRegisteringContact] = useState(false);

  // Previsão de entrega — campo geral (ver types.ts), editável mesmo depois do
  // atendimento encerrado, sem precisar reabrir nem passar pelo orçamento
  // itemizado/negociação da Mila. Persiste pelo PUT genérico de atendimento.
  const [deliveryDateInput, setDeliveryDateInput] = useState(attendance.deliveryDate || '');
  const [isSavingDeliveryDate, setIsSavingDeliveryDate] = useState(false);
  const [deliveryDateError, setDeliveryDateError] = useState<string | null>(null);

  const handleSaveDeliveryDate = async () => {
    setIsSavingDeliveryDate(true);
    setDeliveryDateError(null);
    try {
      const res = await fetch(`/api/attendances/${attendance.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliveryDate: deliveryDateInput || undefined }),
      });
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        setDeliveryDateError(data.error || 'Erro ao salvar a previsão de entrega.');
        return;
      }
      onUpdateOrder(data.attendance);
    } catch (err) {
      setDeliveryDateError(err instanceof Error ? err.message : 'Erro de comunicação ao salvar a previsão de entrega.');
    } finally {
      setIsSavingDeliveryDate(false);
    }
  };

  // Tecido e acabamento — mesma regra de confirmação explícita usada em
  // OrderNegotiationPanel (nunca inferido do orçamento): só existe depois de
  // alguém registrar nome/cor de verdade. Reaproveita a mesma rota de servidor
  // (POST /api/orders/:id/fabric-selection), já que atendimentos encerrados
  // pelo fluxo simplificado nunca chegam a abrir aquela tela.
  const [isEditingFabric, setIsEditingFabric] = useState(false);
  const [fabricName, setFabricName] = useState('');
  const [fabricColor, setFabricColor] = useState('');
  const [fabricConfirmedBy, setFabricConfirmedBy] = useState(defaultOperatorName || '');
  const [isSavingFabric, setIsSavingFabric] = useState(false);
  const [fabricError, setFabricError] = useState<string | null>(null);

  const handleSaveFabricSelection = async () => {
    if (!fabricName.trim() || !fabricConfirmedBy.trim()) {
      setFabricError('Informe o nome do tecido e quem está confirmando.');
      return;
    }
    setIsSavingFabric(true);
    setFabricError(null);
    try {
      const res = await fetch(`/api/orders/${attendance.id}/fabric-selection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: fabricName.trim(),
          color: fabricColor.trim() || undefined,
          confirmedBy: fabricConfirmedBy.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.order) {
        setFabricError(data.error || 'Erro ao registrar o tecido escolhido.');
        return;
      }
      onUpdateOrder(data.order);
      setIsEditingFabric(false);
    } catch (err) {
      setFabricError(err instanceof Error ? err.message : 'Erro de comunicação ao registrar o tecido escolhido.');
    } finally {
      setIsSavingFabric(false);
    }
  };

  const stage = deriveAttendanceStage(attendance);
  const fulfillmentStage = deriveFulfillmentStage(attendance);
  const liveSnapshot = computeOrderFinancialSnapshot(attendance);

  const handleSubmitFinalize = async () => {
    setIsSubmitting(true);
    setMissing([]);
    setError(null);
    try {
      const res = await fetch(`/api/attendances/${attendance.id}/finalize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          negotiationResult,
          summary,
          reason: reason || undefined,
          nextAction: nextAction || undefined,
          effectiveClosedAt: dateUnknown ? null : effectiveClosedAt,
          effectiveClosedAtUnknown: dateUnknown,
          closedBy,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMissing(data.missing || []);
        setError(data.error || 'Não foi possível finalizar o atendimento.');
        return;
      }
      onUpdateOrder(data.attendance);
      setIsFormOpen(false);
      setSummary('');
      setReason('');
      setNextAction('');
    } catch {
      setError('Falha de rede ao finalizar o atendimento.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReopen = async () => {
    setIsReopening(true);
    setError(null);
    try {
      const res = await fetch(`/api/attendances/${attendance.id}/reopen`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reopenReason, reopenedBy }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Não foi possível reabrir o atendimento.');
        return;
      }
      onUpdateOrder(data.attendance);
      setIsReopenFormOpen(false);
      setReopenReason('');
    } catch {
      setError('Falha de rede ao reabrir o atendimento.');
    } finally {
      setIsReopening(false);
    }
  };

  const handleRegisterContact = async () => {
    setIsRegisteringContact(true);
    setError(null);
    try {
      const res = await fetch(`/api/attendances/${attendance.id}/contact-attempts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ by: contactBy, notes: contactNotes || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Não foi possível registrar a tentativa de contato.');
        return;
      }
      onUpdateOrder(data.attendance);
      setIsContactFormOpen(false);
      setContactNotes('');
    } catch {
      setError('Falha de rede ao registrar a tentativa de contato.');
    } finally {
      setIsRegisteringContact(false);
    }
  };

  const requiresReason = negotiationResult !== 'venda_confirmada' && negotiationResult !== 'informativo_sem_negociacao';

  return (
    <div className="rounded-xl border border-[#E5DEC9] bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
              stage === 'encerrado'
                ? 'bg-stone-200 text-stone-800'
                : stage === 'aguardando_cliente'
                ? 'bg-amber-100 text-amber-800'
                : stage === 'aguardando_equipe'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-emerald-100 text-emerald-800'
            }`}
          >
            {ATTENDANCE_STAGE_LABELS[stage]}
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-[#F3EEE3] text-[#9A7138]">
            {NEGOTIATION_RESULT_LABELS[liveResult]}
          </span>
          {fulfillmentStage && (
            <span className="px-2.5 py-1 rounded-full text-xs font-bold uppercase bg-indigo-100 text-indigo-800">
              Execução: {FULFILLMENT_STAGE_LABELS[fulfillmentStage]}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!attendance.closure && (
            <button
              type="button"
              onClick={() => setIsContactFormOpen((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[#D6CFC5] text-[#6B6257] text-xs font-semibold flex items-center gap-1.5"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              Registrar tentativa de contato
            </button>
          )}
          {!attendance.closure && (
            <button
              type="button"
              onClick={() => setIsFormOpen((v) => !v)}
              className="px-3.5 py-2 rounded-lg bg-[#181512] hover:bg-[#2A2420] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              Finalizar atendimento
            </button>
          )}
          {attendance.closure && (
            <button
              type="button"
              onClick={() => setIsReopenFormOpen((v) => !v)}
              className="px-3.5 py-2 rounded-lg border border-[#9A7138] text-[#9A7138] text-xs font-semibold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reabrir atendimento
            </button>
          )}
        </div>
      </div>

      {attendance.closurePendency && !attendance.closure && (
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Pendência de confirmação (regra de sem retorno)</p>
            <p>{attendance.closurePendency.reason}</p>
          </div>
        </div>
      )}

      {/* Situação financeira atual — sempre ao vivo, inclusive depois do encerramento */}
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
          <p className="text-[10px] uppercase font-bold text-[#9A7138]">Valor Vendido</p>
          <p className="font-mono font-bold text-[#181512] mt-1">
            {liveSnapshot.saleValueCents != null ? formatCurrencyBRL(liveSnapshot.saleValueCents) : 'Não definido'}
          </p>
        </div>
        <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
          <p className="text-[10px] uppercase font-bold text-[#9A7138]">Recebido</p>
          <p className="font-mono font-bold text-emerald-800 mt-1">{formatCurrencyBRL(liveSnapshot.totalReceivedCents)}</p>
        </div>
        <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-3">
          <p className="text-[10px] uppercase font-bold text-[#9A7138]">Saldo a Receber</p>
          <p className="font-mono font-bold text-red-800 mt-1">
            {liveSnapshot.balanceDueCents != null ? formatCurrencyBRL(liveSnapshot.balanceDueCents) : '—'}
          </p>
        </div>
      </div>

      {attendance.closure && (
        <div className="bg-stone-50 border border-stone-200 rounded-lg p-4 text-xs space-y-1.5">
          <p className="font-bold text-[#181512]">
            Encerrado — {NEGOTIATION_RESULT_LABELS[attendance.closure.negotiationResult]}
          </p>
          <p className="text-[#292524]">{attendance.closure.summary}</p>
          {attendance.closure.reason && <p className="text-[#6B6257]">Motivo: {attendance.closure.reason}</p>}
          {attendance.closure.nextAction && (
            <p className="text-[#6B6257]">Próxima providência: {attendance.closure.nextAction}</p>
          )}
          <p className="text-[#6B6257]">
            Data efetiva do encerramento:{' '}
            {attendance.closure.effectiveClosedAtUnknown || !attendance.closure.effectiveClosedAt
              ? 'Não informada (desconhecida)'
              : new Date(attendance.closure.effectiveClosedAt).toLocaleDateString('pt-BR')}
            {' · '}Registrado no sistema em {new Date(attendance.closure.recordedAt).toLocaleString('pt-BR')}
          </p>
          <p className="text-[#6B6257]">Responsável pelo encerramento: {attendance.closure.closedBy}</p>
          {attendance.closure.financialSnapshot && (
            <p className="text-[#6B6257]">
              Situação financeira no momento do encerramento: vendido{' '}
              {attendance.closure.financialSnapshot.saleValueCents != null
                ? formatCurrencyBRL(attendance.closure.financialSnapshot.saleValueCents)
                : 'não definido'}
              , recebido {formatCurrencyBRL(attendance.closure.financialSnapshot.totalReceivedCents)}, saldo{' '}
              {attendance.closure.financialSnapshot.balanceDueCents != null
                ? formatCurrencyBRL(attendance.closure.financialSnapshot.balanceDueCents)
                : '—'}
              .
            </p>
          )}

          {/* Tecido e acabamento — mesma regra do OrderNegotiationPanel: nunca
              "confirmado" sem registro explícito; aqui porque este atendimento
              foi encerrado sem nunca abrir aquela tela. */}
          <div className="p-3 rounded-lg bg-white border border-[#E5DEC9] space-y-1.5">
            <p className="font-bold text-[10px] uppercase tracking-wider text-[#181512]">Tecido e Acabamento</p>
            {!isEditingFabric && attendance.fabricSelection && (
              <div className="flex items-center justify-between">
                <p className="text-[#292524]">
                  {attendance.fabricSelection.name}
                  {attendance.fabricSelection.color ? ` — ${attendance.fabricSelection.color}` : ''}
                  <span className="text-[#6B6257]"> · confirmado por {attendance.fabricSelection.confirmedBy}</span>
                </p>
                <button type="button" onClick={() => setIsEditingFabric(true)} className="text-[11px] font-semibold text-[#9A7138] underline">
                  Trocar
                </button>
              </div>
            )}
            {!isEditingFabric && !attendance.fabricSelection && (
              <div className="flex items-center justify-between">
                <p className="text-[#6B6257] italic">Tecido a definir.</p>
                <button
                  type="button"
                  onClick={() => setIsEditingFabric(true)}
                  className="px-2.5 py-1 rounded bg-[#9A7138] hover:bg-[#845E2B] text-white text-[11px] font-semibold"
                >
                  Registrar Tecido
                </button>
              </div>
            )}
            {isEditingFabric && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="Nome do tecido"
                    value={fabricName}
                    onChange={(e) => setFabricName(e.target.value)}
                    className="p-1.5 rounded border border-[#D6CFC5] text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Cor"
                    value={fabricColor}
                    onChange={(e) => setFabricColor(e.target.value)}
                    className="p-1.5 rounded border border-[#D6CFC5] text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Confirmado por"
                    value={fabricConfirmedBy}
                    onChange={(e) => setFabricConfirmedBy(e.target.value)}
                    className="p-1.5 rounded border border-[#D6CFC5] text-xs"
                  />
                </div>
                {fabricError && <p className="text-red-700">{fabricError}</p>}
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={isSavingFabric}
                    onClick={handleSaveFabricSelection}
                    className="px-2.5 py-1 rounded bg-[#181512] hover:bg-[#2E2722] disabled:opacity-50 text-white text-[11px] font-semibold"
                  >
                    {isSavingFabric ? 'Salvando...' : 'Confirmar'}
                  </button>
                  <button type="button" onClick={() => { setIsEditingFabric(false); setFabricError(null); }} className="px-2.5 py-1 rounded border border-[#D6CFC5] text-[11px] font-semibold">
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Previsão de entrega — campo geral, editável mesmo sem negociação. */}
          <div className="p-3 rounded-lg bg-white border border-[#E5DEC9] flex items-center gap-2 flex-wrap">
            <p className="font-bold text-[10px] uppercase tracking-wider text-[#181512] shrink-0">Previsão de Entrega</p>
            <input
              type="date"
              value={deliveryDateInput}
              onChange={(e) => setDeliveryDateInput(e.target.value)}
              className="p-1.5 rounded border border-[#D6CFC5] text-xs"
            />
            <button
              type="button"
              disabled={isSavingDeliveryDate}
              onClick={handleSaveDeliveryDate}
              className="px-2.5 py-1 rounded bg-[#181512] hover:bg-[#2E2722] disabled:opacity-50 text-white text-[11px] font-semibold"
            >
              {isSavingDeliveryDate ? 'Salvando...' : 'Salvar'}
            </button>
            {deliveryDateError && <p className="text-red-700 text-xs w-full">{deliveryDateError}</p>}
          </div>

          <button
            type="button"
            onClick={() => generateClosingReceiptPdf(attendance, settings)}
            className="mt-1 px-3 py-1.5 rounded-lg bg-[#181512] hover:bg-[#2E2722] text-white text-[11px] font-semibold flex items-center gap-1.5"
          >
            <FileDown className="w-3.5 h-3.5" /> Baixar Comprovante de Fechamento
          </button>
        </div>
      )}

      {(attendance.closureHistory || []).length > 0 && (
        <details className="text-xs text-[#6B6257]">
          <summary className="cursor-pointer font-semibold text-[#181512]">
            Histórico de reaberturas ({attendance.closureHistory!.length})
          </summary>
          <div className="mt-2 space-y-2">
            {attendance.closureHistory!.map((r) => (
              <div key={r.id} className="border-l-2 border-[#E5DEC9] pl-3">
                <p>
                  Reaberto por {r.reopenedBy} em {new Date(r.reopenedAt).toLocaleString('pt-BR')} — {r.reason}
                </p>
                <p className="text-[10px]">
                  Encerramento anterior: {NEGOTIATION_RESULT_LABELS[r.previousClosure.negotiationResult]} ·{' '}
                  {r.previousClosure.summary}
                </p>
              </div>
            ))}
          </div>
        </details>
      )}

      {error && <p className="text-xs text-red-700">{error}</p>}

      {isContactFormOpen && (
        <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-4 space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={contactBy}
              onChange={(e) => setContactBy(e.target.value)}
              placeholder="Quem fez o contato *"
              className="rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={contactNotes}
              onChange={(e) => setContactNotes(e.target.value)}
              placeholder="Observação (opcional)"
              className="rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRegisterContact}
              disabled={isRegisteringContact || !contactBy.trim()}
              className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-60 text-white text-xs font-semibold"
            >
              {isRegisteringContact ? 'Registrando...' : 'Registrar'}
            </button>
            <button
              type="button"
              onClick={() => setIsContactFormOpen(false)}
              className="px-3.5 py-2 rounded-lg border border-[#D6CFC5] text-[#6B6257] text-xs font-semibold"
            >
              Cancelar
            </button>
          </div>
          {(attendance.contactAttempts || []).length > 0 && (
            <p className="text-[11px] text-[#6B6257]">
              {attendance.contactAttempts!.length} tentativa(s) já registrada(s).
            </p>
          )}
        </div>
      )}

      {isReopenFormOpen && (
        <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-4 space-y-2.5">
          <textarea
            value={reopenReason}
            onChange={(e) => setReopenReason(e.target.value)}
            placeholder="Motivo da reabertura *"
            className="w-full rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
            rows={2}
          />
          <input
            type="text"
            value={reopenedBy}
            onChange={(e) => setReopenedBy(e.target.value)}
            placeholder="Quem está reabrindo *"
            className="w-full rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleReopen}
              disabled={isReopening || !reopenReason.trim() || !reopenedBy.trim()}
              className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-60 text-white text-xs font-semibold"
            >
              {isReopening ? 'Reabrindo...' : 'Confirmar reabertura'}
            </button>
            <button
              type="button"
              onClick={() => setIsReopenFormOpen(false)}
              className="px-3.5 py-2 rounded-lg border border-[#D6CFC5] text-[#6B6257] text-xs font-semibold"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {isFormOpen && (
        <div className="bg-[#FAF8F5] border border-[#E5DEC9] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#181512]">Finalizar atendimento</p>
            <button type="button" onClick={() => setIsFormOpen(false)} className="text-[#6B6257]">
              <X className="w-4 h-4" />
            </button>
          </div>

          {missing.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-xs text-red-800">
              <p className="font-semibold mb-1">Faltam estas informações:</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {missing.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase font-bold text-[#9A7138]">Resultado da negociação *</label>
            <select
              value={negotiationResult}
              onChange={(e) => setNegotiationResult(e.target.value as NegotiationResult)}
              className="w-full mt-1 rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
            >
              {CLOSURE_RESULT_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {NEGOTIATION_RESULT_LABELS[opt]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-[#9A7138]">
              Resumo de como o atendimento terminou *
            </label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full mt-1 rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
              rows={2}
            />
          </div>

          {requiresReason && (
            <div>
              <label className="text-[10px] uppercase font-bold text-[#9A7138]">
                Motivo (obrigatório sem venda) *
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full mt-1 rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
                rows={2}
              />
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase font-bold text-[#9A7138]">Próxima providência (opcional)</label>
            <input
              type="text"
              value={nextAction}
              onChange={(e) => setNextAction(e.target.value)}
              className="w-full mt-1 rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div>
              <label className="text-[10px] uppercase font-bold text-[#9A7138]">Data efetiva do encerramento *</label>
              <input
                type="date"
                value={effectiveClosedAt}
                onChange={(e) => setEffectiveClosedAt(e.target.value)}
                disabled={dateUnknown}
                className="w-full mt-1 rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs disabled:opacity-50"
              />
            </div>
            <label className="flex items-center gap-2 text-[11px] text-[#6B6257] pb-2">
              <input type="checkbox" checked={dateUnknown} onChange={(e) => setDateUnknown(e.target.checked)} />
              Não sei a data real
            </label>
          </div>

          <div>
            <label className="text-[10px] uppercase font-bold text-[#9A7138]">Responsável pelo encerramento *</label>
            <input
              type="text"
              value={closedBy}
              onChange={(e) => setClosedBy(e.target.value)}
              className="w-full mt-1 rounded-lg border border-[#D6CFC5] px-3 py-2 text-xs"
            />
          </div>

          {negotiationResult === 'venda_confirmada' && (
            <p className="text-[11px] text-[#6B6257]">
              Valor buscado automaticamente do orçamento/negociação aprovado:{' '}
              {liveSnapshot.saleValueCents != null ? formatCurrencyBRL(liveSnapshot.saleValueCents) : 'nenhum valor encontrado ainda'}
              .
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSubmitFinalize}
              disabled={isSubmitting}
              className="px-3.5 py-2 rounded-lg bg-[#181512] hover:bg-[#2A2420] disabled:opacity-60 text-white text-xs font-semibold"
            >
              {isSubmitting ? 'Finalizando...' : 'Confirmar encerramento'}
            </button>
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-3.5 py-2 rounded-lg border border-[#D6CFC5] text-[#6B6257] text-xs font-semibold"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
