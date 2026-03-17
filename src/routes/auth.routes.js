import  express  from "express";
import {
  registerUser,
  loginUser,
  logoutUser,
  forgotPassword,
  verifyForgotPasswordOtp,
  resetPassword,
} from "../controllers/auth.controller.js";
 import  authCheck from "../middleware/authCheck.middleware.js";

const router = express.Router();

router.post("/signup", registerUser);
router.post("/signin", loginUser);
router.post("/forget-password", forgotPassword);
router.post("/verify-otp", verifyForgotPasswordOtp);
router.post("/resend-otp", forgotPassword)
router.post("/reset-password",resetPassword);
router.post("/logout", authCheck, logoutUser)

export default router;