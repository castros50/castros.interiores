import { BudgetData, BudgetLineCategory, BudgetLineItem, MaterialCatalogItem } from '../types';

// Formata uma quantidade calculada (metros, m², unidades) pra exibição,
// evitando o ruído de ponto flutuante do JavaScript (ex.: 4.2 * 3 vira
// 12.600000000000001, não 12.6) — arredonda pra no máximo 3 casas decimais e
// nunca mostra zeros à direita. Só muda a EXIBIÇÃO; o valor armazenado/usado
// em outros cálculos continua o mesmo.
export function formatQuantity(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '0';
  const rounded = Math.round(value * 1000) / 1000;
  return rounded.toString();
}

// Palavras curtas/comuns demais pra servirem de indício de que dois nomes de
// material são o mesmo item (ex: "de", "com", "ou") — ignoradas na comparação.
const MATERIAL_NAME_STOPWORDS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'com', 'ou', 'e', 'em', 'a', 'o', 'para', 'sem',
]);

export function tokenizeMaterialName(name: string): string[] {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove acentos pra "nálon" bater com "nylon"-like variações
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2 && !MATERIAL_NAME_STOPWORDS.has(token));
}

// Sugestão (nunca aplicação automática) de preço do catálogo de compras pra um
// material da ficha de fabricação — os nomes raramente batem palavra por
// palavra (ex: "Corvino/Courino Preto" na ficha vs "Courvir Uruguaio" no
// catálogo), então compara por sobreposição de palavras-chave significativas
// em vez de exigir substring exata, e escolhe o item do catálogo com mais
// palavras em comum. Usado tanto na ficha de fabricação (sugestão de preço)
// quanto na lista de materiais faltantes em PDF (indicar fornecedor real).
export function findBestCatalogMatch(
  materialName: string | undefined,
  catalog: MaterialCatalogItem[]
): MaterialCatalogItem | undefined {
  const materialTokens = tokenizeMaterialName(materialName || '');
  if (materialTokens.length === 0) return undefined;

  let bestMatch: MaterialCatalogItem | undefined;
  let bestScore = 0;
  for (const item of catalog) {
    const catalogTokens = new Set(tokenizeMaterialName(item.name));
    const overlap = materialTokens.filter((t) => catalogTokens.has(t)).length;
    if (overlap > bestScore) {
      bestScore = overlap;
      bestMatch = item;
    }
  }
  return bestMatch;
}

export interface CategoryCostBreakdown {
  category: BudgetLineCategory;
  subtotalCents: number;
  hasPendingItems: boolean;
  pendingCount: number;
}

export interface BudgetSummaryResult {
  byCategory: Record<BudgetLineCategory, CategoryCostBreakdown>;
  totalInternalCostCents: number;
  hasAnyPendingItems: boolean;
  pendingItemNames: string[];
  sellingPriceCents: number | null;
  estimatedMarginCents: number | null;
  confirmedByResponsible: boolean;
}

export function formatCurrencyBRL(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || Number.isNaN(cents)) {
    return 'pendente';
  }
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100);
}

export function formatMissingText(value: string | string[] | null | undefined): string {
  if (Array.isArray(value)) {
    return value.length > 0 ? value.join('; ') : 'não informado';
  }
  if (!value || value.trim() === '') {
    return 'não informado';
  }
  return value.trim();
}

export function calculateLineItemTotal(item: BudgetLineItem): {
  totalCents: number | null;
  isPending: boolean;
  pendingReason?: string;
} {
  if (item.quantityStatus !== 'Definida' || item.quantity === null || item.quantity === undefined) {
    return {
      totalCents: null,
      isPending: true,
      pendingReason:
        item.quantityStatus === 'A levantar (requer medidas e plano de corte)'
          ? 'quantidade a levantar'
          : 'quantidade pendente',
    };
  }
  if (item.unitCostCents === null || item.unitCostCents === undefined) {
    return {
      totalCents: null,
      isPending: true,
      pendingReason: 'custo unitário pendente',
    };
  }
  return {
    totalCents: Math.round(item.quantity * item.unitCostCents),
    isPending: false,
  };
}

const ALL_CATEGORIES: BudgetLineCategory[] = [
  'Material',
  'Mão de obra',
  'Serviço terceirizado',
  'Transporte',
  'Outro custo',
];

export function calculateBudgetSummary(budget: BudgetData): BudgetSummaryResult {
  if (!budget) {
    return {
      byCategory: {} as Record<BudgetLineCategory, CategoryCostBreakdown>,
      totalInternalCostCents: 0,
      hasAnyPendingItems: false,
      pendingItemNames: [],
      sellingPriceCents: null,
      estimatedMarginCents: null,
      confirmedByResponsible: false,
    };
  }
  const byCategory = {} as Record<BudgetLineCategory, CategoryCostBreakdown>;
  for (const cat of ALL_CATEGORIES) {
    byCategory[cat] = {
      category: cat,
      subtotalCents: 0,
      hasPendingItems: false,
      pendingCount: 0,
    };
  }

  let totalInternalCostCents = 0;
  let hasAnyPendingItems = false;
  const pendingItemNames: string[] = [];

  for (const item of (budget?.items || [])) {
    const cat = byCategory[item.category] ? item.category : 'Outro custo';
    const lineCalc = calculateLineItemTotal(item);
    if (lineCalc.isPending || lineCalc.totalCents === null) {
      byCategory[cat].hasPendingItems = true;
      byCategory[cat].pendingCount += 1;
      hasAnyPendingItems = true;
      pendingItemNames.push(`${item.name} (${lineCalc.pendingReason || 'pendente'})`);
    } else {
      byCategory[cat].subtotalCents += lineCalc.totalCents;
      totalInternalCostCents += lineCalc.totalCents;
    }
  }

  const sellingPriceCents =
    budget.sellingPriceCents !== null && budget.sellingPriceCents !== undefined && budget.sellingPriceCents > 0
      ? budget.sellingPriceCents
      : null;

  const estimatedMarginCents =
    sellingPriceCents !== null && !hasAnyPendingItems
      ? sellingPriceCents - totalInternalCostCents
      : null;

  return {
    byCategory,
    totalInternalCostCents,
    hasAnyPendingItems,
    pendingItemNames,
    sellingPriceCents,
    estimatedMarginCents,
    confirmedByResponsible: Boolean(budget.confirmedByResponsible),
  };
}
