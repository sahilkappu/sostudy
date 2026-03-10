// import { validateSchema } from "../../helpers/validators.js";
import ApiResponse from "../../utils/ApiResponse.js";
import Student from "../../models/studentModel.js";
import Teacher from "../../models/teacherModel.js";
import Meeting from "../../models/meetingModel.js";
import bcrypt from "bcryptjs";
import User from "../../models/userModel.js";
import { sendAccountApproved } from "../../services/emailService.js";
import { generatePassword } from "../../helpers/index.js";
import Group from "../../models/groupModel.js";
import { validateSchema } from "../../helpers/validators.js";
import { userTariffScehma } from "../../utils/validationSchemas.js";
import { db } from "../../config/firebase.js";
import mongoose from "mongoose";

export const getUsers = async (req, res) => {
  const response = new ApiResponse(res);
  const params = req.query;

  const { role, type, subjects, schools, states, grades, trial } = params;

  // Helper to parse comma-separated or array query params and convert to ObjectId
  const parseMultiObjectId = (val) => {
    if (!val) return [];
    let arr = [];
    if (Array.isArray(val)) arr = val;
    else if (typeof val === "string")
      arr = val
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
    else arr = [val];
    // Convert to ObjectId if not already
    return arr.map((v) => {
      if (typeof v === "object" && v instanceof mongoose.Types.ObjectId)
        return v;
      try {
        return new mongoose.Types.ObjectId(v);
      } catch {
        return v;
      }
    });
  };
  try {
    if (role === "student") {
      let query = {};
      // Premium type filter
      if (type === "approved") query.premium = "approved";
      else if (type === "pending") query.premium = "pending";
      // if type is 'all', do not set any premium filter (show all students, allow other filters)
      else query.premium = "not-applied";

      if (type === "all") {
        // Remove any premium filter for 'all' type
        delete query.premium;
      }

      // Multi-value filters (as ObjectId), only plural params
      const subjectsArr = parseMultiObjectId(subjects);
      const schoolsArr = parseMultiObjectId(schools);
      const statesArr = parseMultiObjectId(states);
      const gradesArr = parseMultiObjectId(grades);

      if (subjectsArr.length) query.subjects = { $in: subjectsArr };
      if (schoolsArr.length) query.school = { $in: schoolsArr };
      if (statesArr.length) query.state = { $in: statesArr };
      if (gradesArr.length) query.grade = { $in: gradesArr };

      let users = await Student.find(query)
        .populate({ path: "userID", select: "-password" })
        .populate("school")
        .populate("grade")
        .populate("state")
        .populate("subjects")
        .sort({ createdAt: -1 });

      // Trial filter (checks User.isTrialActive)
      if (trial !== undefined) {
        const trialBool = trial === "true";
        users = users.filter(
          (u) => u.userID && u.userID.isTrialActive === trialBool,
        );
      }

      return response.success(users, "Student retrieved successfully", 200);
    }

    if (role === "teacher") {
      let teacherQuery = {};
      // Approved filter
      if (type === "approved") teacherQuery.approved = true;
      else if (type === "pending") teacherQuery.approved = false;

      // Multi-value filters (as ObjectId), only plural params
      const subjectsArr = parseMultiObjectId(subjects);
      // Subject, School, Grade filter (inside subjects array)
      if (subjectsArr.length) {
        teacherQuery.subjects = { $elemMatch: {} };
        if (subjectsArr.length)
          teacherQuery.subjects.$elemMatch.subject = { $in: subjectsArr };
      }

      let users = await Teacher.find(teacherQuery)
        .populate({ path: "userID", select: "-password" })
        .populate("state")
        .populate({
          path: "subjects",
          populate: [
            { path: "subject", model: "Subject" },
            { path: "school", model: "School" },
            { path: "grade", model: "Grade" },
          ],
        })
        .sort({ createdAt: -1 });

      // Trial filter (checks User.isTrialActive)
      if (trial !== undefined) {
        const trialBool = trial === "true";
        users = users.filter(
          (u) => u.userID && u.userID.isTrialActive === trialBool,
        );
      }

      return response.success(users, "Teacher retrieved successfully", 200);
    }
    response.badRequest("Role Must be student or teacher");
  } catch (error) {
    console.log(error);

    res.status(500).json({
      status: "error",
      message: error.message,
    });
  }
};

