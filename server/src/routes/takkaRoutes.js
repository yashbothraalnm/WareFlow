const { Router } = require("express");
const { stockIn, getStockLevels, getAvailablePieces, transferStock } = require("../controllers/takkaController");
const { requireAuth } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/rbac");

const router = Router();

router.use(requireAuth);

router.get("/levels", getStockLevels);
router.get("/available", getAvailablePieces);

router.post("/stock-in", requireRole("ADMIN", "MANAGER"), stockIn);
router.post("/transfer", requireRole("ADMIN", "MANAGER"), transferStock);

module.exports = router;
