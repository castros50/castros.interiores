import { AttendanceRecord, BudgetData, BudgetLineCategory, BudgetLineItem, ItemizedBudget, MaterialCatalogItem } from '../types';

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

export type CatalogLinkStatusResult = 'vinculado' | 'pendente_selecao' | 'pendente_cadastro';

export interface CatalogLinkResolution {
  status: CatalogLinkStatusResult;
  catalogItemId?: string;
  candidateCatalogItemIds?: string[];
}

// Distância de Levenshtein simples — só usada pra achar candidatos por
// "parecença" (sinônimo/grafia alternativa, ex.: "Corvino" vs "Courvin"),
// nunca pra provar equivalência (ver isFuzzyTokenMatch).
function levenshteinDistance(a: string, b: string): number {
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[a.length][b.length];
}

// Duas palavras "parecidas o bastante" pra sugerir (nunca pra provar) que são
// a mesma coisa — ex.: "corvino" (grafia popular) vs "courvin" (nome real do
// material) não compartilham nenhum token exato, mas a distância de edição é
// pequena. Tokens curtos demais (<4 letras) não entram nessa comparação: o
// risco de falso positivo é alto demais pra uma palavra tipo "pes"/"cor".
function isFuzzyTokenMatch(a: string, b: string): boolean {
  if (a === b) return false; // igualdade exata já conta como match forte, não "parecido"
  const maxLen = Math.max(a.length, b.length);
  if (maxLen < 4) return false;
  return levenshteinDistance(a, b) <= Math.max(1, Math.round(maxLen * 0.3));
}

