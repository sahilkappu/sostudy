import {
  STRIPE_SUBSCRIPTION_PRICE_ID,
  STRIPE_WEBHOOK_SECRET,
} from "../constants/environment.js";
import Transaction from "../models/TransactionsModel.js";
import ApiResponse from "../utils/ApiResponse.js";
import User from "../models/userModel.js";
import Subscription from "../models/subscriptionModel.js";
import stripe from "../config/stripe.js";
import { logger } from "../utils/logger.js";
import { validateSchema } from "../helpers/validators.js";
import {
  paymentIntentSchema,
  subscriptionSchema,
} from "../utils/validationSchemas.js";

const MIN_PAYMENT_AMOUNT = 50; // €0.50
const MAX_PAYMENT_AMOUNT = 1000000;

export const createPaymentIntent = async (req, res) => {
  const response = new ApiResponse(res);

  try {
    const userId = req.user.id;
    const { amount, quantity, currency, type, billing_details } = req.body;

    const validate = validateSchema(paymentIntentSchema, {
      amount,
      currency,
      quantity,
      type,
      billing_details,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    // Create transaction record
    const transaction = await Transaction.create({
      userId,
      amount,
      status: "pending",
    });

    // Generate idempotency key
    const idempotencyKey = `${userId}-${Date.now()}-${transaction._id.toString()}`;

    const intentData = {
      amount,
      currency,
      metadata: {
        transactionId: transaction._id.toString(),
        userId: userId.toString(),
        quantity: quantity || 1,
      },
      receipt_email: req.user.email,
      expand: ["charges.data.balance_transaction"],
      payment_method_types: ["card", "klarna", "paypal"],
      payment_method_options: {
        klarna: {
          preferred_locale: "en-DE",
        },
      },
    };
    if (type === "klarna") {
      intentData.shipping = {
        address: {
          city: billing_details?.city || "San Francisco",
          country: billing_details?.country || "US",
          line1: billing_details?.address || "1234 Main St",
          postal_code: billing_details?.postal_code || "94111",
        },
        name: billing_details?.name || "Jenny Rosen",
      };
      intentData.payment_method_data = {
        billing_details: {
          address: {
            city: billing_details?.city || "San Francisco",
            country: billing_details?.country || "US",
            line1: billing_details?.address || "1234 Main St",
            postal_code: billing_details?.postal_code || "94111",
          },
          email: req.user.email,
          name: billing_details?.name || "Jenny Rosen",
        },
        type: "klarna",
      };
      intentData.amount_details = {
        line_items: [
          {
            product_name: "Extra Lessons",
            unit_cost: (amount / (quantity || 1)).toFixed(0),
            quantity: 1,
          },
        ],
      };
    }
    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create(intentData, {
      idempotencyKey,
    });

    // Update transaction with payment intent ID
    transaction.paymentIntentId = paymentIntent.id;
    await transaction.save();

    logger.info("Payment intent created", {
      transactionId: transaction._id,
      paymentIntentId: paymentIntent.id,
      amount,
      userId,
    });

    response.success(
      {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
      },
      "Payment intent created successfully",
      201
    );
  } catch (err) {
    logger.error("Payment intent creation failed", {
      error: err.message,
      stack: err.stack,
      userId: req.user?.id,
      amount: req.body?.amount,
    });

    // Handle specific Stripe errors
    if (err.type === "StripeInvalidRequestError") {
      return response.badRequest(err.message);
    }

    response.error(
      err.message || "Payment failed to initialize",
      err.statusCode || 500
    );
  }
};

export const createSetupIntent = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const id = req.user.id;
    const { type } = req.body;

    if (type !== "paypal" && type !== "sepa_debit") {
      return response.badRequest("Unsupported payment method type");
    }
    let customerId;

    const request = await User.findById(id);
    if (!request?.stripeCustomerId) {
      const customer = await stripe.customers.create({
        metadata: { userId: req.user.id },
      });
      request.stripeCustomerId = customer.id;
      await request.save();
      customerId = customer.id;
    } else {
      customerId = request?.stripeCustomerId;
    }

    const setupIntentData = {
      customer: customerId,
      payment_method_types: [type],
    };
    if (type === "paypal") {
      setupIntentData.payment_method_data = {
        type: "paypal",
      };
    }
    // Create a SetupIntent
    const setupIntent = await stripe.setupIntents.create(setupIntentData);

    response.success(
      {
        clientSecret: setupIntent.client_secret,
      },
      "Setup Intent created successfully",
      201
    );
  } catch (err) {
    logger.error("Setup Intent creation failed", {
      error: err.message,
      stack: err.stack,
      userId: req.user?.id,
    });

    response.error(
      err.message || "Setup Intent creation failed",
      err.statusCode || 500
    );
  }
};

