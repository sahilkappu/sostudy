import stripe from "../config/stripe.js";
import { STRIPE_WEBHOOK_SECRET_SUBSCRIPTION } from "../constants/environment.js";
import Subscription from "../models/subscriptionModel.js";
import User from "../models/userModel.js";
import { logger } from "../utils/logger.js";

export const handleSubscriptionWebhook = async (req, res) => {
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

// -----------------------------------------
// 🔹 Main Webhook Event Processor
// -----------------------------------------
async function processWebhookEvent(event) {
  const subscriptionId = event.data.object.subscription || event.data.object.id;
  const invoice = event.data.object;

  switch (event.type) {
    case "customer.subscription.created":
      await handleSubscriptionCreated(event.data.object);
      break;

    case "invoice.payment_succeeded":
      await handlePaymentSuccess(invoice);
      break;

    case "invoice.payment_failed":
      await handlePaymentFailure(invoice);
      break;

    case "customer.subscription.updated":
      await handleSubscriptionUpdate(event.data.object);
      break;

    case "customer.subscription.deleted":
      await handleSubscriptionCancellation(event.data.object, "stripe");
      break;

    case "customer.subscription.trial_will_end":
      await handleTrialEnd(event.data.object);
      break;

    default:
      logger.info(`Unhandled event type: ${event.type}`, { subscriptionId });
  }
}

// -----------------------------------------
// 🔹 Handlers
// -----------------------------------------
async function handleSubscriptionCreated(subscription) {
  const existing = await Subscription.findOne({
    stripeSubscriptionId: subscription.id,
  });

  if (existing) {
    logger.info(
      `Subscription ${subscription.id} already exists, skipping create.`
    );
    return;
  }

  const newSubscription = new Subscription({
    userId: await findUserIdByCustomer(subscription.customer),
    stripeCustomerId: subscription.customer,
    stripeSubscriptionId: subscription.id,
    priceId: subscription.items.data[0]?.price?.id,
    status: subscription.status,
    currentPeriodStart: new Date(subscription.current_period_start * 1000),
    currentPeriodEnd: new Date(subscription.current_period_end * 1000),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    createdAtStripe: new Date(subscription.created * 1000),
  });

  await newSubscription.save();
  const isInitiallyActive =
    subscription.status === "active" || subscription.status === "trialing";
  await User.findOneAndUpdate(
    { stripeCustomerId: subscription.customer },
    {
      $set: {
        isPremiumAiActive: isInitiallyActive,
        isSubscriptionActive: isInitiallyActive,
        activeSubscriptionId: subscription.id,
      },
    }
  );

  logger.info(`Subscription ${subscription.id} created`, {
    userId: newSubscription.userId,
    status: subscription.status,
  });
}

async function handlePaymentSuccess(invoice) {
  const update = {
    status: "active",
    retryAttemptCount: 0,
    latestInvoiceId: invoice.id,
    latestPaymentStatus: "succeeded",
    currentPeriodStart: new Date(invoice.lines.data[0].period.start * 1000),
    currentPeriodEnd: new Date(invoice.lines.data[0].period.end * 1000),
  };

  await Subscription.findOneAndUpdate(
    { stripeSubscriptionId: invoice.subscription },
    update
  );

  await User.findOneAndUpdate(
    { stripeCustomerId: invoice.customer },
    {
      $set: {
        isPremiumAiActive: true,
        isSubscriptionActive: true,
        activeSubscriptionId:
          invoice?.parent?.subscription_details?.subscription,
      },
    }
  );

  logger.info(`Payment succeeded for subscription ${invoice.subscription}`, {
    invoiceId: invoice.id,
    amount: invoice.amount_paid,
  });
}

async function handlePaymentFailure(invoice) {
  const update = {
    status: "past_due",
    retryAttemptCount: invoice.attempt_count,
    latestInvoiceId: invoice.id,
    latestPaymentStatus: "failed",
  };

  if (!invoice.next_payment_attempt) {
    await handleSubscriptionCancellation(
      {
        id: invoice.subscription,
        customer: invoice.customer,
      },
      "stripe-auto",
      "Final payment attempt failed"
    );
    update.status = "canceled";
  }

  await Subscription.findOneAndUpdate(
    { stripeSubscriptionId: invoice.subscription },
    update
  );

  logger.warn(`Payment failed for subscription ${invoice.subscription}`, {
    invoiceId: invoice.id,
    attemptCount: invoice.attempt_count,
    isFinalAttempt: !invoice.next_payment_attempt,
  });
}

async function handleSubscriptionUpdate(subscription) {
  console.log(subscription);

  const update = {
    status: subscription.status,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  };

  await Subscription.findOneAndUpdate(
    { stripeSubscriptionId: subscription.id },
    update
  );

  if (subscription.cancel_at_period_end) {
    await User.findOneAndUpdate(
      { stripeCustomerId: subscription.customer },
      {
        $set: {
          isSubscriptionActive: true, // still active until period end
          cancelAtPeriodEnd: true,
          activeSubscriptionId: subscription.id,
        },
      }
    );

    logger.info(
      `Subscription ${subscription.id} scheduled for cancellation at period end`,
      {
        endsAt: new Date(subscription.current_period_end * 1000),
      }
    );
  } else {
    await User.findOneAndUpdate(
      { stripeCustomerId: subscription.customer },
      {
        $set: {
          isSubscriptionActive: subscription.status === "active",
          activeSubscriptionId: subscription.id,
          isPremiumAiActive: subscription.status === "active",
        },
      }
    );
  }

  logger.info(`Subscription ${subscription.id} updated`, {
    status: subscription.status,
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
  });
}

async function handleSubscriptionCancellation(
  subscription,
  source = "stripe",
  reason = null
) {
  await Subscription.findOneAndUpdate(
    { stripeSubscriptionId: subscription.id },
    {
      status: "canceled",
      canceledAt: new Date(),
      cancelSource: source,
      cancelReason: reason || "Subscription canceled via webhook",
    }
  );

  await cancelUserAccess(subscription.customer, subscription);

  logger.info(`Subscription ${subscription.id} canceled by ${source}`, {
    reason: reason || "N/A",
  });
}

async function handleTrialEnd(subscription) {
  logger.info(`Trial ending soon for subscription ${subscription.id}`);
}

// -----------------------------------------
// 🔹 Helper Functions
// -----------------------------------------
async function cancelUserAccess(stripeCustomerId, subscription) {
  await User.findOneAndUpdate(
    { stripeCustomerId },
    {
      $set: {
        isPremiumAiActive: subscription.status === "active",
        isSubscriptionActive: subscription.status === "active",
        activeSubscriptionId: null,
      },
    }
  );
}

async function findUserIdByCustomer(stripeCustomerId) {
  const user = await User.findOne({ stripeCustomerId });
  return user?._id || null;
}

// -----------------------------------------
// 🔹 Verify Webhook Signature
// -----------------------------------------
function verifyWebhook(req) {
  const sig = req.headers["stripe-signature"];
  const endpointSecret = STRIPE_WEBHOOK_SECRET_SUBSCRIPTION;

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
