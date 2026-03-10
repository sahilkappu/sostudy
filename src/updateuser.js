import mongoose from "mongoose";
import User from "./models/userModel.js"; // Adjust path

export async function updateUsers(req, res) {
  try {
    const schemaPaths = User.schema.paths;

    // Step 1: Build schema field map
    const schemaFieldsMap = {};
    for (const key in schemaPaths) {
      if (["_id", "__v"].includes(key)) continue;

      const path = schemaPaths[key];

      schemaFieldsMap[key] = {
        type: path.instance || "Mixed",
        hasDefault: path.defaultValue !== undefined,
        default:
          path.defaultValue !== undefined
            ? typeof path.defaultValue === "function"
              ? path.defaultValue()
              : path.defaultValue
            : undefined,
      };
    }

    console.log("🧩 Schema Fields Map:", schemaFieldsMap);

    // Step 2: Fetch all users
    const users = await User.find();

    for (const user of users) {
      const updatedUserData = {};

      // Copy all existing fields
      for (const key in schemaFieldsMap) {
        const value = user.get(key);

        if (value !== undefined) {
          updatedUserData[key] = value;
        } else if (schemaFieldsMap[key].hasDefault) {
          updatedUserData[key] = schemaFieldsMap[key].default;
        }
      }

      // Only update if something was missing and added
      if (Object.keys(updatedUserData).length > 0) {
        await User.updateOne({ _id: user._id }, { $set: updatedUserData });
        console.log(`✅ Patched user ${user._id}:`, updatedUserData);
      }
    }

    console.log("🚀 All users updated with constructed objects.");
    res.status(200).json({ message: "All users updated successfully." });
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ message: "Internal server error." });
  }
}
