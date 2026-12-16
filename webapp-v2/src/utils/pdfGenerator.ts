import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AttendanceRecord,
  WorkshopSettings,
  ManufacturingProjectData,
  ManufacturingMaterialRequirement,
  ReformMaterialsList,
  FinancialTransaction,
  FixedExpense,
  InspectionSheet,
  InspectionMarking,
  ExecutionManual,
  INSPECTION_COMPONENT_LABELS,
  INSPECTION_MARKING_LABELS,
  TechnicalVisitSheet,
  VisitMeasurement,
  ExplodedViewSimulation,
  AttendancePhoto,
  EXPLODED_VIEW_SIMULATION_CAPTION,
  ProductionOrder,
  ReadyMadeProduct,
  ReadyMadeProductManual,
  ReadyMadeExplodedView,
  MaterialCatalogItem,
  ProductSale,
  ClientRecord,
} from '../types';
import {
  calculateBudgetSummary,
  calculateLineItemTotal,
  formatCurrencyBRL,
  formatMissingText,
  findBestCatalogMatch,
  formatQuantity,
  resolveFabricChoice,
} from './calculations';
import { computeOrderFinancialSnapshot } from './attendanceLifecycle';

// Dados legais da empresa (CCMEI), usados no cabeçalho dos documentos oficiais
// emitidos ao cliente (recibo de pagamento e ficha de pedido/orçamento).
const COMPANY_LEGAL_INFO = {
  legalName: 'Edir Reis de Araujo',
  cnpj: '69.921.693/0001-51',
  addressLine:
    'Passagem São João Batista, nº 27 — Bairro Coqueiro, Ananindeua/PA — CEP 67113-022',
};

interface LoadedImageInfo {
  dataUrl: string;
  width: number;
  height: number;
}

async function loadProportionalImage(url: string): Promise<LoadedImageInfo | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 900;
        let w = img.naturalWidth || 600;
        let h = img.naturalHeight || 450;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.85),
          width: w,
          height: h,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

const PRELIMINARY_DISCLAIMER =
  'Avaliação preliminar por fotos. Serviços e orçamento sujeitos à confirmação pelo responsável da Castros Interiores.';

// Marca/logo da Castros Interiores (mesmo selo do favicon e do cabeçalho do
// site): anel dourado duplo com o monograma "C" em serifa itálica no centro,
// desenhado em cima dos cabeçalhos escuros (#181512) dos relatórios em PDF.
export function drawCastrosLogoMark(doc: jsPDF, cx: number, cy: number, r: number) {
  doc.setDrawColor(154, 113, 56);
  doc.setLineWidth(0.4);
  doc.circle(cx, cy, r, 'S');
  doc.setLineWidth(0.15);
  doc.circle(cx, cy, r * 0.8, 'S');
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(r * 3.6);
  doc.setTextColor(249, 246, 240);
  doc.text('C', cx, cy + r * 0.38, { align: 'center' });
}

function addPageNumbersAndFooter(doc: jsPDF, isConfirmed: boolean, attendanceNumber: string) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(215, 208, 198);
    doc.line(15, 282, 195, 282);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 95, 90);

    if (!isConfirmed) {
      doc.text(PRELIMINARY_DISCLAIMER, 15, 286.5);
    } else {
      doc.text(`Castros Interiores — Atendimento ${attendanceNumber}`, 15, 286.5);
    }

    doc.text(`Página ${i} de ${pageCount}`, 195, 286.5, { align: 'right' });
  }
}

export async function generateInternalReportPdf(
  attendance: AttendanceRecord,
  settings: WorkshopSettings
): Promise<void> {
  if (attendance.orderType === 'Fabricação') {
    return generateManufacturingInternalPdf(attendance, settings);
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const isConfirmed =
    attendance.reviewCompleted && attendance.budget.confirmedByResponsible;

  // Header Banner
  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 22, 'F');
  drawCastrosLogoMark(doc, 23.5, 25, 6);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — RELATÓRIO TÉCNICO INTERNO`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Atendimento: ${attendance.attendanceNumber}   |   Estado: ${attendance.status}   |   Emissão: ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30
  );

  let cursorY = 42;

  // Preliminary Disclaimer Box if not confirmed
  if (!isConfirmed) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(217, 119, 6);
    doc.rect(15, cursorY, 180, 11, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(146, 64, 14);
    doc.text(PRELIMINARY_DISCLAIMER, 18, cursorY + 7);
    cursorY += 16;
  }

  // 1. Identificação do Atendimento
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. IDENTIFICAÇÃO DO ATENDIMENTO E DO MÓVEL', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
    },
    headStyles: {
      fillColor: [45, 40, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    body: [
      ['Número do Atendimento', attendance.attendanceNumber, 'Estado Atual', attendance.status],
      [
        'Cliente',
        formatMissingText(attendance.clientName),
        'Telefone',
        formatMissingText(attendance.clientPhone),
      ],
      [
        'Tipo de Móvel',
        formatMissingText(attendance.furnitureType),
        'Quantidade de Peças',
        formatMissingText(attendance.piecesCount),
      ],
      [
        'Medidas Aproximadas',
        formatMissingText(attendance.approxMeasurements),
        'Tempo de Uso',
        formatMissingText(attendance.usageTime),
      ],
      [
        'Reformas Anteriores',
        formatMissingText(attendance.previousReforms),
        'Responsável pela Revisão',
        attendance.reviewCompleted && attendance.reviewerName
          ? `${attendance.reviewerName} (Revisado)`
          : formatMissingText(attendance.reviewerName || 'Pendente de revisão'),
      ],
      ['Defeitos Relatados', { content: formatMissingText(attendance.reportedDefects), colSpan: 3 }],
      ['Serviço Desejado', { content: formatMissingText(attendance.desiredService), colSpan: 3 }],
      [
        'Preferência Tecido / Conforto',
        { content: formatMissingText(attendance.fabricAndComfortPreference), colSpan: 3 },
      ],
      ['Observações', { content: formatMissingText(attendance.notes), colSpan: 3 }],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 2. Fotos Numeradas
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text(`2. FOTOS NUMERADAS VINCULADAS AO ATENDIMENTO (${attendance.photos.length})`, 15, cursorY);
  cursorY += 5;

  if (attendance.photos.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text('Nenhuma fotografia anexada até o momento.', 15, cursorY + 4);
    cursorY += 10;
  } else {
    const colWidth = 87;
    const boxHeight = 64;
    let col = 0;

    for (let i = 0; i < attendance.photos.length; i++) {
      const photo = attendance.photos[i];
      if (col === 0 && cursorY + boxHeight > 272) {
        doc.addPage();
        cursorY = 20;
      }
      const x = 15 + col * (colWidth + 6);
      doc.setDrawColor(215, 208, 198);
      doc.setFillColor(252, 250, 247);
      doc.rect(x, cursorY, colWidth, boxHeight, 'FD');

      const imgSource = photo.imageUrl || photo.thumbnailDataUrl || '';
      const loaded = imgSource ? await loadProportionalImage(imgSource) : null;

      if (loaded) {
        const maxImgW = colWidth - 6;
        const maxImgH = 42;
        const ratio = Math.min(maxImgW / loaded.width, maxImgH / loaded.height);
        const drawW = loaded.width * ratio;
        const drawH = loaded.height * ratio;
        const offsetX = x + (colWidth - drawW) / 2;
        const offsetY = cursorY + 3 + (maxImgH - drawH) / 2;
        doc.addImage(loaded.dataUrl, 'JPEG', offsetX, offsetY, drawW, drawH);
      } else {
        doc.setFontSize(8);
        doc.setTextColor(120, 113, 108);
        doc.text('[Imagem registrada no atendimento]', x + 6, cursorY + 22);
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(28, 25, 23);
      doc.text(`${photo.code} — ${photo.category}`, x + 3, cursorY + 50);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(87, 83, 78);
      const captionLines = doc.splitTextToSize(
        `${photo.furnitureLabel}: ${photo.caption || 'Sem legenda'}`,
        colWidth - 6
      );
      doc.text(captionLines.slice(0, 2), x + 3, cursorY + 55);

      col++;
      if (col >= 2) {
        col = 0;
        cursorY += boxHeight + 5;
      }
    }
    if (col !== 0) {
      cursorY += boxHeight + 5;
    }
  }

  // 3. Defeitos por Área
  if (cursorY > 235) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('3. RELATÓRIO DE DEFEITOS POR ÁREA E ORIGEM DA INFORMAÇÃO', 15, cursorY);
  cursorY += 4;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(87, 83, 78);
  doc.text(
    `Referência Direita/Esquerda: ${formatMissingText(attendance.leftRightReference)}`,
    15,
    cursorY
  );
  cursorY += 3;

  const activeFindings = attendance.defectFindings.filter(
    (f) => f.reviewStatus !== 'Descartado'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [45, 40, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    head: [
      [
        'Área',
        'Defeito ou Suspeita',
        'Evidência e Foto',
        'Origem',
        'Gravidade',
        'Serviço Sugerido',
        'Verificação Necessária',
        'Revisão',
      ],
    ],
    body:
      activeFindings.length > 0
        ? activeFindings.map((f) => [
            f.area,
            f.defectOrSuspicion,
            f.evidenceAndPhoto,
            f.origin,
            f.severity,
            f.suggestedService,
            f.requiredVerification,
            f.reviewStatus,
          ])
        : [['—', 'Nenhum defeito analisado até o momento', '—', '—', '—', '—', '—', 'Pendente']],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 4. Evidências, Limitações e Fotos Solicitadas
  if (cursorY > 240) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('4. EVIDÊNCIAS, LIMITAÇÕES TÉCNICAS E FOTOS ADICIONAIS SOLICITADAS', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [28, 25, 23] },
    headStyles: { fillColor: [87, 76, 63], textColor: [255, 255, 255] },
    head: [['Tipo de Registro', 'Detalhamento']],
    body: [
      [
        'Resumo da Análise',
        formatMissingText(attendance.aiPreliminarySummary),
      ],
      [
        'Limitações Visuais Registradas',
        attendance.analysisLimitations.length > 0
          ? attendance.analysisLimitations.join(' • ')
          : 'Nenhuma limitação específica registrada.',
      ],
      [
        'Fotos Adicionais Solicitadas',
        attendance.requestedAdditionalPhotos.length > 0
          ? attendance.requestedAdditionalPhotos.join(' • ')
          : 'Nenhuma foto complementar pendente.',
      ],
      [
        'Observações da Revisão Técnica',
        formatMissingText(attendance.reviewerGeneralNotes),
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 5. Recuperação e Reaproveitamento de Materiais
  if (cursorY > 235) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('5. AVALIAÇÃO DE RECUPERAÇÃO E REAPROVEITAMENTO DE MATERIAIS', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 7.5, cellPadding: 2, textColor: [28, 25, 23] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255] },
    head: [
      [
        'Componente',
        'Condição',
        'Possibilidade de Reaproveitamento',
        'Recuperação Necessária',
        'Critério de Aprovação',
        'Efeito Esperado no Custo',
      ],
    ],
    body:
      attendance.reuseItems.length > 0
        ? attendance.reuseItems.map((r) => [
            r.component,
            r.condition,
            r.classification,
            r.requiredRecovery,
            r.approvalCriteria,
            r.expectedCostEffect,
          ])
        : [['—', 'Avaliação de reaproveitamento pendente', '—', '—', '—', '—']],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // Inspeção de Espumas pela Oficina
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, textColor: [28, 25, 23] },
    headStyles: { fillColor: [87, 76, 63], textColor: [255, 255, 255] },
    head: [['Inspeção Presencial de Espumas na Oficina', 'Resultado']],
    body: [
      [
        'Inspeção interna realizada pela oficina?',
        attendance.foamInspection.inspectedByWorkshop ? 'Sim' : 'Não (espuma coberta — inspeção necessária)',
      ],
      ['Deformação permanente', attendance.foamInspection.permanentDeformation],
      ['Retorno após compressão', attendance.foamInspection.compressionReturn],
      ['Esfarelamento', attendance.foamInspection.crumbling],
      ['Odor / Umidade', `${attendance.foamInspection.odor} / ${attendance.foamInspection.moisture}`],
      [
        'Análise de Consumo e Risco de Retrabalho',
        formatMissingText(attendance.materialConsumptionAndReworkAnalysis),
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 6. Custos Internos, Serviços e Materiais
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('6. SERVIÇOS, MATERIAIS E CUSTOS INTERNOS (USO EXCLUSIVO INTERNO)', 15, cursorY);
  cursorY += 3;

  const summary = calculateBudgetSummary(attendance.budget);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2, textColor: [28, 25, 23] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255] },
    head: [['Categoria', 'Item / Serviço', 'Unid.', 'Quantidade', 'Custo Unitário', 'Subtotal Interno']],
    body:
      attendance.budget.items.length > 0
        ? attendance.budget.items.map((item) => {
            const calc = calculateLineItemTotal(item);
            const qtyDisplay =
              item.quantityStatus === 'Definida' && item.quantity !== null
                ? String(item.quantity)
                : item.quantityStatus === 'A levantar (requer medidas e plano de corte)'
                ? 'quantidade a levantar'
                : 'pendente';
            return [
              item.category,
              item.name,
              item.unit,
              qtyDisplay,
              formatCurrencyBRL(item.unitCostCents),
              calc.isPending ? `pendente (${calc.pendingReason})` : formatCurrencyBRL(calc.totalCents),
            ];
          })
        : [['—', 'Nenhum item lançado no orçamento', '—', '—', 'pendente', 'pendente']],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      [
        'Custo Interno Total Apurado',
        summary.hasAnyPendingItems
          ? `${formatCurrencyBRL(summary.totalInternalCostCents)} (TOTAL INCOMPLETO — há itens pendentes)`
          : formatCurrencyBRL(summary.totalInternalCostCents),
        'Preço de Venda Definido pelo Responsável',
        formatCurrencyBRL(summary.sellingPriceCents),
      ],
      [
        'Condições de Pagamento',
        formatMissingText(attendance.budget.paymentConditions),
        'Prazo Estimado',
        formatMissingText(attendance.budget.estimatedDeadline),
      ],
      [
        'Confirmação do Orçamento pelo Responsável',
        attendance.budget.confirmedByResponsible
          ? `Confirmado por ${formatMissingText(attendance.budget.responsibleName)}`
          : 'Pendente de confirmação pelo responsável',
        'Plano de Corte Confirmado?',
        attendance.budget.cuttingPlanConfirmed ? 'Sim' : 'Não (metragem de tecido a levantar)',
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 7. Parecer e Pendências
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('7. PARECER TÉCNICO (COMPENSA REFORMAR?) E PENDÊNCIAS', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      [
        'Conclusão do Parecer',
        `${attendance.opinion.conclusion} (${
          attendance.opinion.isPreliminary ? 'PARECER PRELIMINAR' : 'CONFIRMADO'
        })`,
      ],
      ['Estado da Estrutura', formatMissingText(attendance.opinion.structureStateSummary)],
      ['Extensão dos Danos', formatMissingText(attendance.opinion.damageExtentSummary)],
      ['Complexidade Técnica', attendance.opinion.complexityLevel],
      [
        'Preço de Móvel Novo Equivalente',
        attendance.opinion.equivalentNewFurniturePriceCents
          ? formatCurrencyBRL(attendance.opinion.equivalentNewFurniturePriceCents)
          : 'não informado',
      ],
      [
        'Interesse do Cliente em Conservar a Peça',
        formatMissingText(attendance.opinion.clientInterestInKeeping),
      ],
      ['Motivos da Conclusão', formatMissingText(attendance.opinion.reasons)],
      ['Pendências Atuais', formatMissingText(attendance.opinion.pendingFactors)],
      [
        'O que Pode Mudar a Conclusão',
        formatMissingText(attendance.opinion.whatCouldChangeConclusion),
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  // Danos Ocultos (se houver)
  if (attendance.hiddenDamages && attendance.hiddenDamages.length > 0) {
    if (cursorY > 235) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('8. REGISTRO DE DANOS OCULTOS IDENTIFICADOS NA OFICINA', 15, cursorY);
    cursorY += 3;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [146, 64, 14], textColor: [255, 255, 255] },
      head: [['Data', 'Área', 'Dano Oculto', 'Serviço Adicional', 'Valor Adicional', 'Aprovação do Cliente']],
      body: attendance.hiddenDamages.map((hd) => [
        new Date(hd.discoveredAt).toLocaleDateString('pt-BR'),
        hd.affectedArea,
        hd.description,
        hd.additionalServices,
        formatCurrencyBRL(hd.additionalPriceCents),
        hd.clientApproved
          ? `Aprovado (${hd.clientApprovalNotes || 'Confirmado'})`
          : 'Aguardando aprovação do cliente',
      ]),
    });
  }

  addPageNumbersAndFooter(doc, isConfirmed, attendance.attendanceNumber);
  doc.save(`Relatorio_Interno_${attendance.attendanceNumber}.pdf`);
}

export async function generateClientReportPdf(
  attendance: AttendanceRecord,
  settings: WorkshopSettings
): Promise<void> {
  if (attendance.orderType === 'Fabricação') {
    return generateManufacturingClientPdf(attendance, settings);
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const isConfirmed =
    attendance.reviewCompleted && attendance.budget.confirmedByResponsible;

  // Header Banner
  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — AVALIAÇÃO E PROPOSTA`,
    34,
    24
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Atendimento: ${attendance.attendanceNumber}   |   Cliente: ${formatMissingText(
      attendance.clientName
    )}   |   Data: ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    31.5
  );

  let cursorY = 44;

  // Mandatory Preliminary Disclaimer when not confirmed
  if (!isConfirmed) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(217, 119, 6);
    doc.rect(15, cursorY, 180, 12, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(146, 64, 14);
    doc.text(PRELIMINARY_DISCLAIMER, 18, cursorY + 7.5);
    cursorY += 17;
  }

  // 1. Identificação
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. IDENTIFICAÇÃO DO ATENDIMENTO', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
    },
    body: [
      ['Número do Atendimento', attendance.attendanceNumber, 'Data', new Date(attendance.createdAt).toLocaleDateString('pt-BR')],
      ['Cliente', formatMissingText(attendance.clientName), 'Telefone', formatMissingText(attendance.clientPhone)],
      ['Móvel Avaliado', formatMissingText(attendance.furnitureType), 'Quantidade de Peças', formatMissingText(attendance.piecesCount)],
      ['Medidas Informadas', formatMissingText(attendance.approxMeasurements), 'Preferência de Tecido/Conforto', formatMissingText(attendance.fabricAndComfortPreference)],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 2. Resumo dos Problemas Identificados
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('2. RESUMO DOS PROBLEMAS OBSERVADOS E RELATADOS', 15, cursorY);
  cursorY += 3;

  const activeFindings = attendance.defectFindings.filter(
    (f) => f.reviewStatus !== 'Descartado' && f.origin !== 'Não avaliável'
  );

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [28, 25, 23] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255] },
    head: [['Área do Móvel', 'Diagnóstico / Observação', 'Origem', 'Serviço Recomendado']],
    body:
      activeFindings.length > 0
        ? activeFindings.map((f) => [
            f.area,
            f.defectOrSuspicion,
            f.origin,
            f.suggestedService,
          ])
        : [
            [
              'Geral',
              formatMissingText(attendance.reportedDefects),
              'Relatado pelo cliente',
              formatMissingText(attendance.desiredService),
            ],
          ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 3. Fotos Relevantes
  if (attendance.photos.length > 0) {
    if (cursorY > 220) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text('3. REGISTRO FOTOGRÁFICO DO MÓVEL', 15, cursorY);
    cursorY += 5;

    const relevantPhotos = attendance.photos.slice(0, 4);
    const colWidth = 87;
    const boxHeight = 60;
    let col = 0;

    for (const photo of relevantPhotos) {
      if (col === 0 && cursorY + boxHeight > 272) {
        doc.addPage();
        cursorY = 20;
      }
      const x = 15 + col * (colWidth + 6);
      doc.setDrawColor(215, 208, 198);
      doc.setFillColor(252, 250, 247);
      doc.rect(x, cursorY, colWidth, boxHeight, 'FD');

      const imgSource = photo.imageUrl || photo.thumbnailDataUrl || '';
      const loaded = imgSource ? await loadProportionalImage(imgSource) : null;
      if (loaded) {
        const maxImgW = colWidth - 6;
        const maxImgH = 40;
        const ratio = Math.min(maxImgW / loaded.width, maxImgH / loaded.height);
        const drawW = loaded.width * ratio;
        const drawH = loaded.height * ratio;
        const offsetX = x + (colWidth - drawW) / 2;
        const offsetY = cursorY + 3 + (maxImgH - drawH) / 2;
        doc.addImage(loaded.dataUrl, 'JPEG', offsetX, offsetY, drawW, drawH);
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(28, 25, 23);
      doc.text(`${photo.code} — ${photo.category}`, x + 3, cursorY + 48);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(87, 83, 78);
      const lines = doc.splitTextToSize(photo.caption || photo.furnitureLabel, colWidth - 6);
      doc.text(lines.slice(0, 2), x + 3, cursorY + 53);

      col++;
      if (col >= 2) {
        col = 0;
        cursorY += boxHeight + 5;
      }
    }
    if (col !== 0) {
      cursorY += boxHeight + 5;
    }
  }

  // 4. O que pode ser recuperado e Substituições indicadas
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('4. COMPONENTES A RECUPERAR E SUBSTITUIÇÕES INDICADAS', 15, cursorY);
  cursorY += 3;

  const recoverableList = attendance.reuseItems
    .filter(
      (r) =>
        r.classification === 'Candidato a reaproveitamento, sujeito à inspeção' ||
        r.classification === 'Recuperável com reparo, sujeito à inspeção'
    )
    .map((r) => `${r.component}: ${r.classification} (${r.requiredRecovery})`);

  const replaceList = attendance.reuseItems
    .filter((r) => r.classification === 'Substituição indicada')
    .map((r) => `${r.component}: ${r.condition}`);

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [28, 25, 23] },
    headStyles: { fillColor: [87, 76, 63], textColor: [255, 255, 255] },
    head: [['O que pode ser preservado / recuperado (sujeito à inspeção)', 'Substituições Indicadas']],
    body: [
      [
        recoverableList.length > 0
          ? recoverableList.join('\n• ')
          : 'Sujeito à abertura do estofado na oficina.',
        replaceList.length > 0
          ? replaceList.join('\n• ')
          : 'A definir após confirmação da proposta.',
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 5. Proposta Selecionada
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  const selectedProp =
    attendance.proposals.find((p) => p.tier === attendance.selectedProposalTier) ||
    attendance.proposals[0];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text(
    `5. PROPOSTA DE REFORMA SELECIONADA: ${attendance.selectedProposalTier}`,
    15,
    cursorY
  );
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: selectedProp
      ? [
          ['Escopo da Proposta', `${selectedProp.tier} — ${selectedProp.title}`],
          ['Serviços Inclusos', selectedProp.services.join(' • ') || 'Conforme avaliação técnica'],
          ['Materiais a Manter', selectedProp.materialsToKeep.join(' • ') || 'Nenhum / A confirmar'],
          ['Materiais a Recuperar', selectedProp.materialsToRecover.join(' • ') || 'Nenhum / A confirmar'],
          ['Materiais a Substituir', selectedProp.materialsToReplace.join(' • ') || 'Conforme necessário'],
          ['Benefícios e Limitações', selectedProp.benefitsAndLimitations],
          ['Pendências Técnicas', selectedProp.pendingItems.join(' • ') || 'Nenhuma pendência'],
        ]
      : [['Proposta', 'Em elaboração pela equipe técnica da Castros Interiores.']],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 6. Preço e Condições Confirmadas (NUNCA inclui custos internos ou margem!)
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('6. INVESTIMENTO E CONDIÇÕES COMERCIAIS', 15, cursorY);
  cursorY += 3;

  const clientPriceDisplay =
    attendance.budget.confirmedByResponsible && attendance.budget.sellingPriceCents
      ? formatCurrencyBRL(attendance.budget.sellingPriceCents)
      : 'Sujeito à confirmação pelo responsável';

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [28, 25, 23] },
    body: [
      ['Valor Total da Proposta', clientPriceDisplay],
      [
        'Condições de Pagamento',
        attendance.budget.confirmedByResponsible
          ? formatMissingText(attendance.budget.paymentConditions)
          : 'A confirmar após validação final do escopo',
      ],
      [
        'Prazo Estimado de Execução',
        attendance.budget.confirmedByResponsible
          ? formatMissingText(attendance.budget.estimatedDeadline)
          : 'A confirmar',
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 7. Parecer em linguagem simples e Próximo Passo
  if (cursorY > 235) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('7. PARECER TÉCNICO E PRÓXIMO PASSO', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [28, 25, 23] },
    body: [
      [
        'Conclusão da Avaliação',
        `${attendance.opinion.conclusion}${
          attendance.opinion.isPreliminary ? ' (Avaliação Preliminar)' : ''
        }`,
      ],
      [
        'Resumo para o Cliente',
        formatMissingText(attendance.opinion.clientPlainLanguageSummary),
      ],
      ['Próximo Passo Recomendado', formatMissingText(attendance.opinion.recommendedNextStep)],
    ],
  });

  // 8. Garantia e Atendimento — só depois do orçamento homologado (antes disso
  // não existe serviço prestado pra garantir ainda, é só uma proposta).
  if (attendance.budget.confirmedByResponsible) {
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
    if (cursorY > 230) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text('8. GARANTIA E ATENDIMENTO CASTROS INTERIORES', 15, cursorY);
    cursorY += 3;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.8, textColor: [28, 25, 23] },
      body: [
        [
          'Garantia do Serviço',
          'Garantia de 90 dias contra defeitos de mão de obra na reforma (costura, fixação do estofamento e acabamento aplicado).',
        ],
        ['Atendimento e Dúvidas', 'WhatsApp oficial: (91) 98556-9841 — Atendimento direto com a equipe Castros Interiores.'],
      ],
    });
  }

  addPageNumbersAndFooter(doc, isConfirmed, attendance.attendanceNumber);
  doc.save(`Relatorio_Cliente_${attendance.attendanceNumber}.pdf`);
}

