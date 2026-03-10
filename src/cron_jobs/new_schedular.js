import axios from "axios";
import { getMeetingId, getZoomAccessToken } from "../helpers/index.js";
import Group from "../models/groupModel.js";
import Meeting from "../models/meetingModel.js";
import { BASE_URL } from "../constants/environment.js";

const weeksToPlan = 1;

const title = "Sostudy Meeting";

export async function StudentMettingsScheduler() {
  console.log("Scheduler started...");
  try {
    const groups = await Group.find({})
      .populate({
        path: "students",
        model: "Student",
      })
      .populate("subject")
      .populate("school")
      .populate("grade")
      .populate("teacherId");

    if (!groups.length) {
      console.log("No groups found to schedule meetings.");
      return;
    }

    for (const group of groups) {
      const students = group.students;
      if (!students.length) {
        console.log(`No students in group ${group._id}`);
        continue;
      }

      const approvedStudents = students.filter((s) => s.premium === "approved");

      if (approvedStudents.length !== students.length) {
        console.log(
          `Skipping group ${group._id} because not all students are premium approved.`
        );
        continue;
      }

      for (let week = 0; week < weeksToPlan; week++) {
        for (let day = 0; day < 7; day++) {
          const availability = findCommonAvailabilityForDay(
            approvedStudents,
            day
          );

          if (!availability) {
            console.log(
              `No common availability for group ${group._id} on day ${day}`
            );
            // Even if no group meeting, try individual meetings
            await tryScheduleIndividualMeetings(
              group,
              approvedStudents,
              day,
              week
            );
            continue;
          }

          const meetingDate = getDateFromToday(day, week);

          // Check for existing group meeting
          const existingGroupMeeting = await Meeting.findOne({
            date: meetingDate,
            groupID: group._id,
            type: "group",
          });

          if (existingGroupMeeting) {
            console.log(
              `Group meeting already exists for ${group._id} on ${meetingDate}`
            );
            continue;
          }

          await createGroupMeeting(
            group,
            approvedStudents,
            meetingDate,
            availability
          );

          // Always try to schedule individual meetings
          await tryScheduleIndividualMeetings(
            group,
            approvedStudents,
            day,
            week,
            availability
          );
        }
      }
    }

    console.log("Scheduler finished ✅");
  } catch (error) {
    console.error("Scheduler error:", error);
  }
}

async function tryScheduleIndividualMeetings(
  group,
  students,
  day,
  week,
  groupAvailability = null
) {
  const meetingDate = getDateFromToday(day, week);

  // If we have group availability, use that time slot
  // Otherwise find individual availability for each student
  const timeSlot = groupAvailability ? groupAvailability.from : null;

  for (const student of students) {
    // Check for existing individual meeting at this time
    const existingMeeting = await Meeting.findOne({
      date: meetingDate,
      studentIDs: student._id,
      type: "individual",
      subject: group.subject._id,
      ...(timeSlot && { time: timeSlot }),
    });

    if (existingMeeting) {
      console.log(
        `Individual meeting already exists for student ${student._id}`
      );
      continue;
    }

    // Determine availability - use group time if available, otherwise student's own availability
    let availability = groupAvailability;
    if (!availability) {
      const studentAvailability = student.availability?.find(
        (a) => a.day === day
      );
      if (!studentAvailability) continue;
      availability = studentAvailability;
    }

    await createIndividualMeeting(group, student, meetingDate, availability);
  }
}

async function createGroupMeeting(group, students, meetingDate, availability) {
  const formattedDate = formatDate(meetingDate);

  if (!group.teacherId) {
    console.log(`Group ${group._id} has no teacher assigned`);
    return;
  }

  const payload = {
    teacherID: group.teacherId,
    studentIDs: students.map((s) => s._id),
    groupID: group._id,
    type: "group",
    date: meetingDate,
    time: availability.from,
    meeting_time: `${formattedDate}T${availability.from}:00Z`,
    subject: group.subject?._id,
    school: group.school?._id,
    grade: group.grade?._id,
    duration: 90,
  };

  try {
    for (const student of students) {
      const studentDoc = await student.constructor.findById(student._id);
      const tariff = studentDoc.tariff.find(
        (t) =>
          String(t.subject?.toString()) ===
          String(group.subject._id?.toString())
      );

      if (
        !tariff?.groupLessons ||
        tariff.groupLessons.total <= (tariff.groupLessons.completed || 0)
      ) {
        console.log(`Student ${student._id} has no group lessons remaining`);
        return;
      }
    }

    // const access_token = await getZoomAccessToken();
    // const headers = {
    //   Authorization: `Bearer ${access_token}`,
    //   "Content-Type": "application/json",
    // };

    // const meetingData = {
    //   topic: title,
    //   type: 2,
    //   start_time: `${formattedDate}T${availability.from}:00Z`,
    //   duration: 90,
    //   pre_schedule: true,
    //   timezone: "Europe/Berlin",
    // };

    // const meetingResponse = await axios.post(
    //   `${BASE_URL}/users/me/meetings`,
    //   meetingData,
    //   { headers }
    // );

    // if (meetingResponse.status !== 201) {
    //   throw new Error("Failed to create Zoom meeting");
    // }

    // payload.meeting_id = meetingResponse.data.id;
    // payload.meeting_id = 456;
    payload.meeting_id = await getMeetingId(formattedDate, availability.from);
    const meeting = await Meeting.create(payload);

    // Update group lessons count
    await Promise.all(
      students.map(async (student) => {
        const studentDoc = await student.constructor.findById(student._id);
        const tariff = studentDoc.tariff.find(
          (t) =>
            String(t.subject?.toString()) ===
            String(group.subject._id?.toString())
        );

        if (tariff?.groupLessons) {
          tariff.groupLessons.completed =
            (tariff.groupLessons.completed || 0) + 1;
          await studentDoc.save();
        }
      })
    );

    console.log(
      `Group meeting created for group ${group._id} on ${meetingDate}`
    );
    return meeting;
  } catch (error) {
    console.error(
      `Failed to create group meeting for group ${group._id}:`,
      error
    );
    throw error;
  }
}