export const approveTeacher = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    let teacher = await Teacher.findById(id);
    if (!teacher) {
      return response.notFound("Teacher not found");
    }
    if (teacher.approved) {
      return response.badRequest("Teacher already approved");
    }
    const password = generatePassword();
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.findOneAndUpdate(
      { _id: teacher.userID },
      { password: hashed, status: "active" },
    );
    if (!user) {
      return response.notFound("Teacher not found");
    }
    teacher.approved = true;
    await teacher.save();
    const name = `${teacher.firstName} ${teacher.lastName}`;
    sendAccountApproved(user.email, name, user.username, password);
    return response.success(teacher, "Teacher approved successfully", 200);
  } catch (error) {
    return response.error(error.message);
  }
};

export const approveStudent = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    let student = await Student.findOne({ _id: id });
    if (!student) {
      return response.notFound("Student not found");
    }
    if (student.premium === "approved") {
      return response.badRequest("Student already approved");
    }
    const user = await Student.findOneAndUpdate(
      {
        _id: id,
      },
      {
        premium: "approved",
        premiumStartDate: new Date(),
      },
    )
      .populate("school")
      .populate("grade");
    if (!user) {
      return response.notFound("Student not found");
    }

    return response.success(student, "student approved successfully", 200);
  } catch (error) {
    return response.error(error.message);
  }
};

