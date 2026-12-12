const express = require("express");
const {
    getReferrals,
    getReferralById,
    createReferral,
    updateReferral
} = require("../controllers/referralController");

const router = express.Router();

router.get("/", getReferrals);
router.get("/:id", getReferralById);
router.post("/", createReferral);
router.patch("/:id", updateReferral);

module.exports = router;
