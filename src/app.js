import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

const app = express();

// ✅ CORS configuration
app.use(
  cors({
    origin: "http://localhost:5173", // frontend URL
    credentials: true, // allow cookies
  })
);

app.use(express.json());
app.use(cookieParser());

// ================= Routes ================
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import geminiResponse from "../gemini.js";

app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);


export default app;