export const updateTariff = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;

  try {
    const { tariff } = req.body;

    // Validate the incoming data
    const validate = validateSchema(userTariffScehma, { tariff });
    if (!validate.valid) {
      return response.badRequest(validate.errors);
    }

    // Map and prepare the updated tariff structure
    const updatedTariff = tariff.map((tar) => ({
      subject: tar.subject,
      groupLessons: { total: tar.groupLessons, completed: 0 },
      individualLessons: { total: tar.individualLessons, completed: 0 },
    }));

    const studentData = await Student.findOne(
      { _id: id },
      { premium: 1, availability: 1 },
    );
    if (!studentData) {
      return response.notFound("Student not found");
    }
    if (studentData?.premium !== "approved") {
      return response.badRequest("This student is not a premium user");
    }

    // Update the student's tariff and populate necessary fields
    const student = await Student.findOneAndUpdate(
      { _id: id },
      { tariff: updatedTariff },
      { new: true },
    )
      .populate("school")
      .populate("grade")
      .populate("state")
      .populate("tariff.subject");

    if (!student) {
      return response.notFound("Student not found");
    }

    const availability = studentData.availability;
    if (!availability || availability.length === 0) {
      return response.badRequest("Please update student availability first");
    }

    for (const tar of student.tariff) {
      const subjectId = new mongoose.Types.ObjectId(tar.subject);
      const schoolId = new mongoose.Types.ObjectId(student.school?._id);
      const gradeId = new mongoose.Types.ObjectId(student.grade?._id);

      // Find a teacher matching the criteria
      const teacher = await Teacher.findOne({
        subjects: {
          $elemMatch: {
            subject: subjectId,
            school: schoolId,
            grade: gradeId,
          },
        },
        "tariff.remaining": { $gte: tar.groupLessons.total },
      });

      const teacherAvailability = teacher?.availability || [];

      // Match groups based on school, grade, subject, and weeklySessions
      let groups = await Group.find({
        school: student.school?._id,
        grade: student.grade?._id,
        subject: tar.subject,
        weeklySessions: tar.groupLessons?.total,
      }).sort({ createdAt: 1 });

      // Strictly check availability for both student and teacher (if teacher exists)
      groups = groups.filter((group) => {
        return group.availability.every((groupAvailability) => {
          const matchesStudent = availability.some((studentAvailability) => {
            return (
              groupAvailability.day === studentAvailability.day &&
              groupAvailability.from >= studentAvailability.from &&
              groupAvailability.to <= studentAvailability.to
            );
          });

          const matchesTeacher = teacher
            ? teacherAvailability.some((teacherAvail) => {
                return (
                  groupAvailability.day === teacherAvail.day &&
                  groupAvailability.from >= teacherAvail.from &&
                  groupAvailability.to <= teacherAvail.to
                );
              })
            : true; // If no teacher, skip teacher availability check

          return matchesStudent && matchesTeacher;
        });
      });

      const title = `${student.school?.name}, Grade ${student?.grade?.name}, ${tar?.subject?.name}`;
      let group = groups.find((g) => g.students.length < 5);

      if (group) {
        // Add student to an existing group
        if (!group.students?.includes(id)) {
          group.students.push(id);
          if (teacher && !group.teacherId) {
            // Assign teacher to the group if not already assigned
            group.teacherId = teacher._id;

            // Deduct groupLessons value from teacher's remaining tariff
            const remainingUpdate =
              teacher.tariff.remaining - tar.groupLessons.total;
            await Teacher.updateOne(
              { _id: teacher._id },
              { $set: { "tariff.remaining": remainingUpdate } },
            );
          }
          await group.save();
        }
      } else {
        // Create a new group if no suitable group exists
        if (tar.groupLessons?.total > 0) {
          group = new Group({
            title,
            school: student.school?._id,
            grade: student.grade?._id,
            teacherId: teacher?._id || null, // Assign teacher if available
            subject: tar?.subject,
            students: [student._id],
            state: student.state?._id,
            weeklySessions: tar.groupLessons?.total,
            availability,
          });

          await group.save();

          // Deduct groupLessons value from teacher's remaining tariff if teacher is assigned
          if (teacher) {
            const remainingUpdate =
              teacher.tariff.remaining - tar.groupLessons.total;
            await Teacher.updateOne(
              { _id: teacher._id },
              { $set: { "tariff.remaining": remainingUpdate } },
            );
          }
        }
      }

      // Check if a chat for this group already exists in Firebase
      const firebaseGroupRef = db
        .collection("groups")
        .doc(group._id.toString());
      const firebaseGroupSnapshot = await firebaseGroupRef.get();

      if (!firebaseGroupSnapshot.exists) {
        // Create the Firebase group chat if it doesn't exist
        if (tar.groupLessons?.total > 0) {
          const firebaseGroup = {
            title,
            members: group?.students?.map((id) => id.toString()), // Convert IDs to strings for Firebase
            createdAt: new Date().toISOString(),
          };

          await firebaseGroupRef.set(firebaseGroup);
        }
      }
    }

    for (const tar of student.tariff) {
      const subjectId = new mongoose.Types.ObjectId(tar.subject?._id);
      const schoolId = new mongoose.Types.ObjectId(student.school?._id);
      const gradeId = new mongoose.Types.ObjectId(student.grade?._id);
      const stateId = new mongoose.Types.ObjectId(student.state?._id);
      // Find a teacher matching the criteria
      const teacher = await Teacher.findOne({
        subjects: {
          $elemMatch: {
            subject: subjectId,
            school: schoolId,
            grade: gradeId,
          },
        },
        "tariff.remaining": { $gte: tar.individualLessons.total },
      });

      if (teacher) {
        const teacherAvailability = teacher?.availability || [];
        const studentAvailability = availability || [];
        const availabilityMatched = teacherAvailability?.every(
          (teacherAvail) => {
            const matchesStudent = studentAvailability.some(
              (studentAvailable) => {
                return (
                  teacherAvail.day === studentAvailable.day &&
                  teacherAvail.from >= studentAvailable.from &&
                  teacherAvail.to <= studentAvailable.to
                );
              },
            );

            return matchesStudent;
          },
        );

        if (availabilityMatched) {
          if (tar.individualLessons.total > 0) {
            const isStudentAssigned = teacher?.assigned_students?.some(
              (assignedStudent) => {
                return (
                  assignedStudent.subject.toString() === subjectId.toString() &&
                  assignedStudent.students.includes(student._id)
                );
              },
            );
            if (!isStudentAssigned) {
              teacher?.assigned_students.push({
                subject: tar.subject,
                students: [student._id],
              });
              const isTeacherAssigned = student?.assigned_teachers?.some(
                (assignedStudent) => {
                  return (
                    assignedStudent.subject.toString() ===
                      subjectId.toString() &&
                    assignedStudent.teacher.toString() ===
                      teacher._id.toString()
                  );
                },
              );
              if (!isTeacherAssigned) {
                student.assigned_teachers.push({
                  subject: tar.subject,
                  teacher: teacher._id,
                });
              }
              await student.save();
              // Deduct individualLessons value from teacher's remaining tariff
              const remainingUpdate =
                teacher.tariff.remaining - tar.individualLessons.total;
              teacher.tariff.remaining = remainingUpdate;
              await teacher.save();
            }
          }
        }
      }
    }

    response.success(student, "Tariff updated successfully");
  } catch (error) {
    response.error(
      error?.message || "An error occurred while updating the tariff",
    );
  }
};

