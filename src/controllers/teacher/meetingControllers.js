import axios from "axios";
import ApiResponse from "../../utils/ApiResponse.js";
import { BASE_URL } from "../../constants/environment.js";
import { validateSchema } from "../../helpers/validators.js";
import { meetingSchema } from "../../utils/validationSchemas.js";
import Student from "../../models/studentModel.js";
import Group from "../../models/groupModel.js";
import Meeting from "../../models/meetingModel.js";
import Teacher from "../../models/teacherModel.js";
import {
  getCurrentTimeWithOffset,
  getMeetingId,
  getZoomAccessToken,
  isAvailable,
} from "../../helpers/index.js";

export const createMeeting = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user;
    const teacher = await Teacher.findOne({ userID: _id }, { _id: 1 });
    const { student_id, group_id, type, date, time, subject_id } = req.body;

    let title = "Individual Meeting";
    // Validate request body
    const validate = validateSchema(meetingSchema, {
      student_id,
      group_id,
      type,
      date,
      time,
      subject_id,
    });

    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    const duration = 90;
    const payload = {
      type: validate?.value.type,
      date: validate?.value.date,
      time: validate?.value.time,
      meeting_time: `${date}T${time}:00Z`,
      teacherID: teacher?._id,
      duration,
    };

    if (type === "individual") {
      const student = await Student.findOne(
        { _id: student_id },
        { school: 1, grade: 1, availability: 1 }
      );
      if (!student) {
        return response.notFound("Student not found");
      }
      // Check availability using the Availability model
      const availability = student?.availability;

      if (!availability || !isAvailable(availability, date, time)) {
        return response.badRequest(
          "Student is not available at the given date and time."
        );
      }

      payload.school = student.school;
      payload.grade = student.grade;
      payload.subject = subject_id;
      payload.studentID = validate?.value.student_id;
    }

    if (type === "group") {
      title = "Group Meeting";
      const group = await Group.findOne(
        { _id: group_id },
        { school: 1, grade: 1, subject: 1, availability: 1, students: 1 }
      );

      if (!group) {
        return response.notFound("Group not found");
      }

      // Check group's availability directly from the availability field
      if (!isAvailable(group.availability, date, time)) {
        return response.badRequest(
          "Group is not available at the given date and time."
        );
      }

      payload.school = group.school;
      payload.grade = group.grade;
      payload.subject = group.subject;
      payload.groupID = validate?.value.group_id;
      payload.studentIDs = group.students;
    }

    // // Fetch Zoom access token
    const access_token = await getZoomAccessToken();
    const headers = {
      Authorization: `Bearer ${access_token}`,
      "Content-Type": "application/json",
    };

    // Create meeting via Zoom API
    const meetingData = {
      topic: title,
      type: 2,
      start_time: `${date}T${time}:00Z`,
      duration: duration,
      pre_schedule: true,
      timezone: "Europe/Berlin",
    };

    const meetingResponse = await axios.post(
      `${BASE_URL}/users/me/meetings`,
      meetingData,
      { headers }
    );

    if (meetingResponse.status !== 201) {
      return response.error("Failed to create meeting");
    }

    const responseData = meetingResponse.data;
    payload.meeting_id = responseData.id;

    // Save meeting to the database
    const meeting = new Meeting(payload);
    await meeting.save();

    if (!meeting) {
      return response.error("Failed to create meeting");
    }

    response.success(meeting, "Meeting Created successfully");
  } catch (error) {
    console.log(error);
    response.error(error.message);
  }
};

