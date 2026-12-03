const { Schema, model } = require("mongoose");

const userSchema = new Schema(
  {
    clinicId: {
      type: Schema.Types.ObjectId,
      ref: "Clinic",
      default: null,
      // مش required للـ superadmin
      required: function () {
        return this.role !== "superadmin";
      },
    },
    name: {
      type: String,
      required: [true, "Name Is Required"],
      minLength: [2, "Name Must Be 2 Char At least"],
      maxLength: [50, "Name Must Be Less Than 50 Char"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email Is Required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please Provide A Valid Email"],
    },
    password: {
      type: String,
      required: [true, "Password Is Required"],
      minLength: [6, "Password Must Be At Least 6 Char"],
      select: false,
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    role: {
      type: String,
      enum: {
        values: [
          "admin",
          "doctor",
          "receptionist",
          "accountant",
          "nurse",
          "superadmin",
        ],
        message: "{VALUE} Is Not A Valid Role",
      },
      required: [true, "Role Is Required"],
    },
    branch: {
      type: Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    passwordResetCode: {
      type: String,
      select: false,
      default: undefined,
    },
    passwordResetExpires: {
      type: Date,
      default: undefined,
    },
    resetCodeVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

userSchema.index({ clinicId: 1, role: 1 });
userSchema.index({ clinicId: 1, email: 1 });

const User = model("User", userSchema);
module.exports = User;