export const getTarrif = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    const student = await Student.findOne({ _id: id }, { tariff: 1 }).populate(
      "tariff.subject",
    );

    response.success(student, "Tariff retrieved successfully");
  } catch (error) {
    response.error(error?.message);
  }
};

export const updateTeacherTariff = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;

  try {
    const { tariff } = req.body;

    if (!tariff) {
      return response.badRequest("Tariff is required");
    }

    const newTariff = {
      total: tariff,
      remaining: tariff,
      completed: 0,
    };

    const teacher = await Teacher.findOneAndUpdate(
      { _id: id },
      { tariff: newTariff },
      { new: true },
    );

    if (!teacher) {
      return response.notFound("Teacher not found");
    }

    const teacherAvailability = teacher?.availability || [];
    if (!teacherAvailability.length) {
      return response.badRequest("Please update teacher availability first");
    }

    const teacherSubjects = teacher.subjects;
    for (const subject of teacherSubjects) {
      if (teacher.tariff.remaining <= 0) break;

      const subjectId = new mongoose.Types.ObjectId(subject.subject);
      const schoolId = new mongoose.Types.ObjectId(subject.school);
      const gradeId = new mongoose.Types.ObjectId(subject.grade);

      // Group assignment logic
      let groups = await Group.find({
        school: schoolId,
        grade: gradeId,
        subject: subjectId,
        weeklySessions: { $lte: tariff },
      }).sort({ createdAt: 1 });

      groups = groups.filter((group) => {
        return group.availability.every((groupAvailability) => {
          return teacherAvailability.some((teacherAvail) => {
            return (
              groupAvailability.day === teacherAvail.day &&
              groupAvailability.from >= teacherAvail.from &&
              groupAvailability.to <= teacherAvail.to
            );
          });
        });
      });

      let group = groups.find((g) => !g.teacherId);

      if (group && teacher.tariff.remaining > 0) {
        group.teacherId = teacher._id;
        teacher.tariff.remaining -= group.weeklySessions;
        await group.save();
      }

      const unassignedStudents = await Student.find({
        school: schoolId,
        grade: gradeId,
        subjects: subjectId,
        $or: [
          { "assigned_teachers.subject": { $ne: subjectId } },
          { assigned_teachers: { $exists: false } },
        ],
      });

      for (const student of unassignedStudents) {
        // Find the tariff object for the subject in the student's tariffs array
        const subjectTariff = student.tariff.find((tariffObj) =>
          tariffObj.subject.equals(subjectId),
        );

        if (!subjectTariff) {
          continue; // Skip if the student doesn't have a tariff for this subject
        }

        const lessonTariff = subjectTariff.individualLessons?.total || 0; // Default to 1 if not set

        if (teacher.tariff.remaining >= lessonTariff) {
          // Check if student is already assigned to this teacher for the subject
          const alreadyAssigned = student.assigned_teachers.some(
            (assignment) =>
              assignment.subject.equals(subjectId) &&
              assignment.teacher.equals(teacher._id),
          );

          if (!alreadyAssigned) {
            student.assigned_teachers.push({
              subject: subjectId,
              teacher: teacher._id,
            });

            // Check if the subject is already in assigned_students
            const assignedSubject = teacher.assigned_students.find((entry) =>
              entry.subject.equals(subjectId),
            );

            if (assignedSubject) {
              // Add student to the existing subject
              if (!assignedSubject.students.includes(student._id)) {
                assignedSubject.students.push(student._id);
              }
            } else {
              // Create a new subject entry
              teacher.assigned_students.push({
                students: [student._id],
                subject: subjectId,
              });
            }

            teacher.tariff.remaining -= lessonTariff; // Deduct the lesson tariff
            await student.save();
          }
        } else {
          break; // Stop assigning if teacher's remaining tariff is insufficient
        }
      }
    }

    await teacher.save(); // Save after all assignments

    response.success(teacher, "Tariff updated successfully");
  } catch (error) {
    response.error(
      error?.message || "An error occurred while updating the tariff",
    );
  }
};

