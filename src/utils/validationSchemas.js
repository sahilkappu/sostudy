import joi from "joi";
import mongoose from "mongoose";

const objectIdValidation = (value, helpers) => {
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return helpers.message(
      `"${helpers.state.path[0]}" must be a valid ObjectId`
    );
  }
  return value; // Everything is OK, return the value
};

export const fileSizeSchema = joi
  .object({
    size: joi.number().max(15 * 1024 * 1024), // 15MB in bytes
  })
  .unknown(true); // allow other properties (e.g., filename, mimetype)

const fileSchema = joi
  .object({
    originalFilename: joi.string().required(),
    mimetype: joi
      .string()
      .valid("image/jpeg", "image/png")
      .required()
      .messages({
        "any.only": "Document must be of type .jpeg, .png",
      }),
    size: joi
      .number()
      .max(5 * 1024 * 1024)
      .required(), // 5 MB max file size
  })
  .unknown(true);

const documentSchema = joi
  .object({
    originalFilename: joi.string().required(),
    mimetype: joi
      .string()
      .valid(
        "image/jpeg",
        "image/png",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      )
      .required()
      .messages({
        "any.only":
          "Document must be of type .jpeg, .png, .pdf, .doc, or .docx",
      }),
    size: joi.number().required(),
  })
  .unknown(true);

export const imageSchema = joi.object({
  image: joi.required(),
});
export const teacherSickNoteSchema = joi.object({
  start_date: joi.date().required(),
  end_date: joi
    .date()
    .greater(joi.ref("start_date")) // Ensure end_date is greater than start_date
    .required()
    .messages({
      "date.greater": "End date must be greater than start date", // Custom error message
    }),
  sick_note: documentSchema.required(),
});

export const userRegisterSchema = joi
  .object({
    username: joi.string().min(3).max(30).required(),
    email: joi.string().email().required(),
    registerAs: joi.string().valid("parent", "self").required(),
    password: joi.string().required(),
    role: joi.string().valid("student").required(),
    studentFirstName: joi.string().required(),
    studentLastName: joi.string().required(),
    parentFirstName: joi.string().when("registerAs", {
      is: "parent",
      then: joi.string().required(),
      otherwise: joi.string().allow(""),
    }),
    parentLastName: joi.string().when("registerAs", {
      is: "parent",
      then: joi.string().required(),
      otherwise: joi.string().allow(""),
    }),
    phone: joi.string().required(),
    state: joi.string().custom(objectIdValidation, "ObjectId validation"),
    school: joi.string().custom(objectIdValidation, "ObjectId validation"),
    subjects: joi
      .array()
      .items(joi.string().custom(objectIdValidation, "ObjectId validation"))
      .required()
      .min(1)
      .messages({
        "array.min": "At least one subject must be selected.",
      }),
    otp: joi.string().required(),
    grade: joi.string().custom(objectIdValidation, "ObjectId validation"),
    countryCode: joi.string().pattern(/^\+/).required(),
    isReferral: joi.boolean().required(),
    referral: joi.string().when("isReferral", {
      is: true,
      then: joi.string().required(),
      otherwise: joi.string().allow(""),
    }),
    deviceId: joi.string().when("isReferral", {
      is: true,
      then: joi.string().required(),
      otherwise: joi.string().allow(""),
    }),
    referralSources: joi
      .array()
      .items(joi.string()) // Only allow specified options
      .min(1), // Ensure at least one option is selected// Adjust this if you want to limit the number of selections
  })
  .messages({
    "array.min": "At least one referral source must be selected.",
  });

export const schoolSchema = joi
  .object({
    name: joi.string().required(),
  })
  .unknown(true);

export const profileSchema = joi.object({
  first_name: joi.string().required(),
  last_name: joi.string().required(),
  phone: joi.string().required(),
  countryCode: joi.string().required(),
  state: joi.string().custom(objectIdValidation, "ObjectId validation"),
});

export const subjectSchema = joi
  .object({
    name: joi.string().required(),
    type: joi.string().valid("primary", "secondary").required(),
    index: joi.number(),
  })
  .unknown(true);

export const gradeSchema = joi.object({
  name: joi.string().required(),
  schools: joi.array().items(joi.string()).min(1).required(),
});

