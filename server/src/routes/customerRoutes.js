const { Router } = require("express");
const { listCustomers, createCustomer } = require("../controllers/customerController");
const { requireAuth } = require("../middlewares/auth");

const router = Router();

router.use(requireAuth);

router.get("/", listCustomers);
router.post("/", createCustomer);

module.exports = router;
