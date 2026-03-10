import Document from "../../models/documentModel.js";
import Student from "../../models/studentModel.js";
import ApiResponse from "../../utils/ApiResponse.js";

export const uploadDocument = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const student = await Student?.findOne({ userID: id });
    const { title, message, teacher, subject } = req.body;
    const documentUrl = req.files?.file[0]?.url;
    const document = new Document({
      title,
      documentUrl,
      student: student?._id,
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

export const getDocuments = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  const { page = 1, limit, search = "" } = req.query;

  try {
    const student = await Student.findOne({ userID: id });
    if (!student) return response.error("Student not found", 404);

    const query = {
      student: student._id,
      ...(search && {
        title: { $regex: search, $options: "i" },
      }),
    };

    const totalDocuments = await Document.countDocuments(query);

    let documentQuery = Document.find(query)
      .populate("subject")
      .populate("teacher", "firstName lastName profileImage")
      .sort({ createdAt: -1 });

    // Apply pagination only if `limit` is provided
    if (limit) {
      documentQuery = documentQuery
        .skip((page - 1) * Number(limit))
        .limit(Number(limit));
    }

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
    const student = await Student?.findOne({ userID: id });
    const { id: docId } = req.params;
    const document = await Document.findOne({
      student: student?._id,
      _id: docId,
    })
      .populate("teacher", "firstName lastName profileImage")
      .populate("subject");
    response.success(document, "Document fetched successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const uploadAttachment = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const files = req?.files?.files;
    if (!files) {
      return response.badRequest("No file found");
    }
    response.success(files, "Attachment added successfully", 201);
  } catch (error) {
    response.error(error?.message);
  }
};

export const markasCompleted = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const student = await Student?.findOne({ userID: id });
    const { id: docId } = req.params;
    const document = await Document.findOneAndUpdate(
      {
        student: student?._id,
        _id: docId,
      },
      {
        isCompleted: true,
        status: "completed",
      },
      { new: true }
    );
    response.success(document, "Document marked as completed", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const deleteDocument = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const student = await Student?.findOne({ userID: id });
    const { id: docId } = req.params;
    const doc = await Document.findOneAndDelete({
      student: student?._id,
      _id: docId,
    });
    if (!doc) {
      return response.notFound("Document not found");
    }
    response.success(null, "Document deleted successfully", 200);
  } catch (error) {
    console.log(error);

    response.error(error?.message);
  }
};

export const markasPending = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.user;
  try {
    const student = await Student.findOne({ userID: id });
    const { id: docId } = req.params;
    const document = await Document.findOneAndUpdate(
      {
        student: student?._id,
        _id: docId,
      },
      {
        status: "pending",
        isCompleted: false,
      },
      { new: true }
    )
      .populate("student", "userID profileImage")
      .populate("teacher", "userID profileImage");

    if (!document) {
      return response.notFound("Document not found");
    }

    response.success(document, "Document marked as pending", 200);
  } catch (error) {
    response.error(error?.message);
  }
};
