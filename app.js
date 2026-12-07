const API_BASE = "/api";
const API_BASE = "http://localhost:5000/api";
let employees = [];
let currentUser = JSON.parse(localStorage.getItem("ems_user")) || null;

function showToast(msg) {
  const old = document.querySelector(".toast");
  if (old) old.remove();
  const t = document.createElement("div");
  t.className = "toast";
  t.innerText = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2800);
}

window.onload = function () {
  if (currentUser) enterDashboard();
};

function switchTab(mode) {
  document.getElementById("tabLogin").classList.toggle("active", mode === "login");
  document.getElementById("tabRegister").classList.toggle("active", mode === "register");
  document.getElementById("loginForm").classList.toggle("hidden", mode !== "login");
  document.getElementById("registerForm").classList.toggle("hidden", mode !== "register");
}

async function handleRegister(e) {
  e.preventDefault();
  const payload = {
    name: document.getElementById("regName").value.trim(),
    email: document.getElementById("regEmail").value.trim(),
    password: document.getElementById("regPassword").value
  };

  const res = await fetch(API_BASE + "/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return showToast("⚠️ " + data.message);

  showToast("✓ Registered! Please log in.");
  switchTab("login");
}

async function handleLogin(e) {
  e.preventDefault();
  const payload = {
    email: document.getElementById("loginEmail").value.trim(),
    password: document.getElementById("loginPassword").value
  };

  const res = await fetch(API_BASE + "/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  if (!res.ok) return showToast("⚠️ " + data.message);

  currentUser = data.user;
  localStorage.setItem("ems_user", JSON.stringify(currentUser));
  enterDashboard();
}

function enterDashboard() {
  document.getElementById("authSection").classList.add("hidden");
  document.getElementById("appShell").classList.remove("hidden");
  document.getElementById("adminGreeting").innerText = "Admin: " + currentUser.name;
  fetchEmployees();
}

function logout() {
  localStorage.removeItem("ems_user");
  location.reload();
}

// READ: Fetch employees from MongoDB & compute statistics
async function fetchEmployees() {
  const res = await fetch(API_BASE + "/employees");
  employees = await res.json();
  updateStats();
  renderTable();
}

function updateStats() {
  document.getElementById("statTotal").innerText = employees.length;
  const activeCount = employees.filter((e) => e.status === "Active").length;
  document.getElementById("statActive").innerText = activeCount;

  const uniqueDepts = new Set(employees.map((e) => e.department));
  document.getElementById("statDepts").innerText = uniqueDepts.size;

  const totalPayroll = employees.reduce((sum, e) => sum + Number(e.salary || 0), 0);
  document.getElementById("statPayroll").innerText = "₹" + totalPayroll.toLocaleString("en-IN");
}

function renderTable() {
  const query = document.getElementById("searchEmp").value.toLowerCase();
  const tbody = document.getElementById("empTableBody");

  const filtered = employees.filter(
    (e) =>
      e.name.toLowerCase().includes(query) ||
      e.empId.toLowerCase().includes(query) ||
      e.department.toLowerCase().includes(query)
  );

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--muted);">No employees found in MongoDB. Add one above!</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered
    .map(
      (e) => `
      <tr>
        <td><strong>${e.empId}</strong></td>
        <td>${e.name}<br><span style="font-size:12px; color:var(--muted);">${e.email}</span></td>
        <td>${e.department}</td>
        <td>${e.role}</td>
        <td>₹${Number(e.salary).toLocaleString("en-IN")}</td>
        <td><span class="status-pill ${e.status === "Active" ? "status-active" : "status-leave"}">${e.status}</span></td>
        <td>
          <button class="action-btn edit-btn" onclick="startEdit('${e._id}')">Edit</button>
          <button class="action-btn del-btn" onclick="deleteEmployee('${e._id}')">Delete</button>
        </td>
      </tr>
    `
    )
    .join("");
}

// CREATE or UPDATE Employee in MongoDB
async function saveEmployee(e) {
  e.preventDefault();
  const editId = document.getElementById("editMongoId").value;
  const payload = {
    empId: document.getElementById("empId").value.trim(),
    name: document.getElementById("empName").value.trim(),
    email: document.getElementById("empEmail").value.trim(),
    department: document.getElementById("empDept").value,
    role: document.getElementById("empRole").value.trim(),
    salary: Number(document.getElementById("empSalary").value),
    status: document.getElementById("empStatus").value
  };

  if (editId) {
    await fetch(API_BASE + "/employees/" + editId, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    showToast("✓ Employee updated in MongoDB!");
  } else {
    await fetch(API_BASE + "/employees", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    showToast("✓ New employee saved to MongoDB!");
  }

  resetForm();
  fetchEmployees();
}

function startEdit(mongoId) {
  const emp = employees.find((e) => e._id === mongoId);
  if (!emp) return;

  document.getElementById("editMongoId").value = emp._id;
  document.getElementById("empId").value = emp.empId;
  document.getElementById("empName").value = emp.name;
  document.getElementById("empEmail").value = emp.email;
  document.getElementById("empDept").value = emp.department;
  document.getElementById("empRole").value = emp.role;
  document.getElementById("empSalary").value = emp.salary;
  document.getElementById("empStatus").value = emp.status;

  document.getElementById("formTitle").innerText = "✏️ Edit Employee (" + emp.empId + ")";
  document.getElementById("submitBtn").innerText = "Update Employee";
  document.getElementById("cancelEditBtn").classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function resetForm() {
  document.getElementById("empForm").reset();
  document.getElementById("editMongoId").value = "";
  document.getElementById("formTitle").innerText = "➕ Add New Employee";
  document.getElementById("submitBtn").innerText = "Save Employee";
  document.getElementById("cancelEditBtn").classList.add("hidden");
}

// DELETE Employee from MongoDB
async function deleteEmployee(mongoId) {
  if (!confirm("Delete this employee record permanently from MongoDB?")) return;

  await fetch(API_BASE + "/employees/" + mongoId, { method: "DELETE" });
  showToast("🗑️ Employee deleted from MongoDB!");
  fetchEmployees();
}
