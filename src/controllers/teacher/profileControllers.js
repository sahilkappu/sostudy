import ApiResponse from "../../utils/ApiResponse.js";
import Student from "../../models/studentModel.js";
import { validateSchema } from "../../helpers/validators.js";
import { profileSchema } from "../../utils/validationSchemas.js";
import User from "../../models/userModel.js";
import { deleteFile } from "../../utils/index.js";
import Teacher from "../../models/teacherModel.js";

export const updateTeacherProfileImage = async (req, res) => {
  const response = new ApiResponse(res);
  const { image } = req.files;
  try {
    const userId = req.user?._id;

    if (!image) {
      return response.badRequest("Image is required");
    }

    const userProfile = await Teacher.findOneAndUpdate(
      { userID: userId },
      {
        profileImage: image[0]?.url,
      }
    );
    if (userProfile?.profileImage) {
      await deleteFile(userProfile?.profileImage);
    }
    response.success(
      { image: image[0]?.url },
      "Profile Image Updated Successfully"
    );
  } catch (error) {
    if (image?.at(0)?.url) {
      await deleteFile(image[0]?.url);
    }
    response.error("Error occurred while updating profile image");
  }
};

export const getTeacher = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user;

    const user = await Teacher.findOne({ userID: _id }).populate(
      "userID",
      "-password"
    );

    if (!user) {
      return response.notFound("Teacher not found");
    }

    return response.success(user, "Teacher fetched successfully", 200);
  } catch (error) {
    console.log(error);
    response.error("Error getting teacher");
  }
};

export const editProfile = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const userId = req.user?._id;
    const { first_name, last_name, phone, zipCode, street, city, state } =
      req.body;

    const validate = validateSchema(profileSchema, {
      first_name,
      last_name,
      phone,
      state,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    await Student.findOneAndUpdate(
      {
        userID: userId,
      },
      {
        studentFirstName: first_name,
        studentLastName: last_name,
        zipCode,
        street,
        city,
        state,
      }
    );

    await User.findOneAndUpdate(
      { _id: userId },
      {
        phone,
      }
    );

    response.success(null, "Profile Updated Successfully");
  } catch (error) {
    response.error("Error occurred while updating profile");
  }
};
