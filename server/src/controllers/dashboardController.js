const { prisma } = require("../config/db");

async function getDashboardStats(_req, res) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [todaysOrders, pendingOrders, fulfilledTodayAgg, allTakka] = await Promise.all([
    prisma.order.count({ where: { createdAt: { gte: startOfToday } } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.aggregate({
      where: { status: "FULFILLED", fulfilledAt: { gte: startOfToday } },
      _sum: { totalAmount: true },
    }),
    prisma.takka.findMany({ where: { remainingMeters: { gt: 0 } } }),
  ]);

  const inventoryValue = allTakka.reduce(
    (sum, t) => sum + Number(t.remainingMeters) * Number(t.pricePerMeter),
    0
  );
  const totalMetersInStock = allTakka.reduce((sum, t) => sum + Number(t.remainingMeters), 0);
  const totalPiecesInStock = allTakka.length;

  res.json({
    todaysOrders,
    pendingOrders,
    revenueToday: Number((fulfilledTodayAgg._sum && fulfilledTodayAgg._sum.totalAmount) || 0),
    inventoryValue,
    totalMetersInStock,
    totalPiecesInStock,
  });
}

async function getColorBreakdown(req, res) {
  const { warehouseId } = req.query;

  const where = { remainingMeters: { gt: 0 } };
  if (warehouseId) where.warehouseId = warehouseId;

  const rows = await prisma.takka.findMany({ where, include: { color: true } });

  const totals = new Map();
  for (const r of rows) {
    if (!totals.has(r.colorId)) {
      totals.set(r.colorId, { colorId: r.colorId, name: r.color.name, hexCode: r.color.hexCode, meters: 0, pieces: 0 });
    }
    const entry = totals.get(r.colorId);
    entry.meters += Number(r.remainingMeters);
    entry.pieces += 1;
  }

  res.json({ items: Array.from(totals.values()).sort((a, b) => b.meters - a.meters) });
}

module.exports = { getDashboardStats, getColorBreakdown };
