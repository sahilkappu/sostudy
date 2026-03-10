import mongoose from "mongoose";

const subscriptionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    stripeCustomerId: {
      type: String,
      required: true,
    },
    stripeSubscriptionId: {
      type: String,
      required: true,
    },
    priceId: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: [
        "incomplete", // Payment not made yet
        "incomplete_expired", // Payment not made, invoice expired
        "trialing", // On trial period
        "active", // Paid and active
        "past_due", // Payment failed but retrying
        "canceled", // Subscription canceled
        "unpaid", // All retries failed
      ],
      default: "incomplete",
    },

    currentPeriodStart: Date,
    currentPeriodEnd: Date,
    cancelAtPeriodEnd: {
      type: Boolean,
      default: false,
    },
    canceledAt: Date,
    createdAtStripe: Date, // When subscription started in Stripe
    retryAttemptCount: {
      type: Number,
      default: 0,
    },
    latestInvoiceId: String,
    latestPaymentStatus: String, // 'succeeded', 'failed', etc.

    // 🔹 NEW FIELDS FOR BETTER AUDIT & CANCELLATION TRACKING
    cancelSource: {
      type: String,
      enum: ["user", "stripe", "stripe-auto", "system", null],
      default: null,
      description:
        "Who or what canceled the subscription (user, Stripe, system, etc.)",
    },
    cancelReason: {
      type: String,
      default: null,
      description:
        "Optional reason for cancellation (payment failure, user request, etc.)",
    },
  },
  { timestamps: true }
);

const Subscription = mongoose.model("Subscription", subscriptionSchema);
export default Subscription;
