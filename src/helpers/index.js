import axios from "axios";
import {
  AUTH_URL,
  BASE_URL,
  ZOOM_ACCOUNT_ID,
  ZOOM_CLIENT_ID,
  ZOOM_CLIENT_SECRET,
} from "../constants/environment.js";
import OTP from "../models/otpModel.js";
import User from "../models/userModel.js";
import Student from "../models/studentModel.js";

export const generateOTP = async (email, purpose) => {
  try {
    await OTP.deleteMany({ email, purpose });
    const otp = Math.floor(1000 + Math.random() * 9000);
    const resp = await OTP.create({ otp, email, purpose });
    if (!resp) return null;
    return otp.toString();
  } catch (error) {
    console.log("Error generating OTP:", error.message);
  }
};

export const generateReferralCode = (length = 6) => {
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let referralCode = "";
  for (let i = 0; i < length; i++) {
    referralCode += characters.charAt(
      Math.floor(Math.random() * characters.length)
    );
  }
  return referralCode;
};

export const generateUniqueReferralCode = async (length = 6) => {
  let referralCode;
  let exists = true;

  while (exists) {
    referralCode = generateReferralCode(length);
    const user = await Student.findOne({ referral: referralCode });
    exists = !!user;
  }

  return referralCode;
};
export const parseDate = (dateStr) => {
  const [day, month, year] = dateStr.split("/").map(Number);
  return new Date(year, month - 1, day); // Returns midnight (00:00:00) of that day
};

export async function generateUniqueUsername(firstName, lastName) {
  // Clean and format the base username: remove spaces and convert to lowercase
  const cleanFirst = firstName?.toLowerCase().replace(/\s+/g, "") || "";
  const cleanLast = lastName?.toLowerCase().replace(/\s+/g, "") || "";
  const usernameBase = `${cleanFirst}${cleanLast}`;

  // Recursive function to generate a unique username
  async function createUsername() {
    const randomDigits = Math.floor(100 + Math.random() * 9000); // 3-digit number
    const username = `${usernameBase}${randomDigits}`;

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return await createUsername(); // Retry if taken
    }

    return username; // Unique username
  }

  return await createUsername();
}

export function generatePassword(length = 8) {
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_-+=<>?";
  let password = "";
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length);
    password += characters[randomIndex];
  }
  return password;
}

export const isAvailable = (availability, date, time) => {
  const meetingDay = new Date(date).getDay(); // Get the day of the week (0-6)
  const meetingTime = time;

  // Check if any availability matches the meeting day and time
  return availability.some((slot) => {
    return (
      slot.day === meetingDay &&
      slot.available &&
      slot.from <= meetingTime &&
      slot.to > meetingTime
    );
  });
};

export const getZoomAccessToken = async () => {
  const secretToken = Buffer.from(
    `${ZOOM_CLIENT_ID}:${ZOOM_CLIENT_SECRET}`
  ).toString("base64");

  const authResponse = await axios.post(
    AUTH_URL,
    {
      grant_type: "account_credentials",
      account_id: ZOOM_ACCOUNT_ID,
    },
    {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${secretToken}`,
      },
    }
  );

  if (authResponse.status !== 200) {
    throw new Error("Failed to get Zoom access token");
  }

  return authResponse.data.access_token;
};

export const getCurrentTimeWithOffset = (timezone) => {
  const now = new Date();

  // Get the time in the specified timezone
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
    hour12: false,
  });

  const parts = formatter.formatToParts(now);

  // Extract the date and time components
  const year = parseInt(parts.find((p) => p.type === "year").value, 10);
  const month = parseInt(parts.find((p) => p.type === "month").value, 10) - 1; // Month is 0-indexed
  const day = parseInt(parts.find((p) => p.type === "day").value, 10);
  const hour = parseInt(parts.find((p) => p.type === "hour").value, 10);
  const minute = parseInt(parts.find((p) => p.type === "minute").value, 10);
  const second = parseInt(parts.find((p) => p.type === "second").value, 10);

  // Create a new Date object using the parsed values
  return new Date(Date.UTC(year, month, day, hour, minute, second));
};

export const generateRandomString = (length = 10) => {
  const characters =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  const charactersLength = characters.length;
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
};

export const getMeetingId = async (date, time, duration = 90) => {
  try {
    const access_token = await getZoomAccessToken();
    const headers = {
      Authorization: `Bearer ${access_token}`,
      "Content-Type": "application/json",
    };

    const meetingData = {
      topic: "SoStudy Meeting",
      type: 2,
      start_time: `${date}T${time}:00Z`,
      duration: duration,
      pre_schedule: true,
      timezone: "Europe/Berlin",
    };

    const meetingResponse = await axios.post(
      `${BASE_URL}/users/me/meetings`,
      meetingData,
      { headers }
    );

    if (meetingResponse.status !== 201) {
      throw new Error("Failed to create Zoom meeting");
    }
    return meetingResponse.data; // Return the meeting ID
  } catch (error) {
    throw new Error("Error creating Zoom meeting: " + error.message);
  }
};
