const { Router } = require("express");
const { listWarehouses, createWarehouse, updateWarehouse } = require("../controllers/warehouseController");
const { requireAuth } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/rbac");

const router = Router();

router.use(requireAuth);

router.get("/", listWarehouses);
router.post("/", requireRole("ADMIN"), createWarehouse);
router.put("/:id", requireRole("ADMIN"), updateWarehouse);

module.exports = router;
