import ApiResponse from "../../utils/ApiResponse.js";
import Student from "../../models/studentModel.js";
import { validateSchema } from "../../helpers/validators.js";
import {
  classWorkSchema,
  dateSchema,
  profileSchema,
  schoolUpdateSchema,
  suggestionSchema,
  updateSubjectsSchema,
} from "../../utils/validationSchemas.js";
import User from "../../models/userModel.js";
import Suggestion from "../../models/suggestionModel.js";
import ClassWork from "../../models/classWorkModel.js";
import { deleteFile } from "../../utils/index.js";
import mongoose from "mongoose";
import { parseDate } from "../../helpers/index.js";
import ConnectedSubject from "../../models/connectedSubjectModal.js";
import Referral from "../../models/referralModel.js";
import fs from "fs/promises";
import { aiApis } from "../../services/aiApiService.js";
import { AI_API_KEY, AI_BASE_URL } from "../../constants/environment.js";
import https from "https";
import { SSE } from "sse.js";

export const updateSchool = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { school, grade } = req.body;
    const validate = validateSchema(schoolUpdateSchema, { school, grade });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const user = req.user;
    const userId = user?._id;
    const student = await Student.findOne({
      userID: userId,
    });
    const today = new Date();

    // Calculate the difference in time (in milliseconds) between today and lastUpdatedSchool
    const timeDifference =
      today.getTime() - student.lastUpdatedSchool.getTime();

    // Convert time difference from milliseconds to years
    const differenceInYears = timeDifference / (1000 * 60 * 60 * 24 * 365);

    if (differenceInYears < 1) {
      return response.badRequest("You can only update school once in a year");
    }

    await Student.findOneAndUpdate(
      { userID: userId },
      {
        school,
        grade,
        lastUpdatedSchool: new Date(),
      }
    );
    response.success({}, "School Updated Successfully");
  } catch (error) {
    console.log(error?.message);
    response.error("Error occurred while changing school");
  }
};

export const updateProfileImage = async (req, res) => {
  const response = new ApiResponse(res);
  const { image } = req.files;
  try {
    const profileImage = image[0]?.url;

    const userId = req.user?._id;
    if (!image) {
      return response.badRequest("Image is required");
    }
    const userProfile = await Student.findOneAndUpdate(
      { userID: userId },
      {
        profileImage: profileImage,
      }
    );
    if (userProfile?.profileImage) {
      await deleteFile(userProfile?.profileImage);
    }
    response.success(
      { profile: profileImage },
      "Profile Image Updated Successfully"
    );
  } catch (error) {
    if (image?.url) {
      await deleteFile(image?.url);
    }
    response.error("Error occurred while updating profile image");
  }
};

export const getStudent = async (req, res) => {
  const response = new ApiResponse(res);

  try {
    const { _id } = req.user;

    // Find logged-in student
    const user = await Student.findOne({ userID: _id })
      .populate("userID", "-password")
      .populate("school")
      .populate("grade")
      .populate("state")
      .populate("subjects")
      .populate("tariff.subject");

    if (!user) {
      return response.notFound("Student not found");
    }

    // Determine if subjects are restricted
    const { lastUpdatedSubjects, lastUpdatedSchool } = user;
    let subjectsRestricted = false;

    if (!lastUpdatedSubjects && lastUpdatedSchool) {
      subjectsRestricted = true;
    } else if (lastUpdatedSubjects && lastUpdatedSchool) {
      subjectsRestricted =
        new Date(lastUpdatedSubjects) < new Date(lastUpdatedSchool);
    }

    /**
     * ✅ Scenario 1:
     * Check if THIS student was referred by someone premium
     */
    if (
      user.referredByUser &&
      user.premium === "approved" &&
      user.premiumStartDate
    ) {
      const daysSincePremium =
        (new Date() - new Date(user.premiumStartDate)) / (1000 * 60 * 60 * 24);

      if (daysSincePremium >= 14) {
        const referrerStudent = await Student.findById(user.referredByUser);

        if (referrerStudent && referrerStudent.premium === "approved") {
          // Find the referral entry inside referrer's referrals array
          const referralEntry = referrerStudent.referrals.find(
            (r) => String(r.student) === String(user._id)
          );

          if (referralEntry && !referralEntry.isRewarded) {
            // Award 2 free lessons to both
            user.freeLessons.total = (user.freeLessons.total || 0) + 2;
            referrerStudent.freeLessons.total =
              (referrerStudent.freeLessons.total || 0) + 2;

            referralEntry.isRewarded = true;

            await user.save();
            await referrerStudent.save();
          }
        }
      }
    }

    /**
     * ✅ Scenario 2:
     * Check if THIS student referred anyone who is now premium
     */
    if (user.referrals?.length > 0) {
      for (const ref of user.referrals) {
        if (!ref.student || ref.isRewarded) {
          continue;
        }

        const referredStudent = await Student.findById(ref.student);

        if (
          referredStudent &&
          referredStudent.premium === "approved" &&
          referredStudent.premiumStartDate
        ) {
          const daysSincePremium =
            (new Date() - new Date(referredStudent.premiumStartDate)) /
            (1000 * 60 * 60 * 24);

          if (daysSincePremium >= 14) {
            // Award 2 free lessons to both
            referredStudent.freeLessons.total =
              (referredStudent.freeLessons.total || 0) + 2;

            user.freeLessons.total = (user.freeLessons.total || 0) + 2;

            ref.isRewarded = true;

            await referredStudent.save();
            await user.save();
          }
        }
      }
    }

    // Final response data
    const data = {
      ...user.toObject(),
      subjectsRestricted,
    };

    return response.success(data, "Student fetched successfully", 200);
  } catch (error) {
    return response.error(error?.message);
  }
};