// Resolução formal do vínculo de um material com o catálogo real — usada por
// Pedro (reforma) e Lucas (fabricação) antes de qualquer preço entrar no
// orçamento. Dois níveis de evidência, nunca misturados:
// - Palavra EXATA em comum (já considerando singular/plural) — se só um item
//   do catálogo tem a pontuação mais alta, vincula sozinho ('vinculado').
// - Só palavra PARECIDA (sinônimo/grafia alternativa, sem nenhuma palavra
//   exata em comum) — a regra é explícita: "sinônimo ajuda a localizar, mas
//   não comprova equivalência", então isso NUNCA vincula sozinho, mesmo
//   havendo um candidato só; sempre vira 'pendente_selecao' pra confirmação
//   humana.
// Sem nenhum candidato (exato ou parecido) com unidade compatível, devolve
// 'pendente_cadastro' — nunca inventa um vínculo.
export function resolveMaterialCatalogLink(
  materialName: string | undefined,
  catalog: MaterialCatalogItem[],
  unitHint?: string
): CatalogLinkResolution {
  const materialTokens = tokenizeMaterialName(materialName || '');
  if (materialTokens.length === 0) return { status: 'pendente_cadastro' };

  const requiredUnitGroup = normalizeUnitGroup(unitHint);
  // Token com dígito (ex.: "d26", "27cm", "300", "1450") é tratado como
  // especificação técnica, não descrição genérica. Achado real: "Espuma D26"
  // (densidade que não existe no catálogo) estava virando "pendente_seleção"
  // com todas as espumas D28/D33/D45 como candidatas, só porque compartilham
  // a palavra genérica "espuma" — mas "d26" não bate (nem exato, nem parecido)
  // com "d28"/"d33"/"d45" de nenhuma delas: é um conflito de especificação, não
  // uma informação ausente. Por isso, se a consulta tem algum token numérico
  // e um item do catálogo não tem correspondência (exata ou parecida) pra
  // TODOS eles, esse item é descartado — não vira candidato de jeito nenhum.
  const specTokens = materialTokens.filter((t) => /\d/.test(t));

  // Evidência "forte" (vínculo automático) exige 100% das palavras da consulta
  // batendo exatamente com o item do catálogo. Uma palavra só (mesmo que seja a
  // única da consulta) nunca basta quando junto com outras no mesmo item —
  // ver regra 3: sinônimo/coincidência parcial não comprova equivalência.
  const strongScored: Array<{ item: MaterialCatalogItem; score: number }> = [];
  const weakCandidates: MaterialCatalogItem[] = [];

  for (const item of catalog) {
    // Divergência de UNIDADE (ex.: proposta em "m²" pra um item cadastrado como
    // "metro") nunca é motivo pra excluir o item da busca inteiramente — achado
    // real: "Manta Acrílica Siliconada 200g" (cadastrada em metro linear) ficava
    // invisível pra uma consulta "Manta acrílica" com unidade "m²", mesmo tendo
    // 100% do nome batendo, porque a unidade só é uma convenção de medida
    // (confusão de rótulo), não uma incompatibilidade real de material — ver
    // regra 5 (converter com cálculo demonstrado ou confirmar com humano, nunca
    // descartar silenciosamente um item que de fato existe no catálogo). Por
    // isso só impede o vínculo AUTOMÁTICO; o item continua como candidato pra
    // confirmação humana.
    const itemUnitGroup = normalizeUnitGroup(item.consumptionUnit || item.unit);
    const unitMismatch = !!requiredUnitGroup && !!itemUnitGroup && itemUnitGroup !== requiredUnitGroup;

    const catalogTokens = Array.from(new Set(tokenizeMaterialName(item.name)));

    const hasConflictingSpec = specTokens.some(
      (st) => !catalogTokens.some((ct) => st === ct || isFuzzyTokenMatch(st, ct))
    );
    if (hasConflictingSpec) continue;

    const exactOverlap = materialTokens.filter((t) => catalogTokens.includes(t)).length;
    const isFullMatch = exactOverlap > 0 && exactOverlap === materialTokens.length;
    if (isFullMatch && !unitMismatch) {
      strongScored.push({ item, score: exactOverlap });
      continue;
    }
    const hasFuzzyMatch = materialTokens.some((mt) => catalogTokens.some((ct) => isFuzzyTokenMatch(mt, ct)));
    if (exactOverlap > 0 || hasFuzzyMatch || (isFullMatch && unitMismatch)) weakCandidates.push(item);
  }

  if (strongScored.length > 0) {
    const topScore = Math.max(...strongScored.map((s) => s.score));
    const topCandidates = strongScored.filter((s) => s.score === topScore);
    if (topCandidates.length === 1) {
      return { status: 'vinculado', catalogItemId: topCandidates[0].item.id };
    }
    return {
      status: 'pendente_selecao',
      candidateCatalogItemIds: topCandidates.map((c) => c.item.id),
    };
  }

  if (weakCandidates.length > 0) {
    return {
      status: 'pendente_selecao',
      candidateCatalogItemIds: weakCandidates.map((c) => c.id),
    };
  }

  return { status: 'pendente_cadastro' };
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

// Custo Direto de Materiais do pedido — SEMPRE derivado da soma real dos
// materiais já vinculados ao catálogo (nunca um valor digitado à mão). Achado
// real: o campo na tela da Mila era um número livre, completamente
// desconectado do vínculo de catálogo construído nesta mesma correção — um
// orçamento podia ficar com custo de material "confrontando" o que está
// realmente cadastrado/comprado. Item ainda sem vínculo confirmado
// (pendente_seleção/pendente_cadastro) nunca entra na soma — precisa ser
// resolvido primeiro (ver resolveMaterialCatalogLink). Compartilhado entre
// servidor (persiste o valor a cada salvamento financeiro) e frontend (exibe
// sempre a versão mais atual, mesmo antes de um novo salvamento acontecer).
export function computeMaterialsDirectCostCents(order: AttendanceRecord): number {
  if (order.orderType === 'Fabricação') {
    const materials = order.manufacturingData?.materialRequirements || order.manufacturingData?.materials || [];
    return materials.reduce((sum, m) => {
      if (!m.materialId) return sum;
      if (m.totalCostCents != null) return sum + m.totalCostCents;
      const qty = m.totalRequired ?? m.totalOrderRequirement ?? 0;
      return sum + (m.unitCostCents != null ? Math.round(m.unitCostCents * qty) : 0);
    }, 0);
  }
  const latestList = (order.materialsLists || [])[(order.materialsLists || []).length - 1];
  if (!latestList) return 0;
  return latestList.items.reduce((sum, it) => {
    if (!it.materialCatalogItemId) return sum;
    const qty = it.purchaseQuantity ?? it.consumptionQuantity ?? 0;
    return sum + (it.unitCostCents != null ? Math.round(it.unitCostCents * qty) : 0);
  }, 0);
}

export interface FabricChoiceItem {
  name: string;
  code?: string;
  photoUrl?: string;
  unit: string;
  quantity: number | null;
}

export interface FabricChoiceInfo {
  // 'nenhum_definido': nenhum item de tecido/revestimento no orçamento ainda —
  // nunca inventa um. 'aguardando_aprovacao': já tem tecido escolhido no
  // orçamento, mas o cliente ainda não decidiu (negotiation.clientDecision
  // vazio). 'aprovado_pelo_cliente': cliente já aceitou a negociação com este
  // orçamento, então o tecido está confirmado de verdade, não só sugerido.
  status: 'nenhum_definido' | 'aguardando_aprovacao' | 'aprovado_pelo_cliente';
  items: FabricChoiceItem[];
}

// Não existe um campo "tecido escolhido" dedicado no atendimento — ele é
// derivado dos itens do orçamento itemizado cujo material vinculado no
// catálogo é da categoria 'tecidos_revestimentos' (ver MaterialCatalogItem).
// Usado tanto pelo painel de negociação quanto pelo PDF de pedido/orçamento,
// pra nunca divergir entre o que a Mila vê na tela e o que vai pro cliente.
export function resolveFabricChoice(
  itemizedBudget: ItemizedBudget | undefined,
  materialsCatalog: MaterialCatalogItem[],
  clientDecision: 'aceito' | 'recusado' | undefined
): FabricChoiceInfo {
  const catalogById = new Map(materialsCatalog.map((m) => [m.id, m]));
  const items: FabricChoiceItem[] = (itemizedBudget?.byProduct || [])
    .flatMap((p) => p.items)
    .filter((item) => item.catalogItemId && catalogById.get(item.catalogItemId)?.rawCategory === 'tecidos_revestimentos')
    .map((item) => {
      const catalogEntry = catalogById.get(item.catalogItemId!)!;
      return {
        name: catalogEntry.name,
        code: catalogEntry.code,
        photoUrl: catalogEntry.photoUrl,
        unit: item.unit,
        quantity: item.quantity,
      };
    });

  const status: FabricChoiceInfo['status'] =
    items.length === 0 ? 'nenhum_definido' : clientDecision === 'aceito' ? 'aprovado_pelo_cliente' : 'aguardando_aprovacao';

  return { status, items };
}
