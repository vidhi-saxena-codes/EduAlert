const express = require("express");
const { getDashboard, getDepartments } = require("../controllers/adminController");

const router = express.Router();

router.get("/dashboard", getDashboard);
router.get("/departments", getDepartments);

module.exports = router;
