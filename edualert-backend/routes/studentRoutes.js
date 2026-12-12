const express = require("express");
const {
    getStudents,
    getStudentById,
    createStudent,
    updateStudent
} = require("../controllers/studentController");

const router = express.Router();

router.get("/", getStudents);
router.get("/:id", getStudentById);
router.post("/", createStudent);
router.patch("/:id", updateStudent);

module.exports = router;