export const getTeacherTarrif = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    const teacher = await Teacher.findOne({ _id: id }, { tariff: 1 });

    response.success(teacher, "Tariff retrieved successfully");
  } catch (error) {
    response.error(error?.message);
  }
};

export const getAssignedStudents = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    const teacher = await Teacher.findOne({ _id: id })
      .populate("assigned_students.subject")
      .populate(
        "assigned_students.students",
        "-userID -availability -assigned_teachers -approved -tariff -school -grade -state -createdAt -updatedAt -__v",
      );

    if (!teacher) {
      return response.notFound("Teacher not found");
    }
    response.success(
      teacher.assigned_students,
      "Assigned students retrieved successfully",
    );
  } catch (error) {
    console.log(error);

    response.error(error?.message);
  }
};

export const getAssignedTeachers = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    const student = await Student.findOne({ _id: id }, { assigned_teachers: 1 })
      .populate("assigned_teachers.subject")
      .populate(
        "assigned_teachers.teacher",
        "-availability -assigned_students -approved -userID -subjects -state -createdAt -updatedAt -__v",
      );

    if (!student) {
      return response.notFound("Student not found");
    }
    response.success(
      student.assigned_teachers,
      "Assigned teachers retrieved successfully",
    );
  } catch (error) {
    response.error(error?.message);
  }
};

export const updateUser = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;

  const { role } = req.query;
  try {
    const data = req.body;
    data.subjects = JSON.parse(data?.subjects);
    const { profileImage } = req.files;
    if (profileImage) {
      data.profileImage = profileImage[0]?.url;
    }
    if (role === "student") {
      const student = await Student.findOneAndUpdate({ userID: id }, data, {
        new: true,
      });
      if (!student) {
        return response.notFound("Student not found");
      }

      return response.success(student, "Student updated successfully");
    }

    const resume = req.files?.resume || [];

    const newQualifications = req.files?.qualifications || [];
    const removedQualifications = JSON.parse(data?.removedQualifications) || [];
    const removedResume = JSON.parse(data?.removedResumes) || [];
    const newResume = resume;
    const teacher = await Teacher.findOne({ userID: id });

    if (!teacher) {
      return response.notFound("Teacher not found");
    }
    const allResumes = teacher.resume.filter(
      (resume) =>
        !removedResume.some(
          (removed) => removed.toString() === resume._id.toString(),
        ),
    );
    const allQualifications = teacher.qualifications.filter(
      (qualification) =>
        !removedQualifications.some(
          (removed) => removed.toString() === qualification._id.toString(),
        ),
    );
    const newData = {
      ...data,
      qualifications: [...allQualifications, ...newQualifications],
      resume: [...allResumes, ...newResume],
    };

    await Teacher.updateOne({ userID: id }, newData);

    response.success("teacher", "Teacher updated successfully");
  } catch (error) {
    console.log(error);

    response.error(error?.message);
  }
};

