import {
  calculateKitExtrasPreview,
  hasComplementaryKitItems,
  isCurrentMontajeRateOrder,
  isKitComposition,
  resolveDiscountPercentage,
  roundCurrency,
  type AdminOrder,
  type Order,
  type OrderStatus,
  type UserProfile,
} from "@/lib/data";
import {
  formatCompactWattage,
  formatCurrency,
  formatLabelWithPercentage,
  formatOrderTimestamp,
  formatWattage,
  getProductTypeSingular,
  HOUSE_VOLTAGE_LABELS,
  ORDER_STATUS_LABELS,
} from "@/lib/format";

export type OrderInvoiceLine = {
  key: string;
  qty: number;
  name: string;
  categoryLabel: string | null;
  hasWattage: boolean;
  unitWattageLabel: string | null;
  lineWattageLabel: string;
  unitPriceLabel: string;
  lineTotalLabel: string;
};

export type OrderInvoiceModel = {
  orderId: string;
  invoiceNumber: string;
  fileName: string;
  issuedAtLabel: string;
  cancelledAtLabel: string | null;
  status: OrderStatus;
  statusLabel: string;
  isKit: boolean;
  hasAccessories: boolean;
  customer: {
    name: string;
    ci: string;
    phone: string;
    email: string;
    address: string;
    houseVoltageLabel: string;
  };
  lines: OrderInvoiceLine[];
  wattageLines: OrderInvoiceLine[];
  totals: {
    subtotalLabel: string;
    subtotalAmount: string;
    hasDiscount: boolean;
    discountLabel: string;
    discountAmount: string;
    netEquipmentAmount: string | null;
    hasMontaje: boolean;
    montajeLabel: string;
    montajeAmount: string;
    hasGarantia: boolean;
    garantiaLabel: string;
    garantiaAmount: string;
    totalAmount: string;
  };
};

/**
 * Hydrate a plain `Order` with customer contact fields from the signed-in viewer
 * when an enriched `AdminOrder` record has not arrived yet.
 */
export function enrichPlainOrderForViewer(
  order: Order | AdminOrder,
  viewer: UserProfile | null | undefined,
): AdminOrder {
  if ("customer" in order && order.customer !== null) {
    return order;
  }

  if (viewer && viewer._id === order.userId) {
    return {
      ...order,
      customer: {
        name: viewer.name,
        email: viewer.email,
        phone: viewer.phone ?? null,
        ci: viewer.ci ?? null,
        address: order.deliveryAddress ?? viewer.address ?? null,
        houseVoltage: order.houseVoltage ?? viewer.houseVoltage ?? null,
      },
    };
  }

  return {
    ...order,
    customer: "customer" in order ? order.customer : null,
  };
}

/**
 * Generate a deterministic, readable invoice folio from an order ID and timestamp
 * (e.g. `SK-2026-8F3A1C`).
 */
export function formatInvoiceNumber(orderId: string, createdAt: number): string {
  const year = new Date(createdAt).getUTCFullYear();
  const cleanSuffix = orderId
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-6)
    .toUpperCase()
    .padStart(6, "0");
  return `SK-${year}-${cleanSuffix}`;
}

/**
 * Build the single source-of-truth view model consumed by both the HTML/print
 * invoice view (`OrderDetailPage`) and the vector PDF exporter (`exportOrderInvoicePdf`).
 */