export const availabilitySchema = joi.object({
  availabilities: joi
    .array()
    .items(
      joi.object({
        day: joi.number().integer().min(1).max(7).required().messages({
          "number.base": "Day must be a number.",
          "number.min": "Day must be between 1 (Sunday) and 7 (Saturday).",
          "number.max": "Day must be between 1 (Sunday) and 7 (Saturday).",
          "any.required": "Day is required.",
        }),
        available: joi.boolean().required().messages({
          "boolean.base": "Available must be a boolean value.",
          "any.required": "Available is required.",
        }),
        from: joi
          .string()
          .pattern(/^\d{2}:\d{2}$/)
          .required()
          .messages({
            "string.pattern.base": "From time must be in HH:mm format.",
            "any.required": "From time is required.",
          }),
        to: joi
          .string()
          .pattern(/^\d{2}:\d{2}$/)
          .required()
          .messages({
            "string.pattern.base": "To time must be in HH:mm format.",
            "any.required": "To time is required.",
          }),
      })
    )
    .min(1)
    .required()
    .messages({
      "array.base": "Availabilities must be an array.",
      "array.min": "At least one availability is required.",
      "any.required": "Availabilities are required.",
    }),
});

export const userLoginSchema = joi.object({
  username: joi.string().required(),
  password: joi.string().required(),
});

export const adminLoginSchema = joi.object({
  email: joi.string().required(),
  password: joi.string().required(),
});

export const otpSchema = joi.object({
  otp: joi.string().required(),
  purpose: joi.string().valid("signup", "forget-password", "other").required(),
});

export const phoneSchema = joi.object({
  phone: joi.string().required(),
});

export const referralSchema = joi.object({
  referral: joi.string().required(),
});