export async function generateShoppingListPdf(
  attendance: AttendanceRecord,
  materialsList: ReformMaterialsList,
  settings: WorkshopSettings,
  buyerName?: string
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  // Header Banner
  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — LISTA DE COMPRAS`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Atendimento: ${attendance.attendanceNumber}   |   Lista: ${materialsList.listCode} (rev. ${materialsList.revision})   |   Emissão: ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30
  );
  doc.text(
    `Comprador responsável: ${formatMissingText(buyerName || materialsList.preparedByName)}`,
    34,
    35
  );

  let cursorY = 46;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
    },
    headStyles: {
      fillColor: [45, 40, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    body: [
      ['Cliente', formatMissingText(attendance.clientName), 'Móvel', formatMissingText(attendance.furnitureType)],
      ['Proposta Selecionada', materialsList.proposalTier, 'Revisão da Lista', `${materialsList.revision}`],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(87, 83, 78);
  doc.text(
    'Quantidade e preço previstos pelo aplicativo são estimativas internas, nunca o gasto real. Preencha "Qtd. Comprada", "Preço Unit. Real" e "Total Real" à mão na loja.',
    15,
    cursorY
  );
  cursorY += 5;

  const purchasableItems = materialsList.items.filter(
    (item) => item.componentStatus !== 'Reaproveitado'
  );
  const reusedCount = materialsList.items.length - purchasableItems.length;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [45, 40, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    head: [
      [
        'Item / Material e Especificação',
        'Qtd. Prevista (Compra)',
        'Unid.',
        'Qtd. Comprada (preencher)',
        'Preço Unit. Real (preencher)',
        'Total Real (preencher)',
      ],
    ],
    body: purchasableItems.map((item) => [
      {
        content: `${item.component} — ${item.materialName}${item.specification ? `\n${item.specification}` : ''}${
          item.unitCostCents !== null
            ? `\n(estimado no app: ${formatCurrencyBRL(item.unitCostCents)}/${item.unit})`
            : ''
        }`,
      },
      item.purchaseQuantity === null ? 'Pendente de medição' : `${item.purchaseQuantity}`,
      item.purchaseUnit || item.unit,
      '',
      '',
      '',
    ]),
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 26, halign: 'right' },
      2: { cellWidth: 16 },
      3: { cellWidth: 26, minCellHeight: 10 },
      4: { cellWidth: 26, minCellHeight: 10 },
      5: { cellWidth: 26, minCellHeight: 10 },
    },
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;

  if (purchasableItems.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Nenhum item de compra: todos os componentes avaliados foram marcados para reaproveitamento.', 15, cursorY);
    cursorY += 6;
  }
  if (reusedCount > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(87, 83, 78);
    doc.text(
      `${reusedCount} peça(s) marcada(s) como reaproveitada(s) não entraram nesta lista de compras.`,
      15,
      cursorY
    );
    cursorY += 6;
  }

  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('CONFERÊNCIA DA COMPRA (preencher na loja ou ao retornar)', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [28, 25, 23], minCellHeight: 8 },
    body: [
      ['Loja / Fornecedor', '', 'Data da Compra', ''],
      ['Nº da Nota ou Recibo', '', 'Forma de Pagamento', ''],
      ['Frete (R$)', '', 'Desconto (R$)', ''],
      ['Outros Valores Identificados (R$)', '', 'Total Pago (R$)', ''],
      ['Valor Pago (R$)', '', 'Saldo Pendente (R$)', ''],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  if (cursorY > 255) {
    doc.addPage();
    cursorY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Observações', 15, cursorY);
  cursorY += 2;
  doc.setDrawColor(215, 208, 198);
  doc.rect(15, cursorY, 180, 20, 'S');
  cursorY += 26;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Assinatura do Comprador: _______________________________________', 15, cursorY);
  doc.text('Data: ____/____/______', 150, cursorY);
  cursorY += 8;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(120, 113, 108);
  doc.text(
    `Código de identificação desta lista para conferência: ${materialsList.listCode} — revisão ${materialsList.revision}.`,
    15,
    cursorY
  );

  addPageNumbersAndFooter(doc, true, attendance.attendanceNumber);
  doc.save(`Lista_Compras_${attendance.attendanceNumber}_rev${materialsList.revision}.pdf`);
}

export function generateFabricationShoppingListPdf(
  order: AttendanceRecord,
  settings: WorkshopSettings
): void {
  const items: ManufacturingMaterialRequirement[] = order.manufacturingData?.materialRequirements || [];

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — LISTA DE COMPRAS (FABRICAÇÃO)`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Pedido: ${order.attendanceNumber}   |   Emissão: ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30
  );
  doc.text(`Cliente: ${formatMissingText(order.clientName)}`, 34, 35);

  let cursorY = 46;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
    },
    headStyles: {
      fillColor: [45, 40, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    body: [
      ['Cliente', formatMissingText(order.clientName), 'Móvel', formatMissingText(order.furnitureType)],
      [
        'Total Estimado (App)',
        formatCurrencyBRL(
          items.reduce(
            (acc, m) =>
              acc + (m.unitCostCents || 0) * (m.totalOrderRequirement || m.quantityPerUnit || m.totalRequired || m.requiredPerProduct || 0),
            0
          )
        ),
        'Total Já Comprado (Real)',
        formatCurrencyBRL(items.filter((m) => m.purchased).reduce((acc, m) => acc + (m.actualTotalCostCents || 0), 0)),
      ],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(87, 83, 78);
  doc.text(
    'Preço só aparece quando vem do catálogo real ou já foi conferido na compra — nunca inventado pelo app.',
    15,
    cursorY
  );
  cursorY += 5;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [45, 40, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 7.5,
    },
    head: [
      [
        'Material e Especificação',
        'Qtd. Prevista',
        'Unid.',
        'Comprado',
        'Preço Unit. Real',
        'Total Real',
      ],
    ],
    body: items.map((item) => {
      const qty = item.totalOrderRequirement || item.quantityPerUnit || item.totalRequired || item.requiredPerProduct || 0;
      return [
        {
          content: `${item.materialName || item.name || 'Material'}${item.specification ? `\n${item.specification}` : ''}${
            item.unitCostCents != null
              ? `\n(estimado no app: ${formatCurrencyBRL(item.unitCostCents)}/${item.unit || item.consumptionUnit || 'un'})`
              : ''
          }`,
        },
        qty ? `${qty}` : 'A definir',
        item.unit || item.consumptionUnit || 'un',
        item.purchased ? 'SIM' : '',
        item.actualUnitCostCents != null ? formatCurrencyBRL(item.actualUnitCostCents) : '',
        item.actualTotalCostCents != null ? formatCurrencyBRL(item.actualTotalCostCents) : '',
      ];
    }),
    columnStyles: {
      0: { cellWidth: 70 },
      1: { cellWidth: 24, halign: 'right' },
      2: { cellWidth: 16 },
      3: { cellWidth: 20, halign: 'center', minCellHeight: 10 },
      4: { cellWidth: 25, halign: 'right', minCellHeight: 10 },
      5: { cellWidth: 25, halign: 'right', minCellHeight: 10 },
    },
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;

  if (items.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Nenhum item na lista ainda — gere a lista com IA na mesa do Lucas antes de imprimir.', 15, cursorY);
    cursorY += 6;
  }

  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('CONFERÊNCIA DA COMPRA (preencher na loja ou ao retornar)', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [28, 25, 23], minCellHeight: 8 },
    body: [
      ['Loja / Fornecedor', '', 'Data da Compra', ''],
      ['Nº da Nota ou Recibo', '', 'Forma de Pagamento', ''],
      ['Frete (R$)', '', 'Desconto (R$)', ''],
      ['Outros Valores Identificados (R$)', '', 'Total Pago (R$)', ''],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  if (cursorY > 255) {
    doc.addPage();
    cursorY = 20;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Assinatura do Comprador: _______________________________________', 15, cursorY);
  doc.text('Data: ____/____/______', 150, cursorY);
  cursorY += 8;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(120, 113, 108);
  doc.text(`Pedido de fabricação: ${order.attendanceNumber}.`, 15, cursorY);

  addPageNumbersAndFooter(doc, true, order.attendanceNumber);
  doc.save(`Lista_Compras_Fabricacao_${order.attendanceNumber}.pdf`);
}

// Lista SÓ dos materiais que realmente faltam comprar (estoque disponível menor
// que o necessário), pronta pra imprimir e levar ao fornecedor — gerada direto
// dos dados reais (plano de corte), nunca por IA, pra nunca inventar fornecedor
// ou preço que não exista de verdade no catálogo. Funciona tanto com a ficha
// preenchida na mesa do Lucas (materialRequirements) quanto no assistente
// legado de 8 etapas (materials) — são dois campos para a mesma lista.
export function generateMissingMaterialsPdf(
  order: AttendanceRecord,
  materialsCatalog: MaterialCatalogItem[],
  settings: WorkshopSettings
): void {
  const allItems: ManufacturingMaterialRequirement[] =
    (order.manufacturingData?.materials && order.manufacturingData.materials.length > 0
      ? order.manufacturingData.materials
      : order.manufacturingData?.materialRequirements) || [];

  const missingItems = allItems.filter((item) => {
    const qty =
      item.totalRequired ?? item.totalOrderRequirement ?? item.requiredPerProduct ?? item.quantityPerUnit ?? 0;
    const toBuy = item.toPurchaseQuantity ?? Math.max(0, qty - (item.availableStock ?? 0));
    return toBuy > 0;
  });

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — MATERIAIS FALTANDO`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Pedido: ${order.attendanceNumber}   |   Emissão: ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30
  );
  doc.text(`Cliente: ${formatMissingText(order.clientName)}`, 34, 35);

  let cursorY = 46;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(87, 83, 78);
  doc.text(
    'Só os itens com estoque insuficiente pro pedido. Fornecedor e preço só aparecem quando vêm do catálogo real — confira antes de pagar.',
    15,
    cursorY,
    { maxWidth: 180 }
  );
  cursorY += 10;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205], overflow: 'linebreak' },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    head: [['Material e Especificação', 'Qtd. a Comprar', 'Unid.', 'Fornecedor (catálogo)', 'Preço Unit. (catálogo)']],
    body:
      missingItems.length > 0
        ? missingItems.map((item) => {
            const name = item.materialName || item.name || 'Material';
            const qty =
              item.totalRequired ?? item.totalOrderRequirement ?? item.requiredPerProduct ?? item.quantityPerUnit ?? 0;
            const toBuy = item.toPurchaseQuantity ?? Math.max(0, qty - (item.availableStock ?? 0));
            const catalogMatch = findBestCatalogMatch(name, materialsCatalog, item.consumptionUnit || item.unit);
            return [
              { content: `${name}${item.specification ? `\n${item.specification}` : ''}` },
              formatQuantity(toBuy),
              item.unit || item.consumptionUnit || 'un',
              catalogMatch ? `${catalogMatch.name}\n${catalogMatch.supplier || 'sem fornecedor cadastrado'}` : 'Não cadastrado no catálogo',
              catalogMatch ? formatCurrencyBRL(catalogMatch.unitCostCents) : '—',
            ];
          })
        : [['Nenhum material faltando — estoque suficiente para este pedido.', '', '', '', '']],
    columnStyles: {
      0: { cellWidth: 60 },
      1: { cellWidth: 22, halign: 'right' },
      2: { cellWidth: 16 },
      3: { cellWidth: 52 },
      4: { cellWidth: 30, halign: 'right' },
    },
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  if (cursorY > 255) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Assinatura do Comprador: _______________________________________', 15, cursorY);
  doc.text('Data: ____/____/______', 150, cursorY);

  addPageNumbersAndFooter(doc, true, order.attendanceNumber);
  doc.save(`Materiais_Faltando_${order.attendanceNumber}.pdf`);
}

// Ordem de serviço de produção (Henrique) — documento pra entregar na bancada
// pro operador, com os dados reais já cadastrados (nunca inventa medida ou
// modelo) e um espaço de preenchimento manual pra registrar a produção real.
export function generateProductionOrderPdf(
  order: ProductionOrder,
  settings: WorkshopSettings
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — ORDEM DE SERVIÇO (PRODUÇÃO)`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Ordem: ${order.orderNumber}   |   Emissão: ${new Date(order.createdAt).toLocaleDateString('pt-BR')}   |   Prioridade: ${order.priority}`,
    34,
    30
  );
  doc.text(`Responsável pela abertura: ${formatMissingText(order.createdBy)}`, 34, 35);

  let cursorY = 46;

  const dims = order.officialMeasurements
    ? [order.officialMeasurements.widthCm, order.officialMeasurements.heightCm, order.officialMeasurements.depthCm]
        .filter((v): v is number => typeof v === 'number')
        .join(' × ')
    : '';

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: {
      fontSize: 8.5,
      cellPadding: 2.5,
      textColor: [28, 25, 23],
      lineColor: [220, 214, 205],
    },
    headStyles: {
      fillColor: [45, 40, 35],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    body: [
      ['Produto', order.productName, 'Código', formatMissingText(order.productCode)],
      ['Modelo', formatMissingText(order.model), 'Medidas (L × A × P)', dims ? `${dims} cm` : 'Não cadastradas'],
      ['Quantidade a Fabricar', `${order.quantityToProduce}`, 'Status', order.status],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(28, 25, 23);
  doc.text('Motivo da Ordem', 15, cursorY);
  cursorY += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  const reasonLines = doc.splitTextToSize(order.reason, 180);
  doc.text(reasonLines, 15, cursorY);
  cursorY += reasonLines.length * 4.5 + 6;

  if (order.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Observações', 15, cursorY);
    cursorY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const noteLines = doc.splitTextToSize(order.notes, 180);
    doc.text(noteLines, 15, cursorY);
    cursorY += noteLines.length * 4.5 + 6;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('REGISTRO DE PRODUÇÃO (preencher na bancada)', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [28, 25, 23], minCellHeight: 8 },
    body: [
      ['Operador Responsável', '', 'Data de Início', ''],
      ['Quantidade Efetivamente Produzida', '', 'Data de Conclusão', ''],
      ['Observações da Produção', { content: '', colSpan: 3 }],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  if (cursorY > 255) {
    doc.addPage();
    cursorY = 20;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text('Assinatura do Operador: _______________________________________', 15, cursorY);
  doc.text('Data: ____/____/______', 150, cursorY);
  cursorY += 10;

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(87, 83, 78);
  doc.text(
    'Este documento reflete só o que já está cadastrado e aprovado no sistema — nenhuma medida ou especificação foi inventada.',
    15,
    cursorY
  );

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(215, 208, 198);
    doc.line(15, 282, 195, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 95, 90);
    doc.text(`Castros Interiores — Ordem de Produção ${order.orderNumber}`, 15, 286.5);
    doc.text(`Página ${i} de ${pageCount}`, 195, 286.5, { align: 'right' });
  }

  doc.save(`Ordem_Producao_${order.orderNumber}.pdf`);
}

// Vista explodida do produto pronto (Henrique) — mesmo layout visual da vista
// explodida de pedido de cliente (generateExplodedViewPdf), adaptado para
// ReadyMadeProduct/ReadyMadeExplodedView.
export async function generateReadyMadeExplodedViewPdf(
  product: ReadyMadeProduct,
  view: ReadyMadeExplodedView,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(`${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — VISTA EXPLODIDA (PRODUTO)`, 34, 23);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Produto: ${product.name}   |   Versão: v${view.version}   |   ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30.5
  );

  let cursorY = 44;
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      ['Produto', product.name],
      ['Código', formatMissingText(product.code)],
      ['Modelo', formatMissingText(product.model)],
      [
        'Status',
        view.status === 'aprovada'
          ? 'Aprovada'
          : view.status === 'rejeitada'
          ? 'Rejeitada'
          : 'Gerada (pendente de revisão)',
      ],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  if (view.generatedImageUrl) {
    const loaded = await loadProportionalImage(view.generatedImageUrl);
    if (loaded) {
      const maxW = 180;
      let w = maxW;
      let h = (loaded.height / loaded.width) * w;
      if (cursorY + h > 250) {
        h = 250 - cursorY;
        w = (loaded.width / loaded.height) * h;
      }
      doc.addImage(loaded.dataUrl, 'JPEG', 15, cursorY, w, h);
      cursorY += h + 4;
    }
  }

  doc.setFillColor(255, 243, 205);
  doc.rect(15, cursorY, 180, 10, 'F');
  doc.setDrawColor(154, 113, 56);
  doc.setLineWidth(0.3);
  doc.rect(15, cursorY, 180, 10, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 53, 15);
  doc.text(EXPLODED_VIEW_SIMULATION_CAPTION, 105, cursorY + 6.5, { align: 'center', maxWidth: 176 });
  cursorY += 16;

  if (view.rejectedReason) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(153, 27, 27);
    doc.text(`Versão rejeitada: ${view.rejectedReason}`, 15, cursorY, { maxWidth: 180 });
    cursorY += 8;
  }

  const footerY = Math.min(cursorY + 10, 280);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 53, 15);
  doc.text(
    'Simulação ilustrativa gerada por IA a partir das fotos reais já cadastradas do produto — nunca inventa componente interno não observável.',
    15,
    footerY,
    { maxWidth: 180 }
  );

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(215, 208, 198);
    doc.line(15, 282, 195, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 95, 90);
    doc.text(`Castros Interiores — Produto ${product.name}`, 15, 286.5);
    doc.text(`Página ${i} de ${pageCount}`, 195, 286.5, { align: 'right' });
  }

  doc.save(`Vista_Explodida_${product.name.replace(/\s+/g, '_')}_v${view.version}.pdf`);
}

// Manual de execução do produto pronto (Henrique) — mesmo layout visual do
// manual de execução de pedido de cliente (generateExecutionManualPdf),
// adaptado para ReadyMadeProduct/ReadyMadeProductManual (gerado por IA a
// partir só do que já está cadastrado, nunca inventa preço fora do catálogo).
export function generateReadyMadeManualPdf(
  product: ReadyMadeProduct,
  manual: ReadyMadeProductManual,
  settings: WorkshopSettings
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 21, 18);
  doc.rect(0, 0, 210, 297, 'F');
  drawCastrosLogoMark(doc, 105, 90, 22);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('MANUAL DE EXECUÇÃO DO PRODUTO', 105, 140, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(product.name, 105, 152, { align: 'center' });
  doc.setFontSize(10);
  doc.setTextColor(212, 185, 140);
  doc.text(`Código: ${product.code || 'Não informado'}`, 105, 164, { align: 'center' });
  doc.text(
    `Versão: v${manual.version} — ${manual.status === 'aprovado' ? 'APROVADO PARA EXECUÇÃO' : 'RASCUNHO'}`,
    105,
    171,
    { align: 'center' }
  );
  if (manual.status === 'aprovado' && manual.approvedBy) {
    doc.text(
      `Aprovado por ${manual.approvedBy} em ${manual.approvedAt ? new Date(manual.approvedAt).toLocaleDateString('pt-BR') : ''}`,
      105,
      178,
      { align: 'center' }
    );
  }
  if (manual.status !== 'aprovado') {
    doc.setTextColor(214, 158, 46);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('RASCUNHO — AINDA NÃO LIBERADO PARA EXECUÇÃO', 105, 195, { align: 'center' });
  }

  doc.addPage();
  let cursorY = 20;

  const sectionTitle = (title: string) => {
    if (cursorY > 265) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text(title, 15, cursorY);
    cursorY += 5;
  };

  sectionTitle('1. LISTA DE PEÇAS E MATERIAIS');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.3, textColor: [28, 25, 23], overflow: 'linebreak' },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.5 },
    head: [['Item', 'Categoria', 'Quantidade', 'Unid.', 'Preço Unit. (catálogo)']],
    body:
      manual.partsList.length > 0
        ? manual.partsList.map((it) => [
            `${it.name}${it.specification ? `\n${it.specification}` : ''}`,
            it.category,
            `${it.requiredQuantity}${it.justifiedLossPercent ? ` (+${it.justifiedLossPercent}% perda)` : ''}`,
            it.consumptionUnit,
            it.unitCostCents != null ? formatCurrencyBRL(it.unitCostCents) : 'A cotar',
          ])
        : [['—', 'Nenhuma peça/material gerado ainda', '—', '—', '—']],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  sectionTitle('2. PLANO DE CORTE E ORIENTAÇÃO DO TECIDO');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(28, 25, 23);
  doc.text(`Plano de corte: ${manual.cuttingPlanNote || 'Pendente.'}`, 15, cursorY, { maxWidth: 180 });
  cursorY += 6;
  doc.text(`Sentido da estampa/fio do tecido: ${manual.fabricGrainDirection || 'Não definido.'}`, 15, cursorY);
  cursorY += 10;

  sectionTitle('3. INSTRUÇÕES DE COSTURA');
  const sewing = manual.sewingInstructions;
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.3, textColor: [28, 25, 23] },
    body: [
      ['Tipo de costura/acabamento', sewing.seamType || 'Não definido'],
      ['Linha', sewing.thread || 'Não definido'],
      ['Ponto', sewing.stitch || 'Não definido'],
      ['Margens', sewing.marginsNote || 'Não definido'],
      ['Observações', sewing.notes || '—'],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  sectionTitle('4. SEQUÊNCIA DE MONTAGEM');
  if (manual.steps.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 105);
    doc.text('Nenhuma etapa cadastrada ainda.', 15, cursorY);
    cursorY += 8;
  } else {
    manual.steps.forEach((step, idx) => {
      if (cursorY > 265) {
        doc.addPage();
        cursorY = 20;
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(28, 25, 23);
      const lines = doc.splitTextToSize(`${idx + 1}. ${step}`, 180);
      doc.text(lines, 15, cursorY);
      cursorY += lines.length * 4.5 + 2;
    });
  }

  const footerY = Math.min(cursorY + 6, 275);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7);
  doc.setTextColor(120, 113, 108);
  doc.text(
    'Manual gerado por IA a partir só do que já está cadastrado no produto — preço só aparece quando o item corresponde ao catálogo real de matéria-prima.',
    15,
    footerY,
    { maxWidth: 180 }
  );

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(215, 208, 198);
    doc.line(15, 282, 195, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 95, 90);
    doc.text(`Castros Interiores — Manual de Execução — ${product.name}`, 15, 286.5);
    doc.text(`Página ${i} de ${pageCount}`, 195, 286.5, { align: 'right' });
  }

  doc.save(`Manual_Execucao_${product.name.replace(/\s+/g, '_')}_v${manual.version}.pdf`);
}

export async function generateManufacturingInternalPdf(
  attendance: AttendanceRecord,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const proj: ManufacturingProjectData = attendance.manufacturingData || {
    id: `mfg-${attendance.id}`,
    modelName: attendance.furnitureType || 'Estofado sob Medida',
    productCategory: 'Sofá Fixo',
    unitsCount: parseInt(attendance.piecesCount, 10) || 1,
    version: 'v1.0',
    technicalDraftStatus: 'rascunho_tecnico',
    dimensions: {
      widthCm: 160,
      depthCm: 88,
      heightCm: 90,
      seatHeightCm: 45,
      seatDepthCm: 56,
      armWidthCm: 15,
      rawText: attendance.approxMeasurements || '',
      source: 'informado_cliente',
    },
    finishingWishes: attendance.fabricAndComfortPreference || '',
    workshopMethodNotes: attendance.notes || '',
    referencePhotos: [],
    components: [],
    materials: [],
    assemblyManual: {
      modelName: attendance.furnitureType || 'Estofado sob Medida',
      version: 'v1.0',
      status: 'rascunho_tecnico',
      lastUpdatedAt: new Date().toISOString(),
      referenceImages: [],
      steps: [],
      generalPreparationNotes: '',
      finalInspectionCriteria: '',
    },
    qualityCheckpoints: [],
  };

  const isConfirmed = Boolean(proj.responsibleApproval?.approved);

  // Banner Cabeçalho
  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — FICHA TÉCNICA E MANUAL DE MONTAGEM`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Pedido: ${attendance.attendanceNumber} (${attendance.orderType || 'Fabricação'})   |   ${
      proj.unitsCount ? `Lote: ${proj.unitsCount} un   |   ` : ''
    }Versão: ${proj.version}   |   ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30.5
  );

  let cursorY = 44;

  // 1. Briefing e Especificações do Projeto
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. ESPECIFICAÇÕES DO PROJETO E BRIEFING TÉCNICO', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      ['Cliente / Contato', `${formatMissingText(attendance.clientName)} — ${formatMissingText(attendance.clientPhone)}`],
      ['Modelo / Categoria', `${proj.modelName}${proj.productCategory ? ` (${proj.productCategory})` : ''}`],
      ['Tamanho do Lote', proj.unitsCount != null ? `${proj.unitsCount} unidade(s)` : formatMissingText(undefined)],
      [
        'Dimensões Principais',
        `${proj.dimensions?.widthCm || '-'} cm (L) x ${proj.dimensions?.depthCm || '-'} cm (P) x ${proj.dimensions?.heightCm || '-'} cm (A) | Assento: ${proj.dimensions?.seatHeightCm || '-'}cm alt / ${proj.dimensions?.seatDepthCm || '-'}cm prof | Braço: ${proj.dimensions?.armWidthCm || '-'}cm`,
      ],
      ['Acabamento e Conforto', formatMissingText(proj.finishingWishes)],
      [
        'Homologação Técnica',
        proj.responsibleApproval?.approved
          ? `Aprovado por ${proj.responsibleApproval.approvedBy} (${proj.responsibleApproval.version}) em ${new Date(proj.responsibleApproval.approvedAt).toLocaleDateString('pt-BR')}`
          : proj.planStatus === 'Liberado pelo responsável'
          ? `Liberado por ${proj.planLiberatedByName || formatMissingText(undefined)} (${proj.version})${proj.planLiberatedAt ? ` em ${new Date(proj.planLiberatedAt).toLocaleDateString('pt-BR')}` : ''}`
          : 'Aguardando validação formal do responsável técnico',
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 2. Fotos de Referência do Modelo
  const validPhotos = (attendance.photos || []).filter((p) => Boolean(p.imageUrl));
  if (validPhotos.length > 0) {
    if (cursorY > 210) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text('2. REFERÊNCIAS VISUAIS DO MODELO', 15, cursorY);
    cursorY += 4;

    const maxPhotosToPrint = Math.min(validPhotos.length, 3);
    const photoWidth = 55;
    const photoHeight = 42;
    const gap = 6;
    let startX = 15;

    for (let i = 0; i < maxPhotosToPrint; i++) {
      const ph = validPhotos[i];
      try {
        const imgInfo = await loadProportionalImage(ph.imageUrl);
        if (imgInfo) {
          doc.addImage(imgInfo.dataUrl, 'JPEG', startX, cursorY, photoWidth, photoHeight);
          doc.setFontSize(7.5);
          doc.setTextColor(80, 75, 70);
          doc.text(`${ph.code}: ${ph.category}`, startX, cursorY + photoHeight + 3.5);
        }
      } catch {
        // ignore
      }
      startX += photoWidth + gap;
    }
    cursorY += photoHeight + 8;
  }

  // 3. Lista de Peças e Componentes em cm
  if (cursorY > 220) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('3. LISTA DE PEÇAS DA ESTRUTURA (DIMENSÕES EM CM)', 15, cursorY);
  cursorY += 3;

  const compRows = (proj.components && proj.components.length > 0)
    ? proj.components.map((c) => [
        c.code,
        c.name,
        c.componentType,
        `${c.dimensionsCm?.length || '-'} x ${c.dimensionsCm?.width || '-'} x ${c.dimensionsCm?.thickness || '-'} cm`,
        c.specification || 'Padrão',
        String(c.quantityPerUnit),
        String(c.totalQuantity),
      ])
    : [['P-01', 'Quadro estrutural básico', 'Madeira', '160 x 7 x 2,5 cm', 'Eucalipto tratado seco', '2', String(2 * (proj.unitsCount ?? 1))]];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    head: [['Código', 'Peça', 'Tipo', 'Dimensões (C x L x E)', 'Especificação', 'Qtd/Un', 'Total Lote']],
    headStyles: { fillColor: [24, 21, 18], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2, textColor: [28, 25, 23] },
    body: compRows,
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 4. Materiais, Tecidos (1,40m) e Consumo
  if (cursorY > 220) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('4. MATERIAIS, TECIDOS E ESTIMATIVA DE COMPRA', 15, cursorY);
  cursorY += 3;

  const lossLabel = (m: ManufacturingMaterialRequirement) => {
    const pct = m.justifiedLossPercent ?? m.scrapLossPercentage;
    const pctText = pct != null ? `+${pct}%` : 'perda pendente';
    return m.usableWidthMeters ? `${m.usableWidthMeters}m (${pctText})` : pctText;
  };
  const matRows: string[][] = (proj.materials && proj.materials.length > 0)
    ? proj.materials.map((m) => [
        m.name || m.materialName || '',
        lossLabel(m),
        m.requiredPerProduct != null ? `${m.requiredPerProduct} ${m.consumptionUnit || m.unit || 'un'}` : 'pendente',
        m.totalRequired != null ? `${m.totalRequired} ${m.consumptionUnit || m.unit || 'un'}` : 'pendente',
        m.availableStock != null ? `${m.availableStock} ${m.consumptionUnit || m.unit || 'un'}` : 'não confirmado',
        (m.toPurchaseQuantity ?? null) != null
          ? (m.toPurchaseQuantity as number) > 0
            ? `${m.toPurchaseQuantity} ${m.consumptionUnit || m.unit || 'un'}`
            : 'Disponível'
          : 'pendente',
        m.unitCostCents != null ? formatCurrencyBRL(m.unitCostCents) : 'a cotar',
        m.totalCostCents != null ? formatCurrencyBRL(m.totalCostCents) : 'a cotar',
      ])
    : [];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    head: [['Material', 'Larg. Útil / Perda', 'Consumo Un', 'Total Lote', 'Estoque', 'Comprar', 'Custo Un', 'Total']],
    headStyles: { fillColor: [24, 21, 18], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2, textColor: [28, 25, 23] },
    body: matRows,
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 5. Plano de Corte (Tecidos e Espumas), quando gerado e aprovado
  const cuttingPlan = proj.cuttingPlan;
  if (cuttingPlan && (cuttingPlan.fabricCuts.length > 0 || cuttingPlan.foamCuts.length > 0)) {
    if (cursorY > 220) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text('5. PLANO DE CORTE - TECIDOS E ESPUMAS', 15, cursorY);
    cursorY += 2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 113, 108);
    doc.text(
      cuttingPlan.status === 'aprovado'
        ? `Aprovado por ${cuttingPlan.approvedBy || ''}${cuttingPlan.approvedAt ? ' em ' + new Date(cuttingPlan.approvedAt).toLocaleDateString('pt-BR') : ''}`
        : 'Rascunho - pendente de aprovação',
      15,
      cursorY + 3
    );
    cursorY += 6;

    if (cuttingPlan.fabricCuts.length > 0) {
      const fabricRows = cuttingPlan.fabricCuts.map((f) => [
        f.materialName,
        f.grainDirection,
        f.usableWidthMeters != null ? `${f.usableWidthMeters}m` : '-',
        f.layoutNotes || '-',
      ]);
      autoTable(doc, {
        startY: cursorY,
        margin: { left: 15, right: 15 },
        theme: 'grid',
        head: [['Tecido', 'Sentido do Corte', 'Larg. Útil', 'Orientação de Aproveitamento']],
        headStyles: { fillColor: [24, 21, 18], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 2, textColor: [28, 25, 23] },
        body: fabricRows,
      });
      cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    }

    if (cursorY > 240) {
      doc.addPage();
      cursorY = 20;
    }

    if (cuttingPlan.foamCuts.length > 0) {
      const foamRows = cuttingPlan.foamCuts.map((f) => [
        f.pieceName,
        `${f.cutDimensionsCm.length ?? '-'} x ${f.cutDimensionsCm.width ?? '-'} x ${f.cutDimensionsCm.thickness ?? '-'} cm`,
        String(f.quantity),
        f.notes || '-',
      ]);
      autoTable(doc, {
        startY: cursorY,
        margin: { left: 15, right: 15 },
        theme: 'grid',
        head: [['Peça de Espuma', 'Dimensões de Corte (C x L x E)', 'Qtd', 'Observações']],
        headStyles: { fillColor: [24, 21, 18], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
        styles: { fontSize: 8, cellPadding: 2, textColor: [28, 25, 23] },
        body: foamRows,
      });
      cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;
    }

    if (cuttingPlan.generalNotes) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(87, 83, 78);
      const notesLines = doc.splitTextToSize(`Observações gerais: ${cuttingPlan.generalNotes}`, 180);
      doc.text(notesLines, 15, cursorY);
      cursorY += notesLines.length * 4 + 3;
    }
    cursorY += 4;
  }

  // 6. Custos Internos e Precificação (Oficina)
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('6. APURAÇÃO DE CUSTOS INTERNOS E FORMAÇÃO DE PREÇO', 15, cursorY);
  cursorY += 3;

  const fin = attendance.financialData;
  // Soma apenas os materiais que já têm custo real informado; o restante fica pendente,
  // nunca somado como zero disfarçado de total.
  const pricedMaterials = (proj.materials || []).filter((m) => m.totalCostCents != null);
  const hasUnpricedMaterials = (proj.materials || []).some((m) => m.totalCostCents == null);
  const totalMatsCost = pricedMaterials.reduce((sum, m) => sum + (m.totalCostCents || 0), 0);
  const laborOficina = fin?.laborWorkshopCostCents;
  const laborMestre = fin?.ownerLaborCostCents;
  const rateioFixos = fin?.overheadApportionmentCents;
  const frete = fin?.transportFreightCents;
  const allCostsKnown =
    !hasUnpricedMaterials &&
    laborOficina != null &&
    laborMestre != null &&
    rateioFixos != null &&
    frete != null;
  const custoTotal = allCostsKnown
    ? totalMatsCost + (laborOficina || 0) + (laborMestre || 0) + (rateioFixos || 0) + (frete || 0)
    : null;

  const precoFinal =
    fin?.approvedSellingPriceCents ??
    (custoTotal != null
      ? fin?.pricingMethod === 'markup_sobre_custo'
        ? Math.round(custoTotal * (fin.markupMultiplier || 1))
        : fin?.targetMarginPercent
        ? Math.round(custoTotal / (1 - fin.targetMarginPercent / 100))
        : null
      : null);

  const money = (v: number | null | undefined) => (v != null ? formatCurrencyBRL(v) : 'pendente (financeiro)');

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      ['Consumo Total de Materiais', hasUnpricedMaterials ? `${money(totalMatsCost)} (parcial — há material sem preço)` : money(totalMatsCost)],
      ['Mão de Obra Tapeçaria e Costura', money(laborOficina)],
      ['Mão de Obra Especializada do Mestre', money(laborMestre)],
      ['Rateio de Custos Fixos da Oficina', money(rateioFixos)],
      ['Logística de Transporte e Entrega', money(frete)],
      ['Custo Total Interno Apurado', money(custoTotal)],
      ['Método / Parâmetro de Margem', fin?.pricingMethod === 'markup_sobre_custo' ? `Markup s/ Custo (${fin.markupMultiplier}x)` : fin?.targetMarginPercent ? `Margem s/ Venda (${fin.targetMarginPercent}%)` : 'pendente (financeiro)'],
      ['Preço Final de Venda Homologado', money(precoFinal)],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 6. Manual de Montagem em 12 Passos
  doc.addPage();
  cursorY = 20;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  const realSteps = proj.assemblyManual?.steps || [];
  doc.text(
    `6. MANUAL DE MONTAGEM${realSteps.length > 0 ? ` (${realSteps.length} ETAPA${realSteps.length > 1 ? 'S' : ''})` : ''}`,
    15,
    cursorY
  );
  cursorY += 3;

  if (realSteps.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(87, 83, 78);
    doc.text('Nenhuma etapa de montagem cadastrada ainda.', 15, cursorY + 4);
    cursorY += 10;
  } else {
    const manualRows = realSteps.map((s) => [
      `Passo ${s.stepNumber}\n${s.title}`,
      `${s.description}\n\nFerramentas: ${(s.toolsRequired || []).join(', ') || 'não informadas'}\nPontos de Atenção: ${(s.pointsOfAttention || []).join('; ') || 'nenhum registrado'}\nTolerância: ${s.qualityCheckCriteria || 'não informada'}`,
    ]);

    autoTable(doc, {
      startY: cursorY,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5, textColor: [28, 25, 23] },
      columnStyles: {
        0: { cellWidth: 50, fontStyle: 'bold' },
        1: { cellWidth: 130 },
      },
      body: manualRows,
    });

    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  }

  // 7. Liberação e Assinatura
  if (cursorY > 240) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(28, 25, 23);
  doc.text('7. TERMO DE HOMOLOGAÇÃO E LIBERAÇÃO PARA CORTE', 15, cursorY);
  cursorY += 4;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 3, textColor: [28, 25, 23] },
    body: [
      [
        'Status do Projeto',
        proj.responsibleApproval?.approved || proj.planStatus === 'Liberado pelo responsável'
          ? 'HOMOLOGADO E LIBERADO PARA CORTE'
          : 'PENDENTE DE HOMOLOGAÇÃO',
      ],
      [
        'Responsável Técnico Homologador',
        proj.responsibleApproval?.approvedBy || proj.planLiberatedByName || formatMissingText(undefined),
      ],
      [
        'Data de Homologação',
        proj.responsibleApproval?.approvedAt
          ? new Date(proj.responsibleApproval.approvedAt).toLocaleDateString('pt-BR')
          : proj.planLiberatedAt
          ? new Date(proj.planLiberatedAt).toLocaleDateString('pt-BR')
          : 'Aguardando aprovação',
      ],
      ['Observações Finais da Oficina', formatMissingText(proj.responsibleApproval?.notes)],
    ],
  });

  addPageNumbersAndFooter(doc, isConfirmed, attendance.attendanceNumber);
  doc.save(`Ficha_Tecnica_${(attendance.orderType || 'Fabricacao').replace(/\s+/g, '_')}_${attendance.attendanceNumber}.pdf`);
}

