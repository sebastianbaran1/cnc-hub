import express from "express";
import {
  getListings,
  postListing,
  getUploadPresignedUrl,
} from "../controllers/listingController.js";

const router = express.Router();

router.get("/", getListings);
router.post("/", postListing);
router.post("/presign", getUploadPresignedUrl);

export default router;
