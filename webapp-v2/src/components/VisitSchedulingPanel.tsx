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

  if (!vs) return null;

  const handleSaveAddress = () => {
    onUpdateOrder({ ...attendance, fullAddress: fullAddressDraft.trim() });
  };

  const pushHistory = (status: VisitSchedulingStatus, note?: string) => ({
    ...vs,
    status,
    history: [...(vs.history || []), { status, at: new Date().toISOString(), note }],
  });

  const handleConfirmScheduling = () => {
    if (!addressConfirmed || !availabilityConfirmed || !responsibleName.trim() || !scheduledDate || !scheduledTime) return;
    onUpdateOrder({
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

  const handleStartVisit = () => {
    onUpdateOrder({ ...attendance, visitScheduling: pushHistory('visita_em_andamento', 'Visita iniciada.') });
  };

  const handleRegisterClarification = () => {
    if (!clarificationNote.trim()) return;
    onUpdateOrder({
      ...attendance,
      visitScheduling: { ...vs, pendingClarificationNote: clarificationNote.trim() },
    });
    setClarificationNote('');
  };

  const handleClearClarification = () => {
    onUpdateOrder({ ...attendance, visitScheduling: { ...vs, pendingClarificationNote: undefined } });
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
          {!responsiblePhone.trim() && (
            <p className="text-[11px] text-amber-700">
              Sem WhatsApp informado, o profissional não recebe o aviso automático — precisa ser avisado manualmente.
            </p>
          )}
          <button
            type="button"
            onClick={handleConfirmScheduling}
            disabled={!addressConfirmed || !availabilityConfirmed || !responsibleName.trim() || !scheduledDate || !scheduledTime}
            className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Confirmar Agendamento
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
            <p className="text-emerald-700">✓ Aviso de WhatsApp enviado ao responsável.</p>
          )}
          {vs.responsiblePhone && vs.notificationError && (
            <p className="text-red-700">⚠ Falha ao enviar o aviso de WhatsApp: {vs.notificationError}</p>
          )}
          <button
            type="button"
            onClick={handleStartVisit}
            className="px-3.5 py-2 rounded-lg bg-[#9A7138] hover:bg-[#845E2B] text-white text-xs font-semibold"
          >
            Iniciar Visita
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
            className="px-2.5 py-1 rounded-lg border border-amber-300 text-amber-800 text-[11px] font-semibold"
          >
            Marcar como resolvida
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
              disabled={!clarificationNote.trim()}
              className="px-2.5 py-2 rounded-lg border border-[#D6CFC5] text-[#57534E] disabled:opacity-40 text-[11px] font-semibold whitespace-nowrap"
            >
              Registrar pendência
            </button>
          </div>
        )
      )}
    </div>
  );
};