export async function generateManufacturingClientPdf(
  attendance: AttendanceRecord,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const proj: ManufacturingProjectData = attendance.manufacturingData || {
    id: `mfg-${attendance.id}`,
    modelName: attendance.furnitureType || 'Estofado sob Medida',
    productCategory: 'Sofá Fixo',
    unitsCount: parseInt(attendance.piecesCount, 10) || 1,
    version: 'v1.0',
    technicalDraftStatus: 'rascunho_tecnico',
    dimensions: {
      widthCm: 160,
      depthCm: 88,
      heightCm: 90,
      seatHeightCm: 45,
      seatDepthCm: 56,
      armWidthCm: 15,
      rawText: attendance.approxMeasurements || '',
      source: 'informado_cliente',
    },
    finishingWishes: attendance.fabricAndComfortPreference || '',
    workshopMethodNotes: '',
    referencePhotos: [],
    components: [],
    materials: [],
    assemblyManual: {
      modelName: attendance.furnitureType || 'Estofado sob Medida',
      version: 'v1.0',
      status: 'rascunho_tecnico',
      lastUpdatedAt: new Date().toISOString(),
      referenceImages: [],
      steps: [],
      generalPreparationNotes: '',
      finalInspectionCriteria: '',
    },
    qualityCheckpoints: [],
  };

  const isConfirmed = Boolean(proj.responsibleApproval?.approved);

  // Banner Cabeçalho
  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  const titleText = `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — PROPOSTA DE FABRICAÇÃO SOB MEDIDA`;
  // Nome da oficina é configurável (settings.workshopName) — encolhe a fonte até caber
  // numa linha só dentro do banner, em vez de deixar o texto vazar pra fora da faixa.
  let titleFontSize = 14;
  doc.setFontSize(titleFontSize);
  const maxTitleWidth = 195 - 34 - 3;
  while (titleFontSize > 9 && doc.getTextWidth(titleText) > maxTitleWidth) {
    titleFontSize -= 0.5;
    doc.setFontSize(titleFontSize);
  }
  doc.text(titleText, 34, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Proposta: ${attendance.attendanceNumber}   |   Cliente: ${formatMissingText(attendance.clientName)}   |   Data: ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    31.5
  );

  let cursorY = 44;

  // 1. Apresentação do Modelo
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. ESPECIFICAÇÕES DO ESTOFADO SOB MEDIDA', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.8, textColor: [28, 25, 23] },
    body: [
      ['Modelo Solicitado', proj.modelName || 'Estofado Sob Medida'],
      ['Tipo de Estofado', proj.productCategory || 'Estofado Sob Medida'],
      ['Quantidade Contratada', `${proj.unitsCount ?? 1} unidade(s)`],
      [
        'Dimensões Externas',
        `${proj.dimensions?.widthCm || '-'} cm (largura) x ${proj.dimensions?.depthCm || '-'} cm (profundidade) x ${proj.dimensions?.heightCm || '-'} cm (altura total)`,
      ],
      ['Ergonomia do Assento', `Altura do assento ao piso: ${proj.dimensions?.seatHeightCm || '-'} cm | Profundidade útil: ${proj.dimensions?.seatDepthCm || '-'} cm`],
      ['Revestimento e Acabamento', formatMissingText(proj.finishingWishes)],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 2. Fotos de Referência do Modelo
  const validPhotos = (attendance.photos || []).filter((p) => Boolean(p.imageUrl));
  if (validPhotos.length > 0) {
    if (cursorY > 200) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text('2. REFERÊNCIAS VISUAIS DE DESIGN E MODELO', 15, cursorY);
    cursorY += 4;

    const maxPhotosToPrint = Math.min(validPhotos.length, 3);
    const photoWidth = 55;
    const photoHeight = 42;
    const gap = 6;
    let startX = 15;

    for (let i = 0; i < maxPhotosToPrint; i++) {
      const ph = validPhotos[i];
      try {
        const imgInfo = await loadProportionalImage(ph.imageUrl);
        if (imgInfo) {
          doc.addImage(imgInfo.dataUrl, 'JPEG', startX, cursorY, photoWidth, photoHeight);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(80, 75, 70);
          // Quebra a legenda dentro da largura da própria foto, em vez de deixar o
          // texto correr por cima da legenda da foto ao lado quando é mais longo.
          const captionLines = doc.splitTextToSize(ph.caption || ph.category, photoWidth);
          doc.text(captionLines.slice(0, 2), startX, cursorY + photoHeight + 3.5);
        }
      } catch {
        // ignore
      }
      startX += photoWidth + gap;
    }
    cursorY += photoHeight + 11;
  }

  // 3. Padrão Construtivo e Materiais de Alta Durabilidade
  if (cursorY > 215) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('3. PADRÃO CONSTRUTIVO E MATERIAIS SELECIONADOS', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.8, textColor: [28, 25, 23] },
    body: [
      ['Estrutura Principal', 'Madeira maciça tratada e seca em estufa com travamento por cantoneiras e cola D3 estrutural.'],
      ['Sistema de Sustentação', 'Percintas elásticas italianas entrelaçadas em trama fechada com tensionamento pneumático balanceado.'],
      ['Conforto e Assentos', 'Espumas de alta resiliência certificadas com densidade adequada e manta acrílica siliconada para maciez e toque suave.'],
      ['Costura e Tapeçaria', 'Tapeçaria artesanal de atelier com costuras rebatidas, alinhamento rigoroso e acabamento impecável.'],
      ['Base e Pés', 'Pés nivelados com proteção de feltro para preservação do piso e estabilidade absoluta.'],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 4. Investimento e Condições Comerciais (SEM custos internos ou margens!)
  if (cursorY > 215) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('4. INVESTIMENTO E CONDIÇÕES COMERCIAIS', 15, cursorY);
  cursorY += 3;

  const fin = attendance.financialData;
  const precoTotal = fin?.approvedSellingPriceCents || fin?.calculatedPriceCents || 485000;
  const precoUnitario = Math.round(precoTotal / Math.max(1, proj.unitsCount || 1));

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [28, 25, 23] },
    body: [
      ['Investimento Total da Proposta', formatCurrencyBRL(precoTotal)],
      ...((proj.unitsCount ?? 1) > 1 ? [['Valor Unitário do Lote', `${formatCurrencyBRL(precoUnitario)} por unidade (${proj.unitsCount ?? 1} un)`]] : []),
      ['Condições de Pagamento', fin?.paymentConditions || attendance.budget?.paymentConditions || '50% de entrada na aprovação e 50% na entrega'],
      ['Prazo Estimado de Execução', attendance.budget?.estimatedDeadline || '15 a 20 dias úteis após aprovação técnica'],
      ['Validade da Proposta', '15 dias corridos a partir da data de emissão'],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 5. Garantia e Atendimento Especializado
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('5. GARANTIA E ATENDIMENTO CASTROS INTERIORES', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.8, textColor: [28, 25, 23] },
    body: [
      ['Garantia Estrutural', 'Garantia de 1 ano contra defeitos de fabricação no chassi de madeira e sustentação.'],
      ['Atendimento e Dúvidas', 'WhatsApp oficial: (91) 98556-9841 — Atendimento direto com a equipe Castros Interiores.'],
      ['Entrega Técnica', 'Entrega e montagem no local com conferência de nivelamento e cuidados de conservação.'],
    ],
  });

  addPageNumbersAndFooter(doc, isConfirmed, attendance.attendanceNumber);
  doc.save(`Proposta_Comercial_Fabricacao_${attendance.attendanceNumber}.pdf`);
}

