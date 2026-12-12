import React, { useState } from 'react';
import { CalendarClock, CheckCircle2, MapPin, UserCheck, AlertTriangle } from 'lucide-react';
import { AttendanceRecord, VisitSchedulingStatus } from '../types';

const STATUS_LABELS: Record<VisitSchedulingStatus, string> = {
  aguardando_agendamento: 'Aguardando agendamento',
  visita_agendada: 'Visita agendada',
  visita_em_andamento: 'Visita em andamento',
  ficha_enviada: 'Ficha enviada ao Pedro',
  orcamento_em_elaboracao: 'Orçamento em elaboração',
  orcamento_enviado: 'Orçamento enviado ao cliente',
};

const STATUS_COLORS: Record<VisitSchedulingStatus, string> = {
  aguardando_agendamento: 'bg-amber-100 text-amber-900 border-amber-300',
  visita_agendada: 'bg-blue-100 text-blue-900 border-blue-300',
  visita_em_andamento: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  ficha_enviada: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  orcamento_em_elaboracao: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  orcamento_enviado: 'bg-emerald-100 text-emerald-900 border-emerald-300',
};

interface VisitSchedulingPanelProps {
  attendance: AttendanceRecord;
  onUpdateOrder: (updated: AttendanceRecord) => void;
  // Leva direto pra etapa de fotos/preenchimento do fluxo (Pedro ou Lucas, cada
  // tela com sua própria numeração de passos) — acha real: sem isso, não ficava
  // claro ONDE preencher a ficha levantada na visita dentro da tela de 8 etapas.
  onGoToStep?: (step: number) => void;
}

