const { z } = require("zod");
const { prisma } = require("../config/db");
const { ApiError } = require("../middlewares/errorHandler");

const MAX_COLORS = 10;

const colorSchema = z.object({
  name: z.string().min(1),
  hexCode: z.string().optional(),
});

async function listColors(_req, res) {
  const colors = await prisma.color.findMany({ orderBy: { name: "asc" } });
  res.json({ items: colors });
}

async function createColor(req, res) {
  const data = colorSchema.parse(req.body);

  const count = await prisma.color.count();
  if (count >= MAX_COLORS) {
    throw new ApiError(400, `Cannot add more colors — the palette is capped at ${MAX_COLORS} colors.`);
  }

  const color = await prisma.color.create({ data });
  res.status(201).json({ color });
}

module.exports = { listColors, createColor, MAX_COLORS };