async function createIndividualMeeting(
  group,
  student,
  meetingDate,
  availability
) {
  const formattedDate = formatDate(meetingDate);

  const payload = {
    teacherID: group.teacherId,
    studentID: student._id,
    groupID: group._id,
    type: "individual",
    date: meetingDate,
    time: availability.from,
    meeting_time: `${formattedDate}T${availability.from}:00Z`,
    subject: group.subject?._id,
    school: group.school?._id,
    grade: group.grade?._id,
    duration: 90,
  };

  try {
    const studentDoc = await student.constructor.findById(student._id);
    const tariff = studentDoc.tariff.find(
      (t) =>
        String(t.subject?.toString()) === String(group.subject._id?.toString())
    );

    if (
      !tariff?.individualLessons ||
      tariff.individualLessons.total <=
        (tariff.individualLessons.completed || 0)
    ) {
      console.log(`Student ${student._id} has no individual lessons remaining`);
      return;
    }

    // const access_token = await getZoomAccessToken();
    // const headers = {
    //   Authorization: `Bearer ${access_token}`,
    //   "Content-Type": "application/json",
    // };

    // const meetingData = {
    //   topic: `${title} - Individual`,
    //   type: 2,
    //   start_time: `${formattedDate}T${availability.from}:00Z`,
    //   duration: 90,
    //   pre_schedule: true,
    //   timezone: "Europe/Berlin",
    // };

    // const meetingResponse = await axios.post(
    //   `${BASE_URL}/users/me/meetings`,
    //   meetingData,
    //   { headers }
    // );

    // if (meetingResponse.status !== 201) {
    //   throw new Error("Failed to create Zoom meeting");
    // }

    // payload.meeting_id = meetingResponse.data.id;
    // payload.meeting_id = 123;
    payload.meeting_id = await getMeetingId(formattedDate, availability.from);
    const meeting = await Meeting.create(payload);

    // Update individual lessons count
    tariff.individualLessons.completed =
      (tariff.individualLessons.completed || 0) + 1;
    await studentDoc.save();

    console.log(
      `Individual meeting created for student ${student._id} on ${meetingDate}`
    );
    return meeting;
  } catch (error) {
    console.error(
      `Failed to create individual meeting for student ${student._id}:`,
      error
    );
    throw error;
  }
}

function formatDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(date.getDate()).padStart(2, "0")}`;
}

function getDateFromToday(targetDay, weekOffset = 0) {
  const today = new Date();
  const todayDay = today.getDay();
  let diff = targetDay - todayDay;
  if (diff < 0) diff += 7;
  const totalDays = diff + weekOffset * 7;
  const targetDate = new Date(today);
  targetDate.setDate(today.getDate() + totalDays);
  targetDate.setHours(0, 0, 0, 0);
  return targetDate;
}

function findCommonAvailabilityForDay(students, targetDay) {
  const dayAvailabilities = students.map((student) =>
    student.availability?.find((slot) => slot.day === targetDay)
  );

  // If any student doesn't have availability on the day
  if (dayAvailabilities.some((slot) => !slot)) {
    return null;
  }

  // Find the latest starting time and earliest ending time
  let latestFrom = "00:00";
  let earliestTo = "23:59";

  for (const slot of dayAvailabilities) {
    if (slot.from > latestFrom) latestFrom = slot.from;
    if (slot.to < earliestTo) earliestTo = slot.to;
  }

  // Convert time to minutes for comparison
  const [fromHour, fromMin] = latestFrom.split(":").map(Number);
  const [toHour, toMin] = earliestTo.split(":").map(Number);

  const fromMinutes = fromHour * 60 + fromMin;
  const toMinutes = toHour * 60 + toMin;

  // If overlap is less than 90 minutes, return null
  if (toMinutes - fromMinutes < 90) {
    return null;
  }

  // Return overlapping slot
  return {
    from: latestFrom,
    to: earliestTo,
  };
}

function calculateDuration(startTime, endTime) {
  const [startHours, startMinutes] = startTime.split(":").map(Number);
  const [endHours, endMinutes] = endTime.split(":").map(Number);

  const startTotal = startHours * 60 + startMinutes;
  const endTotal = endHours * 60 + endMinutes;

  return endTotal - startTotal;
}