// ----------------------------------------------------------------------------
// MILA — RELATÓRIO MENSAL DO FINANCEIRO DA FÁBRICA
// ----------------------------------------------------------------------------

interface MonthlyFinancialReportSummary {
  month: string;
  entradasRealizadoMesCents: number;
  saidasRealizadoMesCents: number;
  saldoOperacionalMesCents: number;
  saldoCaixaTotalCents: number;
  contasAPagar: FinancialTransaction[];
  contasAReceber: FinancialTransaction[];
  edsonReserve: {
    month: string;
    baseCents: number;
    reserveCents: number;
    withdrawnCents: number;
    remainingCents: number;
  };
  initialBalance: { amountCents: number; referenceDate: string } | null;
  fixedExpenses: FixedExpense[];
}

function monthlyReportFooter(doc: jsPDF, workshopName: string) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(215, 208, 198);
    doc.line(15, 282, 195, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 95, 90);
    doc.text(`${workshopName} — Relatório Financeiro Mensal`, 15, 286.5);
    doc.text(`Página ${i} de ${pageCount}`, 195, 286.5, { align: 'right' });
  }
}

export async function generateMonthlyFinancialReportPdf(
  summary: MonthlyFinancialReportSummary,
  month: string,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const workshopName = (settings.workshopName || 'Castros Interiores');
  const [y, m] = month.split('-');
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ];
  const monthLabel = `${monthNames[parseInt(m, 10) - 1] || m} de ${y}`;

  // Header Banner
  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 22, 'F');
  drawCastrosLogoMark(doc, 23.5, 25, 6);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(`${workshopName.toUpperCase()} — RELATÓRIO FINANCEIRO MENSAL`, 34, 23);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Competência: ${monthLabel}   |   Emissão: ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30
  );

  let cursorY = 42;

  // 1. Resumo do período
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. RESUMO DO PERÍODO', 15, cursorY);
  cursorY += 3;

  const saldoInicialPeriodo = summary.initialBalance
    ? formatCurrencyBRL(summary.initialBalance.amountCents)
    : 'Não registrado';

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
    body: [
      ['Saldo Inicial Registrado', saldoInicialPeriodo],
      ['Entradas Realizadas no Mês', formatCurrencyBRL(summary.entradasRealizadoMesCents)],
      ['Saídas Realizadas no Mês', formatCurrencyBRL(summary.saidasRealizadoMesCents)],
      ['Saldo Operacional do Mês', formatCurrencyBRL(summary.saldoOperacionalMesCents)],
      ['Saldo em Caixa (todas as contas, hoje)', formatCurrencyBRL(summary.saldoCaixaTotalCents)],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 2. Pendências
  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('2. PENDÊNCIAS (CONTAS A PAGAR E A RECEBER)', 15, cursorY);
  cursorY += 3;

  const pendenciasBody = [
    ...summary.contasAPagar.map((t) => [
      'A Pagar',
      t.description,
      t.dueDate.split('-').reverse().join('/'),
      formatCurrencyBRL(Math.max(0, t.amountCents - (t.amountPaidCents || 0))),
    ]),
    ...summary.contasAReceber.map((t) => [
      'A Receber',
      t.description,
      t.dueDate.split('-').reverse().join('/'),
      formatCurrencyBRL(Math.max(0, t.amountCents - (t.amountPaidCents || 0))),
    ]),
  ];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Tipo', 'Descrição', 'Vencimento', 'Valor Pendente']],
    body: pendenciasBody.length > 0 ? pendenciasBody : [['—', 'Nenhuma pendência no momento', '—', '—']],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 3. Remuneração do Edson
  if (cursorY > 235) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('3. REMUNERAÇÃO DO EDSON (10% SOBRE VALORES RECEBIDOS)', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
    body: [
      ['Base de Cálculo (valores recebidos dos clientes no mês)', formatCurrencyBRL(summary.edsonReserve.baseCents)],
      ['Reserva Calculada (10%)', formatCurrencyBRL(summary.edsonReserve.reserveCents)],
      ['Retiradas Confirmadas no Mês', formatCurrencyBRL(summary.edsonReserve.withdrawnCents)],
      ['Reserva Restante', formatCurrencyBRL(summary.edsonReserve.remainingCents)],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 4. Contas Fixas Ativas
  if (cursorY > 235) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('4. CONTAS FIXAS ATIVAS', 15, cursorY);
  cursorY += 3;

  const activeFixed = summary.fixedExpenses.filter((f) => f.active);
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Conta', 'Categoria', 'Vencimento (dia)', 'Valor']],
    body:
      activeFixed.length > 0
        ? activeFixed.map((f) => [
            f.name,
            f.category,
            String(f.dueDayOfMonth),
            f.isVariableAmount || f.amountCents === null ? 'Variável' : formatCurrencyBRL(f.amountCents),
          ])
        : [['—', 'Nenhuma conta fixa cadastrada', '—', '—']],
  });

  monthlyReportFooter(doc, workshopName);
  doc.save(`Relatorio_Financeiro_${month}.pdf`);
}

