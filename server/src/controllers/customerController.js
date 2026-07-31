const { z } = require("zod");
const { prisma } = require("../config/db");

const customerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional(),
});

async function listCustomers(req, res) {
  const { search } = req.query;
  const where = search
    ? { name: { contains: search, mode: "insensitive" } }
    : {};

  const customers = await prisma.customer.findMany({
    where,
    orderBy: { name: "asc" },
    take: 50,
  });
  res.json({ items: customers });
}

async function createCustomer(req, res) {
  const data = customerSchema.parse(req.body);
  const customer = await prisma.customer.create({ data });
  res.status(201).json({ customer });
}

module.exports = { listCustomers, createCustomer };
