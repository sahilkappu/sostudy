// Import necessary modules
import dotenv from "dotenv";
dotenv.config(); // Load environment variables from .env file
import mongoose from "mongoose";
import bcrypt from "bcryptjs"; // to hash the password
import Admin from "../models/adminModel.js";
import connectDb from "../config/db.config.js";
import {
  SUPERADMIN_EMAIL,
  SUPERADMIN_PASSWORD,
} from "../constants/environment.js";

connectDb();
async function seedSuperAdmin() {
  try {
    const superAdminEmail = SUPERADMIN_EMAIL;
    const superAdminPassword = SUPERADMIN_PASSWORD;
    console.log(superAdminPassword);

    if (!superAdminEmail || !superAdminPassword) {
      console.log(
        "Missing SUPERADMIN_EMAIL or SUPERADMIN_PASSWORD in .env file"
      );
      return;
    }

    // Check if superadmin exists
    let superAdmin = await Admin.findOne({
      email: superAdminEmail,
      role: "admin",
    });

    if (superAdmin) {
      // Reset the password if the superadmin already exists
      console.log("Superadmin found, resetting password...");
      const hashedPassword = await bcrypt.hash(superAdminPassword, 10);
      superAdmin.password = hashedPassword;
      await superAdmin.save();
      console.log("Superadmin password has been reset.");
    } else {
      // Create the superadmin if not found
      console.log("Superadmin not found, creating a new superadmin...");
      const hashedPassword = await bcrypt.hash(superAdminPassword, 10);

      superAdmin = new Admin({
        first_name: "super",
        last_name: "admin",
        email: superAdminEmail,
        password: hashedPassword,
        role: "admin",
        // Add any other necessary fields for your user model here
      });

      await superAdmin.save();
      console.log("Superadmin created successfully.");
    }
  } catch (error) {
    console.error("Error seeding superadmin:", error?.message);
  } finally {
    mongoose.connection.close();
  }
}

// Run the seeder
seedSuperAdmin();