// Agendamento da visita técnica — corrige o fluxo em que a Carla exigia ficha
// técnica completa (medidas, tecido, espuma) antes de encaminhar, causando
// desistência. Agora o cliente chega aqui só com tipo de móvel + serviço
// desejado; é este painel que leva o atendimento até a visita, e só então a
// ficha técnica de verdade (reuseItems/foamInspection/fotos, mais abaixo nesta
// mesma tela) é preenchida. Nunca informa o cliente que a visita está
// confirmada antes de registrar data, horário e responsável — essa regra fica
// a cargo da Carla (ver CARLA_WHATSAPP_SYSTEM_INSTRUCTION), que só cita a
// visita como confirmada quando estes mesmos campos já estiverem preenchidos.
export const VisitSchedulingPanel: React.FC<VisitSchedulingPanelProps> = ({
  attendance,
  onUpdateOrder,
  onGoToStep,
}) => {
  const vs = attendance.visitScheduling;
  const [addressConfirmed, setAddressConfirmed] = useState(vs?.addressConfirmed || false);
  const [availabilityConfirmed, setAvailabilityConfirmed] = useState(vs?.clientAvailabilityConfirmed || false);
  const [responsibleName, setResponsibleName] = useState(vs?.responsibleName || '');
  const [responsiblePhone, setResponsiblePhone] = useState(vs?.responsiblePhone || '');
  const [scheduledDate, setScheduledDate] = useState(vs?.scheduledDate || '');
  const [scheduledTime, setScheduledTime] = useState(vs?.scheduledTime || '');
  const [clarificationNote, setClarificationNote] = useState('');
  const [fullAddressDraft, setFullAddressDraft] = useState(attendance.fullAddress || '');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  if (!vs) return null;

  // Salva direto no servidor (PUT /api/attendances/:id) em vez de só chamar
  // onUpdateOrder — em algumas telas esse callback só atualiza o estado local em
  // memória (ex.: rascunho do atendimento), sem persistir nada. As ações deste
  // painel (confirmar agendamento, iniciar/encerrar visita) são decisões já
  // tomadas, não rascunho — precisam gravar de verdade assim que confirmadas,
  // senão um F5 perde tudo e o aviso automático de WhatsApp (que depende dessa
  // mesma rota) nunca dispara.
  const persist = async (updated: AttendanceRecord): Promise<boolean> => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/attendances/${updated.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      const data = await res.json();
      if (!res.ok || !data.attendance) {
        throw new Error(data.error || 'Falha ao salvar no servidor.');
      }
      onUpdateOrder(data.attendance);
      return true;
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Erro de comunicação ao salvar.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAddress = () => {
    persist({ ...attendance, fullAddress: fullAddressDraft.trim() });
  };

  const pushHistory = (status: VisitSchedulingStatus, note?: string) => ({
    ...vs,
    status,
    history: [...(vs.history || []), { status, at: new Date().toISOString(), note }],
  });

  const handleConfirmScheduling = () => {
    if (!addressConfirmed || !availabilityConfirmed || !responsibleName.trim() || !scheduledDate || !scheduledTime) return;
    persist({
      ...attendance,
      visitScheduling: {
        ...pushHistory('visita_agendada', `Visita agendada para ${scheduledDate} ${scheduledTime} com ${responsibleName.trim()}.`),
        addressConfirmed,
        clientAvailabilityConfirmed: availabilityConfirmed,
        responsibleName: responsibleName.trim(),
        responsiblePhone: responsiblePhone.trim() || undefined,
        scheduledDate,
        scheduledTime,
      },
    });
  };

  const handleStartVisit = async () => {
    const ok = await persist({ ...attendance, visitScheduling: pushHistory('visita_em_andamento', 'Visita iniciada.') });
    // Antes, depois de "Iniciar Visita" o responsável ficava parado nesta mesma
    // tela, só lendo um texto de instrução — precisava ADEMAIS clicar em "Ir para
    // Fotos e Medidas" pra realmente abrir o formulário de preenchimento. Na
    // prática (relatado em visita real), isso levava a crer que não tinha
    // formulário nenhum. Agora já entra direto na ficha de verdade:
    // reforma → Etapa 03 (Relatório de Defeitos por Área, as 11 áreas — é isso
    // que o profissional preenche na vistoria, não a Etapa 02 que é só upload
    // de foto); fabricação nova → Etapa 02 (Referências & Fotos), ponto de
    // partida do fluxo do Lucas.
    if (ok) onGoToStep?.(attendance.requestType === 'fabricacao_nova' ? 2 : 3);
  };

  const handleRegisterClarification = () => {
    if (!clarificationNote.trim()) return;
    persist({
      ...attendance,
      visitScheduling: { ...vs, pendingClarificationNote: clarificationNote.trim() },
    });
    setClarificationNote('');
  };

  const handleClearClarification = () => {
    persist({ ...attendance, visitScheduling: { ...vs, pendingClarificationNote: undefined } });
  };

  return (
    <div className="p-4 rounded-xl bg-white border border-[#E5DEC9] space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h3 className="font-bold text-sm text-[#181512] flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#9A7138]" />
          Agendamento da Visita Técnica
        </h3>
        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${STATUS_COLORS[vs.status]}`}>
          {STATUS_LABELS[vs.status]}
        </span>
      </div>

      {saveError && (
        <p className="text-xs text-red-700 bg-red-50 border border-red-300 rounded-lg p-2.5">
          ⚠ {saveError} — tente de novo antes de sair da tela, senão essa ação não fica salva.
        </p>
      )}

      {/* Cabeçalho com contato e endereço do cliente — pra quem for fazer a visita
          (ou mandar aviso pro responsável) ter tudo à mão sem precisar procurar na
          Etapa 1. Endereço editável aqui mesmo quando a Carla não coletou. */}
      <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E5DEC9] space-y-2 text-xs">
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          <span>
            <strong>Cliente:</strong> {attendance.clientName || 'não informado'}
          </span>
          <span>
            <strong>Telefone:</strong> {attendance.clientPhone || 'não informado'}
          </span>
          {(attendance.city || attendance.neighborhood) && (
            <span>
              <strong>Bairro/Cidade:</strong> {[attendance.neighborhood, attendance.city].filter(Boolean).join(', ')}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-[#9A7138] shrink-0" />
          <input
            type="text"
            value={fullAddressDraft}
            onChange={(e) => setFullAddressDraft(e.target.value)}
            onBlur={handleSaveAddress}
            placeholder="Endereço completo (rua, número, referência) para a visita"
            className="flex-1 p-1.5 rounded border border-[#D6CFC5] text-xs"
          />
        </div>
      </div>

      {vs.status === 'aguardando_agendamento' && (
        <div className="space-y-2.5 text-xs">
          <p className="text-[#6B6257]">
            Confirme endereço e disponibilidade do cliente, defina o responsável e a data/horário antes de marcar
            como agendada — o cliente só pode ser informado da visita confirmada depois disso.
          </p>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={addressConfirmed} onChange={(e) => setAddressConfirmed(e.target.checked)} />
            <MapPin className="w-3.5 h-3.5 text-[#9A7138]" /> Endereço confirmado com o cliente
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={availabilityConfirmed}
              onChange={(e) => setAvailabilityConfirmed(e.target.checked)}
            />
            <UserCheck className="w-3.5 h-3.5 text-[#9A7138]" /> Disponibilidade do cliente confirmada
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={responsibleName}
              onChange={(e) => setResponsibleName(e.target.value)}
              placeholder="Profissional responsável"
              className="p-2 rounded-lg border border-[#D6CFC5]"
            />
            <input
              type="text"
              value={responsiblePhone}
              onChange={(e) => setResponsiblePhone(e.target.value)}
              placeholder="WhatsApp do responsável (opcional, p/ aviso automático)"
              className="p-2 rounded-lg border border-[#D6CFC5]"
            />
            <input
              type="date"
              value={scheduledDate}
              onChange={(e) => setScheduledDate(e.target.value)}
              className="p-2 rounded-lg border border-[#D6CFC5]"
            />
            <input
              type="time"
              value={scheduledTime}
              onChange={(e) => setScheduledTime(e.target.value)}
              className="p-2 rounded-lg border border-[#D6CFC5]"
            />
          </div>
          <p className="text-[11px] text-amber-700">
            {responsiblePhone.trim()
              ? 'O aviso automático só chega de verdade se o responsável já tiver conversado com o WhatsApp da Castros nas últimas 24h (regra da Meta para mensagem de texto livre) — se nunca conversou por lá, avise por telefone também.'
              : 'Sem WhatsApp informado, o profissional não recebe o aviso automático — precisa ser avisado manualmente.'}
          </p>
          <button
            type="button"
            onClick={handleConfirmScheduling}
            disabled={
              isSaving ||
              !addressConfirmed ||
              !availabilityConfirmed ||
              !responsibleName.trim() ||
              !scheduledDate ||
              !scheduledTime
            }
            className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> {isSaving ? 'Salvando...' : 'Confirmar Agendamento'}
          </button>
        </div>
      )}

      {vs.status === 'visita_agendada' && (
        <div className="space-y-2.5 text-xs">
          <p className="text-[#181512]">
            Visita agendada para <strong>{vs.scheduledDate}</strong> às <strong>{vs.scheduledTime}</strong>, com{' '}
            <strong>{vs.responsibleName}</strong>.
          </p>
          {vs.responsiblePhone && vs.notificationSentAt && (
            <p className="text-amber-700">
              ✓ Mensagem de WhatsApp enviada — mas só chega de verdade se {vs.responsibleName} já tiver uma conversa
              aberta com o WhatsApp da Castros (mandou mensagem pro nosso número nas últimas 24h). Se ele nunca
              conversou com a gente por lá, avise por telefone também pra garantir.
            </p>
          )}
          {vs.responsiblePhone && vs.notificationError && (
            <p className="text-red-700">⚠ Falha ao enviar o aviso de WhatsApp: {vs.notificationError}</p>
          )}
          <button
            type="button"
            onClick={handleStartVisit}
            disabled={isSaving}
            className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-40 text-white text-xs font-semibold"
          >
            {isSaving ? 'Salvando...' : 'Iniciar Visita'}
          </button>
        </div>
      )}

      {vs.status === 'visita_em_andamento' && (
        <div className="space-y-2.5 text-xs">
          <p className="text-[#181512]">
            Visita em andamento com <strong>{vs.responsibleName}</strong>.{' '}
            {attendance.requestType === 'fabricacao_nova' ? (
              <>
                1) Registre fotos e medidas reais do ambiente. 2) Monte o projeto técnico. 3) Ao terminar, clique em{' '}
                <strong>&quot;Aprovar Projeto Técnico&quot;</strong> (Etapa 04 — Revisão do Responsável) — é isso que
                encerra a visita e envia a ficha ao Lucas.
              </>
            ) : (
              <>
                1) Registre fotos, medidas e o estado do estofado. 2) Preencha o reaproveitamento e a espuma. 3) Ao
                terminar, clique em <strong>&quot;Confirmar Revisão do Responsável&quot;</strong> (Etapa 04 — Revisão
                do Responsável) — é isso que encerra a visita e envia a ficha ao Pedro.
              </>
            )}
          </p>
          {onGoToStep && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onGoToStep(2)}
                className="px-3.5 py-2 rounded-lg border border-[#D6CFC5] text-[#1C1917] text-xs font-semibold"
              >
                1. Ir para Fotos e Medidas (Etapa 02)
              </button>
              <button
                type="button"
                onClick={() => onGoToStep(4)}
                className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-xs font-semibold"
              >
                2. Encerrar Visita e Enviar ao{' '}
                {attendance.requestType === 'fabricacao_nova' ? 'Lucas' : 'Pedro'} (Etapa 04)
              </button>
            </div>
          )}
        </div>
      )}

      {(vs.status === 'ficha_enviada' ||
        vs.status === 'orcamento_em_elaboracao' ||
        vs.status === 'orcamento_enviado') && (
        <p className="text-xs text-[#6B6257]">
          Visita concluída por <strong>{vs.responsibleName}</strong> em {vs.scheduledDate}. Ficha técnica recebida — ver
          revisão abaixo.
        </p>
      )}

      {vs.pendingClarificationNote ? (
        <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-xs space-y-1.5">
          <p className="flex items-start gap-1.5 text-amber-900">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <strong>Pendência registrada para {vs.responsibleName || 'o responsável pela visita'}:</strong>{' '}
              {vs.pendingClarificationNote}
            </span>
          </p>
          <button
            type="button"
            onClick={handleClearClarification}
            disabled={isSaving}
            className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 text-[11px] font-semibold disabled:opacity-40"
          >
            {isSaving ? 'Salvando...' : 'Marcar como resolvida'}
          </button>
        </div>
      ) : (
        vs.status !== 'aguardando_agendamento' && (
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={clarificationNote}
              onChange={(e) => setClarificationNote(e.target.value)}
              placeholder="Faltou algo da visita? Registre o que precisa complementar..."
              className="flex-1 p-2 rounded-lg border border-[#D6CFC5] text-xs"
            />
            <button
              type="button"
              onClick={handleRegisterClarification}
              disabled={isSaving || !clarificationNote.trim()}
              className="px-2.5 py-2 rounded-lg border border-[#D6CFC5] text-[#57534E] disabled:opacity-40 text-[11px] font-semibold whitespace-nowrap"
            >
              {isSaving ? 'Salvando...' : 'Registrar pendência'}
            </button>
          </div>
        )
      )}
    </div>
  );
};
