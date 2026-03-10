import stripe from "../config/stripe.js";
import { STRIPE_WEBHOOK_SECRET } from "../constants/environment.js";
import User from "../models/userModel.js";
import WebhookEvent from "../models/webhookEventModel.js";
import { logger } from "../utils/logger.js";

export const handlePaymentMethodWebhook = async (req, res) => {
  let event;

  try {
    event = verifyWebhook(req);
    if (!event) return res.sendStatus(400);

    // Prevent duplicate processing
    const isDuplicate = await WebhookEvent.exists({ eventId: event.id });
    if (isDuplicate) {
      logger.warn(`Duplicate webhook event ignored: ${event.id}`);
      return res.sendStatus(200);
    }

    // Record event before processing
    await WebhookEvent.create({
      eventId: event.id,
      eventType: event.type,
      processed: false,
    });

    await processWebhookEvent(event);

    // Mark event as processed
    await WebhookEvent.updateOne({ eventId: event.id }, { processed: true });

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

// ----------------------
// Process Webhook Events
// ----------------------
async function processWebhookEvent(event) {
  const eventObject = event?.data?.object;
  const payment_Method_details = eventObject?.payment_method_details;

  switch (event.type) {
    case "mandate.updated":
      await handleMandateUpdate(payment_Method_details, eventObject);
      break;

    case "payment_method.attached":
      await handlePaymentMethodAttached(eventObject);
      break;

    case "payment_method.updated":
      await handlePaymentMethodUpdated(eventObject);
      break;

    case "payment_method.detached":
      await handlePaymentMethodDetached(eventObject);
      break;

    case "customer.updated":
      await handleCustomerUpdated(eventObject);
      break;

    default:
      logger.info(`Unhandled event type: ${event.type}`, { event });
  }
}

// ----------------------
// Mandate Update Handler
// ----------------------
const handleMandateUpdate = async (payment_Method_details, eventObject) => {
  if (payment_Method_details?.type !== "paypal") {
    logger.info("Ignoring non-PayPal mandate update", {
      payment_Method_details,
    });
    return;
  }

  const payerId = payment_Method_details.paypal.payer_id;
  const agreementId = payment_Method_details.paypal.billing_agreement_id;

  if (!payerId || !agreementId) {
    logger.warn("Missing PayPal mandate information", { payerId, agreementId });
    return;
  }

  const user = await User.findOne({ "paypal.payerId": payerId });
  if (!user) {
    logger.warn("Payer Id not found for PayPal mandate update", { payerId });
    return;
  }

  if (!user.paypal.billingAgreementId) {
    user.paypal.billingAgreementId = agreementId;
    await user.save();
  }

  logger.info(`Handled PayPal mandate update`, { userId: user._id });
};

// ----------------------
// Payment Method Attached
// ----------------------
const handlePaymentMethodAttached = async (eventObject) => {
  const customerId = eventObject?.customer;
  if (!customerId) return;

  const user = await User.findOne({ stripeCustomerId: customerId });
  if (!user) return;

  // Handle PayPal updates safely
  if (eventObject?.type === "paypal") {
    user.paypal = {
      payerId: eventObject?.paypal?.payer_id || null,
      email: eventObject?.paypal?.payer_email || null,
    };
  }

  // Always update to the latest attached payment method
  user.paymentMethodId = eventObject.id;
  user.paymentMethodType = eventObject.type;
  user.isPaymentMethodSet = true;
  user.paymentMethodUpdatedAt = new Date();

  await user.save();

  logger.info("Payment method attached or updated", {
    userId: user._id,
    methodType: eventObject.type,
    paymentMethodId: eventObject.id,
  });
};

// ----------------------
// Payment Method Updated
// ----------------------
const handlePaymentMethodUpdated = async (eventObject) => {
  const customerId = eventObject?.customer;
  if (!customerId) return;

  const user = await User.findOne({ stripeCustomerId: customerId });
  if (!user) return;

  user.paymentMethodType = eventObject?.type || user.paymentMethodType;
  user.paymentMethodId = eventObject.id;
  await user.save();

  logger.info(`Payment method updated`, { userId: user._id });
};

// ----------------------
// Payment Method Detached
// ----------------------
const handlePaymentMethodDetached = async (eventObject) => {
  const user = await User.findOne({ paymentMethodId: eventObject?.id });
  if (!user) return;

  if (object === "payment_method" && type !== "paypal") {
    if (user.paymentMethodId === eventObject.id) {
      user.paymentMethodId = null;
      user.paymentMethodType = null;
      user.isPaymentMethodSet = false;
      await user.save();

      logger.info(`Stripe payment method detached and cleared`, {
        userId: user._id,
        methodType: type,
      });
    } else {
      logger.info(`Detached Stripe method did not match active record`, {
        userId: user._id,
        detachedId: eventObject.id,
      });
    }
    return;
  }

  // === PayPal (Custom) ===
  if (object === "payment_method" && type === "paypal") {
    if (user.paypal?.payerId === eventObject?.paypal?.payer_id) {
      user.paypal = {
        payerId: null,
        email: null,
        billingAgreementId: null,
      };
      user.isPaymentMethodSet = false;
      await user.save();

      logger.info(`PayPal payment method detached and cleared`, {
        userId: user._id,
      });
    } else {
      logger.info(`Detached PayPal method did not match active record`, {
        userId: user._id,
        detachedPayerId: eventObject?.paypal?.payer_id,
      });
    }
  }
};

// ----------------------
// Customer Updated (default payment method changed)
// ----------------------
const handleCustomerUpdated = async (eventObject) => {
  const customerId = eventObject?.id;
  if (!customerId) return;

  const defaultPaymentMethod =
    eventObject?.invoice_settings?.default_payment_method;
  if (!defaultPaymentMethod) return;

  const user = await User.findOne({ stripeCustomerId: customerId });
  if (!user) return;

  if (user.paymentMethodId !== defaultPaymentMethod) {
    user.paymentMethodId = defaultPaymentMethod;
    user.isPaymentMethodSet = true;
    await user.save();

    logger.info(`Customer default payment method changed`, {
      userId: user._id,
      newPaymentMethod: defaultPaymentMethod,
    });
  }
};

// ----------------------
// Verify webhook signature
// ----------------------
function verifyWebhook(req) {
  const sig = req.headers["stripe-signature"];
  const endpointSecret = STRIPE_WEBHOOK_SECRET;

  try {
    return stripe.webhooks.constructEvent(
      req.rawBody || req.body,
      sig,
      endpointSecret
    );
  } catch (err) {
    logger.error("Webhook signature verification failed", {
      error: err.message,
    });
    return null;
  }
}
