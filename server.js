const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
app.use(cors());
app.use(express.json());
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // <-- Serves index.html, style.css, and app.js


// Replace with your MongoDB Atlas connection string
const MONGO_URI = "mongodb+srv://jeffersonn2377_db_user:jeff1234@cluster0.dbvhion.mongodb.net/";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("✅ Connected to MongoDB Atlas!"))
  .catch((err) => console.error("❌ MongoDB Connection Error:", err.message));

// 1. Admin / User Schema (For Registration & Login)
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String
});
const User = mongoose.model("User", userSchema);

// 2. Employee Schema (For CRUD & Statistics)
const employeeSchema = new mongoose.Schema({
  empId: String,
  name: String,
  email: String,
  department: String,
  role: String,
  salary: Number,
  status: { type: String, default: "Active" }
});
const Employee = mongoose.model("Employee", employeeSchema);

// --- AUTH ROUTES ---
app.post("/api/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: "Email already registered!" });

    const user = await User.create({ name, email, password });
    res.json({ message: "Registration successful!", user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email, password });
    if (!user) return res.status(401).json({ message: "Invalid email or password!" });

    res.json({ message: "Login successful!", user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- EMPLOYEE CRUD ROUTES ---
// CREATE: Add new employee
app.post("/api/employees", async (req, res) => {
  try {
    const emp = await Employee.create(req.body);
    res.json({ message: "Employee added!", employee: emp });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// READ: Get all employees
app.get("/api/employees", async (req, res) => {
  try {
    const list = await Employee.find().sort({ _id: -1 });
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// UPDATE: Edit employee details
app.put("/api/employees/:id", async (req, res) => {
  try {
    const updated = await Employee.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json({ message: "Employee updated!", employee: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE: Remove employee
app.delete("/api/employees/:id", async (req, res) => {
  try {
    await Employee.findByIdAndDelete(req.params.id);
    res.json({ message: "Employee deleted!" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("EMS Backend running on port " + PORT));
