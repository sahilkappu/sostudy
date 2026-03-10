import stripe from "../config/stripe.js";
import Transaction from "../models/TransactionsModel.js";
import { logger } from "../utils/logger.js";
import { STRIPE_WEBHOOK_SECRET_PAYMENT } from "../constants/environment.js";
import Student from "../models/studentModel.js";

export const handlePaymentWebhook = async (req, res) => {
  let event;

  try {
    event = verifyWebhook(req);
    if (!event) return res.sendStatus(400);

    await processWebhookEvent(event);

    res.sendStatus(200);
  } catch (error) {
    logger.error("Webhook processing failed", {
      error: error.message,
      stack: error.stack,
      eventType: event?.type,
    });
    res.sendStatus(500);
  }
};

// Helper functions
async function processWebhookEvent(event) {
  switch (event.type) {
    case "payment_intent.succeeded":
      await handlePaymentSuccess(event.data.object);
      break;

    case "payment_intent.payment_failed":
      await handlePaymentFailure(event.data.object);
      break;

    case "charge.succeeded":
      await handleChargeSuccess(event.data.object);
      break;

    case "charge.refunded":
      await handleChargeRefund(event.data.object);
      break;

    default:
      logger.info(`Unhandled webhook event type: ${event.type}`);
  }
}

async function handlePaymentSuccess(paymentIntent) {
  const { metadata, amount, id } = paymentIntent;

  const update = {
    status: "succeeded",
    amountPaid: amount,
    paymentIntentId: id,
  };

  await Transaction.findByIdAndUpdate(metadata.transactionId, update, {
    new: true,
  });

  await Student.findOneAndUpdate(
    { userID: metadata.userId },
    { $inc: { "freeLessons.total": Number(metadata.quantity) || 0 } },
    { new: true }
  );

  logger.info("Payment succeeded", {
    transactionId: metadata.transactionId,
    paymentIntentId: id,
    amount,
  });
}

async function handlePaymentFailure(paymentIntent) {
  const { metadata, id, last_payment_error } = paymentIntent;

  const update = {
    status: "failed",
    failureReason: last_payment_error?.message || "Unknown error",
  };

  await Transaction.findByIdAndUpdate(metadata.transactionId, update, {
    new: true,
  });

  logger.warn("Payment failed", {
    transactionId: metadata.transactionId,
    paymentIntentId: id,
    reason: update.failureReason,
  });
}

async function handleChargeSuccess(charge) {
  const { metadata, receipt_url, id } = charge;

  await Transaction.findByIdAndUpdate(
    metadata.transactionId,
    { receiptUrl: receipt_url },
    { new: true }
  );

  logger.info("Charge receipt available", {
    transactionId: metadata.transactionId,
    chargeId: id,
    receiptUrl: receipt_url,
  });
}

async function handleChargeRefund(charge) {
  const { metadata, id, refunds } = charge;

  await Transaction.findByIdAndUpdate(
    metadata.transactionId,
    {
      status: "refunded",
      refundAmount: refunds.data[0].amount,
      refundedAt: new Date(refunds.data[0].created * 1000),
    },
    { new: true }
  );

  logger.info("Charge refunded", {
    transactionId: metadata.transactionId,
    chargeId: id,
    refundAmount: refunds.data[0].amount,
  });
}

function verifyWebhook(req) {
  const sig = req.headers["stripe-signature"];
  const endpointSecret = STRIPE_WEBHOOK_SECRET_PAYMENT;

  try {
    return stripe.webhooks.constructEvent(
      req.rawBody || req.body,
      sig,
      endpointSecret
    );
  } catch (err) {
    logger.error("Webhook verification failed", { error: err.message });
    return null;
  }
}
