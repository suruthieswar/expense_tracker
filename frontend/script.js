// ================== Utility Functions ==================
function showNotification(message, type = 'info') {
  const notification = document.getElementById('notification');
  notification.textContent = message;
  notification.className = `notification ${type} show`;
  setTimeout(() => notification.classList.remove('show'), 3000);
}

function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  const icon = input.nextElementSibling.querySelector('i');
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.replace('fa-eye', 'fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.replace('fa-eye-slash', 'fa-eye');
  }
}

const API_URL = "http://localhost:5000";

// =======================================================
// ================== INDEX PAGE (Login/Signup) ==========
document.addEventListener('DOMContentLoaded', () => {
  if (window.location.pathname.includes('index.html') || window.location.pathname === "/") {
    const loginForm = document.getElementById("login-form");
    const signupForm = document.getElementById("signup-form");

    // Switch forms
    document.getElementById("show-signup").onclick = () => {
      loginForm.classList.add("hidden-form");
      signupForm.classList.remove("hidden-form");
    };
    document.getElementById("show-login").onclick = () => {
      signupForm.classList.add("hidden-form");
      loginForm.classList.remove("hidden-form");
    };

    // Signup
    signupForm.onsubmit = async (e) => {
      e.preventDefault();
      const name = document.getElementById('signup-name').value;
      const email = document.getElementById('signup-email').value;
      const mobile = document.getElementById('signup-mobile').value;
      const password = document.getElementById('signup-password').value;

      const res = await fetch(`${API_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, mobile, password })
      });
      const data = await res.json();
      showNotification(data.message, data.success ? "success" : "error");
      if (data.success) signupForm.reset();
    };

    // Login
    loginForm.onsubmit = async (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;

      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("currentUser", JSON.stringify(data.user));
        showNotification("Login successful! Redirecting...", "success");
        setTimeout(() => { window.location.href = 'dashboard.html'; }, 1000);
      } else {
        showNotification(data.message, "error");
      }
    };
  }

  // =====================================================
  // ================== DASHBOARD PAGE ===================
  if (window.location.pathname.includes('dashboard.html')) {
    let currentUser = JSON.parse(localStorage.getItem("currentUser"));
    if (!currentUser) { window.location.href = 'index.html'; return; }

    // Display user info
    document.getElementById("user-name").textContent = currentUser.name;
    document.getElementById("user-email").textContent = currentUser.email;

    // Logout
    document.getElementById("logout-btn").onclick = () => {
      localStorage.removeItem("currentUser");
      showNotification("Logged out!", "success");
      setTimeout(() => window.location.href = "index.html", 1000);
    };

    // Navigation (switch between sections)
    const navItems = document.querySelectorAll('.nav-item');
    const contentSections = document.querySelectorAll('.content-section');
    navItems.forEach(item => {
      item.addEventListener('click', (e) => {
        e.preventDefault();
        const section = item.getAttribute('data-section');

        // Update active nav
        navItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        // Show section
        contentSections.forEach(sec => sec.classList.remove('active'));
        document.getElementById(`${section}-section`).classList.add('active');
      });
    });

    // -------- Groups --------
    async function loadGroups() {
      const res = await fetch(`${API_URL}/groups/${currentUser.email}`);
      const data = await res.json();
      if (data.success) renderGroups(data.groups);
    }

    function renderGroups(groups) {
      const groupsList = document.getElementById('groups-list');
      groupsList.innerHTML = "";
      groups.forEach(g => {
        const div = document.createElement("div");
        div.className = "group-card";
        div.innerHTML = `
          <h3>${g.name}</h3>
          <p>Members: ${g.members.join(", ")}</p>
          <button class="btn-view" onclick="viewGroup('${g._id}', '${g.name}')">View</button>
          <button class="btn-add" onclick="openExpenseModal('${g._id}', '${g.name}')">+ Add Expense</button>
        `;
        groupsList.appendChild(div);
      });
    }

    document.getElementById("create-group").onclick = async () => {
      const name = document.getElementById("group-name").value;
      if (!name) return showNotification("Enter group name", "error");

      const res = await fetch(`${API_URL}/groups`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, createdBy: currentUser.email, members: [currentUser.email] })
      });
      const data = await res.json();
      if (data.success) {
        showNotification("Group created!", "success");
        document.getElementById("group-name").value = "";
        loadGroups();
      }
    };

    // -------- View Group Modal --------
    window.viewGroup = async (groupId, groupName) => {
      const modal = document.getElementById("group-modal");
      const title = document.getElementById("group-modal-title");
      const membersList = document.getElementById("group-members-list");

      title.textContent = `Group: ${groupName}`;
      modal.style.display = "block";
      modal.setAttribute("data-group-id", groupId);

      // Load group details
      const res = await fetch(`${API_URL}/groups/details/${groupId}`);
      const data = await res.json();
      if (data.success) {
        membersList.innerHTML = "<h3>Members:</h3><ul>" +
          data.group.members.map(m => `<li>${m}</li>`).join("") +
          "</ul>";
      }
    };

    // -------- Add Member to Group --------
    document.getElementById("add-member-btn").onclick = async () => {
      const modal = document.getElementById("group-modal");
      const groupId = modal.getAttribute("data-group-id");
      const newMember = document.getElementById("add-member-input").value;

      if (!newMember) return showNotification("Enter member email", "error");

      const res = await fetch(`${API_URL}/groups/add-member/${groupId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: newMember })
      });
      const data = await res.json();
      if (data.success) {
        showNotification("Member added!", "success");
        document.getElementById("add-member-input").value = "";
        viewGroup(groupId, document.getElementById("group-modal-title").textContent.replace("Group: ", ""));
        loadGroups();
      } else {
        showNotification(data.message, "error");
      }
    };

    // -------- Close Group Modal --------
    document.querySelectorAll("#group-modal .close").forEach(btn => {
      btn.onclick = () => { document.getElementById("group-modal").style.display = "none"; };
    });

    // -------- Expenses --------
    const expenseModal = document.getElementById("expense-modal");
    const closeExpenseModal = expenseModal.querySelector(".close");

    window.openExpenseModal = async (groupId, groupName) => {
      expenseModal.style.display = "block";
      expenseModal.setAttribute("data-group-id", groupId);

      // Load group members into datalist
      const res = await fetch(`${API_URL}/groups/details/${groupId}`);
      const data = await res.json();
      if (data.success) {
        const membersList = document.getElementById("members-list");
        membersList.innerHTML = "";
        data.group.members.forEach(m => {
          const opt = document.createElement("option");
          opt.value = m;
          membersList.appendChild(opt);
        });

        document.getElementById("expense-group").innerHTML =
          `<option value="${groupId}">${groupName}</option>`;
      }
    };

    closeExpenseModal.onclick = () => { expenseModal.style.display = "none"; };

    document.getElementById("add-expense").onclick = async () => {
      const groupId = expenseModal.getAttribute("data-group-id");
      const payer = document.getElementById("expense-payer").value;
      const amount = parseFloat(document.getElementById("expense-amount").value);
      let contribution = document.getElementById("expense-contribution").value;
      if (contribution === "custom") contribution = document.getElementById("custom-percentage").value;
      const description = document.getElementById("expense-description").value;

      if (!groupId || !payer || !amount) return showNotification("Fill all fields", "error");

      const res = await fetch(`${API_URL}/expenses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ groupId, payer, amount, contribution, description })
      });
      const data = await res.json();
      if (data.success) {
        showNotification("Expense added!", "success");
        expenseModal.style.display = "none";
        loadGroups();
        loadSettlements();
      } else {
        showNotification(data.message, "error");
      }
    };

    // -------- Settlements --------
    async function loadSettlements() {
      const res = await fetch(`${API_URL}/groups/${currentUser.email}`);
      const data = await res.json();
      if (!data.success) return;

      const summaryDiv = document.getElementById('settlement-summary');
      summaryDiv.innerHTML = "";

      data.groups.forEach(group => {
        if (!group.expenses || group.expenses.length === 0) {
          summaryDiv.innerHTML += `<div class="card"><h3>${group.name}</h3><p>No expenses yet</p></div>`;
          return;
        }

        let balances = {};
        group.members.forEach(m => balances[m] = 0);
        group.expenses.forEach(exp => {
          balances[exp.payer] += exp.amount;
        });

        let total = Object.values(balances).reduce((a, b) => a + b, 0);
        let fairShare = total / group.members.length;
        let settlements = {};
        group.members.forEach(m => settlements[m] = balances[m] - fairShare);

        let table = `
          <div class="card">
            <h3>${group.name}</h3>
            <table>
              <tr><th>Member</th><th>Balance</th></tr>
        `;

        Object.entries(settlements).forEach(([member, balance]) => {
          const absBalance = Math.abs(balance).toFixed(2);
          table += `
            <tr>
              <td>${member} ${member === currentUser.email ? "(You)" : ""}</td>
              <td class="${balance >= 0 ? 'positive' : 'negative'}">
                ${balance >= 0 ? 'Receives' : 'Owes'} ₹${absBalance}
              </td>
            </tr>
          `;
        });

        table += "</table></div>";
        summaryDiv.innerHTML += table;
      });

      if (summaryDiv.innerHTML === "") {
        summaryDiv.innerHTML = "<p>No settlements needed at this time.</p>";
      }
    }

    // Init
    loadGroups();
    loadSettlements();
  }
});