export const editProfile = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const userId = req.user?._id;
    const {
      first_name,
      last_name,
      phone,
      countryCode,
      zipCode,
      street,
      city,
      state,
    } = req.body;

    const validate = validateSchema(profileSchema, {
      first_name,
      last_name,
      phone,
      state,
      countryCode,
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

    const updated = await User.findOneAndUpdate(
      { _id: userId },
      {
        phone,
        countryCode,
      }
    );
    if (!updated) {
      return response.notFound("User not found");
    }
    response.success(null, "Profile Updated Successfully");
  } catch (error) {
    response.error("Error occurred while updating profile");
  }
};

export const giveSuggestion = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { name, email, mobile, suggestionType, suggestion } = req.body;

    const validate = validateSchema(suggestionSchema, {
      name,
      email,
      mobile,
      suggestionType,
      suggestion,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    await Suggestion.create({
      name,
      email,
      mobile,
      suggestionType,
      suggestion,
    });

    response.success({}, "Thanks for your suggestion");
  } catch (error) {
    response.error("Error occurred while giving suggestion");
  }
};

/****************** Upload Classwork Manually ********************/
export const uploadClassWork = async (req, res) => {
  const response = new ApiResponse(res);
  const { title, message, grade, subject } = req.body;

  try {
    const userId = req.user?._id;
    const validate = validateSchema(classWorkSchema, {
      title,
      message,
      grade,
      subject,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    if (!req.files?.classWorkdoc) {
      return response.badRequest("Classwork document is required");
    }
    const classWork = await ClassWork.create({
      title,
      studentID: userId,
      message,
      files: [req.files?.classWorkdoc[0]?.url],
      grade,
      subject,
    });

    response.success(classWork, "Classwork uploaded successfully");
  } catch (error) {
    if (req.files?.classWorkdoc && req.files?.classWorkdoc[0]?.url) {
      await deleteFile(req.files?.classWorkdoc[0]?.url);
    }
    response.error(error?.message);
  }
};

/****************** Upload Classwork Scanned ********************/
export const uploadClassWorkScanned = async (req, res) => {
  const response = new ApiResponse(res);
  const images = req.files?.images;

  try {
    const userId = req.user?._id;

    if (!images || images.length === 0) {
      return response.badRequest("No images uploaded");
    }

    const imageBase64Array = await Promise.all(
      images.map(async (img) => {
        const res = await fetch(img?.url);
        const buffer = Buffer.from(await res.arrayBuffer());
        return buffer.toString("base64");
      })
    );

    // Send POST request to external API with stream: true
    // const externalResponse = await fetch(
    //   `${AI_BASE_URL}/curriculum/analyze-submission`,
    //   {
    //     method: "POST",
    //     headers: {
    //       "Content-Type": "application/json",
    //       Authorization: `Bearer ${process.env.AI_API_KEY}`,
    //     },
    //     body: JSON.stringify({
    //       images: imageBase64Array,
    //       streamUpdates: true,
    //       userId,
    //     }),
    //   }
    // );

    const sse = new SSE(res);

    const requestData = JSON.stringify({
      userId,
      images: imageBase64Array,
      stream: true,
    });

    const options = {
      hostname: AI_BASE_URL, // Replace this
      path: "/curriculum/analyze-submission",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": `${AI_API_KEY}`,
        "Content-Length": Buffer.byteLength(requestData),
      },
      body: requestData,
    };

    const apiReq = https.request(options, (apiRes) => {
      apiRes.on("data", (chunk) => {
        // sse.send(chunk.toString());
        console.log(chunk);
      });

      apiRes.on("end", () => {
        sse.send("[DONE]");
      });
    });

    apiReq.on("error", (err) => {
      sse.send(`[ERROR] ${err.message}`);
    });

    apiReq.write(requestData);
    apiReq.end();

    req.on("close", () => {
      apiReq.destroy();
    });
  } catch (error) {
    // images?.forEach(async (img) => {
    //   if (img?.url) {
    //     await deleteFile(img?.url);
    //   }
    // });
    console.log(error);

    response.error("Error occurred while uploading class work");
  }
};

/************** Get Classwork *****************/
export const getClasswork = async (req, res) => {
  const response = new ApiResponse(res);
  const user = req.user;

  try {
    const classwork = await ClassWork.find({ studentID: user._id })
      .populate("grade")
      .populate("subject");

    // Calculate classwork count per subject and structure the response
    const classworkCountArray = classwork.reduce((acc, item) => {
      const subjectId = item.subject._id.toString();
      const existingSubject = acc.find(
        (obj) => obj.subject._id.toString() === subjectId
      );

      if (existingSubject) {
        existingSubject.count += 1;
      } else {
        acc.push({
          subject: item.subject, // Include the full subject object
          count: 1,
        });
      }

      return acc;
    }, []);

    response.success(
      classworkCountArray,
      "Classwork count per subject fetched successfully",
      200
    );
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

/************* Get Classwork for Specific Subject ***************/
export const getClassworkForSubject = async (req, res) => {
  const response = new ApiResponse(res);
  const user = req.user;
  const { id } = req?.params;
  try {
    if (!mongoose.isValidObjectId(id)) {
      return response.badRequest("Invalid ID");
    }
    const classwork = await ClassWork.find({ studentID: user._id, subject: id })
      .populate("grade")
      .populate("subject");

    response.success(classwork, "Classwork fetched successfully", 200);
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

/************* Get Classwork by Id ***************/
export const getClassworkDetail = async (req, res) => {
  const response = new ApiResponse(res);
  const user = req.user;
  const { id } = req?.params;
  try {
    if (!mongoose.isValidObjectId(id)) {
      return response.badRequest("Invalid ID");
    }
    const classwork = await ClassWork.findOne({
      _id: id,
      studentID: user._id,
    })
      .populate("grade")
      .populate("subject");
    if (!classwork) {
      return response.notFound("Classwork not found");
    }

    response.success(classwork, "Classwork fetched successfully", 200);
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

/************* Get Classwork by Id ***************/
export const getClassworkByDate = async (req, res) => {
  const response = new ApiResponse(res);
  const user = req.user;
  try {
    const { date } = req.body;
    const validate = validateSchema(dateSchema, { date });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    // Parse date from dd/mm/yyyy format
    const targetDate = parseDate(date);

    // Create the range for start and end of the specified date
    const startDate = new Date(targetDate);
    const endDate = new Date(targetDate);
    endDate.setHours(23, 59, 59, 999); // End of the day

    // Query records with createdAt on the specific date
    const records = await ClassWork.find({
      studentID: user._id,
      createdAt: {
        $gte: startDate,
        $lt: endDate,
      },
    })
      .populate("grade")
      .populate("subject");
    response.success(records, "Classwork fetched successfully", 200);
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

export const getSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const student = await Student.findOne(
      { userID: id },
      { subjects: 1 }
    ).populate("subjects");
    if (!student) {
      return response.notFound("Student not found");
    }

    response.success(student.subjects, "Subjects fetched successfully");
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

export const updateStudentSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const { subjects } = req.body;

    const validate = validateSchema(updateSubjectsSchema, { subjects });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const student = await Student.findOneAndUpdate(
      { userID: id },
      { subjects, lastUpdatedSubjects: new Date() },
      { new: true }
    );

    if (!student) {
      return response.notFound("Student not found");
    }

    response.success(student, "Subjects updated successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getStudentSubjects = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const student = await Student.findOne({ userID: id }).lean();
    if (!student) {
      return response.notFound("Student not found");
    }

    const subjects = await ConnectedSubject.find(
      {
        states: { $in: [student?.state] },
        grades: { $in: [student?.grade] },
        school: student?.school,
      },
      { subject: 1 }
    ).populate("subject");

    const allSubjects = subjects.map((subject) => subject.subject);

    response.success(allSubjects, "Subjects fetched successfully");
  } catch (error) {
    console.log(error);
    response.error("Internal Server Error");
  }
};

export const updateOnlineStatus = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const { status } = req.query;
    const userId = id;

    if (status !== "online" && status !== "offline") {
      return response.badRequest(
        "Invalid status must be 'online' or 'offline'"
      );
    }

    if (status === "offline") {
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastOnline: new Date(),
      });
    }

    if (status === "online") {
      await User.findByIdAndUpdate(userId, {
        isOnline: true,
      });
    }
    response.success({}, `User status updated to ${status}`);
  } catch (error) {
    console.log(error);
    response.error(error.message || "Internal Server Error");
  }
};
