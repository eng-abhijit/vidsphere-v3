import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { mailVerify } from "../models/mailverify.model.js";
import { sendEmail } from "../utils/sendEmail.js";
import { generateOTP } from "../utils/generateOtp.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { User } from "../models/user.model.js";
import dotenv from "dotenv";
dotenv.config();

const registerOtpSend = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(404, "Email is required");
  }

  const existedUser = await User.findOne({ email });
  if (existedUser) {
    throw new ApiError(409, "User already registered with this email");
  }

  let findMail = await mailVerify.findOne({ email });

  if (!findMail) {
    findMail = await mailVerify.create({ email });
    if (!findMail) {
      throw new ApiError(500, "Failed to create mail");
    }
  }

  let otp = generateOTP();
  console.log("OTP: " + otp);
  if (!otp) {
    throw new ApiError(500, "OTP Genaration failed !, Try agail leater!!");
  }
  findMail.otp = otp;
  findMail.otpExpiresAt = Date.now() + 2.5 * 60 * 1000;
  findMail.isEmailVerified = false;
  await findMail.save();

  const otpsend = await sendEmail({
    to: email,
    subject: "VidSphere | Email Verification OTP",
    html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>VidSphere Email Verification</title>
            </head>
            <body style="margin:0; padding:0; background-color:#0f0f0f; font-family:Arial, Helvetica, sans-serif;">
                <table align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px; margin:40px auto; background-color:#181818; border-radius:10px; overflow:hidden; box-shadow:0 6px 18px rgba(0,0,0,0.5);">

                    <!-- Header -->
                    <tr>
                        <td align="center" style="padding:35px 20px; background-color:#202020;">
                            <h1 style="margin:0; font-size:30px; color:#ffffff;">
                                <span style="color:green;">▶</span> VidSphere
                            </h1>
                            <p style="margin-top:8px; font-size:15px; color:#bbbbbb;">
                                Verify your email to continue
                            </p>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding:40px 30px; text-align:center;">
                            <h2 style="color:#ffffff; font-size:22px; margin-bottom:15px;">
                                Email Verification Code
                            </h2>

                            <p style="color:#cccccc; font-size:15px; line-height:1.6; margin-bottom:25px;">
                                Welcome to <strong>VidSphere</strong> 🎬<br>
                                Enter the OTP below to complete your registration and start watching & uploading videos.
                            </p>

                            <!-- OTP Box -->
                            <div style="display:inline-block; background-color:#000000; border:2px solid green; border-radius:8px; padding:18px 36px; margin:20px 0;">
                                <h1 style="margin:0; font-size:42px; color:green; letter-spacing:6px;">
                                    ${otp}
                                </h1>
                            </div>

                            <p style="color:#cccccc; font-size:14px; margin-top:20px;">
                                This OTP is valid for <strong>2.5 minutes</strong>.
                            </p>

                            <p style="color:#999999; font-size:13px; margin-top:25px;">
                                Do not share this code with anyone for security reasons.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td align="center" style="padding:25px; background-color:#202020; font-size:13px; color:#888888;">
                            <p style="margin:0;">
                                © 2026 VidSphere. All rights reserved.
                            </p>
                            <p style="margin:8px 0 0;">
                                If you didn’t request this, you can safely ignore this email.
                            </p>
                        </td>
                    </tr>

                </table>
            </body>
            </html>
            `,
  });
  // console.log("otpsend: " + otpsend);

  return res
    .status(200)
    .json(new ApiResponse(200, { email }, "OTP sent successfully"));
});

const registerOtpVerify = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  console.log(email);
  console.log(otp);

  if (!email) {
    throw new ApiError(404, "Email is Required");
  }
  if (!otp) {
    throw new ApiError(404, "OTP is required");
  }

  const checkMain = await mailVerify.findOne({ email });
  if (!checkMain) {
    throw new ApiError(404, "Invalid mail id");
  }

  const expireTime = checkMain.otpExpiresAt;
  if (Date.now() >= expireTime) {
    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { verification: false },
          "OTP has expired. Please try again!"
        )
      );
  }

  const saveOtp = checkMain.otp;
  console.log("saveOtp: " + saveOtp);
  if (saveOtp == otp) {
    checkMain.isEmailVerified = true;
    await checkMain.save();

    return res
      .status(200)
      .json(
        new ApiResponse(
          200,
          { verification: true },
          "OTP verification successfully"
        )
      );
  } else {
    throw new ApiError(400, "Invalid OTP");
  }
});

const registerUser = asyncHandler(async (req, res) => {
  const { username, email, fullname, password } = req.body;
  // console.log("fullname:" + fullname);
  // console.log("email:" + email);
  // console.log("username:" + username);
  // console.log("password:" + password);

  if (fullname === "") {
    throw new ApiError(400, "full name is required");
  }
  if (email === "") {
    throw new ApiError(400, "Email is required");
  }
  if (username === "") {
    throw new ApiError(400, "User name is required");
  }
  if (password === "") {
    throw new ApiError(400, "Password is required");
  }

  // User.findOne({  // only check email,
  //   email
  // })

  const existedUser = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (existedUser) {
    throw new ApiError(409, "User Alredy Register");
  }

  const mailDoc = await mailVerify.findOne({ email });
  if (!mailDoc || !mailDoc.isEmailVerified) {
    throw new ApiError(400, "Please verify your email with OTP before registering");
  }

  // console.log("hi");
  const avatarLocalPath = req.files?.avatar?.[0]?.path;
  // console.log("close");
  // console.log("avatarLocalPath" + avatarLocalPath);

  // const coverImageLocalPath= req.files?.coverImage[0].path;
  // console.log("coverImageLocalPath" + coverImageLocalPath);

  let coverImageLocalPath;
  if (
    req.files &&
    Array.isArray(req.files.coverImage) &&
    req.files.coverImage.length > 0
  ) {
    coverImageLocalPath = req.files?.coverImage[0].path;
  }

  if (!avatarLocalPath) {
    throw new ApiError(400, "Avatar is required");
  }

  const avatar = await uploadOnCloudinary(avatarLocalPath);
  const coverImage = await uploadOnCloudinary(coverImageLocalPath);

  if (!avatar) {
    throw new ApiError(400, "Avatar file is required");
  }

  const user = await User.create({
    fullname,
    avatar: avatar.url,
    coverImage: coverImage?.url || "",
    email,
    password,
    username: username.toLowerCase(),
  });

  const createdUser = await User.findById(user._id).select(
    "-password -refreshToken"
  );

  if (!createdUser) {
    throw new ApiError(500, "Some wend wrong wheile register user");
  }

  await sendEmail({
    to: email,
    subject: "🎉 Welcome to VidSphere – Registration Successful",
    html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Welcome to VidSphere</title>
        </head>
        <body style="margin:0; padding:0; background-color:#0f0f0f; font-family:Arial, Helvetica, sans-serif;">
        <table align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px; margin:40px auto; background-color:#181818; border-radius:10px; overflow:hidden; box-shadow:0 6px 18px rgba(0,0,0,0.5);">

            <!-- Header -->
            <tr>
            <td align="center" style="padding:35px 20px; background-color:#202020;">
                <h1 style="margin:0; font-size:30px; color:#ffffff;">
                <span style="color:green;">▶</span> VidSphere
                </h1>
                <p style="margin-top:8px; font-size:15px; color:#bbbbbb;">
                Registration Successful
                </p>
            </td>
            </tr>

            <!-- Body -->
            <tr>
            <td style="padding:40px 30px; text-align:center;">
                <h2 style="color:#ffffff; font-size:22px; margin-bottom:15px;">
                Welcome, ${fullname}! 🎬
                </h2>

                <p style="color:#cccccc; font-size:15px; line-height:1.6; margin-bottom:25px;">
                Your VidSphere account has been created successfully.<br>
                You can now explore, watch, and upload amazing videos.
                </p>

                <div style="margin:30px 0;">
                <a href="https://vidsphere.com/login"
                    style="background-color:green; color:#ffffff; text-decoration:none; padding:14px 32px; border-radius:6px; font-size:16px; display:inline-block;">
                    Go to Login
                </a>
                </div>

                <p style="color:#999999; font-size:13px; margin-top:30px;">
                If this wasn’t you, please contact our support team immediately.
                </p>
            </td>
            </tr>

            <!-- Footer -->
            <tr>
            <td align="center" style="padding:25px; background-color:#202020; font-size:13px; color:#888888;">
                <p style="margin:0;">© 2026 VidSphere. All rights reserved.</p>
            </td>
            </tr>

        </table>
        </body>
        </html>
        `,
  });

  return res
    .status(201)
    .json(new ApiResponse(200, createdUser, "User Registerd Successfully"));
});

