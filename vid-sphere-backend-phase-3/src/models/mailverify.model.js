import mongoose from "mongoose";

const mailVerifySchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    otp: {
      type: String,
    },
    otpExpiresAt: {
      type: Date,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPasswordResetVerified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export const mailVerify = mongoose.model("MailVerify", mailVerifySchema);
