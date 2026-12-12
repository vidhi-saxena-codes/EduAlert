const express = require("express");
const {
    getRequests,
    getRequestById,
    createRequest,
    updateRequest
} = require("../controllers/requestController");

const router = express.Router();

router.get("/", getRequests);
router.get("/:id", getRequestById);
router.post("/", createRequest);
router.patch("/:id", updateRequest);

module.exports = router;
