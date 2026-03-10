import Student from "../../models/studentModel.js";
import { aiApis } from "../../services/aiApiService.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const getUserData = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req?.user;
  try {
    const data = await Student.findOne({
      userID: id,
    })
      .populate("subjects")
      .populate("school")
      .populate("grade")
      .populate("userID", "-password -email");
    const token = req?.headers?.authorization?.split(" ")[1];
    const aiData = {
      uid: data.userID?._id,
      name: data.studentFirstName + " " + data.studentLastName,
      email: data.userID?.email,
      data: { token, data },
    };

    await aiApis._createUser(aiData);
    response.success(data, "User data Sent successfully");
  } catch (error) {
    response.error(error.message);
  }
};
