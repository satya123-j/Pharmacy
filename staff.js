let currentView = "ALL"; // ALL, AVAILABLE, LEAVE

// ================= LOAD ALL STAFF =================
async function loadStaff() {
  currentView = "ALL";

  const res = await fetch("http://localhost:3000/staff");
  const data = await res.json();

  renderTable(data);
}

// ================= ADD STAFF =================
async function addStaff() {
  const name = document.getElementById("name").value;
  const role = document.getElementById("role").value;
  const age = document.getElementById("age").value;

  await fetch("http://localhost:3000/add-staff", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ name, role, age })
  });

  // clear inputs
  document.getElementById("name").value = "";
  document.getElementById("role").value = "";
  document.getElementById("age").value = "";

  loadStaff();
}


// ================= DELETE =================
async function deleteStaff(id) {
  await fetch(`http://localhost:3000/staff/${id}`, {
    method: "DELETE"
  });

  loadStaff();
}


// ================= SHOW AVAILABLE =================
async function showAvailable() {
  currentView = "AVAILABLE";

  const res = await fetch("http://localhost:3000/staff-status/Available");
  const data = await res.json();

  renderTable(data);
}

async function showLeave() {
  currentView = "LEAVE";

  const res = await fetch(
    "http://localhost:3000/staff-status/" + encodeURIComponent("On Leave")
  );
  const data = await res.json();

  renderTable(data);
}

// ================= TOGGLE =================
async function toggleStatus(id, currentStatus) {
  const newStatus =
    currentStatus === "Available" ? "On Leave" : "Available";

  await fetch(`http://localhost:3000/staff-status/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ status: newStatus })
  });

  // 🔥 KEEP CURRENT FILTER (THIS WAS YOUR BUG)
  if (currentView === "AVAILABLE") {
    showAvailable();
  } else if (currentView === "LEAVE") {
    showLeave();
  } else {
    loadStaff();
  }
}


// ================= RENDER =================
function renderTable(data) {
  const table = document.getElementById("staffTable");

  console.log("Rendering data:", data); // debug

  table.innerHTML = "";

  if (!data || data.length === 0) {
    table.innerHTML = `<tr><td colspan="4">No data found</td></tr>`;
    return;
  }

  data.forEach(s => {
    table.innerHTML += `
      <tr>
        <td>${s.NAME || "-"}</td>
        <td>${s.ROLE || "-"}</td>
        <td>${s.AGE || "-"}</td>
        <td>
          <button onclick="toggleStatus(${s.ID}, '${s.STATUS}')">
            ${s.STATUS === "Available" ? "Set Leave" : "Set Available"}
          </button>

          <button onclick="deleteStaff(${s.ID})">Delete</button>
        </td>
      </tr>
    `;
  });
}


// ================= AUTO LOAD =================
// NEW ✅
if (currentView === "AVAILABLE") {
  showAvailable();
} else {
  loadStaff();
}

window.showAvailable = showAvailable;
window.showLeave = showLeave;
window.addStaff = addStaff;
window.deleteStaff = deleteStaff;
window.toggleStatus = toggleStatus;