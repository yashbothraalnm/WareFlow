const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const COLORS = [
  { name: "Red", hexCode: "#B33A3A" },
  { name: "Blue", hexCode: "#3A5FB3" },
  { name: "Green", hexCode: "#3F8C4C" },
  { name: "Yellow", hexCode: "#D4A72C" },
  { name: "Black", hexCode: "#2B2B2B" },
  { name: "White", hexCode: "#E8E2D4" },
  { name: "Pink", hexCode: "#C86B8C" },
  { name: "Orange", hexCode: "#C9701F" },
  { name: "Purple", hexCode: "#6B4A8C" },
  { name: "Grey", hexCode: "#7A7A72" },
];

async function main() {
  for (const c of COLORS) {
    await prisma.color.upsert({ where: { name: c.name }, update: {}, create: c });
  }
  console.log(`Seed complete — ${COLORS.length} colors ready.`);
  console.log("No user account was created. Go to /register and sign up as yourself.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
