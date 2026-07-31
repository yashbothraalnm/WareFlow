const { z } = require("zod");
const { prisma } = require("../config/db");

const warehouseSchema = z.object({
  name: z.string().min(1),
  location: z.string().optional(),
});

async function listWarehouses(_req, res) {
  const warehouses = await prisma.warehouse.findMany({ orderBy: { name: "asc" } });
  res.json({ items: warehouses });
}

async function createWarehouse(req, res) {
  const data = warehouseSchema.parse(req.body);
  const warehouse = await prisma.warehouse.create({ data });
  res.status(201).json({ warehouse });
}

async function updateWarehouse(req, res) {
  const data = warehouseSchema.partial().parse(req.body);
  const warehouse = await prisma.warehouse.update({ where: { id: req.params.id }, data });
  res.json({ warehouse });
}

module.exports = { listWarehouses, createWarehouse, updateWarehouse };
