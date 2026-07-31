const { Router } = require("express");
const { register, login, refresh, logout, me } = require("../controllers/authController");
const { requireAuth } = require("../middlewares/auth");

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

module.exports = router;
