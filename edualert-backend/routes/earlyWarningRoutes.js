const express = require("express");
const {
    getEarlyWarnings,
    getEarlyWarningById,
    updateEarlyWarning,
    createWarningIntervention,
    getWarningInterventions
} = require("../controllers/earlyWarningController");

const router = express.Router();

router.get("/", getEarlyWarnings);
router.get("/:id", getEarlyWarningById);
router.patch("/:id", updateEarlyWarning);
router.post("/:id/interventions", createWarningIntervention);
router.get("/:id/interventions", getWarningInterventions);

module.exports = router;
