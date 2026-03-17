import bcrypt from "bcrypt";
import User from "../models/user.model.js";
import {generateToken} from "../config/Token.js";
import { genRefreshToken } from "../config/Token.js";
export const registerUser = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Basic validation
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "All fields are required",
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    // Password validation
    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists",
      });
    }
    const HashPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      password: HashPassword,
    });

    return res.status(201).json({
      success: true,
      message: "User register successfully!",
    });
  } catch (error) {
    console.error("Register error:", error);
    if (error.message.includes("timeout")) {
      return res.status(500).json({
        success: false,
        message: "It looks like your internet is slow, please try again",
      });
    }
    return res.status(500).json({
      success: false,
      message: "Something went wrong while logging in, please try again",
    });
  }
};

export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const accessToken = await generateToken(user._id);
  
    const refreshToken = await genRefreshToken(user._id);
   
    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    });

    // ===== Send response =====
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred during login. Please try again later",
    });
  }
};

export const logoutUser = async (req,res) => {
  try {
    // Clear both tokens from cookies
    res.clearCookie("accessToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    res.clearCookie("refreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    console.error("Logout error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred during logout. Please try again later",
    });
  }
};

export const forgotPassword = async () => {
  try {
    const { email } = req.body;

    // Basic validation
    if (!email) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Email is required",
      });
    }

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // For security, don't reveal if user exists
      return res.status(200).json({
        success: true,
        message:
          "If an account exists with this email, a password otp has been sent to this email.",
      });
    }
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();
    // Generate OTP and set expiry (10 minutes)
    const otp = Math.floor(100000 + Math.random() * 900000);
    const otpExpiry = new Date();
    otpExpiry.setMinutes(otpExpiry.getMinutes() + 10);

    // Update user with OTP
    User.otp = otp;
    User.otpExpiry = otpExpiry;
    await User.save();

    const message = `Yor verification code for password reset is ${otp}`;
    const subject = "Reset Password";

    const isSend = await sendEmail(email, subject, message);

    return res.status(200).json({
      success: true,
      message:
        "If an account exists with this email, a password reset otp has been sent.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message: "An error occurred. Please try again later",
    });
  }
};

export const verifyForgotPasswordOtp = async () => {
  try {
    const { otp, email } = req.body;

    if (!otp || !email) {
      return res.status(400).json({
        success: false,
        message: "OTP is required",
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    // Check if OTP exists and is not expired
    if (!user.otp || !user.otpExpiry) {
      return res.status(400).json({
        success: false,
        message:
          "No password reset code found. Please request a new password reset.",
      });
    }

    // Check if OTP is expired
    if (new Date() > user.otpExpiry) {
      // Clear expired OTP
      user.otp = undefined;
      user.otpExpiry = undefined;
      await user.save();

      return res.status(400).json({
        success: false,
        message:
          "Password reset code has expired. Please request a new password reset.",
      });
    }

    // Compare OTP from token with stored OTP
    if (otp !== user.otp) {
      return res.status(400).json({
        success: false,
        message: "Invalid verification code",
      });
    }

    // Token is valid
    return res.status(200).json({
      success: true,
      message: "Token verified successfully. You can now reset your password.",
      data: {
        id: user._id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Verify forgot password token error:", error);
    return sendResponse(res, {
      statusCode: 500,
      success: false,
      message:
        "An error occurred during token verification. Please try again later",
    });
  }
};

export const resetPassword = async () => {
  try {
    const { token, newPassword } = req.body;

    // Basic validation
    if (!token || !newPassword) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Token and new password are required",
      });
    }

    // Password validation
    if (newPassword.length < 8) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return sendResponse(res, {
        statusCode: 404,
        success: false,
        message: "User not found",
      });
    }

    // Check if OTP exists and is not expired
    if (!user.otp || !user.otpExpiry) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message:
          "No password reset code found. Please request a new password reset.",
      });
    }

    // Check if OTP is expired
    if (new Date() > user.otpExpiry) {
      // Clear expired OTP
      user.otp = undefined;
      user.otpExpiry = undefined;
      await user.save();

      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message:
          "Password reset code has expired. Please request a new password reset.",
      });
    }

    // Compare OTP from token with stored OTP
    if (otp !== user.otp) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: "Invalid verification code",
      });
    }

    const hashPassword = await bcrypt.hash(password, 10);
    user.password = hashPassword;
    // Clear OTP and expiry after successful password reset
    user.otp = undefined;
    user.otpExpiry = undefined;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
      data: {
        id: user._id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return res.status(500).json({
      success: false,
      message:
        "An error occurred during password reset. Please try again later",
    });
  }
};
