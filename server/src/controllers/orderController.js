const { z } = require("zod");
const { prisma } = require("../config/db");
const { ApiError } = require("../middlewares/errorHandler");

const orderItemSchema = z.object({
  colorId: z.string().uuid(),
  pieces: z.number().int().positive(),
  pricePerMeter: z.number().nonnegative(), // the selling price for THIS order — not the cost price
});

const createOrderSchema = z
  .object({
    customerId: z.string().uuid().optional(),
    newCustomerName: z.string().min(1).optional(),
    newCustomerPhone: z.string().optional(),
    warehouseId: z.string().uuid(),
    priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
    items: z.array(orderItemSchema).min(1).max(10),
  })
  .refine((data) => data.customerId || data.newCustomerName, {
    message: "Either customerId or newCustomerName is required",
  });

const allocationSchema = z.object({
  orderItemId: z.string().uuid(),
  takkaIds: z.array(z.string().uuid()),
});

const fulfillSchema = z.object({
  allocations: z.array(allocationSchema).min(1),
});

const PRIORITY_WEIGHT = { URGENT: 0, HIGH: 1, NORMAL: 2, LOW: 3 };

function generateOrderNumber() {
  const now = new Date();
  const stamp = now.toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  const rand = Math.floor(Math.random() * 900 + 100);
  return `ORD-${stamp}-${rand}`;
}

/**
 * CREATE: records what's wanted — pieces per color, and the selling price the
 * shopkeeper is quoting for this particular order. Nothing is deducted from
 * stock yet; that only happens once specific pieces are picked at fulfillment.
 */
async function createOrder(req, res) {
  const data = createOrderSchema.parse(req.body);

  const colorIds = data.items.map((i) => i.colorId);
  if (new Set(colorIds).size !== colorIds.length) {
    throw new ApiError(400, "Each color can only appear once per order");
  }

  const order = await prisma.$transaction(async (tx) => {
    let customerId = data.customerId;
    if (!customerId) {
      const customer = await tx.customer.create({
        data: { name: data.newCustomerName, phone: data.newCustomerPhone || null },
      });
      customerId = customer.id;
    }

    return tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        customerId,
        warehouseId: data.warehouseId,
        priority: data.priority || "NORMAL",
        createdById: req.user.userId,
        items: {
          create: data.items.map((item) => ({
            colorId: item.colorId,
            piecesRequested: item.pieces,
            sellingPricePerMeter: item.pricePerMeter,
          })),
        },
      },
      include: { items: { include: { color: true } }, warehouse: true, customer: true },
    });
  });

  res.status(201).json({ order });
}

/**
 * Pending orders sorted like a priority queue: URGENT first, then HIGH,
 * NORMAL, LOW; ties broken oldest-first.
 */
async function getDispatchQueue(_req, res) {
  const pending = await prisma.order.findMany({
    where: { status: "PENDING" },
    include: { items: { include: { color: true } }, warehouse: true, customer: true },
  });

  pending.sort((a, b) => {
    const p = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
    if (p !== 0) return p;
    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  res.json({ items: pending });
}

async function listOrders(req, res) {
  const { status, page = "1", limit = "20" } = req.query;
  const where = {};
  if (status) where.status = status;

  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit)));

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { items: { include: { color: true } }, warehouse: true, customer: true },
      orderBy: { createdAt: "desc" },
      skip: (pageNum - 1) * limitNum,
      take: limitNum,
    }),
    prisma.order.count({ where }),
  ]);

  res.json({ items, total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) });
}

async function getOrderDetail(req, res) {
  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: {
      items: { include: { color: true, allocations: { include: { takka: true } } } },
      warehouse: true,
      customer: true,
    },
  });
  if (!order) throw new ApiError(404, "Order not found");
  res.json({ order });
}

/**
 * FULFILL: this is the real-world flow you described.
 *
 * The shopkeeper has already looked at the available pieces for each color
 * (via GET /takka/available) and picked specific ones. This endpoint:
 *
 * Step 1 — validates EVERY color line first: are the chosen pieces real, still
 * available, the right color, in the right shop, and are there enough of them
 * to cover what was requested? If any line fails, the WHOLE fulfillment is
 * rejected and nothing is touched — no partial fulfillment.
 *
 * Step 2 — only if every line passes, it actually removes those exact pieces
 * from stock, bills them at the price quoted for this order, and assigns the
 * next sequential Bill No. (starting at 1 — only fulfilled orders get one).
 */
