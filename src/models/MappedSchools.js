import { Schema, model } from "mongoose";

const mappedSchoolSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: Schema.Types.ObjectId,
      ref: "State",
      required: true,
    },
    grades: {
      type: [Number],
    },
    mappings: [
      {
        grade: {
          type: Number,
        },
        mappedSchool: {
          school: {
            type: Schema.Types.ObjectId,
            ref: "School",
          },
          grade: {
            type: Schema.Types.ObjectId,
            ref: "Grade",
            required: true,
          },
        },
      },
    ],
    image: { type: String },
  },
  { timestamps: true }
);

const MappedSchool = model("MappedSchool", mappedSchoolSchema);

export default MappedSchool;
