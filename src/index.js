import dotenv from "dotenv";
dotenv.config();
import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import connectDb from "./config/db.config.js";
import { FRONTEND_ORIGINS, PORT } from "./constants/environment.js";
import cookieParser from "cookie-parser";

// Routes Imports
import adminRoutes from "./routes/adminRoutes.js";
import globalRoutes from "./routes/globalRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import teacherRoutes from "./routes/teacherRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import aiTempRoutes from "./routes/aiTempRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";

import { parseForm } from "./helpers/formParser.js";
import {
  DeleteInactiveAccounts,
  MeetingsSchedular,
  StudentTrialChecker,
  TodoAutoCompleteSchedular,
} from "./cron_jobs/index.js";
import { handlePaymentWebhook } from "./webhooks/payment.js";
import { handleSubscriptionWebhook } from "./webhooks/subscription.js";
import rateLimit from "express-rate-limit";
import { updateUsers } from "./updateuser.js";
import { aiAccessMiddleware } from "./middlewares/aiMiddleware.js";
import { checkPremiumStudent } from "./middlewares/premiumMiddleware.js";
import { authMiddleware } from "./middlewares/authMiddleware.js";
import { handlePaymentMethodWebhook } from "./webhooks/paymentMethod.js";
import swaggerUi from "swagger-ui-express";
import { swaggerSpec } from "./config/swagger.js";
const app = express();

const port = PORT;

const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 100,
  message: "Too many API requests, please slow down.",
});

app.use(apiLimiter);
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);
      if (FRONTEND_ORIGINS.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
  }),
);

app.use(async (req, res, next) => {
  if (req.headers["content-type"]?.includes("multipart/form-data")) {
    const { fields, files } = await parseForm(req);

    req.files = files;
    req.fields = fields;
  }
  next();
});
const baseUrl = "/api/v1";

app.post(
  `${baseUrl}/payment/webhook`,
  bodyParser.raw({ type: "application/json" }),
  handlePaymentWebhook,
);
app.post(
  `${baseUrl}/payment/subscription/webhook`,
  bodyParser.raw({ type: "application/json" }),
  handleSubscriptionWebhook,
);
app.post(
  `${baseUrl}/payment/payment_method/webhook`,
  bodyParser.raw({ type: "application/json" }),
  handlePaymentMethodWebhook,
);
app.use(cookieParser());
app.use(express.json({ limit: "270mb" }));
app.use(express.urlencoded({ limit: "27mb", extended: true }));

app.get("/", (req, res) => {
  res.send("Hello World!");
});

app.use(`${baseUrl}`, globalRoutes);
app.use(`${baseUrl}`, authRoutes);
app.use(`${baseUrl}/admin`, adminRoutes);
app.use(`${baseUrl}/student`, authMiddleware, studentRoutes);
app.use(`${baseUrl}/user`, userRoutes);
app.use(`${baseUrl}/teacher`, teacherRoutes);
app.use(`${baseUrl}/ai`, aiTempRoutes);
app.use(`${baseUrl}/ai`, aiAccessMiddleware, aiRoutes);
app.use(`${baseUrl}/payment`, paymentRoutes);

app.use(
  `${baseUrl}/docs`,
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec, {
    explorer: true,
    customSiteTitle: "SoStudy API Docs",
    swaggerOptions: {
      persistAuthorization: true, // keeps JWT across page refreshes
      filter: true, // enables tag-level search filter
      docExpansion: "none", // collapses all tags by default
    },
  }),
);

// Optionally expose the raw OpenAPI JSON spec:
app.get(`${baseUrl}/docs.json`, (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});
connectDb();
StudentTrialChecker.start();
MeetingsSchedular.start();
TodoAutoCompleteSchedular.start();
// DeleteInactiveAccounts.start();

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
