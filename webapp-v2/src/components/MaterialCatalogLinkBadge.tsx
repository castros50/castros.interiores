import React, { useState } from 'react';
import { Check, AlertTriangle, HelpCircle } from 'lucide-react';
import { CatalogLinkStatus, MaterialCatalogItem } from '../types';
import { formatCurrencyBRL } from '../utils/calculations';

interface MaterialCatalogLinkBadgeProps {
  catalogLinkStatus?: CatalogLinkStatus;
  catalogItemId?: string;
  candidateCatalogItemIds?: string[];
  materialsCatalog: MaterialCatalogItem[];
  // Chamado quando o responsável confirma manualmente o vínculo com um item
  // real do catálogo — nunca escolhido sozinho pelo sistema quando há mais
  // de um candidato (ver resolveMaterialCatalogLink/regra de nunca substituir
  // automaticamente por semelhança de nome).
  onConfirmLink: (catalogItemId: string) => void;
}

// Mostra o estado do vínculo de um material com o catálogo real — nunca deixa
// um preço/medida seguir sem essa informação visível. Reaproveitado por Pedro
// (lista de materiais da reforma) e Lucas (ficha técnica de fabricação).
export const MaterialCatalogLinkBadge: React.FC<MaterialCatalogLinkBadgeProps> = ({
  catalogLinkStatus,
  catalogItemId,
  candidateCatalogItemIds,
  materialsCatalog,
  onConfirmLink,
}) => {
  const [selectedCandidateId, setSelectedCandidateId] = useState('');

  if (catalogLinkStatus === 'vinculado' && catalogItemId) {
    const item = materialsCatalog.find((m) => m.id === catalogItemId);
    if (!item) return null;
    return (
      <div className="mt-1 flex items-start gap-1 text-[10px] text-emerald-800 max-w-[11rem]">
        <Check className="w-3 h-3 shrink-0 mt-0.5" />
        <span>
          Vinculado: {item.code ? `${item.code} — ` : ''}
          {item.name} ({formatCurrencyBRL(item.unitCostCents)}/{item.consumptionUnit || item.unit})
        </span>
      </div>
    );
  }

  if (catalogLinkStatus === 'pendente_selecao' && candidateCatalogItemIds && candidateCatalogItemIds.length > 0) {
    return (
      <div className="mt-1 space-y-1 max-w-[12rem]">
        <p className="flex items-center gap-1 text-[10px] font-semibold text-amber-800">
          <HelpCircle className="w-3 h-3 shrink-0" />
          Mais de um item parecido — selecione o real:
        </p>
        <select
          value={selectedCandidateId}
          onChange={(e) => setSelectedCandidateId(e.target.value)}
          className="w-full rounded border border-amber-300 bg-amber-50 px-1.5 py-1 text-[10px]"
        >
          <option value="">Escolher item do catálogo...</option>
          {candidateCatalogItemIds.map((id) => {
            const item = materialsCatalog.find((m) => m.id === id);
            if (!item) return null;
            return (
              <option key={id} value={id}>
                {item.code ? `${item.code} — ` : ''}
                {item.name} ({formatCurrencyBRL(item.unitCostCents)}/{item.consumptionUnit || item.unit})
              </option>
            );
          })}
        </select>
        <button
          type="button"
          disabled={!selectedCandidateId}
          onClick={() => {
            if (selectedCandidateId) onConfirmLink(selectedCandidateId);
          }}
          className="w-full rounded border border-amber-400 bg-amber-100 hover:bg-amber-200 disabled:opacity-40 px-2 py-1 text-[10px] font-semibold text-amber-900"
        >
          Confirmar vínculo
        </button>
      </div>
    );
  }

  if (catalogLinkStatus === 'pendente_cadastro') {
    return (
      <div className="mt-1 flex items-start gap-1 text-[10px] font-semibold text-red-800 max-w-[11rem]">
        <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
        <span>Matéria-prima não cadastrada — revisão da Mila</span>
      </div>
    );
  }

  return null;
};
