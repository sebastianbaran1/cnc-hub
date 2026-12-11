import express from "express";
import {
  getListings,
  postListing,
  getUploadPresignedUrl,
  getDownloadPresignedUrlFile,
} from "../controllers/listingController.js";

const router = express.Router();

router.get("/", getListings);
router.post("/", postListing);
router.post("/presign", getUploadPresignedUrl);
router.get("/presign/:id", getDownloadPresignedUrlFile);

export default router;
