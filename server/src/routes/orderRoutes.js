const { Router } = require("express");
const {
  createOrder,
  listOrders,
  getDispatchQueue,
  getOrderDetail,
  fulfillOrder,
  cancelOrder,
} = require("../controllers/orderController");
const { requireAuth } = require("../middlewares/auth");
const { requireRole } = require("../middlewares/rbac");

const router = Router();

router.use(requireAuth);

router.get("/", listOrders);
router.get("/dispatch-queue", getDispatchQueue);
router.get("/:id", getOrderDetail);
router.post("/", createOrder);
router.post("/:id/fulfill", requireRole("ADMIN", "MANAGER"), fulfillOrder);
router.post("/:id/cancel", requireRole("ADMIN", "MANAGER"), cancelOrder);

module.exports = router;
