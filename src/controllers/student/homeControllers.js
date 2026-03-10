import mongoose from "mongoose";
import Student from "../../models/studentModel.js";
import ApiResponse from "../../utils/ApiResponse.js";
import Meeting from "../../models/meetingModel.js";
import Teacher from "../../models/teacherModel.js";
import { getCurrentTimeWithOffset } from "../../helpers/index.js";
import Document from "../../models/documentModel.js";

export const getSkillMap = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const skillMapData = [
      {
        value: 95,
        label: "Mathematik",
      },
      {
        value: 90,
        label: "Deutsch",
      },
      {
        value: 80,
        label: "Chemie",
      },
      {
        value: 70,
        label: "Biology",
      },
      {
        value: 65,
        label: "Politik",
      },
      {
        value: 60,
        label: "Französisch",
      },
    ];
    response.success(skillMapData, "Skill Map Data fetched Succesfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const getCompletedExams = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const completedExams = [
      {
        name: "John Doe",
        subject: "Mathematik",
      },
      {
        name: "John Doe",
        subject: "Biology",
      },
      {
        name: "John Doe",
        subject: "Chemie",
      },
      {
        name: "John Doe",
        subject: "Politik",
      },
    ];
    response.success(completedExams, "Exam Data fetched Succesfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const getTutors = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;
    const student = await Student.findOne(
      { userID: id },
      { assigned_teachers: 1 }
    ).populate({
      path: "assigned_teachers.teacher",
      select:
        "-userID -availability -assigned_teachers -approved -tariff -school -grade -state -createdAt -updatedAt -__v",
      populate: {
        path: "subjects.subject subjects.school subjects.grade", // Populate nested fields
      },
    });

    if (!student) {
      return response.notFound("Student not found");
    }
    const teachers = student.assigned_teachers.map(
      (teacher) => teacher.teacher
    );
    response.success(teachers, "Tutors fetched Succesfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};
export const getTutorDetails = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.user;

    const student = await Student.findOne({ userID: id }, { _id: 1 });
    const { tid } = req.params;

    const teacher = await Teacher.findOne(
      { _id: tid },
      { assigned_students: 0, availability: 0 }
    ).populate("subjects.subject");

    const timezone = req?.headers["x-timezone"] || "UTC";
    const now = getCurrentTimeWithOffset(timezone);

    if (!teacher) {
      return response.notFound("Teacher not found");
    }

    // Base query to match student-specific meetings
    const baseQuery = {
      teacherID: tid,
      $or: [
        { studentID: student._id }, // Single student case
        { studentIDs: { $in: [student._id] } }, // Multiple students case
      ],
    };

    // Query for past meetings
    const pastQuery = {
      ...baseQuery,
      $and: [
        {
          $expr: {
            $lt: [
              {
                $add: [
                  "$meeting_time",
                  {
                    $cond: [
                      { $eq: ["$type", "group"] }, // If type is group
                      90 * 60 * 1000, // 90 minutes in milliseconds
                      45 * 60 * 1000, // Otherwise, 45 minutes
                    ],
                  },
                ],
              },
              now,
            ],
          },
        },
      ],
    };

    // Query for upcoming meetings
    const upcomingQuery = {
      ...baseQuery,
      $and: [
        {
          $or: [
            { meeting_time: { $gt: now } }, // Hasn't started yet
            {
              $and: [
                { meeting_time: { $lte: now } }, // Started but hasn't ended yet
                {
                  $expr: {
                    $gt: [
                      {
                        $add: [
                          "$meeting_time",
                          {
                            $cond: [
                              { $eq: ["$type", "group"] }, // If type is group
                              90 * 60 * 1000, // 90 minutes in milliseconds
                              45 * 60 * 1000, // Otherwise, 45 minutes
                            ],
                          },
                        ],
                      },
                      now,
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    };

    // Fetch past and upcoming meetings
    const [pastMeetings, upcomingMeetings] = await Promise.all([
      Meeting.find(pastQuery, { meeting_id: 0 })
        .populate("teacherID", "-availability -assigned_students")
        .populate("subject")
        .populate("studentID", "-availability"),
      Meeting.find(upcomingQuery, { meeting_id: 0 })
        .populate("teacherID", "-availability -assigned_students")
        .populate("subject")
        .populate("studentID", "-availability"),
    ]);

    const documents = await Document.find({
      teacher: tid,
      student: student._id,
    })
      .populate("subject")
      .populate("teacher", "-availability -assigned_students")
      .populate("student", "-availability -assigned_teachers");

    response.success(
      {
        tutor: teacher,
        upcomingMeetings,
        pastMeetings,
        documents,
      },
      "Tutor Details fetched Succesfully",
      200
    );
  } catch (error) {
    response.error(error?.message);
  }
};

export const getKnowledgeLevel = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    response.success(
      {
        knowledge_level: 25,
      },
      "Knowlegde level calculated successfully"
    );
  } catch (error) {
    response.error(error?.message);
  }
};

export const generateFlashCard = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const flashCard = {
      title: "Capital of Germany",
      tags: ["Geography", "Information"],
      progress: 50,
    };
    response.success(flashCard, "Flash Card generated successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

export const getFlashCards = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const flashCards = [
      {
        title: "Capital of Germany",
        tags: ["Geography", "Information"],
        progress: 50,
      },
      {
        title: "Capital of France",
        tags: ["Geography", "Information"],
        progress: 40,
      },
      {
        title: "Capital of Italy",
        tags: ["Geography", "Information"],
        progress: 30,
      },
      {
        title: "Capital of Spain",
        tags: ["Geography", "Information"],
        progress: 20,
      },
    ];
    response.success(flashCards, "Flash Cards fetched successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};

// ################# Get Todos #################
export const getTodos = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const todos = [
      {
        title: "Exam Simulation",
        subtitle: "Tiere & Haustiere",
        subject: {
          name: "English",
          image: "https://www.google.com",
        },
        duration: 50,
      },
      {
        title: "Flashcards",
        subtitle: "Tiere & Haustiere",
        tags: {
          name: "English",
          image: "https://www.google.com",
        },
        duration: 40,
      },
      {
        title: "Exam Simulation",
        subtitle: "Tiere & Haustiere",
        tags: {
          name: "English",
          image: "https://www.google.com",
        },
        duration: 30,
      },
    ];
    response.success(todos, "Todos fetched successfully", 200);
  } catch (error) {
    response.error(error?.message);
  }
};