export const getTeacherMeetings = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  const { startDate, endDate, rating = 0 } = req.query;

  try {
    const teacher = await Teacher.findOne({ userID: id });

    // Build date filter
    const dateFilter = {};
    if (startDate) {
      dateFilter.$gte = new Date(startDate);
    }
    if (endDate) {
      dateFilter.$lte = new Date(endDate);
    }
    if (startDate && !endDate) {
      dateFilter.$lte = new Date(); // Until today
    }

    const query = { teacherID: teacher._id };
    if (startDate || endDate) {
      query.date = dateFilter;
    }
    if (rating > 0) {
      query.ratings = { $elemMatch: { rating } };
    }

    const meetings = await Meeting.find(query)
      .populate(
        "studentID",
        "-userID -availability -assigned_teachers -approved -tariff -school -grade -state -createdAt -updatedAt -__v",
      )
      .populate(
        "studentIDs",
        "-userID -availability -assigned_teachers -approved -tariff -school -grade -state -createdAt -updatedAt -__v",
      )
      .populate("school")
      .populate("grade")
      .populate("subject");
    const ratingCounts = { very_bad: 0, bad: 0, good: 0, very_good: 0 };
    let totalScore = 0;
    let totalPossibleScore = 0;

    // Group meetings by date
    const meetingsByDate = {};

    for (const meeting of meetings) {
      const date = new Date(meeting.date).toISOString().split("T")[0]; // Format date as YYYY-MM-DD

      if (!meetingsByDate[date]) {
        meetingsByDate[date] = [];
      }
      meetingsByDate[date].push(meeting);

      // Process ratings
      for (const ratingObj of meeting.ratings) {
        const { rating } = ratingObj;
        const ratingName =
          rating === 1
            ? "very_bad"
            : rating === 2
              ? "bad"
              : rating === 3
                ? "good"
                : "very_good";

        ratingCounts[ratingName]++;
        totalScore += rating;
        totalPossibleScore += 4; // Max rating is 4 per rating
      }
    }

    const formattedMeetings = Object.keys(meetingsByDate).map((date) => ({
      date,
      meetings: meetingsByDate[date],
    }));

    const performance = totalPossibleScore
      ? ((totalScore / totalPossibleScore) * 100).toFixed(0)
      : 0;

    response.success(
      {
        data: formattedMeetings,
        counts: ratingCounts,
        performance,
      },
      "Meetings retrieved successfully",
    );
  } catch (error) {
    response.error(error?.message);
  }
};

export const updateFreeLessons = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  try {
    const { freeLessons } = req.body;
    if (!freeLessons) {
      return response.badRequest("Free lessons value is required");
    }

    if (freeLessons < 0) {
      return response.badRequest(
        "Free lessons value must be greater than or equal to 0",
      );
    }

    const newFreeLessons = {
      total: freeLessons,
      completed: 0,
    };
    const student = await Student.findOneAndUpdate(
      { _id: id },
      { freeLessons: newFreeLessons },
      { new: true },
    );

    if (!student) {
      return response.notFound("Teacher not found");
    }

    response.success(student, "Free lessons updated successfully");
  } catch (error) {
    response.error(error?.message);
  }
};

export const getSubjectsStudents = async (req, res) => {
  const response = new ApiResponse(res);
  try {
    const { type = "unassigned" } = req.query;

    if (!["assigned", "unassigned"].includes(type)) {
      return response.badRequest(
        "Invalid type parameter. Use 'assigned' or 'unassigned'.",
      );
    }

    const students = await Student.find(
      { premium: "approved" },
      { availability: 0 },
    )
      .populate("subjects")
      .populate(
        "assigned_teachers.teacher",
        "-availability -assigned_students -approved -tariff -school -grade -state -createdAt -updatedAt -__v -subjects -qualifications -resume",
      )
      .populate("assigned_teachers.subject", "-createdAt -updatedAt -__v")
      .populate("school")
      .populate("grade")
      .populate("state");

    const result = students
      .map((student) => {
        const assignedSubjects = student.assigned_teachers.map((entry) => ({
          _id: entry.subject._id,
          name: entry.subject.name,
          teacher: {
            _id: entry.teacher._id,
            name: `${entry.teacher.firstName} ${entry.teacher.lastName}`,
          },
        }));

        const assignedSubjectIds = assignedSubjects.map((sub) =>
          sub._id.toString(),
        );

        const unassignedSubjects = student.subjects
          .filter(
            (subject) => !assignedSubjectIds.includes(subject._id.toString()),
          )
          .map((subject) => ({
            _id: subject._id,
            name: subject.name,
          }));

        return {
          student,
          subjects: type === "assigned" ? assignedSubjects : unassignedSubjects,
        };
      })
      .filter((studentData) => studentData.subjects.length > 0); // Filter out students with no subjects of the specified type

    response.success(result, "Students retrieved successfully");
  } catch (error) {
    response.error(error.message);
  }
};

