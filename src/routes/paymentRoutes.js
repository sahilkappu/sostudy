import { Router } from "express";
import { authMiddleware } from "../middlewares/authMiddleware.js";
import {
  cancelSubscription,
  createPaymentIntent,
  createSetupIntent,
  createSubscription,
  getPaymentMethodDetails,
  updatePaymentMethod,
} from "../controllers/paymentControllers.js";

const router = Router();

/**
 * @swagger
 * /payment/create-payment-intent:
 *   post:
 *     tags: [Payment]
 *     summary: Create a Stripe payment intent for one-time payment
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, currency]
 *             properties:
 *               amount: { type: integer, description: "Amount in smallest currency unit (e.g. cents)", example: 4999 }
 *               currency: { type: string, example: "usd" }
 *               planId: { type: string }
 *     responses:
 *       200:
 *         description: Payment intent created
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         clientSecret: { type: string }
 *                         paymentIntentId: { type: string }
 *       401: { description: Unauthorized }
 *       400: { description: Invalid payment parameters }
 */
router.post("/create-payment-intent", authMiddleware, createPaymentIntent);

/**
 * @swagger
 * /payment/create-setup-intent:
 *   post:
 *     tags: [Payment]
 *     summary: Create a Stripe setup intent for saving a payment method
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Setup intent created
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         clientSecret: { type: string }
 *       401: { description: Unauthorized }
 */
router.post("/create-setup-intent", authMiddleware, createSetupIntent);

/**
 * @swagger
 * /payment/create-subscription:
 *   post:
 *     tags: [Payment]
 *     summary: Create a Stripe subscription for a student
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [planId, paymentMethodId]
 *             properties:
 *               planId: { type: string, description: "Stripe price/plan ID" }
 *               paymentMethodId: { type: string, description: "Stripe payment method ID" }
 *     responses:
 *       200:
 *         description: Subscription created
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         subscriptionId: { type: string }
 *                         status: { type: string }
 *                         clientSecret: { type: string, description: "Present if additional auth needed" }
 *       401: { description: Unauthorized }
 *       400: { description: Invalid plan or payment method }
 */
router.post("/create-subscription", authMiddleware, createSubscription);

/**
 * @swagger
 * /payment/cancel-subscription:
 *   post:
 *     tags: [Payment]
 *     summary: Cancel the student's active Stripe subscription
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200: { description: Subscription cancelled }
 *       400: { description: No active subscription found }
 *       401: { description: Unauthorized }
 */
router.post("/cancel-subscription", authMiddleware, cancelSubscription);

/**
 * @swagger
 * /payment/update-payment-method:
 *   post:
 *     tags: [Payment]
 *     summary: Update the default payment method for the student's subscription
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [paymentMethodId]
 *             properties:
 *               paymentMethodId: { type: string, description: "New Stripe payment method ID" }
 *     responses:
 *       200: { description: Payment method updated }
 *       401: { description: Unauthorized }
 */
router.post("/update-payment-method", authMiddleware, updatePaymentMethod);

/**
 * @swagger
 * /payment/payment-method-details:
 *   get:
 *     tags: [Payment]
 *     summary: Get the student's saved payment method details
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Payment method details returned
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         brand: { type: string, example: "visa" }
 *                         last4: { type: string, example: "4242" }
 *                         expMonth: { type: integer, example: 12 }
 *                         expYear: { type: integer, example: 2027 }
 *       401: { description: Unauthorized }
 *       404: { description: No payment method on file }
 */
router.get("/payment-method-details", authMiddleware, getPaymentMethodDetails);

export default router;