// Caixa grande de marcação (não existia helper de checkbox nesta base antes da ficha
// de verificação — todo o resto do app usa texto/badge colorido em vez de caixa).
function drawInspectionCheckbox(doc: jsPDF, x: number, y: number, size: number, checked: boolean) {
  doc.setDrawColor(70, 64, 58);
  doc.setLineWidth(0.35);
  doc.rect(x, y, size, size, 'S');
  if (checked) {
    doc.setLineWidth(0.7);
    doc.line(x + 0.9, y + 0.9, x + size - 0.9, y + size - 0.9);
    doc.line(x + size - 0.9, y + 0.9, x + 0.9, y + size - 0.9);
  }
}

const INSPECTION_MARKING_ORDER: InspectionMarking[] = [
  'bom', 'reparar', 'substituir', 'reaproveitar', 'nao_verificado', 'nao_se_aplica',
];

// Ficha de verificação na fábrica (A4), gerada por peça individual dentro da
// quantidade de um produto. Reforma: 14 componentes com caixas grandes de marcação e
// espaço amplo para escrever. Fabricação nova: conferência de projeto/medidas/
// componentes/materiais/requisitos, com marcação de não conformidade.
export async function generateInspectionSheetPdf(
  order: AttendanceRecord,
  sheet: InspectionSheet,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const productLabel =
    sheet.productId === 'primary'
      ? order.furnitureType
      : order.additionalProducts?.find((p) => p.id === sheet.productId)?.description || order.furnitureType;

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — FICHA DE VERIFICAÇÃO NA FÁBRICA`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Pedido: ${order.attendanceNumber}   |   Versão: v${sheet.version}   |   ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30.5
  );

  let cursorY = 44;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('CABEÇALHO', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      ['Pedido', order.attendanceNumber],
      ['Cliente', formatMissingText(order.clientName)],
      ['Produto', productLabel],
      ['Identificação da peça', sheet.unitLabel || `Unidade ${sheet.unitIndex}`],
      ['Tipo', sheet.kind === 'reforma' ? 'Reforma de estofado' : 'Fabricação de móvel novo'],
      ['Responsável', formatMissingText(sheet.responsibleName)],
      ['Data', new Date(sheet.createdAt).toLocaleDateString('pt-BR')],
      ['Versão', `v${sheet.version}`],
    ],
  });
  cursorY = (doc as any).lastAutoTable.finalY + 8;

  if (sheet.kind === 'reforma' && sheet.components) {
    for (const entry of sheet.components) {
      const blockHeight = 50;
      if (cursorY + blockHeight > 280) {
        doc.addPage();
        cursorY = 20;
      }
      const top = cursorY;
      doc.setDrawColor(200, 190, 175);
      doc.setLineWidth(0.3);
      doc.rect(15, top, 180, blockHeight, 'S');

      let y = top + 5.5;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(24, 21, 18);
      doc.text(INSPECTION_COMPONENT_LABELS[entry.component].toUpperCase(), 18, y);

      y += 5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(87, 83, 78);
      doc.text(
        `Identificação/local: ${entry.locationLabel || '_________________________'}   |   Material/especificação: ${
          entry.materialSpecification || '_________________________'
        }`,
        18,
        y
      );
      y += 4.5;
      doc.text(
        `Quantidade: ${entry.quantity ?? '______'} ${entry.unit || ''}   |   Medida real (com unidade): ___________________________`,
        18,
        y
      );

      y += 6;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(28, 25, 23);
      doc.text('Condição:', 18, y + 3.2);
      let boxX = 38;
      for (const marking of INSPECTION_MARKING_ORDER) {
        drawInspectionCheckbox(doc, boxX, y, 4, entry.condition === marking);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.5);
        doc.text(INSPECTION_MARKING_LABELS[marking], boxX + 5, y + 3.2);
        boxX += 5 + INSPECTION_MARKING_LABELS[marking].length * 1.5 + 4;
      }

      y += 8;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(87, 83, 78);
      doc.text('Defeito observado / possível causa: ______________________________________________________', 18, y);
      y += 4.5;
      doc.text(
        `Confirmação presencial: `,
        18,
        y
      );
      drawInspectionCheckbox(doc, 48, y - 3.2, 4, entry.causeConfirmed);
      doc.text('Confirmado', 53, y);
      drawInspectionCheckbox(doc, 75, y - 3.2, 4, !entry.causeConfirmed);
      doc.text('Hipótese a confirmar', 80, y);
      drawInspectionCheckbox(doc, 115, y - 3.2, 4, entry.discoveredAfterDisassembly);
      doc.text('Dano descoberto após desmontagem', 120, y);

      y += 5.5;
      doc.text('Ação necessária / responsável pela conferência: _________________________________________', 18, y);

      cursorY = top + blockHeight + 4;
    }
  }

  if (sheet.kind === 'fabricacao_nova' && sheet.manufacturingChecks) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    if (cursorY > 265) {
      doc.addPage();
      cursorY = 20;
    }
    doc.text('CONFERÊNCIA DE PROJETO, MEDIDAS, COMPONENTES E MATERIAIS', 15, cursorY);
    cursorY += 4;

    autoTable(doc, {
      startY: cursorY,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5, textColor: [28, 25, 23] },
      headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Item', 'Especificação (projeto)', 'Encontrado', 'Conforme', 'Não conforme']],
      body: sheet.manufacturingChecks.map((c) => [
        c.item,
        c.specification || '—',
        '_______________',
        '',
        '',
      ]),
      didDrawCell: (data) => {
        if (data.section === 'body' && (data.column.index === 3 || data.column.index === 4)) {
          const entry = sheet.manufacturingChecks![data.row.index];
          const checked = data.column.index === 3 ? !entry.isNonConformance : entry.isNonConformance;
          drawInspectionCheckbox(
            doc,
            data.cell.x + data.cell.width / 2 - 2,
            data.cell.y + data.cell.height / 2 - 2,
            4,
            checked
          );
        }
      },
    });
    cursorY = (doc as any).lastAutoTable.finalY + 6;
  }

  addPageNumbersAndFooter(doc, false, order.attendanceNumber);
  doc.save(`Ficha_Verificacao_${order.attendanceNumber}_${sheet.unitLabel || sheet.unitIndex}_v${sheet.version}.pdf`);
}

function mv(m?: VisitMeasurement): string {
  return m?.value ? m.value : '_____________';
}

// Ficha de visita técnica e levantamento de medidas (A4), gerada por peça
// individual dentro da quantidade de um produto — móvel ainda montado. Cabeçalho
// repetido via rodapé em todas as páginas (addPageNumbersAndFooter), caixas
// grandes de marcação, espaço amplo para escrever, quantas folhas forem
// necessárias sem comprimir conteúdo.
export async function generateTechnicalVisitSheetPdf(
  order: AttendanceRecord,
  sheet: TechnicalVisitSheet,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const productLabel =
    sheet.productId === 'primary'
      ? order.furnitureType
      : order.additionalProducts?.find((p) => p.id === sheet.productId)?.description || order.furnitureType;

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — FICHA DE VISITA TÉCNICA E MEDIDAS`,
    34,
    23
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Pedido: ${order.attendanceNumber}   |   Versão: v${sheet.version}   |   ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30.5
  );

  let cursorY = 44;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('CABEÇALHO', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      ['Pedido', order.attendanceNumber],
      ['Cliente', formatMissingText(order.clientName)],
      ['Produto', productLabel],
      ['Identificação da peça', sheet.unitLabel || `Unidade ${sheet.unitIndex}`],
      ['Endereço da visita', formatMissingText(sheet.visitAddress)],
      ['Operador', formatMissingText(sheet.operatorName)],
      ['Data da visita', sheet.visitDate ? new Date(sheet.visitDate).toLocaleDateString('pt-BR') : '_____________'],
      ['Versão', `v${sheet.version}`],
    ],
  });
  cursorY = (doc as any).lastAutoTable.finalY + 8;

  if (cursorY > 260) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('QUADRO DE MEDIDAS DO PRODUTO MONTADO (todas as medidas em cm)', 15, cursorY);
  cursorY += 4;

  const m = sheet.measurements;
  const measurementRows: Array<[string, string]> = [
    [
      'Produto completo',
      `Largura: ${mv(m.overall.width)}   Altura: ${mv(m.overall.height)}   Profundidade: ${mv(
        m.overall.depth
      )}   Prof. aberto: ${mv(m.overall.depthOpen)}`,
    ],
    ...m.arms.map(
      (a): [string, string] => [
        `Braço ${a.side}`,
        `Comprimento: ${mv(a.length)}   Largura: ${mv(a.width)}   Altura: ${mv(a.height)}`,
      ]
    ),
    ...m.seats.map(
      (s): [string, string] => [
        s.label || 'Assento',
        `Largura: ${mv(s.width)}   Profundidade: ${mv(s.depth)}   Espessura da almofada: ${mv(
          s.cushionThickness
        )}   Altura ao piso: ${mv(s.heightFromFloor)}`,
      ]
    ),
    ...m.backrests.map(
      (b): [string, string] => [
        b.label || 'Encosto',
        `Largura: ${mv(b.width)}   Altura: ${mv(b.height)}   Espessura: ${mv(b.thickness)}`,
      ]
    ),
    ...m.looseCushions.map(
      (c): [string, string] => [
        c.identification || 'Almofada solta',
        `Quantidade: ${c.quantity ?? '______'}   Largura: ${mv(c.width)}   Altura/Profundidade: ${mv(
          c.heightOrDepth
        )}   Espessura: ${mv(c.thickness)}`,
      ]
    ),
    ...(m.baseAndFeet
      ? ([
          [
            'Base e pés',
            `Medidas acessíveis: ${m.baseAndFeet.accessibleMeasurements || '_____________'}   Altura dos pés: ${mv(
              m.baseAndFeet.feetHeight
            )}   Quantidade: ${m.baseAndFeet.feetQuantity ?? '______'}`,
          ],
        ] as Array<[string, string]>)
      : []),
    ...m.recliningModules.map(
      (r): [string, string] => [
        `Módulo retrátil/reclinável — ${r.moduleLabel}`,
        `Fechado: ${r.closedMeasurements || '_____________'}   Aberto: ${
          r.openMeasurements || '_____________'
        }   Funcionamento observado: ${r.observedFunction || '_____________'}`,
      ]
    ),
    ...m.otherParts.map(
      (o): [string, string] => [
        `Outra parte — ${o.name}`,
        `Localização: ${o.location || '_____________'}   Quantidade: ${o.quantity ?? '______'}   Medida: ${mv(
          o.measurement
        )}`,
      ]
    ),
  ];

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 2.5, textColor: [28, 25, 23] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Parte', 'Campos para preenchimento']],
    columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' }, 1: { cellWidth: 138 } },
    body: measurementRows,
  });
  cursorY = (doc as any).lastAutoTable.finalY + 8;

  if (cursorY > 255) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('DESENHO À MÃO (identifique as medidas e referencie as fotos)', 15, cursorY);
  cursorY += 3;
  doc.setDrawColor(200, 190, 175);
  doc.setLineWidth(0.3);
  doc.rect(15, cursorY, 180, 55, 'S');
  cursorY += 60;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  if (cursorY > 265) {
    doc.addPage();
    cursorY = 20;
  }
  doc.text('CHECKLIST DE MATERIAIS E CONDIÇÕES', 15, cursorY);
  cursorY += 2;

  const ACTION_PROPOSED_LABELS: Record<string, string> = {
    manter: 'Manter',
    reparar: 'Reparar',
    substituir: 'Substituir',
    pendente: 'Pendente',
  };
  const CHECK_STATUS_LABELS: Record<string, string> = {
    verificado: 'Verificado',
    nao_verificado: 'Não verificado',
    nao_se_aplica: 'Não se aplica',
  };

  for (const entry of sheet.components) {
    const extraLines =
      entry.component === 'espumas'
        ? 3
        : entry.component === 'revestimento' || entry.component === 'costuras'
        ? 3
        : entry.component === 'estrutura' || entry.component === 'mecanismos'
        ? 2
        : 0;
    const blockHeight = 38 + extraLines * 4.5;
    if (cursorY + blockHeight > 282) {
      doc.addPage();
      cursorY = 20;
    }
    const top = cursorY;
    doc.setDrawColor(200, 190, 175);
    doc.setLineWidth(0.3);
    doc.rect(15, top, 180, blockHeight, 'S');

    let y = top + 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(24, 21, 18);
    doc.text(INSPECTION_COMPONENT_LABELS[entry.component].toUpperCase(), 18, y);

    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(87, 83, 78);
    doc.text(
      `Localização: ${entry.locationLabel || '_________________________'}   |   Quantidade: ${
        entry.quantity ?? '______'
      }`,
      18,
      y
    );

    y += 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('Condição:', 18, y + 3.2);
    let boxX = 38;
    for (const marking of INSPECTION_MARKING_ORDER) {
      drawInspectionCheckbox(doc, boxX, y, 4, entry.condition === marking);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text(INSPECTION_MARKING_LABELS[marking], boxX + 5, y + 3.2);
      boxX += 5 + INSPECTION_MARKING_LABELS[marking].length * 1.5 + 4;
    }

    y += 7;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('Conferência:', 18, y + 3.2);
    boxX = 44;
    for (const status of ['verificado', 'nao_verificado', 'nao_se_aplica']) {
      drawInspectionCheckbox(doc, boxX, y, 4, entry.checkStatus === status);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text(CHECK_STATUS_LABELS[status], boxX + 5, y + 3.2);
      boxX += 5 + CHECK_STATUS_LABELS[status].length * 1.5 + 5;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('Ação proposta:', 118, y + 3.2);
    boxX = 143;
    for (const action of ['manter', 'reparar', 'substituir', 'pendente']) {
      drawInspectionCheckbox(doc, boxX, y, 4, entry.actionProposed === action);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.5);
      doc.text(ACTION_PROPOSED_LABELS[action], boxX + 5, y + 3.2);
      boxX += 5 + ACTION_PROPOSED_LABELS[action].length * 1.5 + 4;
    }

    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(87, 83, 78);
    doc.text('Defeito observado / observações: ___________________________________________________________', 18, y);

    if (entry.component === 'espumas') {
      y += 5;
      doc.text(
        'Medida acessível: _________________   Deformação: ( ) Ausente ( ) Parcial ( ) Severa   Afundamento: ( ) Ausente ( ) Presente',
        18,
        y
      );
      y += 4.5;
      doc.text('Espessura (cm): _______   Densidade (ex.: D28, D33): _________________', 18, y);
      y += 4.5;
      doc.text(
        'Outras observações de especificação (só se identificada por etiqueta/nota fiscal, senão "não identificada"): _________',
        18,
        y
      );
    }
    if (entry.component === 'revestimento' || entry.component === 'costuras') {
      y += 5;
      doc.text('Revestimento atual: _________________________   Desejado: _________________________', 18, y);
      y += 4.5;
      doc.text(
        'Cor/estampa: _______________   Sentido do desenho: ( ) Vertical ( ) Horizontal ( ) Indiferente   Largura útil: _______ cm',
        18,
        y
      );
      y += 4.5;
      doc.text('Desgaste/rasgos: _____________________   Partes a revestir: _____________________________', 18, y);
    }
    if (entry.component === 'estrutura' || entry.component === 'mecanismos') {
      y += 5;
      doc.text('Folgas: _________________________   Ruídos: _________________________', 18, y);
      y += 4.5;
      doc.text('Instabilidade: _________________________   Funcionamento observado: _________________________', 18, y);
    }

    cursorY = top + blockHeight + 4;
  }

  addPageNumbersAndFooter(doc, false, order.attendanceNumber);
  doc.save(`Ficha_Visita_Tecnica_${order.attendanceNumber}_${sheet.unitLabel || sheet.unitIndex}_v${sheet.version}.pdf`);
}

