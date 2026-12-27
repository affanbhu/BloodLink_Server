import type { Request, Response } from "express";
import { randomBytes } from "node:crypto";
import { getDB } from "../../config/db.js";
import {
  FUNDING_COLLECTION,
  type Funding,
} from "./funding.model.js";

const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";

const gatewayUrl = isLive
  ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
  : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

const validationUrl = isLive
  ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
  : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

function getCredentials() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword) {
    throw new Error("SSLCOMMERZ credentials are not configured.");
  }

  return { storeId, storePassword };
}

function getFrontendUrl() {
  return (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/$/, "");
}

function getBackendUrl() {
  return (process.env.BETTER_AUTH_URL || "http://localhost:5001").replace(/\/$/, "");
}

function getCallbackValue(req: Request, key: string): string {
  const bodyValue = req.body?.[key];
  const queryValue = req.query?.[key];

  if (typeof bodyValue === "string") return bodyValue;
  if (typeof queryValue === "string") return queryValue;

  return "";
}

export async function initiateFunding(req: Request, res: Response) {
  try {
    const user = res.locals.user as {
      id: string;
      name: string;
      email: string;
    };

    const amount = Number(req.body?.amount);
    const phone = String(req.body?.phone || "").trim();
    const address = String(req.body?.address || "").trim();
    const city = String(req.body?.city || "").trim();

    if (
      !Number.isFinite(amount) ||
      amount < 10 ||
      amount > 500000 ||
      Math.round(amount * 100) !== amount * 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Contribution must be between ৳10 and ৳500,000.",
      });
    }

    if (
      !phone ||
      phone.length < 6 ||
      phone.length > 20 ||
      !address ||
      address.length < 5 ||
      address.length > 150 ||
      !city ||
      city.length > 80
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number, address, and city.",
      });
    }

    if (!user?.id || !user.name || !user.email) {
      return res.status(401).json({
        success: false,
        message: "Please sign in again before making a contribution.",
      });
    }

    const { storeId, storePassword } = getCredentials();

    const tranId = `BL${Date.now()}${randomBytes(4).toString("hex")}`;

    const funding: Funding = {
      tranId,
      userId: user.id,
      name: user.name,
      email: user.email,
      amount,
      currency: "BDT",
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const collection = getDB().collection<Funding>(FUNDING_COLLECTION);
    await collection.insertOne(funding);

    const formData = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePassword,
      total_amount: amount.toFixed(2),
      currency: "BDT",
      tran_id: tranId,
      success_url: `${getBackendUrl()}/api/funding/success`,
      fail_url: `${getBackendUrl()}/api/funding/fail`,
      cancel_url: `${getBackendUrl()}/api/funding/cancel`,
      ipn_url: `${getBackendUrl()}/api/funding/ipn`,
      product_name: "BloodLink Contribution",
      product_category: "donation",
      product_profile: "non-physical-goods",
      shipping_method: "NO",
      cus_name: user.name,
      cus_email: user.email,
      cus_add1: address,
      cus_city: city,
      cus_country: "Bangladesh",
      cus_phone: phone,
    });

    const gatewayResponse = await fetch(gatewayUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData,
      signal: AbortSignal.timeout(30000),
    });

    if (!gatewayResponse.ok) {
      throw new Error("SSLCOMMERZ payment gateway is unavailable.");
    }

    const gatewayResult = (await gatewayResponse.json()) as {
      status?: string;
      GatewayPageURL?: string;
      failedreason?: string;
    };

    if (
      gatewayResult.status !== "SUCCESS" ||
      !gatewayResult.GatewayPageURL
    ) {
      await collection.updateOne(
        { tranId, status: "pending" },
        { $set: { status: "failed", updatedAt: new Date() } }
      );

      return res.status(502).json({
        success: false,
        message: gatewayResult.failedreason || "Unable to start the payment session.",
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        gatewayUrl: gatewayResult.GatewayPageURL,
        tranId,
      },
    });
  } catch (error) {
    console.error("Funding initiation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to initiate your contribution. Please try again.",
    });
  }
}

export async function getMyFunding(_req: Request, res: Response) {
  try {
    const user = res.locals.user as { id: string };

    if (!user?.id) {
      return res.status(401).json({
        success: false,
        message: "Please sign in to view your contributions.",
      });
    }

    const records = await getDB()
      .collection<Funding>(FUNDING_COLLECTION)
      .find(
        { userId: user.id },
        {
          projection: {
            _id: 0,
            name: 1,
            tranId: 1,
            amount: 1,
            currency: 1,
            status: 1,
            createdAt: 1,
            validatedAt: 1,
          },
        }
      )
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      data: records,
    });
  } catch (error) {
    console.error("Funding history retrieval failed:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your funding history.",
    });
  }
}