const forgetpasswordOtpSend = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, "Email is required");
  }
  const checkUser = await User.findOne({ email });
  if (!checkUser) {
    throw new ApiError(400, "User not found, Type valid mail id !.");
  }
  const name = checkUser.fullname;
  const otp = generateOTP();

  const otpforforgetpassword = await sendEmail({
    to: email,
    subject: "🔑 Your Vid-Sphere Password Reset OTP",
    html: `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
      <title>Password Reset OTP</title>
    </head>
    <body style="margin:0; padding:0; background-color:#f4f4f4; font-family:Arial, Helvetica, sans-serif;">
      <table align="center" width="100%" style="max-width:600px; margin:30px auto; background:#ffffff; border-radius:10px; overflow:hidden; box-shadow:0 4px 10px rgba(0,0,0,0.1);">
        
        <!-- Header -->
        <tr>
          <td align="center" style="padding:40px 20px; background-color:#4a90e2; color:#ffffff;">
            <h1 style="margin:0; font-size:28px;">Vid-Sphere</h1>
            <p style="margin:10px 0 0; font-size:16px;">Password Reset Request</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:40px 30px; text-align:center;">
            <h2 style="font-size:24px; color:#333; margin-bottom:20px;">
              🔑 Reset Your Password
            </h2>

            <p style="font-size:16px; color:#555; line-height:1.6;">
              Hello${name ? `, ${name}` : ""}!
            </p>

            <p style="font-size:16px; color:#555; line-height:1.6; margin-top:10px;">
              We received a request to reset the password for your Vid-Sphere account.
            </p>

            <p style="font-size:16px; color:#555; line-height:1.6; margin-top:20px;">
              Your One-Time Password (OTP) is:
            </p>

            <div style="margin:40px 0; padding:20px; background:#f0f8ff; border-radius:8px; font-size:36px; font-weight:bold; color:#4a90e2; letter-spacing:10px;">
              ${otp}
            </div>

            <p style="font-size:16px; color:#555; line-height:1.6;">
              This OTP is valid for the next <strong>2.5 minutes</strong>. Enter it on the password reset page to proceed.
            </p>

            <p style="font-size:16px; color:#555; line-height:1.6; margin-top:20px;">
              If you did not request a password reset, please ignore this email or contact support.
            </p>


            <p style="font-size:14px; color:#999; margin-top:30px;">
              For your security, never share this OTP with anyone.
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td align="center" style="padding:30px; background:#f8f8f8; font-size:14px; color:#999;">
            <p style="margin:0;">
              &copy; 2026 Vid-Sphere. All rights reserved.
            </p>
          </td>
        </tr>

      </table>
    </body>
    </html>
  `,
  });

  const saveotp = await mailVerify.findOneAndUpdate(
    {
      email,
    },
    {
      otp: otp,
      otpExpiresAt: Date.now() + 2.5 * 60 * 1000,
      isPasswordResetVerified: false,
    },
    {
      new: true,
      upsert: true,
    }
  );

  if (!saveotp) {
    throw new ApiError(500, "Failed to save otp in server");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, { email }, "OTP sent successfully"));
});

