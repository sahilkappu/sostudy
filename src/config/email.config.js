import nodemailer from "nodemailer";
import { join } from "path";
import hbs from "nodemailer-express-handlebars";
import {
  SMTP_HOST,
  SMTP_PASS,
  SMTP_PORT,
  SMTP_USER,
} from "../constants/environment.js";

// Create transporter object with SMTP settings
const transporter = nodemailer.createTransport({
  host: SMTP_HOST, // e.g., smtp.gmail.com
  port: SMTP_PORT, // or 465 for secure
  secure: false, // true for port 465, false for other ports
  auth: {
    user: SMTP_USER,
    pass: SMTP_PASS,
  },
});

// Configure Handlebars template engine
const handlebarOptions = {
  viewEngine: {
    extName: ".handlebars",
    partialsDir: join(process.cwd(), "src/template"),
    defaultLayout: false,
  },
  viewPath: join(process.cwd(), "src/template"),
  extName: ".handlebars",
};

transporter.use("compile", hbs(handlebarOptions));

export default transporter;