async function fulfillOrder(req, res) {
  const body = fulfillSchema.parse(req.body);

  const order = await prisma.order.findUnique({
    where: { id: req.params.id },
    include: { items: { include: { color: true } } },
  });
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status !== "PENDING") {
    throw new ApiError(400, `Cannot fulfill an order that is already ${order.status}`);
  }

  const allocationByItemId = new Map(body.allocations.map((a) => [a.orderItemId, a.takkaIds]));
  const orderItemIds = new Set(order.items.map((i) => i.id));
  for (const itemId of allocationByItemId.keys()) {
    if (!orderItemIds.has(itemId)) {
      throw new ApiError(400, "Allocation references an order line that doesn't belong to this order");
    }
  }

  await prisma.$transaction(async (tx) => {
    // ---- Step 1: validate every line before touching anything ----
    const problems = [];
    const validatedPieces = new Map(); // orderItemId -> takka rows

    for (const item of order.items) {
      const takkaIds = allocationByItemId.get(item.id) || [];

      if (takkaIds.length < item.piecesRequested) {
        problems.push(
          `${item.color.name}: requested ${item.piecesRequested} piece(s), only ${takkaIds.length} selected`
        );
        continue;
      }

      const pieces = await tx.takka.findMany({ where: { id: { in: takkaIds } } });

      if (pieces.length !== takkaIds.length) {
        problems.push(`${item.color.name}: one or more selected pieces could not be found`);
        continue;
      }
      const wrongColor = pieces.find((p) => p.colorId !== item.colorId);
      if (wrongColor) {
        problems.push(`${item.color.name}: a selected piece is a different color`);
        continue;
      }
      const wrongWarehouse = pieces.find((p) => p.warehouseId !== order.warehouseId);
      if (wrongWarehouse) {
        problems.push(`${item.color.name}: a selected piece isn't in this order's shop`);
        continue;
      }
      const alreadyGone = pieces.find((p) => Number(p.remainingMeters) <= 0);
      if (alreadyGone) {
        problems.push(`${item.color.name}: a selected piece is no longer available`);
        continue;
      }

      validatedPieces.set(item.id, pieces);
    }

    if (problems.length > 0) {
      throw new ApiError(400, `Order cannot be fulfilled — ${problems.join("; ")}`);
    }

    // ---- Step 2: every line confirmed — now actually remove the pieces ----
    let realTotal = 0;
    for (const item of order.items) {
      const pieces = validatedPieces.get(item.id);
      let lineTotal = 0;

      for (const piece of pieces) {
        const metersAllocated = Number(piece.meters);
        const lineAmount = metersAllocated * Number(item.sellingPricePerMeter);
        lineTotal += lineAmount;

        await tx.takka.update({ where: { id: piece.id }, data: { remainingMeters: 0 } });

        await tx.orderItemAllocation.create({
          data: {
            orderItemId: item.id,
            takkaId: piece.id,
            metersAllocated,
            lineAmount,
          },
        });

        await tx.stockMovement.create({
          data: {
            takkaId: piece.id,
            colorId: item.colorId,
            warehouseId: order.warehouseId,
            type: "STOCK_OUT",
            meters: metersAllocated,
            pricePerMeter: item.sellingPricePerMeter,
            reference: order.orderNumber,
          },
        });
      }

      await tx.orderItem.update({ where: { id: item.id }, data: { lineTotal } });
      realTotal += lineTotal;
    }

    // Bill numbers start at 1 and are only ever handed out to orders that
    // actually get fulfilled — pending/cancelled orders never consume one.
    const last = await tx.order.aggregate({
      _max: { invoiceNumber: true },
      where: { invoiceNumber: { not: null } },
    });
    const nextInvoiceNumber = (last._max.invoiceNumber || 0) + 1;

    await tx.order.update({
      where: { id: order.id },
      data: {
        status: "FULFILLED",
        fulfilledAt: new Date(),
        totalAmount: realTotal,
        invoiceNumber: nextInvoiceNumber,
      },
    });
  });

  const updated = await prisma.order.findUnique({
    where: { id: order.id },
    include: {
      items: { include: { color: true, allocations: { include: { takka: true } } } },
      warehouse: true,
      customer: true,
    },
  });

  res.json({ message: "Order fulfilled", order: updated });
}

async function cancelOrder(req, res) {
  const order = await prisma.order.findUnique({ where: { id: req.params.id } });
  if (!order) throw new ApiError(404, "Order not found");
  if (order.status !== "PENDING") throw new ApiError(400, "Only pending orders can be cancelled");

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: { status: "CANCELLED" },
  });
  res.json({ order: updated });
}

module.exports = { createOrder, getDispatchQueue, listOrders, getOrderDetail, fulfillOrder, cancelOrder };
