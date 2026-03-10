import User from "../models/userModel.js";

export const trialChecker = async () => {
  try {
    const now = new Date();
    const expiredUsers = await User.find({
      trialEndDate: { $lte: now },
      isTrialActive: true,
    });

    if (expiredUsers.length) {
      await User.updateMany(
        { _id: { $in: expiredUsers.map((u) => u._id) } },
        { $set: { isTrialActive: false } }
      );
      console.log(`🔒 ${expiredUsers.length} trial(s) expired.`);
    } else {
      console.log("✅ No expired trials today.");
    }
  } catch (err) {
    console.log("❌ Trial checker failed:", err.message);
  }
};