export function buildOrderInvoiceModel(order: AdminOrder): OrderInvoiceModel {
  const invoiceNumber = formatInvoiceNumber(order._id, order.createdAt);
  const isKit = order.isKit ?? isKitComposition(order.items);
  const hasAccessories = isKit && hasComplementaryKitItems(order.items);
  const discount = order.discount ?? 0;
  const hasDiscount = discount > 0;
  const discountPct = resolveDiscountPercentage(order);
  const isSevenPercentMontaje = isCurrentMontajeRateOrder(order);
  const { netEquipmentSubtotal } = calculateKitExtrasPreview(
    order.subtotal,
    discount,
  );

  const rawAddress =
    order.customer?.address?.trim() || order.deliveryAddress?.trim() || "";
  const resolvedVoltage =
    order.customer?.houseVoltage ?? order.houseVoltage ?? null;

  const lines: OrderInvoiceLine[] = order.items.map((item, idx) => {
    const unitWatts = item.wattage && item.wattage > 0 ? item.wattage : 0;
    const hasWattage = unitWatts > 0;
    const lineTotal = roundCurrency(item.unitPrice * item.qty);

    return {
      key: `${order._id}-${item.productId}-${idx}`,
      qty: item.qty,
      name: item.name,
      categoryLabel: item.type ? getProductTypeSingular(item.type) : null,
      hasWattage,
      unitWattageLabel: hasWattage ? formatCompactWattage(unitWatts) : null,
      lineWattageLabel: hasWattage
        ? formatWattage(unitWatts * item.qty)
        : "Sin wataje",
      unitPriceLabel: formatCurrency(item.unitPrice),
      lineTotalLabel: formatCurrency(lineTotal),
    };
  });

  const hasGarantia = Boolean(
    order.garantia && order.garantiaCost && order.garantiaCost > 0,
  );

  return {
    orderId: order._id,
    invoiceNumber,
    fileName: `Factura-${invoiceNumber}.pdf`,
    issuedAtLabel: formatOrderTimestamp(order.createdAt),
    cancelledAtLabel: order.cancelledAt
      ? formatOrderTimestamp(order.cancelledAt)
      : null,
    status: order.status,
    statusLabel: ORDER_STATUS_LABELS[order.status],
    isKit,
    hasAccessories,
    customer: {
      name:
        order.customer?.name?.trim() || "Cliente ComerciArte SolarKit",
      ci: order.customer?.ci?.trim() || "No registrado",
      phone: order.customer?.phone?.trim() || "No registrado",
      email: order.customer?.email?.trim() || "No registrado",
      address: rawAddress || "Retiro en tienda",
      houseVoltageLabel: resolvedVoltage
        ? HOUSE_VOLTAGE_LABELS[resolvedVoltage]
        : "No registrado",
    },
    lines,
    wattageLines: lines.filter((line) => line.hasWattage),
    totals: {
      subtotalLabel: hasDiscount
        ? "Subtotal precios minoristas"
        : "Subtotal equipos",
      subtotalAmount: formatCurrency(order.subtotal),
      hasDiscount,
      discountLabel: formatLabelWithPercentage(
        "Descuento Kit Solar",
        discountPct,
      ),
      discountAmount: `-${formatCurrency(discount)}`,
      netEquipmentAmount: hasDiscount
        ? formatCurrency(netEquipmentSubtotal)
        : null,
      hasMontaje: order.montaje,
      montajeLabel: isSevenPercentMontaje
        ? "Montaje profesional incluido (7%)"
        : "Montaje profesional incluido",
      montajeAmount: formatCurrency(order.montajeCost),
      hasGarantia,
      garantiaLabel: "Garantía extendida del kit (5%)",
      garantiaAmount: formatCurrency(order.garantiaCost ?? 0),
      totalAmount: formatCurrency(order.total),
    },
  };
}

/**
 * Open the native browser print dialog with a clean suggested filename in `document.title`.
 */
export function printOrderInvoice(invoiceNumber: string): void {
  if (typeof window === "undefined") return;

  const previousTitle = document.title;
  document.title = `Factura-${invoiceNumber}`;

  let restored = false;
  const restore = () => {
    if (restored) return;
    restored = true;
    document.title = previousTitle;
    window.removeEventListener("afterprint", restore);
  };

  window.addEventListener("afterprint", restore);
  try {
    window.print();
  } finally {
    window.setTimeout(restore, 1000);
  }
}

/**
 * Attempt to rasterize `/brand/logo.svg` into a high-DPI PNG data URL for embedding
 * in the exported PDF. Resolves `null` gracefully in headless/test environments.
 */
function loadBrandLogoPngDataUrl(
  src = "/brand/logo.svg",
  timeoutMs = 350,
): Promise<{ dataUrl: string; aspectRatio: number } | null> {
  if (typeof window === "undefined" || typeof Image === "undefined") {
    return Promise.resolve(null);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: { dataUrl: string; aspectRatio: number } | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(value);
    };

    const timer = window.setTimeout(() => finish(null), timeoutMs);
    const img = new Image();
    img.crossOrigin = "anonymous";

    img.onload = () => {
      try {
        const naturalW = img.naturalWidth || 858;
        const naturalH = img.naturalHeight || 171;
        const aspectRatio = naturalW / naturalH;
        const targetH = 120;
        const targetW = Math.round(targetH * aspectRatio);

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        finish({
          dataUrl: canvas.toDataURL("image/png"),
          aspectRatio,
        });
      } catch {
        finish(null);
      }
    };

    img.onerror = () => finish(null);
    img.src = src;
  });
}

function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2013\u2014\u2212]/g, "-")
    .replace(/[\u00a0\u202f]/g, " ");
}

/**
 * Generate and download a multi-page A4 vector PDF invoice for the given order.
 */