async function validateAndUpdateFunding(
  tranId: string,
  valId: string
): Promise<boolean> {
  const { storeId, storePassword } = getCredentials();

  const collection = getDB().collection<Funding>(FUNDING_COLLECTION);
  const funding = await collection.findOne({ tranId });

  if (!funding) return false;

  // Already verified: callbacks can safely be repeated.
  if (funding.status === "success") return true;

  const params = new URLSearchParams({
    val_id: valId,
    store_id: storeId,
    store_passwd: storePassword,
    v: "1",
    format: "json",
  });

  const response = await fetch(`${validationUrl}?${params.toString()}`, {
    method: "GET",
    signal: AbortSignal.timeout(30000),
  });

  if (!response.ok) {
    throw new Error("Could not contact the SSLCOMMERZ validation service.");
  }

  const result = (await response.json()) as {
    status?: string;
    tran_id?: string;
    val_id?: string;
    amount?: string;
    currency?: string;
    bank_tran_id?: string;
    card_type?: string;
    risk_level?: string;
  };

  const validatedAmount = Number(result.amount);

  const valid =
    (result.status === "VALID" || result.status === "VALIDATED") &&
    result.tran_id === funding.tranId &&
    result.val_id === valId &&
    Number.isFinite(validatedAmount) &&
    Math.abs(validatedAmount - funding.amount) < 0.01 &&
    result.currency === "BDT";

  if (!valid) return false;

  // High-risk transactions must be reviewed before counting them.
  if (result.risk_level === "1") return false;

  await collection.updateOne(
    { tranId, status: "pending" },
    {
      $set: {
        status: "success",
        valId,
        bankTranId: result.bank_tran_id,
        cardType: result.card_type,
        validatedAt: new Date(),
        updatedAt: new Date(),
      },
    }
  );

  const updated = await collection.findOne({ tranId });

  return updated?.status === "success";
}

async function handleSuccessCallback(req: Request, res: Response) {
  const tranId = getCallbackValue(req, "tran_id");
  const valId = getCallbackValue(req, "val_id");

  if (!tranId || !valId) {
    return res.redirect(`${getFrontendUrl()}/funding?status=invalid`);
  }

  try {
    const verified = await validateAndUpdateFunding(tranId, valId);

    return res.redirect(
      `${getFrontendUrl()}/funding?status=${verified ? "success" : "review"}`
    );
  } catch (error) {
    console.error("Funding success callback validation failed:", error);

    return res.redirect(`${getFrontendUrl()}/funding?status=review`);
  }
}

async function handleFailedCallback(req: Request, res: Response) {
  const tranId = getCallbackValue(req, "tran_id");

  if (tranId) {
    await getDB()
      .collection<Funding>(FUNDING_COLLECTION)
      .updateOne(
        { tranId, status: "pending" },
        { $set: { status: "failed", updatedAt: new Date() } }
      );
  }

  return res.redirect(`${getFrontendUrl()}/funding?status=failed`);
}

async function handleCanceledCallback(req: Request, res: Response) {
  const tranId = getCallbackValue(req, "tran_id");

  if (tranId) {
    await getDB()
      .collection<Funding>(FUNDING_COLLECTION)
      .updateOne(
        { tranId, status: "pending" },
        { $set: { status: "canceled", updatedAt: new Date() } }
      );
  }

  return res.redirect(`${getFrontendUrl()}/funding?status=canceled`);
}

export async function fundingSuccess(req: Request, res: Response) {
  return handleSuccessCallback(req, res);
}

export async function fundingFail(req: Request, res: Response) {
  return handleFailedCallback(req, res);
}

export async function fundingCancel(req: Request, res: Response) {
  return handleCanceledCallback(req, res);
}

export async function fundingIpn(req: Request, res: Response) {
  const tranId = getCallbackValue(req, "tran_id");
  const valId = getCallbackValue(req, "val_id");
  const status = getCallbackValue(req, "status");

  if (!tranId) {
    return res.status(400).send("Missing transaction ID");
  }

  try {
    if (status === "VALID" && valId) {
      await validateAndUpdateFunding(tranId, valId);
    } else if (status === "FAILED" || status === "CANCELLED") {
      await getDB()
        .collection<Funding>(FUNDING_COLLECTION)
        .updateOne(
          { tranId, status: "pending" },
          {
            $set: {
              status: status === "FAILED" ? "failed" : "canceled",
              updatedAt: new Date(),
            },
          }
        );
    }

    return res.status(200).send("OK");
  } catch (error) {
    console.error("Funding IPN processing failed:", error);
    return res.status(500).send("Unable to process notification");
  }
}
