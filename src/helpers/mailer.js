import nodemailer from "nodemailer";

// Create a transporter object
const transporter = nodemailer.createTransport({
  host: "live.smtp.mailtrap.io",
  port: 587,
  secure: false, // use SSL
  auth: {
    user: "1a2b3c4d5e6f7g",
    pass: "1a2b3c4d5e6f7g",
  },
});

// Configure the mailoptions object
const mailOptions = {
  from: "",
  to: "",
  subject: "",
  text: "",
};

// Send the email

transporter.sendMail(mailOptions, function (error, info) {
  if (error) {
    console.log("Error:", error?.message);
  } else {
    console.log("Email sent: " + info.response);
  }
});

export const sendMail = async (mailOptions) => {
  try {
    transporter.sendMail(mailOptions, function (error, info) {
      if (error) {
        console.log("Error:", error?.message);
      } else {
        console.log("Email sent: " + info.response);
      }
    });
  } catch (error) {
    console.log(error?.message);
  }
};