export async function exportOrderInvoicePdf(
  invoice: OrderInvoiceModel,
): Promise<void> {
  const [{ jsPDF }, logoAsset] = await Promise.all([
    import("jspdf"),
    loadBrandLogoPngDataUrl(),
  ]);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageW = 210;
  const pageH = 297;
  const marginX = 16;
  const contentW = pageW - marginX * 2;
  const rightX = pageW - marginX;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - 18) {
      doc.addPage();
      y = 18;
    }
  };

  // 1. Header: Brand logo + Company title on left, Invoice folio + date + status on right
  if (logoAsset) {
    const logoH = 9.5;
    const logoW = Math.min(52, logoH * logoAsset.aspectRatio);
    doc.addImage(logoAsset.dataUrl, "PNG", marginX, y - 2, logoW, logoH);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(75, 85, 99);
    doc.text("SolarKit - Catálogo Fotovoltaico", marginX, y + 11.5);
  } else {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(17, 24, 39);
    doc.text("ComerciArte SolarKit", marginX, y + 3);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(75, 85, 99);
    doc.text("Catálogo Fotovoltaico y Kits Solares", marginX, y + 8.5);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(17, 24, 39);
  doc.text("FACTURA", rightX, y + 2, { align: "right" });

  doc.setFontSize(10);
  doc.setTextColor(37, 99, 235);
  doc.text(`N.° ${invoice.invoiceNumber}`, rightX, y + 7.5, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(75, 85, 99);
  doc.text(
    sanitizePdfText(`Emitida: ${invoice.issuedAtLabel}`),
    rightX,
    y + 12.5,
    { align: "right" },
  );

  const statusSummary = `${invoice.statusLabel}${invoice.isKit ? " · Kit solar" : ""}${invoice.hasAccessories ? " · Accesorios incluidos" : ""}`;
  doc.setFont("helvetica", "bold");
  if (invoice.status === "atendido") {
    doc.setTextColor(22, 101, 52);
  } else if (invoice.status === "cancelado") {
    doc.setTextColor(153, 27, 27);
  } else {
    doc.setTextColor(120, 53, 15);
  }
  doc.text(sanitizePdfText(`Estado: ${statusSummary}`), rightX, y + 17.5, {
    align: "right",
  });

  y += 23;
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.35);
  doc.line(marginX, y, rightX, y);
  y += 6;

  // Optional cancellation notice
  if (invoice.status === "cancelado") {
    doc.setFillColor(254, 226, 226);
    doc.setDrawColor(252, 165, 165);
    doc.roundedRect(marginX, y, contentW, 10, 1.5, 1.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(153, 27, 27);
    const cancelText = invoice.cancelledAtLabel
      ? `Pedido cancelado el ${invoice.cancelledAtLabel}. Artículos devueltos al stock.`
      : "Pedido cancelado por la tienda. Artículos devueltos al stock.";
    doc.text(sanitizePdfText(cancelText), marginX + 3.5, y + 6.2);
    y += 14;
  }

  // 2. Customer & Installation Info Box
  doc.setFillColor(249, 250, 251);
  doc.setDrawColor(229, 231, 235);
  const addressLines = doc.splitTextToSize(
    sanitizePdfText(invoice.customer.address),
    contentW / 2 - 8,
  ) as string[];
  const boxHeight = Math.max(29, 20 + addressLines.length * 4.2);
  doc.roundedRect(marginX, y, contentW, boxHeight, 2, 2, "FD");

  const leftColX = marginX + 4;
  const rightColX = marginX + contentW / 2 + 2;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text("Datos del cliente", leftColX, y + 6);
  doc.text("Entrega e instalación", rightColX, y + 6);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(17, 24, 39);
  doc.text(
    sanitizePdfText(`Nombre: ${invoice.customer.name}`),
    leftColX,
    y + 11.5,
  );
  doc.setTextColor(75, 85, 99);
  doc.text(
    sanitizePdfText(`CI: ${invoice.customer.ci}   Tel: ${invoice.customer.phone}`),
    leftColX,
    y + 16.5,
  );
  doc.text(
    sanitizePdfText(`Correo: ${invoice.customer.email}`),
    leftColX,
    y + 21.5,
  );

  doc.setTextColor(17, 24, 39);
  doc.text("Dirección:", rightColX, y + 11.5);
  doc.setTextColor(75, 85, 99);
  doc.text(addressLines, rightColX + 17, y + 11.5);

  const voltageY = y + 12 + addressLines.length * 4.2;
  doc.text(
    sanitizePdfText(`Vivienda: ${invoice.customer.houseVoltageLabel}`),
    rightColX,
    voltageY,
  );

  y += boxHeight + 7;

  // 3. Itemized Equipment Table
  const colQtyX = marginX + 2;
  const colDescX = marginX + 15;
  const colWattX = marginX + 98;
  const colUnitX = marginX + 149;
  const colTotalX = rightX - 2;

  const drawTableHeader = () => {
    doc.setFillColor(243, 244, 246);
    doc.rect(marginX, y, contentW, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.2);
    doc.setTextColor(55, 65, 81);
    doc.text("Cant.", colQtyX, y + 5.3);
    doc.text("Equipo / Categoría", colDescX, y + 5.3);
    doc.text("Potencia", colWattX, y + 5.3);
    doc.text("P. Unit.", colUnitX, y + 5.3, { align: "right" });
    doc.text("Importe", colTotalX, y + 5.3, { align: "right" });
    y += 8;
  };

  drawTableHeader();

  for (const line of invoice.lines) {
    const titleWithCategory = line.categoryLabel
      ? `${line.name} (${line.categoryLabel})`
      : line.name;
    const wrappedName = doc.splitTextToSize(
      sanitizePdfText(titleWithCategory),
      80,
    ) as string[];
    const rowH = Math.max(8.5, wrappedName.length * 4.3 + 3.5);

    if (y + rowH > pageH - 22) {
      doc.addPage();
      y = 18;
      drawTableHeader();
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(17, 24, 39);
    doc.text(`${line.qty}x`, colQtyX, y + 5.3);

    doc.setFont("helvetica", "normal");
    doc.text(wrappedName, colDescX, y + 5.3);

    doc.setTextColor(30, 64, 175);
    doc.text(
      sanitizePdfText(line.lineWattageLabel),
      colWattX,
      y + 5.3,
    );

    doc.setTextColor(75, 85, 99);
    doc.text(line.unitPriceLabel, colUnitX, y + 5.3, { align: "right" });

    doc.setFont("helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(line.lineTotalLabel, colTotalX, y + 5.3, { align: "right" });

    y += rowH;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.2);
    doc.line(marginX, y, rightX, y);
  }

  y += 6;

  // 4. Totals Summary (right column) & Per-equipment wattage note (left column)
  const summaryLinesCount =
    2 +
    (invoice.totals.hasDiscount ? 2 : 0) +
    (invoice.totals.hasMontaje ? 1 : 0) +
    (invoice.totals.hasGarantia ? 1 : 0);
  ensureSpace(summaryLinesCount * 6.5 + 22);

  const summaryStartY = y;

  if (invoice.wattageLines.length > 0) {
    let wattY = summaryStartY + 3;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(17, 24, 39);
    doc.text("Potencia desglosada por equipo", marginX, wattY);
    wattY += 4.8;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(75, 85, 99);
    for (const wLine of invoice.wattageLines) {
      const label = sanitizePdfText(
        `${wLine.qty}x ${wLine.name}: ${wLine.lineWattageLabel}`,
      );
      const wrapped = doc.splitTextToSize(label, 88) as string[];
      doc.text(wrapped, marginX, wattY);
      wattY += wrapped.length * 4;
    }
  }

  const labelX = marginX + 98;
  const drawSummaryRow = (
    label: string,
    amount: string,
    tone: "muted" | "success" | "total" = "muted",
  ) => {
    if (tone === "total") {
      doc.setDrawColor(209, 213, 219);
      doc.setLineWidth(0.4);
      doc.line(labelX, y, rightX, y);
      y += 5.5;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(17, 24, 39);
    } else if (tone === "success") {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(22, 101, 52);
    } else {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(75, 85, 99);
    }

    doc.text(sanitizePdfText(label), labelX, y);
    if (tone === "muted") {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(17, 24, 39);
    }
    doc.text(amount, rightX, y, { align: "right" });
    y += tone === "total" ? 8 : 5.8;
  };

  y = summaryStartY + 3;
  drawSummaryRow(invoice.totals.subtotalLabel, invoice.totals.subtotalAmount);
  if (invoice.totals.hasDiscount) {
    drawSummaryRow(
      invoice.totals.discountLabel,
      invoice.totals.discountAmount,
      "success",
    );
    if (invoice.totals.netEquipmentAmount) {
      drawSummaryRow(
        "Importe neto equipos (tarifa Kit)",
        invoice.totals.netEquipmentAmount,
      );
    }
  }
  if (invoice.totals.hasMontaje) {
    drawSummaryRow(invoice.totals.montajeLabel, invoice.totals.montajeAmount);
  }
  if (invoice.totals.hasGarantia) {
    drawSummaryRow(invoice.totals.garantiaLabel, invoice.totals.garantiaAmount);
  }
  drawSummaryRow("Total del pedido (USD)", invoice.totals.totalAmount, "total");

  // 5. Footer
  const footerY = pageH - 12;
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.25);
  doc.line(marginX, footerY - 4, rightX, footerY - 4);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.8);
  doc.setTextColor(107, 114, 128);
  doc.text(
    sanitizePdfText(
      `ComerciArte SolarKit · ID interno: ${invoice.orderId}`,
    ),
    marginX,
    footerY,
  );
  doc.text("Precios expresados en USD", rightX, footerY, { align: "right" });

  doc.save(invoice.fileName);
}
