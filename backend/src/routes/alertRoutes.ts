import express from "express";
import {
  getCategories,
  updateCategories,
} from "../controllers/alertController.js";
import requireContractor from "../middleware/requireContractor.js";

const router = express.Router();

router.get("/", getCategories);
router.put("/", requireContractor, updateCategories);

export default router;