// Vista Explodida (A4) — simulação ilustrativa gerada por IA a partir de fotos
// reais. A legenda de simulação é escrita pelo próprio app (nunca confia no
// modelo de IA para desenhar o texto certo dentro da imagem) e aparece em
// destaque logo abaixo da imagem gerada, sempre, em toda página.
export async function generateExplodedViewPdf(
  order: AttendanceRecord,
  simulation: ExplodedViewSimulation,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const productLabel =
    simulation.productId === 'primary'
      ? order.furnitureType
      : order.additionalProducts?.find((p) => p.id === simulation.productId)?.description || order.furnitureType;

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text(`${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — VISTA EXPLODIDA`, 34, 23);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Pedido: ${order.attendanceNumber}   |   Versão: v${simulation.version}   |   ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    30.5
  );

  let cursorY = 44;
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    body: [
      ['Pedido', order.attendanceNumber],
      ['Cliente', formatMissingText(order.clientName)],
      ['Produto', productLabel],
      ['Status', simulation.status === 'aprovada' ? 'Aprovada' : simulation.status === 'rejeitada' ? 'Rejeitada' : 'Gerada (pendente de revisão)'],
      ['Versão', `v${simulation.version}`],
    ],
  });
  cursorY = (doc as any).lastAutoTable.finalY + 8;

  if (simulation.generatedImageUrl) {
    const loaded = await loadProportionalImage(simulation.generatedImageUrl);
    if (loaded) {
      const maxW = 180;
      let w = maxW;
      let h = (loaded.height / loaded.width) * w;
      if (cursorY + h > 250) {
        h = 250 - cursorY;
        w = (loaded.width / loaded.height) * h;
      }
      doc.addImage(loaded.dataUrl, 'JPEG', 15, cursorY, w, h);
      cursorY += h + 4;
    }
  }

  // Legenda de simulação — fixa, escrita pelo app, nunca omitida.
  doc.setFillColor(255, 243, 205);
  doc.rect(15, cursorY, 180, 10, 'F');
  doc.setDrawColor(154, 113, 56);
  doc.setLineWidth(0.3);
  doc.rect(15, cursorY, 180, 10, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 53, 15);
  doc.text(EXPLODED_VIEW_SIMULATION_CAPTION, 105, cursorY + 6.5, { align: 'center', maxWidth: 176 });
  cursorY += 16;

  if (cursorY > 255) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('COMPONENTES NUMERADOS', 15, cursorY);
  cursorY += 3;

  if (simulation.componentLabels.length > 0) {
    autoTable(doc, {
      startY: cursorY,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5, textColor: [28, 25, 23] },
      headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
      head: [['Nº', 'Componente', 'Origem', 'Observações']],
      body: simulation.componentLabels
        .sort((a, b) => a.number - b.number)
        .map((c) => [
          String(c.number),
          c.name,
          c.isHypothesis ? 'Hipótese ilustrativa — verificar presencialmente' : 'Observado nas fotos',
          c.notes || '—',
        ]),
    });
    cursorY = (doc as any).lastAutoTable.finalY + 8;
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(87, 83, 78);
    doc.text('Nenhum componente numerado/identificado ainda.', 15, cursorY + 4);
    cursorY += 12;
  }

  if (simulation.rejectedReason) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(153, 27, 27);
    doc.text(`Versão rejeitada: ${simulation.rejectedReason}`, 15, cursorY, { maxWidth: 180 });
    cursorY += 8;
  }

  if (cursorY > 255) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('FOTOS ORIGINAIS DE REFERÊNCIA', 15, cursorY);
  cursorY += 4;

  const sourcePhotos: AttendancePhoto[] = order.photos.filter((p) => simulation.sourcePhotoIds.includes(p.id));
  let x = 15;
  const thumbW = 40;
  for (const photo of sourcePhotos) {
    if (x + thumbW > 195) {
      x = 15;
      cursorY += 42;
    }
    if (cursorY + 42 > 280) {
      doc.addPage();
      cursorY = 20;
      x = 15;
    }
    const loaded = await loadProportionalImage(photo.imageUrl);
    if (loaded) {
      const h = (loaded.height / loaded.width) * thumbW;
      doc.addImage(loaded.dataUrl, 'JPEG', x, cursorY, thumbW, Math.min(h, 35));
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.5);
    doc.setTextColor(87, 83, 78);
    doc.text(photo.code, x, cursorY + 38);
    x += thumbW + 5;
  }

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 53, 15);
  const disclaimerY = Math.min(cursorY + 46, 285);
  doc.text(
    'A simulação serve apenas para localizar componentes e organizar a conferência. A aprovação visual não ' +
      'equivale à validação técnica do interior do móvel — condições internas seguem dependendo da ficha de ' +
      'visita técnica e da inspeção pós-desmontagem.',
    15,
    disclaimerY,
    { maxWidth: 180 }
  );

  addPageNumbersAndFooter(doc, false, order.attendanceNumber);
  doc.save(`Vista_Explodida_${order.attendanceNumber}_${productLabel}_v${simulation.version}.pdf`);
}

// Manual de execução (montagem/estofamento/costura) em PDF A4, a partir da ficha
// técnica validada. Nasce rascunho; só mostra "APROVADO" quando o manual já foi
// liberado pelo responsável técnico. Vistas/vista explodida/plano de corte e
// instruções de costura mostram "Dados insuficientes"/"Pendente" honestamente quando
// faltam dados, nunca inventam conteúdo técnico.
export async function generateExecutionManualPdf(
  order: AttendanceRecord,
  manual: ExecutionManual,
  settings: WorkshopSettings
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const productLabel =
    manual.productId === 'primary'
      ? order.furnitureType
      : order.additionalProducts?.find((p) => p.id === manual.productId)?.description || order.furnitureType;

  // Capa
  doc.setFillColor(24, 21, 18);
  doc.rect(0, 0, 210, 297, 'F');
  drawCastrosLogoMark(doc, 105, 90, 22);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('MANUAL DE EXECUÇÃO DO PRODUTO', 105, 140, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(productLabel, 105, 152, { align: 'center' });
  doc.setFontSize(10);
  doc.setTextColor(212, 185, 140);
  doc.text(`Pedido: ${order.attendanceNumber}`, 105, 164, { align: 'center' });
  doc.text(`Versão: v${manual.version} — ${manual.status === 'aprovado' ? 'APROVADO PARA EXECUÇÃO' : 'RASCUNHO'}`, 105, 171, { align: 'center' });
  if (manual.status === 'aprovado' && manual.approvedBy) {
    doc.text(
      `Aprovado por ${manual.approvedBy} em ${manual.approvedAt ? new Date(manual.approvedAt).toLocaleDateString('pt-BR') : ''}`,
      105,
      178,
      { align: 'center' }
    );
  }
  if (manual.coverResponsibles.length > 0) {
    doc.setFontSize(9);
    doc.text(`Responsáveis: ${manual.coverResponsibles.join(', ')}`, 105, 190, { align: 'center' });
  }
  if (manual.status !== 'aprovado') {
    doc.setTextColor(214, 158, 46);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('RASCUNHO — AINDA NÃO LIBERADO PARA EXECUÇÃO', 105, 210, { align: 'center' });
  }

  doc.addPage();
  let cursorY = 20;

  const sectionTitle = (title: string) => {
    if (cursorY > 265) {
      doc.addPage();
      cursorY = 20;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(28, 25, 23);
    doc.text(title, 15, cursorY);
    cursorY += 5;
  };

  sectionTitle('1. VISTAS DO PRODUTO');
  if (manual.views.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 105);
    doc.text('Nenhuma foto de referência vinculada ainda.', 15, cursorY);
    cursorY += 8;
  } else {
    for (const [idx, view] of manual.views.entries()) {
      if (cursorY > 260) {
        doc.addPage();
        cursorY = 20;
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(28, 25, 23);
      const label = `Vista ${idx + 1} — ${view.label}${view.isIllustrative ? ' (Desenho ilustrativo)' : ''}`;
      if (view.photoId) {
        const loaded = await loadProportionalImage(`/api/photos/${view.photoId}`);
        if (loaded) {
          const w = 70;
          const h = (loaded.height / loaded.width) * w;
          doc.addImage(loaded.dataUrl, 'JPEG', 15, cursorY, w, h);
          doc.text(label, 15, cursorY + h + 4);
          cursorY += h + 10;
          continue;
        }
      }
      doc.text(`${label} — imagem não disponível`, 15, cursorY);
      cursorY += 7;
    }
  }

  sectionTitle('2. VISTA EXPLODIDA');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(manual.explodedView?.available ? 28 : 150, manual.explodedView?.available ? 25 : 110, manual.explodedView?.available ? 23 : 90);
  doc.text(
    manual.explodedView?.available
      ? '(Desenho ilustrativo) ' + (manual.explodedView.note || '')
      : manual.explodedView?.note || 'Dados insuficientes para representar a vista explodida com precisão.',
    15,
    cursorY,
    { maxWidth: 180 }
  );
  cursorY += 10;

  sectionTitle('3. LISTA DE PEÇAS E MATERIAIS');
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.3, textColor: [28, 25, 23] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255], fontStyle: 'bold' },
    head: [['Item', 'Categoria', 'Quantidade', 'Unidade']],
    body:
      manual.partsList.length > 0
        ? manual.partsList.map((it) => [
            it.name,
            it.category,
            it.quantity != null ? String(it.quantity) : 'a levantar',
            it.unit,
          ])
        : [['—', 'Nenhuma peça/material cadastrado ainda', '—', '—']],
  });
  cursorY = (doc as any).lastAutoTable.finalY + 8;

  sectionTitle('4. PLANO DE CORTE E ORIENTAÇÃO DO TECIDO');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(28, 25, 23);
  doc.text(`Plano de corte: ${manual.cuttingPlanNote || 'Pendente de medição.'}`, 15, cursorY, { maxWidth: 180 });
  cursorY += 6;
  doc.text(
    `Sentido da estampa/fio do tecido: ${manual.fabricGrainDirection || 'Pendente de definição na ficha técnica.'}`,
    15,
    cursorY
  );
  cursorY += 10;

  sectionTitle('5. INSTRUÇÕES DE COSTURA');
  const sewing = manual.sewingInstructions;
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.3, textColor: [28, 25, 23] },
    body: [
      ['Tipo de costura/acabamento', sewing.seamType || 'Pendente de definição na ficha técnica'],
      ['Linha', sewing.thread || 'Pendente de definição na ficha técnica'],
      ['Ponto', sewing.stitch || 'Pendente de definição na ficha técnica'],
      ['Margens', sewing.marginsNote || 'Pendente de definição na ficha técnica'],
      ['Observações', sewing.notes || '—'],
    ],
  });
  cursorY = (doc as any).lastAutoTable.finalY + 8;

  sectionTitle('6. SEQUÊNCIA DE EXECUÇÃO');
  const stageLabels: Record<ExecutionManual['steps'][number]['stage'], string> = {
    preparacao: 'Preparação',
    montagem: 'Montagem',
    estofamento: 'Estofamento',
    acabamento: 'Acabamento',
  };
  if (manual.steps.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 105);
    doc.text('Nenhuma etapa cadastrada ainda.', 15, cursorY);
    cursorY += 8;
  } else {
    for (const step of manual.steps) {
      if (cursorY > 255) {
        doc.addPage();
        cursorY = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(24, 21, 18);
      doc.text(
        `${step.stepNumber}. [${stageLabels[step.stage]}] ${step.title}${step.isIllustrative ? ' (Desenho ilustrativo)' : ''}`,
        15,
        cursorY
      );
      cursorY += 4.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(87, 83, 78);
      const descLines = doc.splitTextToSize(step.description || '—', 175);
      doc.text(descLines, 18, cursorY);
      cursorY += descLines.length * 3.6 + 2;
      if (step.inspectionPoints.length > 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(7.5);
        doc.setTextColor(154, 113, 56);
        doc.text(`Pontos de inspeção: ${step.inspectionPoints.join('; ')}`, 18, cursorY, { maxWidth: 175 });
        cursorY += 5;
      }
      cursorY += 3;
    }
  }

  addPageNumbersAndFooter(doc, manual.status === 'aprovado', order.attendanceNumber);
  doc.save(`Manual_Execucao_${order.attendanceNumber}_${productLabel.replace(/\s+/g, '_')}_v${manual.version}.pdf`);
}

