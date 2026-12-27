import { Router } from "express";
import { requireAuth } from "../../middlewares/auth.middleware.js";
import {
  initiateFunding,
  getMyFunding,
  fundingSuccess,
  fundingFail,
  fundingCancel,
  fundingIpn,
} from "./funding.controller.js";

const router = Router();

// Private routes
router.post("/initiate", requireAuth, initiateFunding);
router.get("/", requireAuth, getMyFunding);

// Public SSLCOMMERZ callbacks
router.post("/success", fundingSuccess);
router.post("/fail", fundingFail);
router.post("/cancel", fundingCancel);
router.post("/ipn", fundingIpn);

export default router;