export const getTeachersForStudent = async (req, res) => {
  const response = new ApiResponse(res);
  const { id } = req.params;
  const { subject } = req.query;
  try {
    if (!subject) {
      return response.badRequest("Subject is required");
    }
    const student = await Student.findOne({ _id: id });
    if (!student) {
      return response.notFound("Student not found");
    }

    const tarrifData = student.tariff.find(
      (tariff) => tariff.subject.toString() === subject,
    );
    const subjectId = new mongoose.Types.ObjectId(subject);
    const schoolId = new mongoose.Types.ObjectId(student.school?._id);
    const gradeId = new mongoose.Types.ObjectId(student.grade?._id);

    const teachers = await Teacher.find(
      {
        subjects: {
          $elemMatch: {
            subject: subjectId,
            school: schoolId,
            grade: gradeId,
          },
        },
        "tariff.remaining": { $gte: tarrifData?.individualLessons.total },
      },
      { availability: 0 },
    )
      .populate("userID", "-password")
      .populate("state")
      .populate("subjects.subject");

    response.success(teachers, "Teachers retrieved successfully");
  } catch (error) {
    console.log(error);

    response.error(error.message);
  }
};

export const assignStudentToTeacher = async (req, res) => {
  const response = new ApiResponse(res);
  const { studentId, teacherId, subjectId } = req.body;

  try {
    if (!studentId) {
      return response.badRequest("Student is required");
    }

    if (!subjectId) {
      return response.badRequest("Subject is required");
    }

    if (!teacherId) {
      return response.badRequest("Teacher is required");
    }

    const student = await Student.findOne({ _id: studentId });
    if (!student) {
      return response.notFound("Student not found");
    }

    const teacher = await Teacher.findOne({ _id: teacherId });
    if (!teacher) {
      return response.notFound("Teacher not found");
    }

    const subject = teacher.subjects.find(
      (sub) => sub.subject.toString() === subjectId,
    );

    if (!subject) {
      return response.badRequest("Teacher does not teach this subject");
    }

    const studentSubject = student.subjects.find(
      (sub) => sub.toString() === subjectId,
    );

    if (!studentSubject) {
      return response.badRequest("Student does not study this subject");
    }

    const isAssigned = student.assigned_teachers.some(
      (entry) =>
        entry.subject.toString() === subjectId &&
        entry.teacher.toString() === teacherId,
    );

    const tariffData = student.tariff.find(
      (tariff) => tariff.subject.toString() === subjectId,
    );

    if (!tariffData) {
      return response.badRequest("Tariff data not found for this subject");
    }

    const lessonTariff = tariffData.individualLessons.total;
    if (teacher.tariff.remaining < lessonTariff) {
      return response.badRequest("Teacher's remaining tariff is insufficient");
    }

    if (!isAssigned) {
      student.assigned_teachers.push({
        subject: subjectId,
        teacher: teacherId,
      });
    }

    // Find if the teacher already has this subject assigned
    const assignedSubject = teacher.assigned_students.find(
      (entry) => entry.subject.toString() === subjectId,
    );

    if (assignedSubject) {
      // If the subject exists, push the studentId to the students array
      if (!assignedSubject.students.includes(studentId)) {
        assignedSubject.students.push(studentId);
      }
    } else {
      // If the subject does not exist, create a new entry
      teacher.assigned_students.push({
        subject: subjectId,
        students: [studentId],
      });
    }

    teacher.tariff.remaining -= lessonTariff;
    await student.save();
    await teacher.save();

    response.success({}, "Student assigned successfully");
  } catch (error) {
    response.error(error.message);
  }
};
