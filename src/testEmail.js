import { sendMail } from "./helpers/mailer.js";

const sendEmail = async () => {
  await sendMail({
    from: "itf2743+2@gmail.com",
    to: "itf2743+2@gmail.com",
    subject: "Test Email",
    text: "This is a test email sent from the sendEmail function.",
  });
};

sendEmail();
