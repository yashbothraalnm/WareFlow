const { Router } = require("express");
const { listColors, createColor } = require("../controllers/colorController");
const { requireAuth } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/rbac");

const router = Router();

router.use(requireAuth);

router.get("/", listColors);
router.post("/", requireRole("ADMIN"), createColor);

module.exports = router;