export const dateSchema = joi.object({
  date: joi
    .string()
    .required()
    .pattern(/^(0[1-9]|[12][0-9]|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/)
    .message("Date must be in the format dd/mm/yyyy"),
});

export const resetPasswordSchema = joi.object({
  new_password: joi.string().required().label("New Password"),
  confirm_password: joi
    .string()
    .valid(joi.ref("new_password"))
    .required()
    .label("Confirm Password")
    .messages({ "any.only": "{{#label}} does not match New Password" }),
});
export const changePasswordSchema = joi.object({
  old_password: joi.string().required(),
  new_password: joi.string().required().label("New Password"),
  confirm_password: joi
    .string()
    .valid(joi.ref("new_password"))
    .required()
    .label("Confirm Password")
    .messages({ "any.only": "{{#label}} does not match New Password" }),
});

/********************* Student Schemas ***************************/

export const schoolUpdateSchema = joi.object({
  school: joi
    .string()
    .required()
    .custom(objectIdValidation, "ObjectId validation"),
  grade: joi
    .string()
    .required()
    .custom(objectIdValidation, "ObjectId validation"),
});

export const suggestionSchema = joi.object({
  name: joi.string().required(),
  email: joi.string().email().required(),
  mobile: joi.string().required(),
  suggestionType: joi.string().valid("positive", "negative").required(),
  suggestion: joi.string().required(),
});

export const classWorkSchema = joi
  .object({
    title: joi.string().required(),
    // message: joi.string(),
    subject: joi
      .string()
      .required()
      .custom(objectIdValidation, "ObjectId validation"),
    grade: joi
      .string()
      .required()
      .custom(objectIdValidation, "ObjectId validation"),
  })
  .unknown(true);

export const classWorkSchemaScanned = joi.object({
  subject: joi
    .string()
    .required()
    .custom(objectIdValidation, "ObjectId validation"),
  classWorkdoc: documentSchema.required(),
  grade: joi
    .string()
    .required()
    .custom(objectIdValidation, "ObjectId validation"),
});

export const teacherSignupSchema = joi
  .object({
    firstname: joi.string().required(),
    lastname: joi.string().required(),
    email: joi.string().email().required(),
    phone: joi.string().required(),
    countryCode: joi.string().required(),
    phone: joi.string().required(),
    address: joi.string().required(),
    zipCode: joi.string().required(),
    city: joi.string().required(),
    state: joi
      .string()
      .required()
      .custom(objectIdValidation, "ObjectId validation"),
    subjects: joi.array().items(
      joi.object({
        subject: joi
          .string()
          .required()
          .custom(objectIdValidation, "ObjectId validation"),
        school: joi
          .string()
          .required()
          .custom(objectIdValidation, "ObjectId validation"),
        grade: joi
          .string()
          .required()
          .custom(objectIdValidation, "ObjectId validation"),
      })
    ),
    gender: joi.string().valid("male", "female", "other").required(),
  })
  .unknown(true);

export const upgradePremiumSchema = joi.object({
  subjects: joi
    .array()
    .items(joi.string().custom(objectIdValidation, "ObjectId validation"))
    .required()
    .min(1)
    .messages({
      "array.min": "At least one subject must be selected.",
    }),
});

export const userTariffScehma = joi.object({
  tariff: joi
    .array()
    .items(
      joi
        .object({
          subject: joi
            .string()
            .required()
            .custom(objectIdValidation, "ObjectId validation")
            .messages({
              "string.base": "Subject must be a valid string.",
              "any.required": "Subject is required.",
              "any.custom": "Subject must be a valid ObjectId.",
            }),
          groupLessons: joi.number().required().messages({
            "number.base": "Group lessons must be a valid number.",
            "any.required": "Group lessons are required.",
          }),
          individualLessons: joi.number().required().messages({
            "number.base": "Individual lessons must be a valid number.",
            "any.required": "Individual lessons are required.",
          }),
        })
        .messages({
          "object.base": "Each tariff item must be a valid object.", // Error for non-object items
        })
    )
    .min(1)
    .required()
    .messages({
      "array.base": "Tariff must be an array of items.",
      "array.min": "At least one tariff item is required.",
      "any.required": "Tariff is required.",
    }),
});

export const assignGroupTeacherSchema = joi.object({
  teacher_id: joi
    .string()
    .required()
    .custom(objectIdValidation, "ObjectId validation"),
});

export const meetingSchema = joi.object({
  student_id: joi.string().when("type", {
    is: "individual",
    then: joi
      .required()
      .custom(objectIdValidation, "ObjectId validation")
      .messages({
        "any.required": "Student Id is required",
      }),
    otherwise: joi.optional(),
  }),
  group_id: joi.string().when("type", {
    is: "group",
    then: joi
      .required()
      .custom(objectIdValidation, "ObjectId validation")
      .messages({
        "any.required": "Group Id is required",
      }),
    otherwise: joi.optional(),
  }),
  type: joi.string().required().valid("individual", "group").messages({
    "any.required": "Please provide type",
    "any.only": "Valid values are 'individual' or 'group'",
  }),
  date: joi.date().required(),
  time: joi
    .string()
    .pattern(/\d{2}:\d{2}/)
    .required()
    .messages({
      "any.required": "Please provide start time",
      "string.pattern.base": "Invalid time format. Please use HH:mm.",
    }),
  subject_id: joi.string().when("type", {
    is: "individual",
    then: joi
      .required()
      .custom(objectIdValidation, "ObjectId validation")
      .messages({
        "any.required": "Subject Id is required",
      }),
    otherwise: joi.optional(),
  }),
});

export const documentsSchema = joi.object({
  title: joi.string().required(),
  file: joi.required(),
  message: joi.string().required(),
  teacher: joi.string().custom(objectIdValidation).required(),
  subject: joi.string().custom(objectIdValidation).required(),
});

export const requestExtraLessonSchema = joi.object({
  teacherId: joi.string().custom(objectIdValidation).required(),
  time: joi
    .string()
    .pattern(/^([01]\d|2[0-3]):([0-5]\d)$/)
    .required()
    .messages({
      "string.pattern.base": "Time must be in HH:MM format (24-hour).",
      "any.required": "Time is required.",
    }),
  date: joi.date().required(),
  subject: joi.string().custom(objectIdValidation).required(),
  duration: joi.number().required(),
  message: joi.string().required(),
});

export const todoSchema = joi.object({
  type: joi.string().valid("classwork", "learning-goal").required(),
  subject: joi.string().custom(objectIdValidation).required(),
  category_and_topics: joi
    .array()
    .items(
      joi.object({
        category: joi.string().required(),
        topics: joi.array().items(joi.string().required()).required(),
      })
    )
    .required(),
  due_date: joi.date().required(),
  note: joi.string().required(),
});

export const connectedSubjectSchema = joi.object({
  subject: joi.string().custom(objectIdValidation).required(),
  states: joi
    .array()
    .items(joi.string().custom(objectIdValidation).required())
    .required(),
  grades: joi
    .array()
    .items(joi.string().custom(objectIdValidation).required())
    .required(),
  school: joi.string().custom(objectIdValidation).required(),
});
export const connectedSubjectSchemaUpdate = joi.object({
  subject: joi.string().custom(objectIdValidation),
  states: joi.array().items(joi.string().custom(objectIdValidation)),
  grades: joi.array().items(joi.string().custom(objectIdValidation)),
  school: joi.string().custom(objectIdValidation),
});

export const getConnectedSubjectSchema = joi.object({
  state: joi.string().custom(objectIdValidation).required(),
  grade: joi.string().custom(objectIdValidation).required(),
  school: joi.string().custom(objectIdValidation).required(),
});
export const updateSubjectsSchema = joi.object({
  subjects: joi
    .array()
    .items(joi.string().custom(objectIdValidation, "ObjectId validation"))
    .required()
    .min(1)
    .messages({
      "array.min": "At least one subject must be selected.",
    }),
});

export const mappedSchoolSchema = joi.object({
  name: joi.string().required(),
  state: joi.string().custom(objectIdValidation).required(),
  gradeStart: joi.string().required(),
  gradeEnd: joi.string().required(),
});

export const mappingSchema = joi.object({
  school: joi.string().custom(objectIdValidation).required(),
  grade: joi.number().required(),
  mappedGrade: joi.string().custom(objectIdValidation).required(),
});

export const schoolWorkSchema = joi.object({
  subject: joi.string().custom(objectIdValidation).required(),
});

export const privacyPolicySchema = joi.object({
  title: joi.string(),
  content: joi.string().required(),
});

export const generateFlashCardSchema = joi.object({
  subjectId: joi.string().custom(objectIdValidation).required(),
  category: joi.string().required(),
  topic: joi.string().required(),
  subtopic: joi.string().required(),
  numberOfCards: joi.number().min(1).max(80).required().messages({
    "number.min": "Number of cards must be at least 1.",
    "number.max": "Number of cards must not exceed 80.",
    "any.required": "Number of cards is required.",
  }),
  difficulty: joi
    .string()
    .valid("easy", "medium", "hard", "mixed")
    .required()
    .messages({
      "any.only":
        "Difficulty must be one of 'easy', 'medium', 'hard', or 'mixed'.",
      "any.required": "Difficulty is required.",
    }),
});

export const manualFlashCardSchema = joi.object({
  subjectId: joi.string().custom(objectIdValidation).required(),
  name: joi.string().required(),
  flashcards: joi
    .array()
    .items(
      joi
        .object({
          question: joi.string().required().messages({
            "any.required": "Question is required",
          }),
          answer: joi.string().required().messages({
            "any.required": "Answer is required",
          }),
        })
        .unknown(true)
    )
    .min(1)
    .required()
    .messages({
      "any.required": "Flashcards is required",
      "array.base": "Flashcards must be an array",
      "array.min": "At least one flashcard is required",
    }),
});

export const trackFlashcardDirectionSchema = joi.object({
  flashcardId: joi.string().required(),
  setId: joi.string().required(),
  sessionId: joi.string().required(),
  direction: joi.string().required(),
});
export const trackFlashcardDirectionBatchSchema = joi.object({
  flashcards: joi
    .array()
    .items(
      joi.object({
        flashcardId: joi.string().required(),
        direction: joi.string().required(),
      })
    )
    .min(1)
    .required()
    .messages({
      "array.base": "Flashcards must be an array",
      "array.min": "At least one flashcard is required",
    }),
  setId: joi.string().required(),
  sessionId: joi.string().required(),
});

export const trackManualFlashcardDirectionSchema = joi.object({
  setId: joi.string().required(),
  direction: joi.string().required(),
});
export const trackManualFlashcardDirectionBatchSchema = joi.object({
  setId: joi.string().required(),
  flashcards: joi
    .array()
    .items(
      joi.object({
        flashcardId: joi.string().custom(objectIdValidation).required(),
        direction: joi.string().required(),
      })
    )
    .min(1)
    .required()
    .messages({
      "array.base": "Flashcards must be an array",
      "array.min": "At least one flashcard is required",
    }),
});

export const generateExamSchema = joi.object({
  subjectId: joi.string().custom(objectIdValidation).required(),
  category: joi.string().required(),
  topic: joi.string().required(),
  duration: joi.number().min(5).max(40).required(),
  difficulty: joi
    .string()
    .valid("easy", "medium", "hard", "mixed")
    .required()
    .messages({
      "any.only":
        "Difficulty must be one of 'easy', 'medium', 'hard', or 'mixed'.",
      "any.required": "Difficulty is required.",
    }),
});

export const subscriptionSchema = joi.object({
  priceId: joi.string().required(),
  paymentMethodId: joi.string().required(),
  paymentMethodType: joi.string().required(),
});

export const billingDetailsSchema = joi.object({
  address: joi.string().required(),
  city: joi.string().required(),
  country: joi.string().length(2).uppercase().required(),
  postal_code: joi.string().required(),
  name: joi.string().min(2).max(100).required(),
});

export const paymentIntentSchema = joi.object({
  type: joi.string().valid("card", "paypal", "klarna").required(),
  amount: joi.number().min(2299).required(),
  currency: joi.string().length(3).required(),
  quantity: joi.number().integer().min(1).required(),

  billing_details: joi.when("type", {
    is: "klarna",
    then: billingDetailsSchema.required(),
    otherwise: joi.forbidden(), // or `.optional()` if you want to allow it for other types
  }),
});
