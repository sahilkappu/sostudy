import SchoolWork from "../../models/schoolWorkModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import { schoolWorkSchema } from "../../utils/validationSchemas.js";
import { validateSchema } from "../../helpers/validators.js";
import { deleteFile } from "../../utils/index.js";
import mongoose from "mongoose";

export const uploadSchoolWork = async (req, res) => {
  const response = new ApiResponse(res);
  const { subject, dueDate } = req.body;

  try {
    const userId = req.user?._id;
    const validate = validateSchema(schoolWorkSchema, {
      subject,
    });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }
    if (!req.files?.file) {
      return response.badRequest("Schoolwork image is required");
    }

    // Check if the file is an image

    const file = req.files?.file?.at(0);

    const ext = file?.name?.split(".")?.pop();
    const validImageTypes = ["jpeg", "png", "jpg"];
    if (!validImageTypes.includes(ext)) {
      if (req.files?.file && req.files?.file[0]?.url) {
        await deleteFile(req.files?.file[0]?.url);
      }
      return response.badRequest("Only jpg/png files are allowed");
    }

    const classWork = await SchoolWork.create({
      studentId: userId,
      file: req.files?.file[0]?.url,
      subject,
      dueDate,
    });

    response.success(classWork, "Schoolwork uploaded successfully");
  } catch (error) {
    console.log(error);

    if (req.files?.file && req.files?.file[0]?.url) {
      await deleteFile(req.files?.file[0]?.url);
    }
    response.error(error?.message);
  }
};

/************** Get Classwork *****************/
export const getSchoolWork = async (req, res) => {
  const response = new ApiResponse(res);
  const user = req.user;

  try {
    const schoolWorks = await SchoolWork.find({ studentId: user._id })
      .populate("subject")
      .select("file subject createdAt")
      .lean()
      .sort({ createdAt: -1 });

    const getMonthAndYear = (date) => {
      const d = new Date(date);
      return {
        month: d.toLocaleDateString("en-US", { month: "long" }),
        year: d.getFullYear(),
      };
    };

    const subjectMap = new Map();

    for (const work of schoolWorks) {
      const subject = work.subject;
      if (!subject || !subject._id) continue;

      const subjectKey = subject._id.toString();
      const { month, year } = getMonthAndYear(work.createdAt);

      if (!subjectMap.has(subjectKey)) {
        subjectMap.set(subjectKey, {
          subject,
          files: {},
        });
      }

      const entry = subjectMap.get(subjectKey);
      const monthYearKey = `${year}-${month}`;

      if (!entry.files[monthYearKey]) {
        entry.files[monthYearKey] = [];
      }

      // 🔥 PUSH WITH UPLOAD DATE
      entry.files[monthYearKey].push({
        url: work.file,
        uploadDate: work.createdAt,
      });
    }

    // Format output
    const result = Array.from(subjectMap.values()).map((entry) => ({
      subject: entry.subject,
      files: Object.entries(entry.files).map(([monthYear, data]) => {
        const [year, month] = monthYear.split("-");
        return { year: Number(year), month, data };
      }),
    }));

    response.success(result, "Schoolwork fetched successfully");
  } catch (error) {
    console.log(error);
    response.error(error?.message);
  }
};
