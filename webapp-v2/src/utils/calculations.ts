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

// Singular/plural naive (só pra comparação, nunca pra exibição): "grampos" e
// "grampo" são a mesma palavra pro usuário, mas token por token não batiam —
// achado real: "Grampos de fixação" (material procurado) tinha zero palavras
// em comum com "Grampo Estrutural 14/50..." (item real já cadastrado), porque
// "grampos" ≠ "grampo" como string exata, então não sugeria nada, mesmo
// existindo o item certo no catálogo.
function singularize(token: string): string {
  if (token.length > 3 && token.endsWith('s')) return token.slice(0, -1);
  return token;
}

export function tokenizeMaterialName(name: string): string[] {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove acentos pra "nálon" bater com "nylon"-like variações
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 2 && !MATERIAL_NAME_STOPWORDS.has(token))
    .map(singularize);
}

// Agrupa unidades de medida equivalentes (ex.: "m", "metro", "metros
// lineares" são todas a mesma coisa; "un"/"unidade" são outra) — usado só
// pra detectar INCOMPATIBILIDADE entre a unidade do material procurado e a
// do item do catálogo (metros lineares vs. unidade, por exemplo), nunca pra
// decidir que duas unidades compatíveis são "iguais" pra outro fim. Unidade
// não reconhecida devolve null (nunca usada pra excluir um candidato — só
// filtra quando os dois lados têm unidade conhecida e diferente).
function normalizeUnitGroup(unit: string | undefined | null): string | null {
  if (!unit) return null;
  const n = unit
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
  if (/^(m|metro|metros|ml|metro linear|metros lineares|m linear)$/.test(n)) return 'linear';
  if (/^(m2|m²|metro quadrado|metros quadrados)$/.test(n)) return 'area';
  if (/^(un|und|unid|unidade|unidades|pc|pç|peca|pecas|peça|peças)$/.test(n)) return 'unidade';
  if (/^(kg|quilo|quilos|kilo|kilos)$/.test(n)) return 'peso';
  if (/^(g|grama|gramas)$/.test(n)) return 'peso_leve';
  if (/^(l|litro|litros)$/.test(n)) return 'volume';
  if (/^(rolo|rolos)$/.test(n)) return 'rolo';
  if (/^(caixa|caixas)$/.test(n)) return 'caixa';
  return null;
}

// Sugestão (nunca aplicação automática) de preço do catálogo de compras pra um
// material da ficha de fabricação — os nomes raramente batem palavra por
// palavra (ex: "Corvino/Courino Preto" na ficha vs "Courvir Uruguaio" no
// catálogo), então compara por sobreposição de palavras-chave significativas
// em vez de exigir substring exata, e escolhe o item do catálogo com mais
// palavras em comum. Usado tanto na ficha de fabricação (sugestão de preço)
// quanto na lista de materiais faltantes em PDF (indicar fornecedor real).
//
// unitHint (opcional): a unidade de consumo do material procurado. Bug real
// encontrado e corrigido — "Madeira maciça seca" (precisa de METROS
// LINEARES) batia mais palavras com "Pé Cônico de Madeira Maciça Torneada...
// com Sapatilha" (vendido por UNIDADE) do que com a tábua de madeira real
// cadastrada no catálogo (vendida por metro), só porque "madeira" e "maciça"
// também aparecem no nome do pé — e por isso sugeria um item de categoria
// completamente diferente (ferragem/componente, não matéria-prima em
// metros). Quando as duas unidades são conhecidas e incompatíveis, o item é
// descartado da comparação, mesmo que o nome bata em várias palavras.
export function findBestCatalogMatch(
  materialName: string | undefined,
  catalog: MaterialCatalogItem[],
  unitHint?: string
): MaterialCatalogItem | undefined {
  const materialTokens = tokenizeMaterialName(materialName || '');
  if (materialTokens.length === 0) return undefined;

  const requiredUnitGroup = normalizeUnitGroup(unitHint);

  let bestMatch: MaterialCatalogItem | undefined;
  let bestScore = 0;
  for (const item of catalog) {
    if (requiredUnitGroup) {
      const itemUnitGroup = normalizeUnitGroup(item.consumptionUnit || item.unit);
      if (itemUnitGroup && itemUnitGroup !== requiredUnitGroup) continue;
    }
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
