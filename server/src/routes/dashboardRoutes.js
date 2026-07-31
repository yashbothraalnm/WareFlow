const { Router } = require("express");
const { getDashboardStats, getColorBreakdown } = require("../controllers/dashboardController");
const { requireAuth } = require("../middlewares/auth");

const router = Router();

router.use(requireAuth);
router.get("/stats", getDashboardStats);
router.get("/color-breakdown", getColorBreakdown);

module.exports = router;
