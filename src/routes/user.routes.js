import  express  from "express";
import upload from "../middleware/multer.js"
import { askToAssistant, getCurrentUser, updateAssistant } from "../controllers/user.controller.js";
import authCheck from "../middleware/authCheck.middleware.js";
const router = express.Router();

router.get("/get-user", authCheck, getCurrentUser);
router.post("/update-user",authCheck, upload.single("assistantImage"), updateAssistant)
router.post("/ask-to-assistant",authCheck, askToAssistant) 

export default router;