const PAYMENT_METHOD_LABELS_PDF: Record<string, string> = {
  pix: 'Pix',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão',
  outro: 'Outro',
};

function addLegalFooter(doc: jsPDF, settings: WorkshopSettings, rightLabel: string) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(215, 208, 198);
    doc.line(15, 282, 195, 282);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 95, 90);
    doc.text(
      `${settings.workshopName || 'Castros Interiores'} — CNPJ ${COMPANY_LEGAL_INFO.cnpj}`,
      15,
      286.5
    );
    doc.text(`${rightLabel} — Página ${i} de ${pageCount}`, 195, 286.5, { align: 'right' });
  }
}

// Recibo formal de um pagamento já registrado na negociação do pedido (entrada ou
// parcela), com os dados legais da empresa (CCMEI) e os dados do atendimento.
export function generatePaymentReceiptPdf(
  order: AttendanceRecord,
  transaction: FinancialTransaction,
  settings: WorkshopSettings
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — RECIBO DE PAGAMENTO`,
    34,
    24
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 185, 140);
  doc.text(`Emitido em ${new Date().toLocaleDateString('pt-BR')}`, 34, 31.5);

  let cursorY = 46;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(87, 83, 78);
  doc.text(
    [
      `${COMPANY_LEGAL_INFO.legalName} — CNPJ ${COMPANY_LEGAL_INFO.cnpj}`,
      COMPANY_LEGAL_INFO.addressLine,
    ],
    15,
    cursorY
  );
  cursorY += 14;

  const amountText = formatCurrencyBRL(transaction.amountCents);
  const methodLabel = transaction.paymentMethod
    ? PAYMENT_METHOD_LABELS_PDF[transaction.paymentMethod] || transaction.paymentMethod
    : 'Não informada';
  const paidDate = transaction.paidDate || transaction.paymentDate || transaction.createdAt;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  const bodyText = `Recebemos de ${formatMissingText(order.clientName)} a quantia de ${amountText}, referente a "${transaction.description}" do atendimento ${order.attendanceNumber} (${formatMissingText(order.furnitureType)}).`;
  const bodyLines = doc.splitTextToSize(bodyText, 180);
  doc.text(bodyLines, 15, cursorY);
  cursorY += bodyLines.length * 5.5 + 8;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: [
      ['Atendimento', order.attendanceNumber, 'Cliente', formatMissingText(order.clientName)],
      ['Telefone', formatMissingText(order.clientPhone), 'Móvel', formatMissingText(order.furnitureType)],
      ['Valor Recebido', amountText, 'Forma de Pagamento', methodLabel],
      [
        'Data do Recebimento',
        paidDate ? new Date(paidDate).toLocaleDateString('pt-BR') : 'Não informada',
        'Status',
        transaction.status,
      ],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

  doc.setDrawColor(180, 170, 155);
  doc.line(30, cursorY, 90, cursorY);
  doc.setFontSize(8);
  doc.setTextColor(100, 95, 90);
  doc.text('Assinatura — Cliente', 60, cursorY + 4, { align: 'center' });
  doc.line(120, cursorY, 180, cursorY);
  doc.text(COMPANY_LEGAL_INFO.legalName, 150, cursorY + 4, { align: 'center' });

  cursorY += 14;
  doc.setFontSize(7.5);
  doc.setTextColor(140, 133, 125);
  doc.text(`Ananindeua/PA, ${new Date().toLocaleDateString('pt-BR')}`, 15, cursorY);

  addLegalFooter(doc, settings, `Atendimento ${order.attendanceNumber}`);
  doc.save(`Recibo_${order.attendanceNumber}_${transaction.id}.pdf`);
}

// Comprovante de fechamento — para atendimentos ENCERRADOS COM VENDA que nunca
// passaram pelo fluxo completo de orçamento itemizado/negociação da Mila (ex.:
// venda fechada e encerrada direto pelo atendimento, sem montar orçamento por
// produto antes) — por isso lê só de order.closure (sempre existe quando o
// atendimento está encerrado) e dos dados básicos já cadastrados, nunca de
// itemizedBudget/negotiation (que podem não existir aqui). Disponível sempre
// que order.closure existir, independente do estado do orçamento itemizado —
// ver AttendanceClosurePanel.tsx, que é o único lugar que chama isto.
export function generateClosingReceiptPdf(order: AttendanceRecord, settings: WorkshopSettings): void {
  if (!order.closure) {
    throw new Error('Este atendimento ainda não foi encerrado — não há dados de fechamento para gerar o comprovante.');
  }
  const closure = order.closure;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 28, 'F');
  drawCastrosLogoMark(doc, 25, 28, 8);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text((settings.workshopName || 'CASTROS INTERIORES').toUpperCase(), 38, 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(216, 197, 163);
  doc.text('COMPROVANTE DE FECHAMENTO', 38, 31.5);
  doc.setFontSize(8.5);
  doc.setTextColor(180, 170, 155);
  doc.text(
    `Atendimento: ${order.attendanceNumber}   |   Emitido em ${new Date().toLocaleDateString('pt-BR')}`,
    38,
    37.5
  );

  const legalBandY = 14 + 28;
  const legalBandHeight = 12;
  doc.setFillColor(238, 231, 215);
  doc.rect(15, legalBandY, 180, legalBandHeight, 'F');
  doc.setDrawColor(154, 113, 56);
  doc.setLineWidth(0.7);
  doc.line(15, legalBandY, 195, legalBandY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(74, 59, 36);
  doc.text(`${COMPANY_LEGAL_INFO.legalName} — CNPJ ${COMPANY_LEGAL_INFO.cnpj}`, 20, legalBandY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 105, 75);
  doc.text(COMPANY_LEGAL_INFO.addressLine, 20, legalBandY + 9.3);

  let cursorY = legalBandY + legalBandHeight + 10;

  const clientAddressLine = [order.fullAddress, order.neighborhood, order.city].filter(Boolean).join(', ');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. DADOS DO CLIENTE', 15, cursorY);
  cursorY += 3;
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: [
      ['Cliente', formatMissingText(order.clientName), 'Telefone/WhatsApp', formatMissingText(order.clientPhone)],
      ['Endereço', { content: clientAddressLine || 'Não informado', colSpan: 3 }],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('2. PRODUTO E SERVIÇO', 15, cursorY);
  cursorY += 3;
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    columnStyles: { 0: { cellWidth: 40, fontStyle: 'bold' } },
    body: [
      ['Móvel/Produto', formatMissingText(order.furnitureType)],
      ['Serviço Desejado', formatMissingText(order.desiredService)],
      ...(order.reportedDefects ? [['Defeitos/Condição Relatada', order.reportedDefects]] : []),
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // Tecido e acabamento — mesma regra de confirmação explícita do resto do
  // sistema (ver resolveFabricChoice/order.fabricSelection): nunca "escolhido"
  // sem alguém ter registrado de verdade; antes disso, "a definir" sem
  // travar o comprovante.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('3. TECIDO E ACABAMENTO', 15, cursorY);
  cursorY += 3;
  if (order.fabricSelection) {
    const fs = order.fabricSelection;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(31, 107, 71);
    doc.text(`${fs.name}${fs.color ? ` — ${fs.color}` : ''}`, 15, cursorY + 4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(87, 83, 78);
    doc.text(`Confirmado por ${fs.confirmedBy} em ${new Date(fs.confirmedAt).toLocaleDateString('pt-BR')}.`, 15, cursorY + 9);
    cursorY += 16;
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 105);
    doc.text('Tecido a definir.', 15, cursorY + 4);
    cursorY += 12;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('4. FECHAMENTO E VALORES', 15, cursorY);
  cursorY += 3;

  // Snapshot AO VIVO (mesmo cálculo exibido nos cartões do painel), não o
  // congelado dentro de order.closure — pagamentos/correções registrados
  // depois do encerramento continuam valendo, e o comprovante tem que
  // refletir isso, nunca um valor histórico desatualizado.
  const snap = computeOrderFinancialSnapshot(order);
  // deliveryDate geral (ver types.ts) tem prioridade — existe mesmo sem
  // negotiation; negotiation.deliveryDate só como fallback para pedidos que
  // vieram do fluxo completo de orçamento itemizado.
  const deliveryDateValue = order.deliveryDate || order.negotiation?.deliveryDate;
  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: [
      [
        'Valor Vendido',
        snap?.saleValueCents != null ? formatCurrencyBRL(snap.saleValueCents) : 'Não definido',
        'Recebido',
        snap ? formatCurrencyBRL(snap.totalReceivedCents) : 'Não definido',
      ],
      [
        'Saldo a Receber',
        snap?.balanceDueCents != null ? formatCurrencyBRL(snap.balanceDueCents) : '—',
        'Previsão de Entrega',
        deliveryDateValue ? new Date(deliveryDateValue).toLocaleDateString('pt-BR') : 'Não definida',
      ],
      [
        'Data de Encerramento',
        closure.effectiveClosedAtUnknown || !closure.effectiveClosedAt
          ? 'Não informada'
          : new Date(closure.effectiveClosedAt).toLocaleDateString('pt-BR'),
        'Responsável pelo Fechamento',
        closure.closedBy,
      ],
      ['Resumo', { content: closure.summary || '—', colSpan: 3 }],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 22;

  doc.setDrawColor(180, 170, 155);
  doc.line(30, cursorY, 90, cursorY);
  doc.setFontSize(8);
  doc.setTextColor(100, 95, 90);
  doc.text('Assinatura — Cliente', 60, cursorY + 4, { align: 'center' });
  doc.line(120, cursorY, 180, cursorY);
  doc.text(closure.closedBy, 150, cursorY + 4, { align: 'center' });

  cursorY += 14;
  doc.setFontSize(7.5);
  doc.setTextColor(140, 133, 125);
  doc.text(`Ananindeua/PA, ${new Date().toLocaleDateString('pt-BR')}`, 15, cursorY);

  addLegalFooter(doc, settings, `Atendimento ${order.attendanceNumber}`);
  doc.save(`Comprovante_Fechamento_${order.attendanceNumber}.pdf`);
}

// Ficha de pedido e orçamento pronta pra entregar/enviar ao cliente, com os dados
// legais da empresa, os itens do orçamento homologado e os termos de negociação.
export async function generateOrderBudgetSheetPdf(
  order: AttendanceRecord,
  settings: WorkshopSettings,
  materialsCatalog: MaterialCatalogItem[]
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const negotiation = order.negotiation;
  const itemizedBudget = order.itemizedBudget;

  // Título muda conforme a etapa real do pedido — nunca "Ficha de Pedido e
  // Orçamento" genérico depois que o cliente já aceitou de verdade.
  const docTitle =
    negotiation?.clientDecision === 'aceito'
      ? 'PEDIDO CONFIRMADO'
      : order.orderType === 'Fabricação'
      ? 'ORÇAMENTO DE FABRICAÇÃO'
      : 'ORÇAMENTO DE REFORMA';

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 28, 'F');
  drawCastrosLogoMark(doc, 25, 28, 8);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text((settings.workshopName || 'CASTROS INTERIORES').toUpperCase(), 38, 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(216, 197, 163);
  doc.text(docTitle, 38, 31.5);
  doc.setFontSize(8.5);
  doc.setTextColor(180, 170, 155);
  doc.text(
    `Atendimento: ${order.attendanceNumber}   |   Emitido em ${new Date().toLocaleDateString('pt-BR')}`,
    38,
    37.5
  );

  // Faixa de identidade fiscal da empresa — soldada ao cabeçalho escuro (sem
  // vão entre os dois blocos), com um friso dourado na emenda, pra ler como
  // uma única peça de cabeçalho em vez de um texto solto boiando na página.
  const legalBandY = 14 + 28;
  const legalBandHeight = 12;
  doc.setFillColor(238, 231, 215);
  doc.rect(15, legalBandY, 180, legalBandHeight, 'F');
  doc.setDrawColor(154, 113, 56);
  doc.setLineWidth(0.7);
  doc.line(15, legalBandY, 195, legalBandY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(74, 59, 36);
  doc.text(`${COMPANY_LEGAL_INFO.legalName} — CNPJ ${COMPANY_LEGAL_INFO.cnpj}`, 20, legalBandY + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(120, 105, 75);
  doc.text(COMPANY_LEGAL_INFO.addressLine, 20, legalBandY + 9.3);

  let cursorY = legalBandY + legalBandHeight + 8;

  // 1. Dados do cliente e endereço — endereço do cliente nunca existiu aqui
  // antes (só o da empresa, acima); vem do que já foi registrado na visita
  // técnica (VisitSchedulingPanel), nunca inventado quando ausente.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. DADOS DO CLIENTE', 15, cursorY);
  cursorY += 3;

  const clientAddressLine = [order.fullAddress, order.neighborhood, order.city].filter(Boolean).join(', ');

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: [
      ['Número do Atendimento', order.attendanceNumber, 'Data', new Date(order.createdAt).toLocaleDateString('pt-BR')],
      ['Cliente', formatMissingText(order.clientName), 'Telefone/WhatsApp', formatMissingText(order.clientPhone)],
      [
        { content: 'Endereço', styles: {} },
        { content: formatMissingText(clientAddressLine), colSpan: 3 },
      ],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 2. Produto e serviço contratado — antes só mostrava furnitureType cru
  // ("SOFA FIXO"); agora inclui o serviço desejado e os defeitos relatados
  // (reforma) quando já registrados, além da primeira foto do atendimento.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('2. PRODUTO E SERVIÇO CONTRATADO', 15, cursorY);
  cursorY += 3;

  // Foto principal grande e proporcional + até 3 fotos laterais menores, quando
  // existirem — antes só cabia uma fotinho pequena, sem nenhuma lateral.
  const savedPhotos = order.photos.filter((p) => p.uploadStatus === 'saved');
  const mainPhoto = savedPhotos[0];
  const sidePhotos = savedPhotos.slice(1, 4);
  const photoColWidth = mainPhoto ? 58 : 0;
  const mainPhotoHeight = 46;
  const sideThumbSize = 17;
  const photoColHeight = mainPhoto ? mainPhotoHeight + (sidePhotos.length > 0 ? sideThumbSize + 3 : 0) : 0;
  const textStartX = 15 + (mainPhoto ? photoColWidth + 6 : 0);
  const tableWidth = 180 - (mainPhoto ? photoColWidth + 6 : 0);

  if (mainPhoto) {
    const imgSource = mainPhoto.imageUrl || mainPhoto.thumbnailDataUrl || '';
    const loaded = imgSource ? await loadProportionalImage(imgSource) : null;
    doc.setDrawColor(215, 208, 198);
    doc.setFillColor(252, 250, 247);
    doc.rect(15, cursorY, photoColWidth, mainPhotoHeight, 'FD');
    if (loaded) {
      const ratio = Math.min((photoColWidth - 4) / loaded.width, (mainPhotoHeight - 4) / loaded.height);
      const drawW = loaded.width * ratio;
      const drawH = loaded.height * ratio;
      doc.addImage(
        loaded.dataUrl,
        'JPEG',
        15 + (photoColWidth - drawW) / 2,
        cursorY + (mainPhotoHeight - drawH) / 2,
        drawW,
        drawH
      );
    }

    for (let i = 0; i < sidePhotos.length; i++) {
      const sp = sidePhotos[i];
      const sx = 15 + i * (sideThumbSize + 2);
      const sy = cursorY + mainPhotoHeight + 3;
      const spSource = sp.imageUrl || sp.thumbnailDataUrl || '';
      const spLoaded = spSource ? await loadProportionalImage(spSource) : null;
      doc.setDrawColor(215, 208, 198);
      doc.setFillColor(252, 250, 247);
      doc.rect(sx, sy, sideThumbSize, sideThumbSize, 'FD');
      if (spLoaded) {
        const r = Math.min((sideThumbSize - 2) / spLoaded.width, (sideThumbSize - 2) / spLoaded.height);
        const dw = spLoaded.width * r;
        const dh = spLoaded.height * r;
        doc.addImage(spLoaded.dataUrl, 'JPEG', sx + (sideThumbSize - dw) / 2, sy + (sideThumbSize - dh) / 2, dw, dh);
      }
    }
  }

  const serviceBodyRows: Array<[string, string]> = [
    ['Móvel/Produto', `${formatMissingText(order.furnitureType)} (${formatMissingText(order.piecesCount)})`],
    ['Serviço Desejado', formatMissingText(order.desiredService)],
  ];
  if (order.orderType !== 'Fabricação' && order.reportedDefects) {
    serviceBodyRows.push(['Defeitos/Condição Relatada', order.reportedDefects]);
  }
  autoTable(doc, {
    startY: cursorY,
    margin: { left: textStartX, right: 15 },
    tableWidth,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: serviceBodyRows,
  });
  const serviceTableEndY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  cursorY = Math.max(serviceTableEndY, mainPhoto ? cursorY + photoColHeight : cursorY) + 7;

  // 3. Tecido e acabamento — SÓ mostra "confirmado" quando order.fabricSelection
  // existir (registro explícito, com foto real da amostra), nunca inferido do
  // orçamento itemizado. Antes da escolha, mostra "Tecido a definir" — nunca
  // bloqueia a emissão do documento nem inventa um valor.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('3. TECIDO E ACABAMENTO', 15, cursorY);
  cursorY += 3;

  if (!order.fabricSelection) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 105);
    doc.text('Tecido a definir — será escolhido e confirmado com o cliente antes da execução.', 15, cursorY + 4, {
      maxWidth: 180,
    });
    cursorY += 14;
  } else {
    const fs = order.fabricSelection;
    const fabricPhotoW = fs.photoUrl ? 34 : 0;
    const fabricTextStartX = 15 + (fs.photoUrl ? fabricPhotoW + 6 : 0);
    const fabricBlockStartY = cursorY;

    if (fs.photoUrl) {
      const loaded = await loadProportionalImage(fs.photoUrl);
      doc.setDrawColor(215, 208, 198);
      doc.setFillColor(252, 250, 247);
      doc.rect(15, cursorY, fabricPhotoW, 30, 'FD');
      if (loaded) {
        const ratio = Math.min((fabricPhotoW - 4) / loaded.width, 26 / loaded.height);
        const drawW = loaded.width * ratio;
        const drawH = loaded.height * ratio;
        doc.addImage(loaded.dataUrl, 'JPEG', 15 + (fabricPhotoW - drawW) / 2, cursorY + (30 - drawH) / 2, drawW, drawH);
      }
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(31, 107, 71);
    doc.text(`${fs.name}${fs.color ? ` — ${fs.color}` : ''}`, fabricTextStartX, fabricBlockStartY + 5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(87, 83, 78);
    doc.text(
      `Tecido confirmado por ${fs.confirmedBy} em ${new Date(fs.confirmedAt).toLocaleDateString('pt-BR')}.`,
      fabricTextStartX,
      fabricBlockStartY + 11,
      { maxWidth: 180 - (fabricTextStartX - 15) }
    );

    cursorY = Math.max(fabricBlockStartY + (fs.photoUrl ? 30 : 12), fabricBlockStartY + 11) + 8;
  }

  if (cursorY > 230) {
    doc.addPage();
    cursorY = 20;
  }

  // 4. Valores — o documento do cliente mostra SOMENTE o preço negociado de
  // verdade (negotiation.finalPriceCents). itemizedBudget.totalSellingPriceCents
  // é só referência interna de custo de matéria-prima (ver nota em
  // resolveFabricChoice/painel) — nunca aparece aqui, e nunca se fala em
  // "acréscimo" em relação a ele, porque não há nenhuma confirmação de que
  // aquele valor interno tenha sido proposto ou reajustado com o cliente.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('4. VALORES E CONDIÇÕES COMERCIAIS', 15, cursorY);
  cursorY += 3;

  const finalCents = negotiation?.finalPriceCents ?? null;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: [
      [
        'Valor Negociado',
        finalCents != null ? formatCurrencyBRL(finalCents) : 'Ainda não negociado',
      ],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  const balanceModeLabels: Record<string, string> = {
    parcelado: 'Parcelado',
    integral: 'Pagamento Integral',
    na_entrega: 'Saldo na Entrega',
  };
  const downPaymentStatusLabels: Record<string, string> = {
    combinada: 'combinada — ainda não recebida',
    informada_aguardando_confirmacao: 'informada pelo cliente — aguardando conferência',
    confirmada: 'recebida e confirmada',
  };

  if (negotiation) {
    const confirmedPaidCents = (negotiation.transactions || [])
      .filter((t) => t.status === 'realizado')
      .reduce((sum, t) => sum + (t.amountPaidCents ?? t.amountCents ?? 0), 0);
    const balanceDueCents = Math.max(0, negotiation.finalPriceCents - confirmedPaidCents);

    autoTable(doc, {
      startY: cursorY,
      margin: { left: 15, right: 15 },
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
      body: [
        [
          'Desconto',
          formatCurrencyBRL(negotiation.discountCents),
          'Modalidade do Saldo',
          balanceModeLabels[negotiation.balanceMode] || negotiation.balanceMode,
        ],
        [
          'Entrada',
          negotiation.downPayment
            ? `${formatCurrencyBRL(negotiation.downPayment.amountCents)} (${
                PAYMENT_METHOD_LABELS_PDF[negotiation.downPayment.method] || negotiation.downPayment.method
              }) — ${downPaymentStatusLabels[negotiation.downPayment.status] || negotiation.downPayment.status}`
            : 'Não há entrada',
          'Valor Já Recebido',
          formatCurrencyBRL(confirmedPaidCents),
        ],
        ['Saldo a Pagar', formatCurrencyBRL(balanceDueCents), 'Data de Entrega Prevista', negotiation.deliveryDate ? new Date(negotiation.deliveryDate).toLocaleDateString('pt-BR') : 'A definir'],
        [
          'Validado por',
          formatMissingText(negotiation.deliveryDateValidatedBy),
          'Decisão do Cliente',
          negotiation.clientDecision
            ? negotiation.clientDecision === 'aceito'
              ? `Aceitou em ${negotiation.clientDecisionAt ? new Date(negotiation.clientDecisionAt).toLocaleString('pt-BR') : '—'}`
              : `Recusou em ${negotiation.clientDecisionAt ? new Date(negotiation.clientDecisionAt).toLocaleString('pt-BR') : '—'}`
            : 'Pendente',
        ],
      ],
    });
    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

    if (negotiation.installments.length > 0) {
      if (cursorY > 250) {
        doc.addPage();
        cursorY = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text('Parcelas do Saldo', 15, cursorY);
      cursorY += 2;
      autoTable(doc, {
        startY: cursorY,
        margin: { left: 15, right: 15 },
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 2 },
        headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255] },
        head: [['Parcela', 'Valor', 'Vencimento', 'Forma']],
        body: negotiation.installments.map((inst) => [
          String(inst.index),
          formatCurrencyBRL(inst.valueCents),
          inst.dueDate ? new Date(inst.dueDate).toLocaleDateString('pt-BR') : '—',
          PAYMENT_METHOD_LABELS_PDF[inst.method] || inst.method,
        ]),
      });
      cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;
    }
  } else {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 105);
    doc.text('Termos de negociação ainda não definidos.', 15, cursorY + 4);
    cursorY += 12;
  }

  if (cursorY > 250) {
    doc.addPage();
    cursorY = 20;
  }
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(120, 113, 105);
  doc.text(
    'Esta proposta de orçamento é válida por 15 dias a partir da data de emissão, salvo acordo diferente registrado acima.',
    15,
    cursorY,
    { maxWidth: 180 }
  );
  cursorY += 18;

  doc.setDrawColor(180, 170, 155);
  doc.line(30, cursorY, 90, cursorY);
  doc.setFontSize(8);
  doc.setTextColor(100, 95, 90);
  doc.text('Assinatura — Cliente', 60, cursorY + 4, { align: 'center' });
  doc.line(120, cursorY, 180, cursorY);
  doc.text(formatMissingText(negotiation?.deliveryDateValidatedBy || itemizedBudget?.responsibleName), 150, cursorY + 4, {
    align: 'center',
  });

  addLegalFooter(doc, settings, `Atendimento ${order.attendanceNumber}`);
  doc.save(`Ficha_Pedido_Orcamento_${order.attendanceNumber}.pdf`);
}

// Ficha de entrega de produto pronto (venda do Juliano) — o cliente assina
// confirmando que recebeu o produto, pra conferência futura. Cabeçalho com os
// dados reais do cadastro do cliente (quando vinculado); nunca inventa
// endereço/telefone que o cadastro não tenha.
export function generateProductDeliverySlipPdf(
  sale: ProductSale,
  client: ClientRecord | undefined,
  settings: WorkshopSettings
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — FICHA DE ENTREGA`,
    34,
    24
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Venda: ${sale.saleNumber}   |   Emitido em ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    31.5
  );

  let cursorY = 46;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(87, 83, 78);
  doc.text(
    [
      `${COMPANY_LEGAL_INFO.legalName} — CNPJ ${COMPANY_LEGAL_INFO.cnpj}`,
      COMPANY_LEGAL_INFO.addressLine,
    ],
    15,
    cursorY
  );
  cursorY += 14;

  // 1. Dados do cliente (cabeçalho do cadastro)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. DADOS DO CLIENTE', 15, cursorY);
  cursorY += 3;

  const addressLine = client
    ? [
        client.address.street,
        client.address.number,
        client.address.complement,
        client.address.neighborhood,
      ]
        .filter(Boolean)
        .join(', ') || undefined
    : undefined;
  const cityStateLine = client
    ? [client.address.city, client.address.state].filter(Boolean).join(' - ') || undefined
    : undefined;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: [
      ['Cliente', formatMissingText(sale.clientName), 'Telefone', formatMissingText(sale.clientPhone || client?.phone)],
      ['Endereço', formatMissingText(addressLine), 'Cidade/UF', formatMissingText(cityStateLine)],
      ['CEP', formatMissingText(client?.address.cep), 'E-mail', formatMissingText(client?.email)],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 2. Itens entregues
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('2. PRODUTOS ENTREGUES', 15, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255] },
    head: [['Produto', 'Quantidade', 'Valor Unit.', 'Valor Total']],
    body: sale.items.map((it) => [
      it.productName,
      String(it.quantity),
      formatCurrencyBRL(it.unitPriceCents),
      formatCurrencyBRL(it.unitPriceCents * it.quantity),
    ]),
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text(`Total da Venda: ${formatCurrencyBRL(sale.totalCents)}`, 15, cursorY + 5);
  cursorY += 16;

  // 3. Declaração e assinatura
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('3. CONFIRMAÇÃO DE RECEBIMENTO', 15, cursorY);
  cursorY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const declarationText = `Eu, ${sale.clientName || 'o(a) cliente abaixo assinado(a)'}, declaro que recebi o(s) produto(s) acima descrito(s), nesta data, em perfeito estado e conforme combinado.`;
  const declarationLines = doc.splitTextToSize(declarationText, 180);
  doc.text(declarationLines, 15, cursorY);
  cursorY += declarationLines.length * 5 + 20;

  doc.setDrawColor(180, 170, 155);
  doc.line(25, cursorY, 110, cursorY);
  doc.setFontSize(8);
  doc.setTextColor(100, 95, 90);
  doc.text('Assinatura do Cliente', 67.5, cursorY + 4, { align: 'center' });

  doc.line(130, cursorY, 185, cursorY);
  doc.text('Data', 157.5, cursorY + 4, { align: 'center' });

  addLegalFooter(doc, settings, `Venda ${sale.saleNumber}`);
  doc.save(`Ficha_Entrega_${sale.saleNumber}.pdf`);
}