const forgetPasswordOtpVerify = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  if (!email) {
    throw new ApiError(400, "Email is required");
  }
  if (!otp) {
    throw new ApiError(400, "otp is required");
  }

  const checkUser = await mailVerify.findOne({ email });
  if (!checkUser) {
    throw new ApiError(404, "Invalid Mail Id, User not found!.");
  }
  const otpExpireTime = checkUser.otpExpiresAt;
  if (Date.now() >= otpExpireTime) {
    throw new ApiError(400, "OTP Expire, Tray again!");
  }

  if (checkUser.otp == otp) {
    checkUser.isPasswordResetVerified = true;
    await checkUser.save();

    return res
      .status(200)
      .json(new ApiResponse(200, { verification: true }, "OTP verified successfully"));
  } else {
    throw new ApiError(400, "Invalid OTP");
  }
});

const forgetPassword = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email) {
    throw new ApiError(400, "Email is required");
  }
  if (!password) {
    throw new ApiError(400, "password is required");
  }

  const checkUser = await User.findOne({ email });
  if (!checkUser) {
    throw new ApiError(404, "Invalid Email,User not Found!.");
  }

  const mailDoc = await mailVerify.findOne({ email });
  if (!mailDoc || !mailDoc.isPasswordResetVerified) {
    throw new ApiError(400, "Please verify OTP before resetting password");
  }

  checkUser.password = password;
  await checkUser.save();

  mailDoc.isPasswordResetVerified = false;
  await mailDoc.save();

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password reset successfully"));
});

export {
  registerOtpSend,
  registerOtpVerify,
  registerUser,
  forgetpasswordOtpSend,
  forgetPasswordOtpVerify,
  forgetPassword,
};
