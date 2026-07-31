const { z } = require("zod");
const { prisma } = require("../config/db");
const { ApiError } = require("../middlewares/errorHandler");

const stockInSchema = z.object({
  colorId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  source: z.string().min(1), // the supplier/party this stock came from
  receivedDate: z.string().min(1),
  pricePerMeter: z.number().nonnegative(), // cost price paid to the supplier
  // Each entry is the length (in meters) of one physical roll ("takka").
  takkaMeters: z.array(z.number().positive()).min(1).max(200),
});

const transferSchema = z.object({
  takkaIds: z.array(z.string().uuid()).min(1),
  toWarehouseId: z.string().uuid(),
});

/**
 * STOCK IN: records each physical roll as its own Takka row.
 */
async function stockIn(req, res) {
  const data = stockInSchema.parse(req.body);
  const receivedDate = new Date(data.receivedDate);

  const created = await prisma.$transaction(async (tx) => {
    const rows = [];
    for (const meters of data.takkaMeters) {
      const takka = await tx.takka.create({
        data: {
          colorId: data.colorId,
          warehouseId: data.warehouseId,
          source: data.source,
          receivedDate,
          pricePerMeter: data.pricePerMeter,
          meters,
          remainingMeters: meters,
        },
      });

      await tx.stockMovement.create({
        data: {
          takkaId: takka.id,
          colorId: data.colorId,
          warehouseId: data.warehouseId,
          type: "STOCK_IN",
          meters,
          pricePerMeter: data.pricePerMeter,
          reference: data.source,
        },
      });

      rows.push(takka);
    }
    return rows;
  });

  res.status(201).json({ takka: created, count: created.length });
}

/**
 * Aggregated view: for each shop + color, how many pieces and how many total
 * meters are currently on hand.
 */
async function getStockLevels(req, res) {
  const { warehouseId, colorId } = req.query;

  const where = { remainingMeters: { gt: 0 } };
  if (warehouseId) where.warehouseId = warehouseId;
  if (colorId) where.colorId = colorId;

  const rows = await prisma.takka.findMany({
    where,
    include: { color: true, warehouse: true },
  });

  const map = new Map();
  for (const r of rows) {
    const key = `${r.warehouseId}:${r.colorId}`;
    if (!map.has(key)) {
      map.set(key, {
        warehouseId: r.warehouseId,
        warehouseName: r.warehouse.name,
        colorId: r.colorId,
        colorName: r.color.name,
        hexCode: r.color.hexCode,
        pieceCount: 0,
        totalMeters: 0,
      });
    }
    const entry = map.get(key);
    entry.pieceCount += 1;
    entry.totalMeters += Number(r.remainingMeters);
  }

  res.json({ items: Array.from(map.values()) });
}

/**
 * Every individual available piece for one shop+color, oldest first — this is
 * what powers the "you pick which pieces to give this customer" UI, both for
 * order fulfillment and for transfers.
 */
async function getAvailablePieces(req, res) {
  const { warehouseId, colorId } = req.query;
  if (!warehouseId || !colorId) {
    throw new ApiError(400, "warehouseId and colorId are both required");
  }

  const rows = await prisma.takka.findMany({
    where: { warehouseId, colorId, remainingMeters: { gt: 0 } },
    orderBy: { receivedDate: "asc" },
  });

  res.json({ items: rows });
}

/**
 * TRANSFER: moves specific physical pieces from wherever they currently are to
 * another shop. A roll is a roll — moving it just changes which shop it's in,
 * nothing is split or re-created.
 */
async function transferStock(req, res) {
  const data = transferSchema.parse(req.body);

  const result = await prisma.$transaction(async (tx) => {
    const pieces = await tx.takka.findMany({
      where: { id: { in: data.takkaIds } },
    });

    if (pieces.length !== data.takkaIds.length) {
      throw new ApiError(400, "One or more selected pieces could not be found");
    }
    const unavailable = pieces.filter((p) => Number(p.remainingMeters) <= 0);
    if (unavailable.length > 0) {
      throw new ApiError(400, "One or more selected pieces are no longer available");
    }
    const fromWarehouseId = pieces[0].warehouseId;
    if (pieces.some((p) => p.warehouseId !== fromWarehouseId)) {
      throw new ApiError(400, "All selected pieces must currently be in the same shop");
    }
    if (fromWarehouseId === data.toWarehouseId) {
      throw new ApiError(400, "Source and destination shop must differ");
    }

    const fromWarehouse = await tx.warehouse.findUnique({ where: { id: fromWarehouseId } });
    const toWarehouse = await tx.warehouse.findUnique({ where: { id: data.toWarehouseId } });

    for (const piece of pieces) {
      await tx.takka.update({
        where: { id: piece.id },
        data: { warehouseId: data.toWarehouseId },
      });

      await tx.stockMovement.create({
        data: {
          takkaId: piece.id,
          colorId: piece.colorId,
          warehouseId: data.toWarehouseId,
          type: "TRANSFER",
          meters: piece.remainingMeters,
          pricePerMeter: piece.pricePerMeter,
          reference: `Transferred from ${fromWarehouse.name} to ${toWarehouse.name}`,
        },
      });
    }

    return { count: pieces.length };
  });

  res.status(200).json(result);
}

module.exports = { stockIn, getStockLevels, getAvailablePieces, transferStock };
