import ApiResponse from "../../utils/ApiResponse.js";
import Meeting from "../../models/meetingModel.js";
import Student from "../../models/studentModel.js";
import {
  getCurrentTimeWithOffset,
  getZoomAccessToken,
} from "../../helpers/index.js";
import { BASE_URL } from "../../constants/environment.js";
import axios from "axios";

export const getMeetings = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user; // User ID from auth middleware
    const { type, start_date, end_date } = req.query; // Query parameters

    // Find the student's ID
    const student = await Student.findOne({ userID: _id }, { _id: 1 });
    if (!student) {
      return response.notFound("Student not found");
    }

    const timezone = req?.headers["x-timezone"] || "UTC";
    const now = getCurrentTimeWithOffset(timezone);

    // Base query to match student-specific meetings
    let query = {
      $or: [{ studentID: student._id }, { studentIDs: { $in: [student._id] } }],
    };

    if (type === "past") {
      // Past meetings: end time (meeting_time + 90 minutes) is less than now
      query.$and = [
        {
          $expr: {
            $lt: [
              {
                $add: ["$meeting_time", 90 * 60 * 1000], // 90 minutes in milliseconds
              },
              now,
            ],
          },
        },
      ];
    } else {
      // Upcoming meetings:
      // 1. meeting_time is greater than now (hasn't started yet), OR
      // 2. meeting_time is less than or equal to now (started) but end time (meeting_time + 90 minutes) is greater than now
      query.$and = [
        {
          $or: [
            { meeting_time: { $gt: now } },
            {
              $and: [
                { meeting_time: { $lte: now } },
                {
                  $expr: {
                    $gt: [
                      {
                        $add: ["$meeting_time", 90 * 60 * 1000],
                      },
                      now,
                    ],
                  },
                },
              ],
            },
          ],
        },
      ];
    }

    // Apply start_date and end_date filters if provided
    if (start_date || end_date) {
      const dateFilter = {};
      if (start_date) {
        dateFilter.$gte = new Date(start_date);
      }
      if (end_date) {
        const endDate = new Date(end_date);
        endDate.setHours(23, 59, 59, 999);
        dateFilter.$lte = endDate;
      }

      query.$and.push({ meeting_time: dateFilter });
    }

    // Fetch meetings and populate teacher and subject references
    const meetings = await Meeting.find(query, { meeting_id: 0 })
      .populate("teacherID", "-availability -assigned_students")
      .populate("subject")
      .populate("studentID", "-availability")
      .populate("school")
      .populate("grade");

    response.success(meetings, "Meetings fetched successfully");
  } catch (error) {
    response.error(error.message || "An error occurred");
  }
};

export const joinMeeting = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;

    const meeting = await Meeting.findOne({
      _id: id,
    });
    if (!meeting) {
      return response.notFound("Meeting not found");
    }

    const now = new Date();
    if (now < new Date(meeting.meeting_time)) {
      return response.badRequest("Meeting time has not been reached yet");
    }

    if (!meeting.meeting_id) {
      return response.badRequest("Meeting is not started yet");
    }
    const access_token = await getZoomAccessToken();
    const headers = {
      Authorization: `Bearer ${access_token}`,
      "Content-Type": "application/json",
    };

    const meetingResponse = await axios.get(
      `${BASE_URL}/meetings/${meeting?.meeting_id}`,
      { headers }
    );
    response.success(
      { join_url: meetingResponse.data.join_url },
      "Meeting joined successfully"
    );
  } catch (error) {
    response.error(error.message);
  }
};

