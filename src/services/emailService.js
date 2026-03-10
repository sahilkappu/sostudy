import transporter from "../config/email.config.js";
import { FROM_EMAIL, FROM_NAME } from "../constants/environment.js";

const sendEmail = async (to, subject, templateName, context) => {
  try {
    await transporter.sendMail({
      from: `${FROM_NAME} <${FROM_EMAIL}>`,
      to,
      subject,
      template: templateName,
      context,
    });
    console.log(`Email sent to ${to} with subject: ${subject}`);
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error?.message);
  }
};

export const sendSignUpOTPEmail = async (to, username, otp) => {
  await sendEmail(to, "Account Verification", "registerActivation", {
    name: username,
    OTP: otp,
  });
};

// Email sending functions for specific purposes
export const sendWelcomeEmail = async (to, username) => {
  await sendEmail(to, "Welcome to Our Service!", "welcome", { name: username });
};

export const sendResetPasswordOTP = async (to, name, OTP) => {
  await sendEmail(to, "Reset Password OTP", "forgotPass", { name, OTP });
};
export const sendRequestApproval = async (to) => {
  await sendEmail(to, "Registration Alert", "approvalRequest", { name: to });
};
export const sendAccountApproved = async (to, name, username, password) => {
  await sendEmail(to, "Account Approved", "approved", {
    name,
    password,
    email: to,
    username,
  });
};

export const sendAdminPasswordResetLink = async (to, url) => {
  await sendEmail(to, "Admin Password Reset Link", "passwordResetAdmin", {
    url,
  });
};