export const createSubscription = async (req, res) => {
  const response = new ApiResponse(res);

  try {
    const { paymentMethodId, priceId, paymentMethodType } = req.body;
    const userId = req.user.id;

    const validate = validateSchema(subscriptionSchema, {
      paymentMethodId,
      priceId,
      paymentMethodType,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const user = await User.findById(userId);
    if (!user) {
      return response.notFound("User not found.");
    }

    let stripeCustomerId = user.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        metadata: { userId: user._id.toString() },
      });
      stripeCustomerId = customer.id;
      user.stripeCustomerId = stripeCustomerId;
      await user.save();
    }

    if (paymentMethodType !== "paypal") {
      await stripe.paymentMethods.attach(paymentMethodId, {
        customer: stripeCustomerId,
      });
    }

    await stripe.customers.update(stripeCustomerId, {
      invoice_settings: {
        default_payment_method: paymentMethodId,
      },
    });

    const subscription = await stripe.subscriptions.create({
      customer: stripeCustomerId,
      items: [{ price: priceId }],
      default_payment_method: paymentMethodId,
      collection_method: "charge_automatically",
      payment_settings: {
        save_default_payment_method: "on_subscription",
      },
      payment_behavior: "error_if_incomplete",
      expand: [
        "latest_invoice.payment_intent",
        "items.data.price.product",
        "pending_setup_intent",
      ],
      metadata: { userId: user._id.toString() },
      off_session: "true",
    });

    await Subscription.create({
      userId,
      stripeCustomerId,
      stripeSubscriptionId: subscription.id,
      priceId: priceId,
      status: subscription.status,
      currentPeriodStart: new Date(
        subscription.latest_invoice.period_start * 1000
      ),
      currentPeriodEnd: new Date(subscription.latest_invoice.period_end * 1000),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      createdAtStripe: new Date(subscription.created * 1000),
      latestInvoiceId: subscription.latest_invoice.id,
      latestPaymentStatus: subscription.latest_invoice?.status,
    });

    response.success(
      {
        subscriptionId: subscription.id,
        subscriptionStatus: subscription.status,
      },
      "Subscription created successfully",
      201
    );
  } catch (error) {
    logger.error("Error creating subscription:", {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
    });

    if (error.type === "StripeInvalidRequestError") {
      return response.badRequest(error.message);
    }

    response.error(
      error.message || "Failed to create subscription",
      error.statusCode || 500
    );
  }
};

export const getPaymentMethodDetails = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    if (!req?.user?.paymentMethodId) {
      return response.badRequest("No payment method found");
    }

    const paymentMethod = await stripe.paymentMethods.retrieve(
      req?.user?.paymentMethodId
    );

    // Optionally return only safe fields:
    const safeData = {
      id: paymentMethod.id,
      type: paymentMethod.type,
      name: paymentMethod.billing_details?.name,
      billing_details: paymentMethod.billing_details?.address,
    };

    if (paymentMethod.type === "card") {
      safeData.card = {
        brand: paymentMethod.card.brand,
        last4: paymentMethod.card.last4,
        exp_month: paymentMethod.card.exp_month,
        exp_year: paymentMethod.card.exp_year,
      };
    }
    if (paymentMethod.type === "sepa_debit") {
      safeData.sepa_debit = {
        bank_code: paymentMethod.sepa_debit.bank_code,
        country: paymentMethod.sepa_debit.country,
        fingerprint: paymentMethod.sepa_debit.fingerprint,
        last4: paymentMethod.sepa_debit.last4,
      };
    }

    response.success(safeData, "Payment method retrieved successfully");
  } catch (error) {
    logger.error("Error retrieving payment method:", {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
    });
    response.error(
      error.message || "Failed to retrieve payment methods",
      error.statusCode || 500
    );
  }
};

export const cancelSubscription = async (req, res) => {
  const response = new ApiResponse(res);

  try {
    const userId = req.user.id;
    const { subscriptionId } = req.body;

    if (!subscriptionId) {
      return response.badRequest("Subscription ID is required");
    }

    // Find the user's subscription
    const subscription = await Subscription.findOne({
      userId,
      stripeSubscriptionId: subscriptionId,
    });

    if (!subscription) {
      return response.notFound("Subscription not found");
    }

    // Cancel the subscription on Stripe
    const canceled = await stripe.subscriptions.cancel(subscriptionId);

    // Update subscription record in DB
    subscription.status = canceled.status;
    subscription.cancelAtPeriodEnd = canceled.cancel_at_period_end;
    subscription.canceledAt = new Date();
    await subscription.save();

    // Find user to delete payment method
    const user = await User.findById(userId);
    if (user?.paymentMethodId) {
      // List attached payment methods

      // Detach the payment method
      await stripe.paymentMethods.detach(user.paymentMethodId);

      logger.info("Payment method detached", {
        userId,
        paymentMethodId: user.paymentMethodId,
      });
    }

    logger.info("Subscription canceled successfully", {
      userId,
      subscriptionId,
    });

    response.success(
      {
        subscriptionId: canceled.id,
        status: canceled.status,
        cancelAtPeriodEnd: canceled.cancel_at_period_end,
      },
      "Subscription and payment method canceled successfully",
      200
    );
  } catch (error) {
    // console.error(error);
    logger.error("Error canceling subscription:", {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
    });

    if (error.type === "StripeInvalidRequestError") {
      return response.badRequest(error.message);
    }

    response.error(
      error.message || "Failed to cancel subscription",
      error.statusCode || 500
    );
  }
};

export const updatePaymentMethod = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const userId = req.user.id;
    const { paymentMethodId } = req.body;

    if (!paymentMethodId) {
      return response.badRequest("Payment method ID is required");
    }

    const user = await User.findById(userId);
    if (!user) return response.notFound("User not found");

    let stripeCustomerId = user.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        metadata: { userId: user._id.toString() },
      });
      stripeCustomerId = customer.id;
      user.stripeCustomerId = stripeCustomerId;
      await user.save();
    }

    // Attach the new payment method to the customer
    await stripe.paymentMethods.attach(paymentMethodId, {
      customer: stripeCustomerId,
    });

    // Set the new method as default
    await stripe.customers.update(stripeCustomerId, {
      invoice_settings: { default_payment_method: paymentMethodId },
    });

    logger.info("Payment method updated successfully", {
      userId,
      stripeCustomerId,
      paymentMethodId,
    });

    response.success(
      { paymentMethodId },
      "Payment method updated successfully",
      200
    );
  } catch (error) {
    logger.error("Error updating payment method:", {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
    });

    if (error.type === "StripeInvalidRequestError") {
      return response.badRequest(error.message);
    }

    response.error(
      error.message || "Failed to update payment method",
      error.statusCode || 500
    );
  }
};