// Ficha de entrega de reforma ou fabricação nova (pedido da Carla/Mila) — mesmo
// padrão da ficha de entrega de produto pronto do Juliano (generateProductDeliverySlipPdf),
// mas usando os dados já cadastrados do próprio atendimento (não depende de
// cadastro de cliente separado).
export function generateAttendanceDeliverySlipPdf(
  order: AttendanceRecord,
  settings: WorkshopSettings
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  doc.setFillColor(24, 21, 18);
  doc.rect(15, 14, 180, 24, 'F');
  drawCastrosLogoMark(doc, 23.5, 26, 6.5);
  doc.setTextColor(249, 246, 240);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(
    `${(settings.workshopName || 'CASTROS INTERIORES').toUpperCase()} — FICHA DE ENTREGA`,
    34,
    24
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(212, 185, 140);
  doc.text(
    `Atendimento: ${order.attendanceNumber}   |   Emitido em ${new Date().toLocaleDateString('pt-BR')}`,
    34,
    31.5
  );

  let cursorY = 46;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(87, 83, 78);
  doc.text(
    [
      `${COMPANY_LEGAL_INFO.legalName} — CNPJ ${COMPANY_LEGAL_INFO.cnpj}`,
      COMPANY_LEGAL_INFO.addressLine,
    ],
    15,
    cursorY
  );
  cursorY += 14;

  // 1. Dados do cliente
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('1. DADOS DO CLIENTE', 15, cursorY);
  cursorY += 3;

  const addressLine = [order.fullAddress, order.neighborhood].filter(Boolean).join(', ') || undefined;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23], lineColor: [220, 214, 205] },
    body: [
      ['Cliente', formatMissingText(order.clientName), 'Telefone', formatMissingText(order.clientPhone)],
      ['Endereço', formatMissingText(addressLine), 'Cidade', formatMissingText(order.city)],
    ],
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 7;

  // 2. Itens entregues
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(28, 25, 23);
  doc.text('2. ITENS ENTREGUES', 15, cursorY);
  cursorY += 3;

  const deliveredItems = [
    order.furnitureType || 'Item do pedido',
    ...(order.additionalProducts || []).map((p) => p.description),
  ];
  const totalPriceCents =
    order.negotiation?.finalPriceCents ??
    order.itemizedBudget?.totalSellingPriceCents ??
    order.budget?.sellingPriceCents ??
    null;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: 15, right: 15 },
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [28, 25, 23] },
    headStyles: { fillColor: [45, 40, 35], textColor: [255, 255, 255] },
    head: [['Item']],
    body: deliveredItems.map((item) => [item]),
  });
  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(28, 25, 23);
  doc.text(
    `Valor Total do Pedido: ${totalPriceCents != null ? formatCurrencyBRL(totalPriceCents) : 'A confirmar'}`,
    15,
    cursorY + 5
  );
  cursorY += 16;

  // 3. Declaração e assinatura
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('3. CONFIRMAÇÃO DE RECEBIMENTO', 15, cursorY);
  cursorY += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  const declarationText = `Eu, ${order.clientName || 'o(a) cliente abaixo assinado(a)'}, declaro que recebi o(s) item(ns) acima descrito(s), nesta data, em perfeito estado e conforme combinado.`;
  const declarationLines = doc.splitTextToSize(declarationText, 180);
  doc.text(declarationLines, 15, cursorY);
  cursorY += declarationLines.length * 5 + 20;

  doc.setDrawColor(180, 170, 155);
  doc.line(25, cursorY, 110, cursorY);
  doc.setFontSize(8);
  doc.setTextColor(100, 95, 90);
  doc.text('Assinatura do Cliente', 67.5, cursorY + 4, { align: 'center' });

  doc.line(130, cursorY, 185, cursorY);
  doc.text('Data', 157.5, cursorY + 4, { align: 'center' });

  addLegalFooter(doc, settings, `Atendimento ${order.attendanceNumber}`);
  doc.save(`Ficha_Entrega_${order.attendanceNumber}.pdf`);
}
