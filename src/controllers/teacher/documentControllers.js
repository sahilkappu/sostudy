import Document from "../../models/documentModel.js";
import Teacher from "../../models/teacherModel.js";
import { sendPushNotification } from "../../services/notifications.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const uploadDocument = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const { title, message, teacher, subject } = req.body;
    const documentUrl = req.files?.file?.url;
    const document = new Document({
      title,
      documentUrl,
      student: id,
      message,
      teacher,
      subject,
    });
    await document.save();
    response.success(document, "Document created successfully", 201);
  } catch (error) {
    response.error(error?.message);
  }
};

// export const getDocuments = async (req, res) => {
//   const response = new ApiResponse(res);
//   const { id } = req.user;
//   try {
//     const teacher = await Teacher.findOne({ userID: id });
//     const documents = await Document.find({ teacher: teacher?._id })
//       .populate("subject")
//       .populate("student", "studentFirstName studentLastName profileImage");
//     response.success(documents, "Documents fetched successfully", 200);
//   } catch (error) {
//     response.error(error?.message);
//   }
// };

export const getDocuments = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  const { page = 1, limit = 10, search = "" } = req.query;

  try {
    const teacher = await Teacher.findOne({ userID: id });
    if (!teacher) return response.error("Teacher not found", 404);

    const query = {
      teacher: teacher._id,
      ...(search && {
        title: { $regex: search, $options: "i" },
      }),
    };

    const totalDocuments = await Document.countDocuments(query);

    let documentQuery = Document.find(query)
      .populate("subject")
      .populate("teacher", "firstName lastName profileImage")
      .populate("student", "studentFirstName studentLastName profileImage")
      .skip((page - 1) * Number(limit))
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const documents = await documentQuery;

    response.success(
      {
        data: documents,
        totalPages: limit ? Math.ceil(totalDocuments / limit) : 1,
        currentPage: Number(page),
      },
      "Documents fetched successfully",
      200
    );
  } catch (error) {
    response.error(error?.message);
  }
};

export const getSingleDocument = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const teacher = await Teacher.findOne({ userID: id });
    const { id: docId } = req.params;
    const document = await Document.findOne({
      teacher: teacher?._id,
      _id: docId,
    })
      .populate("student", "studentFirstName studentLastName profileImage")
      .populate("subject");
    response.success(document, "Document fetched successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const uploadAttachment = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const files = req.files?.files;
    if (!files) {
      return response.badRequest("No files uploaded");
    }
    response.success(files, "Attachment added successfully", 201);
  } catch (error) {
    response.error(error?.message);
  }
};

export const markasAnswered = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const teacher = await Teacher.findOne({ userID: id });
    const { id: docId } = req.params;
    const document = await Document.findOneAndUpdate(
      {
        teacher: teacher?._id,
        _id: docId,
      },
      {
        status: "answered",
        isCompleted: false,
      },
      { new: true }
    )
      .populate("student", "userID profileImage")
      .populate("teacher", "userID profileImage");

    await sendPushNotification(
      document?.student?.userID?.toString(),
      `${teacher?.firstName} ${teacher?.lastName} reviewed your document`,
      "Your document has been marked as answered.",
      "document",
      {
        id: document?.teacher?.userID?.toString(),
        profile: document?.teacher?.profileImage
          ? document?.teacher?.profileImage
          : null,
      },
      {
        documentId: document?._id.toString(),
        documentTitle: document?.title,
      }
    );

    if (!document) {
      return response.notFound("Document not found");
    }

    response.success(document, "Document marked as pending", 200);
  } catch (error) {
    response.error(error?.message);
  }
};
