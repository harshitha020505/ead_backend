import dotenv from "dotenv";
dotenv.config();

import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import basicAuth from "basic-auth";

const app = express();
app.use(cors());
app.use(express.json());

// MongoDB Atlas connection
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://harshitha_392:Harshitha%400205@cluster0.k4wgcko.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

mongoose
  .connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("DB error:", err));

// Updated schema with name field added
const userInfoSchema = new mongoose.Schema({
  name: { type: String },                // <-- added here
  rollNo: { type: String, required: true, unique: true },
  gender: { type: String },
  skills: { type: String },
  createdAt: { type: Date, default: Date.now },
});

const UserInfo = mongoose.model("UserInfo", userInfoSchema, "m1");

// Save or update user info
app.post("/submit", async (req, res) => {
  try {
    const { name, rollNo, gender, skills } = req.body;
    if (!rollNo) {
      return res.status(400).json({ error: "rollNo is required" });
    }

    // Find existing by rollNo
    const existing = await UserInfo.findOne({ rollNo });
    if (existing) {
      existing.name = name;          // update name too
      existing.gender = gender;
      existing.skills = skills;
      await existing.save();
      return res.json({ message: "User info updated", data: existing });
    }

    const newUser = new UserInfo({ name, rollNo, gender, skills });
    await newUser.save();
    res.json({ message: "User info saved", data: newUser });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
});

// Middleware: Basic hardcoded auth
const adminAuth = (req, res, next) => {
  const user = basicAuth(req);
  if (!user || user.name !== "admin" || user.pass !== "kgr") {
    res.set("WWW-Authenticate", 'Basic realm="Admin Area"');
    return res.status(401).send("Authentication required.");
  }
  next();
};

// Optional: Export all user infos as JSON (protected)
app.get("/export-users", adminAuth, async (req, res) => {
  try {
    const users = await UserInfo.find().lean();
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Export failed" });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
