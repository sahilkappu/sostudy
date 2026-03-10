import mongoose from "mongoose";
import Settings from "../../models/settingModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { deleteFile } from "../../utils/index.js";
import { privacyPolicySchema } from "../../utils/validationSchemas.js";
import { validateSchema } from "../../helpers/validators.js";

export const uploadLoginImage = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { image } = req?.files;
    if (!image || image[0]?.url) {
      return response.badRequest("Image is required");
    }
    const setting = await Settings.findOne();
    if (!setting) {
      const newSetting = new Settings({
        login_images: [{ image: image[0]?.url }],
      });
      await newSetting.save();
      return response.success(newSetting, "Image uploaded successfully", 201);
    }
    setting.login_images.push({ image: image[0]?.url });
    await setting.save();
    response.success(setting, "Image uploaded successfully", 201);
  } catch (error) {
    console.log(error);
    response.error(error.message);
  }
};

export const getAllLoginSlider = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const setting = await Settings.findOne({}, { login_images: 1, _id: 0 });
    if (!setting) {
      return response.success([], "No Image found", 200);
    }
    const { login_images } = setting;
    response.success(login_images, "Images fetched successfully", 200);
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

export const deleteLoginImage = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    if (!id) {
      return response.badRequest("Image id is required");
    }

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return response.badRequest("Invalid image id");
    }
    const setting = await Settings.findOne();
    if (!setting) {
      return response.notFound("No Image found");
    }

    const currentImage = setting.login_images.find((image) => image._id == id);

    if (!currentImage) {
      return response.notFound("Image not found");
    }

    await deleteFile(currentImage?.image);
    setting.login_images = setting.login_images.filter(
      (image) => image._id != id
    );
    await setting.save();
    response.success(setting?.login_images, "Image deleted successfully", 200);
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

const getOrCreateSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = new Settings();
    await settings.save();
  }
  return settings;
};

// ========== PRIVACY POLICY ==========

// GET all Privacy Policies
export const getPrivacyPolicies = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const settings = await getOrCreateSettings();
    response.success(settings.privacy_policy);
  } catch (error) {
    response.error("Failed to fetch privacy policies", 500);
  }
};

// ADD a new Privacy Policy
export const addPrivacyPolicy = async (req, res) => {
  const response = new ApiResponse(res);
  const { title, content } = req.body;

  try {
    const validate = validateSchema(privacyPolicySchema, { title, content });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const settings = await getOrCreateSettings();
    settings.privacy_policy.push({ title, content });
    settings.privacy_policy_last_updated = new Date();
    await settings.save();
    response.success(settings.privacy_policy, "Privacy policy content added");
  } catch (error) {
    response.error(error.message || "Failed to add privacy policy", 500);
  }
};

// UPDATE a Privacy Policy by index
export const updatePrivacyPolicy = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  const { title, content } = req.body;

  try {
    const settings = await getOrCreateSettings();
    const policy = settings.privacy_policy.id(id);
    if (!policy) return response.error("Privacy policy not found", 404);

    policy.title = title;
    policy.content = content;
    settings.privacy_policy_last_updated = new Date();
    await settings.save();
    response.success(settings.privacy_policy, "Privacy policy updated");
  } catch (error) {
    response.error(error?.message || "Failed to update privacy policy");
  }
};

export const deletePrivacyPolicy = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;

  try {
    const settings = await getOrCreateSettings();
    const policy = settings.privacy_policy.id(id);
    if (!policy) return response.error("Privacy policy not found", 404);

    settings.privacy_policy.pull({ _id: id });
    ettings.privacy_policy_last_updated = new Date();
    await settings.save();
    response.success(settings.privacy_policy, "Privacy policy deleted");
  } catch (error) {
    response.error(error?.message || "Failed to delete privacy policy");
  }
};

// ========== DATA PROTECTION ==========

export const getDataProtections = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const settings = await getOrCreateSettings();
    response.success(settings.data_protection);
  } catch (error) {
    response.error("Failed to fetch data protection entries", 500);
  }
};

export const addDataProtection = async (req, res) => {
  const response = new ApiResponse(res);
  const { title, content } = req.body;

  try {
    const validate = validateSchema(privacyPolicySchema, { title, content });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    const settings = await getOrCreateSettings();
    settings.data_protection.push({ title, content });
    settings.data_protection_last_updated = new Date();
    await settings.save();
    response.success(settings.data_protection, "Data protection entry added");
  } catch (error) {
    response.error("Failed to add data protection entry", 500);
  }
};

export const updateDataProtection = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  const { title, content } = req.body;

  try {
    const settings = await getOrCreateSettings();
    const entry = settings.data_protection.id(id);
    if (!entry) return response.error("Data protection entry not found", 404);

    entry.title = title;
    entry.content = content;
    settings.data_protection_last_updated = new Date();
    await settings.save();
    response.success(settings.data_protection, "Data protection entry updated");
  } catch (error) {
    response.error("Failed to update data protection entry", 500);
  }
};

export const deleteDataProtection = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;

  try {
    const settings = await getOrCreateSettings();
    const entry = settings.data_protection.id(id);
    if (!entry) return response.error("Data protection entry not found", 404);

    settings.data_protection.pull({ _id: id });
    settings.data_protection_last_updated = new Date();
    await settings.save();
    response.success(settings.data_protection, "Data protection entry deleted");
  } catch (error) {
    response.error("Failed to delete data protection entry", 500);
  }
};