export const startMeeting = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { _id } = req.user;
    const teacher = await Teacher.findOne({ userID: _id });
    const meeting = await Meeting.findOne({
      _id: id,
      teacherID: teacher?._id,
    });
    if (!meeting) {
      return response.notFound("Meeting not found");
    }

    const now = new Date();
    if (now < new Date(meeting.meeting_time)) {
      return response.badRequest("Meeting time has not been reached yet");
    }

    if (meeting.meeting_id) {
      console.log("Meeting Already Created");

      const access_token = await getZoomAccessToken();
      const headers = {
        Authorization: `Bearer ${access_token}`,
        "Content-Type": "application/json",
      };

      const meetingResponse = await axios.get(
        `${BASE_URL}/meetings/${meeting?.meeting_id}`,
        { headers }
      );

      return response.success(
        { start_url: meetingResponse?.data?.start_url },
        "Meeting started successfully"
      );
    }

    if (meeting.type === "group") {
      const group = await Group.findById(meeting.groupID);

      if (group) {
        // Update completed lessons for each student
        const students = await Student.find({
          _id: { $in: meeting.studentIDs },
        });
        students.forEach(async (student) => {
          const subjectTariff = student.tariff.find((t) =>
            t.subject.equals(meeting.subject)
          );
          if (subjectTariff) {
            subjectTariff.groupLessons.completed += 1;
            await student.save();
          }
        });
      }
    } else if (meeting.type === "individual") {
      // Update completed lessons for the individual student
      const student = await Student.findById(meeting.studentID);
      if (student) {
        const subjectTariff = student.tariff.find((t) =>
          t.subject.equals(meeting.subject)
        );

        if (subjectTariff) {
          subjectTariff.individualLessons.completed += 1;
          await student.save();
        }
      }
    }

    teacher.tariff.completed += 2;
    await teacher.save();

    const meetingDate = new Date(meeting.meeting_time);
    const year = meetingDate.getFullYear();
    const month = String(meetingDate.getMonth() + 1).padStart(2, "0");
    const day = String(meetingDate.getDate()).padStart(2, "0");
    const hours = String(meetingDate.getHours()).padStart(2, "0");
    const minutes = String(meetingDate.getMinutes()).padStart(2, "0");
    const seconds = String(meetingDate.getSeconds()).padStart(2, "0");

    const formattedDate = `${year}-${month}-${day}`;
    const formattedTime = `${hours}:${minutes}:${seconds}`;
    const meetingResp = await getMeetingId(formattedDate, formattedTime);
    meeting.meeting_id = meetingResp?.id;
    await meeting.save();
    response.success(
      { start_url: meetingResp?.start_url },
      "Meeting started successfully"
    );
  } catch (error) {
    console.log(error);
    response.error(error.message);
  }
};

export const getTeacherMeetings = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { _id } = req.user;
    const teacher = await Teacher.findOne({ userID: _id }, { _id: 1 });
    if (!teacher) {
      return response.notFound("Student not found");
    }
    const { type, start_date, end_date } = req.query; // Added startDate and endDate for filtering

    let query = {
      teacherID: teacher?._id,
    };
    const timezone = req?.headers["x-timezone"] || "UTC";
    const now = getCurrentTimeWithOffset(timezone);

    if (type === "past") {
      // Past meetings: end time (meeting_time + duration) is less than now
      query.$and = [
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
      ];
    } else {
      // Upcoming meetings:
      // 1. meeting_time is greater than now (hasn't started yet), OR
      // 2. meeting_time is less than or equal to now (started) but end time (meeting_time + duration) is greater than now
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
      .sort({ createdAt: -1 })
      .populate("subject")
      .populate("grade")
      .populate("school")
      .populate("groupID", "-availability")
      .populate("studentID", "-availability");
    response.success(meetings, "Meetings fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getMeetingsById = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { id } = req.params;
    const { _id } = req.user;
    const teacher = await Teacher.findOne({ userID: _id }, { _id: 1 });
    if (!teacher) {
      return response.notFound("Teacher not found");
    }
    const meeting = await Meeting.findOne(
      {
        _id: id,
        teacherID: teacher._id,
      },
      { meeting_id: 0 }
    ).populate("teacherID");
    if (!meeting) {
      return response.notFound("Meeting not found");
    }
    response.success(meeting, "Meeting fetched successfully");
  } catch (error) {
    response.error(error.message);
  }
};
