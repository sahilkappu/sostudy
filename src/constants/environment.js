import dotenv from "dotenv";
dotenv.config();
export const MONGO_URL = process.env.MONGO_URL;
export const PORT = process.env.PORT;
export const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_ADMIN_SECRET = process.env.JWT_ADMIN_SECRET;
export const SMTP_HOST = process.env.SMTP_HOST;
export const SMTP_PORT = process.env.SMTP_PORT;
export const SMTP_USER = process.env.SMTP_USER;
export const SMTP_PASS = process.env.SMTP_PASS;
export const FROM_EMAIL = process.env.FROM_EMAIL;
export const FROM_NAME = process.env.FROM_NAME;
export const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
export const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
export const AWS_REGION = process.env.AWS_REGION;
export const AWS_S3_BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;
export const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL;
export const SUPERADMIN_PASSWORD = process.env.SUPERADMIN_PASSWORD;
export const ADMIN_RESET_PASSWORD_URL = process.env.ADMIN_RESET_PASSWORD_URL;
export const ZOOM_ACCOUNT_ID = process.env.ZOOM_ACCOUNT_ID;
export const ZOOM_CLIENT_ID = process.env.ZOOM_CLIENT_ID;
export const ZOOM_CLIENT_SECRET = process.env.ZOOM_CLIENT_SECRET;
export const AUTH_URL = "https://zoom.us/oauth/token";
export const BASE_URL = "https://api.zoom.us/v2";
export const JWT_SECRET_TEACHER = process.env.JWT_SECRET_TEACHER;
export const AI_BASE_URL = process.env.AI_BASE_URL;
export const AI_API_KEY = process.env.AI_API_KEY;
export const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;
export const STRIPE_SUBSCRIPTION_PRICE_ID =
  process.env.STRIPE_SUBSCRIPTION_PRICE_ID;

export const FRONTEND_ORIGINS = process.env.FRONTEND_ORIGINS?.split(",");
export const NODE_ENV = process.env.NODE_ENV || "development";
export const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET;
export const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
export const STRIPE_WEBHOOK_SECRET_SUBSCRIPTION =
  process.env.STRIPE_WEBHOOK_SECRET_SUBSCRIPTION;
export const STRIPE_WEBHOOK_SECRET_PAYMENT =
  process.env.STRIPE_WEBHOOK_SECRET_PAYMENT;

// Firebase Service Account
export const FIREBASE_PROJECT_ID = process.env.FIREBASE_PROJECT_ID;
export const FIREBASE_PRIVATE_KEY_ID = process.env.FIREBASE_PRIVATE_KEY_ID;
export const FIREBASE_PRIVATE_KEY = process.env.FIREBASE_PRIVATE_KEY?.replace(
  /\\n/g,
  "\n",
);
export const FIREBASE_CLIENT_EMAIL = process.env.FIREBASE_CLIENT_EMAIL;
export const FIREBASE_CLIENT_ID = process.env.FIREBASE_CLIENT_ID;
export const FIREBASE_AUTH_URI = process.env.FIREBASE_AUTH_URI;
export const FIREBASE_TOKEN_URI = process.env.FIREBASE_TOKEN_URI;
export const FIREBASE_AUTH_PROVIDER_X509_CERT_URL =
  process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URL;
export const FIREBASE_CLIENT_X509_CERT_URL =
  process.env.FIREBASE_CLIENT_X509_CERT_URL;

export const FIREBASE_UNIVERSE_DOMAIN = process.env.FIREBASE_UNIVERSE_DOMAIN;
