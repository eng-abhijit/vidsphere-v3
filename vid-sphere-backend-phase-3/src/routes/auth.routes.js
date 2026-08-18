import { Router } from "express";
import {
  registerOtpSend,
  registerOtpVerify,
  registerUser,
  forgetpasswordOtpSend,
  forgetPasswordOtpVerify,
  forgetPassword,
} from "../controllers/auth.controller.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

router.route("/email-verify-otpsend").post(registerOtpSend);
router.route("/email-verify-otp").post(registerOtpVerify);
router.route("/register").post(
  upload.fields([
    { name: "avatar", maxCount: 1 },
    { name: "coverImage", maxCount: 1 },
  ]),
  registerUser
);

router.route("/forget-password-otp-send").post(forgetpasswordOtpSend);
router.route("/forget-password-otp-verify").post(forgetPasswordOtpVerify);
router.route("/forget-password").post(forgetPassword);

export default router;
