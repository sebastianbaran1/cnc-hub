import express from "express";
import {
  getListings,
  postListing,
  getUploadPresignedUrl,
  getDownloadPresignedUrlFile,
} from "../controllers/listingController.js";
import requireClient from "../middleware/requireClient.js";

const router = express.Router();

router.get("/", getListings);
router.post("/", requireClient, postListing);
router.post("/presign", requireClient, getUploadPresignedUrl);
router.get("/presign/:id", getDownloadPresignedUrlFile);

export default router;