export const getSingleTeacherMeetings = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user; // User ID from auth middleware
    const { id } = req.params; // Teacher ID from params
    const { type } = req.query; // Query parameters

    // Find the student's ID
    const student = await Student.findOne({ userID: _id }, { _id: 1 });
    if (!student) {
      return response.notFound("Student not found");
    }

    const timezone = req?.headers["x-timezone"] || "UTC";
    const now = getCurrentTimeWithOffset(timezone);

    // Base query to match student-specific meetings
    let query = {
      teacherID: id,
      $or: [{ studentID: student._id }, { studentIDs: { $in: [student._id] } }],
    };

    if (type === "past") {
      // Past meetings: end time (meeting_time + 90 minutes) is less than now
      query.$and = [
        {
          $expr: {
            $lt: [
              {
                $add: ["$meeting_time", 90 * 60 * 1000], // 90 minutes in milliseconds
              },
              now,
            ],
          },
        },
      ];
    } else {
      // Upcoming meetings:
      // 1. meeting_time is greater than now (hasn't started yet), OR
      // 2. meeting_time is less than or equal to now (started) but end time (meeting_time + 90 minutes) is greater than now
      query.$and = [
        {
          $or: [
            { meeting_time: { $gt: now } },
            {
              $and: [
                { meeting_time: { $lte: now } },
                {
                  $expr: {
                    $gt: [
                      {
                        $add: ["$meeting_time", 90 * 60 * 1000],
                      },
                      now,
                    ],
                  },
                },
              ],
            },
          ],
        },
      ];
    }

    // Fetch meetings and populate teacher and subject references
    const meetings = await Meeting.find(query, { meeting_id: 0 })
      .populate("teacherID", "-availability -assigned_students")
      .populate("subject")
      .populate("studentID", "-availability")
      .populate("school")
      .populate("grade");

    response.success(meetings, "Meetings fetched successfully");
  } catch (error) {
    response.error(error.message || "An error occurred");
  }
};

export const rateMeeting = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { id: userId } = req.user;
    const { rating, comment } = req.body;
    if (rating < 1 && rating > 4) {
      return response.badRequest("Rating must be between 1 and 4");
    }
    const student = await Student.findOne({ userID: userId }, { _id: 1 });

    // Find the meeting
    const meeting = await Meeting.findById(id)
      .populate("teacherID", "-availability -assigned_students")
      .populate("subject")
      .populate("studentID", "-availability")
      .populate("school")
      .populate("grade");
    if (!meeting) {
      return response.notFound("Meeting not found");
    }

    // Check if the student already rated this meeting
    const existingRating = meeting.ratings.find(
      (rating) => rating.student?.toString() === student?._id?.toString()
    );
    if (existingRating) {
      return response.badRequest("You have already rated this meeting");
    }

    // Add the rating to the meeting
    meeting.ratings.push({
      student: student?._id?.toString(),
      rating,
      comment,
    });

    // Save the meeting with the new rating
    await meeting.save();
    response.success(meeting, "Meeting rated successfully");
  } catch (error) {
    console.log(error);
    response.error(error?.message);
  }
};

export const getMeetingsTest = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user; // User ID from auth middleware
    const { type, start_date, end_date } = req.query; // Query parameters

    // Find the student's ID
    const student = await Student.findOne({ userID: _id }, { _id: 1 });
    if (!student) {
      return response.notFound("Student not found");
    }

    const timezone = req?.headers["x-timezone"] || "UTC";
    const now = getCurrentTimeWithOffset(timezone);

    // Base query to match student-specific meetings
    // let query = {
    //   $or: [{ studentID: student._id }, { studentIDs: { $in: [student._id] } }],
    // };
    let query = {};

    if (type === "past") {
      // Past meetings: end time (meeting_time + 90 minutes) is less than now
      query.$and = [
        {
          $expr: {
            $lt: [
              {
                $add: ["$meeting_time", 90 * 60 * 1000], // 90 minutes in milliseconds
              },
              now,
            ],
          },
        },
      ];
    } else {
      // Upcoming meetings:
      // 1. meeting_time is greater than now (hasn't started yet), OR
      // 2. meeting_time is less than or equal to now (started) but end time (meeting_time + 90 minutes) is greater than now
      query.$and = [
        {
          $or: [
            { meeting_time: { $gt: now } },
            {
              $and: [
                { meeting_time: { $lte: now } },
                {
                  $expr: {
                    $gt: [
                      {
                        $add: ["$meeting_time", 90 * 60 * 1000],
                      },
                      now,
                    ],
                  },
                },
              ],
            },
          ],
        },
      ];
    }

    // Apply start_date and end_date filters if provided
    if (start_date || end_date) {
      const dateFilter = {};
      if (start_date) {
        dateFilter.$gte = new Date(start_date);
      }
      if (end_date) {
        const endDate = new Date(end_date);
        endDate.setHours(23, 59, 59, 999);
        dateFilter.$lte = endDate;
      }

      query.$and.push({ meeting_time: dateFilter });
    }

    // Fetch meetings and populate teacher and subject references
    const meetings = await Meeting.find(query, { meeting_id: 0 })
      .populate("teacherID", "-availability -assigned_students")
      .populate("subject")
      .populate("studentID", "-availability")
      .populate("school")
      .populate("grade");

    response.success(meetings, "Meetings fetched successfully");
  } catch (error) {
    response.error(error.message || "An error occurred");
  }
};
