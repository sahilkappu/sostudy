import User from "../models/userModel.js";
import OTP from "../models/otpModel.js";

export const deleteInactiveAccountsAndOTPs = async () => {
  try {
    // Get the current date minus 24 hours
    const date24HoursAgo = new Date();
    date24HoursAgo.setHours(date24HoursAgo.getHours() - 24);

    // Delete accounts with 'draft' status that were created more than 24 hours ago
    const result = await User.deleteMany({
      status: "draft",
      createdAt: { $lte: date24HoursAgo },
    });

    const olderThan1Hour = new Date();
    olderThan1Hour.setHours(olderThan1Hour.getHours() - 1);

    const result2 = await OTP.deleteMany({
      createdAt: { $lte: olderThan1Hour },
    });

    console.log(`Deleted ${result2.deletedCount} unused OTPs.`);
    console.log(`Deleted ${result.deletedCount} inactive accounts.`);
  } catch (error) {
    console.log("Error deleting draft accounts:", error?.message);
  }
};
