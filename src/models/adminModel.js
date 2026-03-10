import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { JWT_ADMIN_SECRET } from "../constants/environment.js";
import jwt from "jsonwebtoken";
// Define the schema for the admin model
const adminSchema = new mongoose.Schema({
  first_name: { type: String, required: true, trim: true },
  last_name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, trim: true },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  image: { type: String },
  password: { type: String, required: true },
  role: { type: String, enum: ["admin"], default: "admin" }, // restrict to admin roles
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

adminSchema.methods.generateAuthToken = function () {
  const token = jwt.sign(
    {
      id: this._id,
      role: this.role,
      email: this.email,
    },
    JWT_ADMIN_SECRET, // Make sure to set this environment variable
    { expiresIn: "7d" } // Token expiration
  );
  return token;
};

adminSchema.methods.generateVerifyToken = function () {
  const resetToken = jwt.sign(
    {
      id: this._id,
      email: this.email,
      resetPassword: true, // A custom claim indicating it's for password reset
    },
    JWT_ADMIN_SECRET,
    { expiresIn: "1h" } // Token expiration, typically 1 hour
  );
  return resetToken;
};
// Compare input password with the hashed password
adminSchema.methods.comparePassword = async function (inputPassword) {
  return await bcrypt.compare(inputPassword, this.password);
};

// Export the Admin model (uses the same underlying collection as User)
const Admin = mongoose.model("Admin", adminSchema);
export default Admin;
