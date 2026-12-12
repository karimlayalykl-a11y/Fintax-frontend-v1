var adminMessage = document.getElementById("adminMessage");
var adminOverview = document.getElementById("adminOverview");
var adminUsersTable = document.getElementById("adminUsersTable");
var adminIncomeCategoriesTable = document.getElementById("adminIncomeCategoriesTable");
var adminExpenseCategoriesTable = document.getElementById("adminExpenseCategoriesTable");

var incomeCategories = [];
var expenseCategories = [];
var users = [];
var editingIncomeCategoryId = null;
var editingExpenseCategoryId = null;

var incomeCategoryModal = null;
var expenseCategoryModal = null;

function getAdminModal(elementId) {
  var element = document.getElementById(elementId);
  if (!element || typeof bootstrap === "undefined" || !bootstrap.Modal) {
    return null;
  }

  try {
    return bootstrap.Modal.getOrCreateInstance(element);
  } catch (error) {
    return null;
  }
}

document.getElementById("openAddIncomeCategoryButton").addEventListener("click", function () {
  openIncomeCategoryModal();
});

document.getElementById("openAddExpenseCategoryButton").addEventListener("click", function () {
  openExpenseCategoryModal();
});

document.getElementById("incomeCategoryForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  await saveIncomeCategory();
});

document.getElementById("expenseCategoryForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  await saveExpenseCategory();
});

loadAdminDashboard();

async function loadAdminDashboard() {
  await loadUsers();
  await loadIncomeCategories();
  await loadExpenseCategories();
  renderOverview();
}

async function loadUsers() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/admin/users", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status !== 200) {
      adminUsersTable.innerHTML =
        '<tr><td colspan="7" class="text-center text-secondary">Users unavailable.</td></tr>';
      showAdminMessage(getErrorMessage(response.status, data.message), "alert-danger");
      return;
    }

    users = data.users || [];
    renderUsers();
  } catch (error) {
    adminUsersTable.innerHTML =
      '<tr><td colspan="7" class="text-center text-secondary">Users unavailable.</td></tr>';
  }

  renderOverview();
}

function renderUsers() {
  if (users.length === 0) {
    adminUsersTable.innerHTML =
      '<tr><td colspan="7" class="text-center text-secondary">No users found.</td></tr>';
    return;
  }

  var html = "";
  users.forEach(function (item) {
    var roleLabel = item.role === "admin" ? "Admin" : "User";
    var statusLabel = item.is_active ? "Active" : "Inactive";
    var statusClass = item.is_active ? "status-success" : "status-danger";

    html += "<tr>";
    html += "<td>" + escapeText(item.user_id) + "</td>";
    html += "<td>" + escapeText((item.first_name || "") + " " + (item.last_name || "")) + "</td>";
    html += "<td>" + escapeText(item.email) + "</td>";
    html += "<td>" + escapeText(roleLabel) + "</td>";
    html += '<td><span class="status-label ' + statusClass + '">' + statusLabel + "</span></td>";
    html += "<td>" + escapeText(formatDate(item.created_at)) + "</td>";
    html += "<td>";
    html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 user-status" data-id="' +
      item.user_id + '" data-active="' + item.is_active + '">' +
      (item.is_active ? "Deactivate" : "Activate") + "</button>";

    html += '<select class="form-select form-select-sm d-inline-block w-auto user-role" data-id="' +
      item.user_id + '">';
    html += '<option value="user"' + (item.role === "user" ? " selected" : "") + ">User</option>";
    html += '<option value="admin"' + (item.role === "admin" ? " selected" : "") + ">Admin</option>";
    html += "</select>";
    html += "</td>";
    html += "</tr>";
  });

  adminUsersTable.innerHTML = html;
  addUserListeners();
}

function addUserListeners() {
  var statusButtons = document.getElementsByClassName("user-status");
  for (var i = 0; i < statusButtons.length; i++) {
    statusButtons[i].addEventListener("click", function () {
      var id = Number(this.getAttribute("data-id"));
      var active = this.getAttribute("data-active") === "true";
      changeUserStatus(id, !active);
    });
  }

  var roleSelects = document.getElementsByClassName("user-role");
  for (var j = 0; j < roleSelects.length; j++) {
    roleSelects[j].addEventListener("change", function () {
      var id = Number(this.getAttribute("data-id"));
      var role = this.value;
      var select = this;
      changeUserRole(id, role, select);
    });
  }
}

async function changeUserStatus(id, isActive) {
  var action = isActive ? "activate" : "deactivate";
  if (!window.confirm("Are you sure you want to " + action + " this user?")) {
    await loadUsers();
    return;
  }

  try {
    var response = await fetch(
      API_BASE_URL + "/api/v1/admin/users/" + id + "/status",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ is_active: isActive })
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status === 200) {
      showAdminMessage(data.message || "User status updated successfully.", "alert-success");
      await loadUsers();
    } else {
      showAdminMessage(getErrorMessage(response.status, data.message), "alert-danger");
      await loadUsers();
    }
  } catch (error) {
    showAdminMessage("Unable to connect to the server.", "alert-danger");
  }
}

async function changeUserRole(id, role, select) {
  var confirmation = "Are you sure you want to change this user's role to " + role + "?";
  if (!window.confirm(confirmation)) {
    await loadUsers();
    return;
  }

  try {
    var response = await fetch(
      API_BASE_URL + "/api/v1/admin/users/" + id + "/role",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ role: role })
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status === 200) {
      showAdminMessage(data.message || "User role updated successfully.", "alert-success");
      await loadUsers();
    } else {
      showAdminMessage(getErrorMessage(response.status, data.message), "alert-danger");
      await loadUsers();
    }
  } catch (error) {
    showAdminMessage("Unable to connect to the server.", "alert-danger");
  }
}

async function loadIncomeCategories() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/admin/income-categories", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status !== 200) {
      adminIncomeCategoriesTable.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary">Income categories unavailable.</td></tr>';
      showAdminMessage(getErrorMessage(response.status, data.message), "alert-danger");
      return;
    }

    incomeCategories = data.categories || [];
    renderIncomeCategories();
  } catch (error) {
    adminIncomeCategoriesTable.innerHTML =
      '<tr><td colspan="5" class="text-center text-secondary">Income categories unavailable.</td></tr>';
  }

  renderOverview();
}

function renderIncomeCategories() {
  if (incomeCategories.length === 0) {
    adminIncomeCategoriesTable.innerHTML =
      '<tr><td colspan="5" class="text-center text-secondary">No income categories found.</td></tr>';
    return;
  }

  var html = "";
  incomeCategories.forEach(function (item) {
    var statusLabel = item.is_active ? "Active" : "Inactive";
    var statusClass = item.is_active ? "status-success" : "status-danger";

    html += "<tr>";
    html += "<td>" + escapeText(item.category_name) + "</td>";
    html += "<td>" + escapeText(formatIncomeType(item.income_type)) + "</td>";
    html += "<td>" + escapeText(item.description || "") + "</td>";
    html += '<td><span class="status-label ' + statusClass + '">' + statusLabel + "</span></td>";
    html += "<td>";
    html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 income-category-edit" data-id="' +
      item.category_id + '">Edit</button>';
    html += '<button type="button" class="btn btn-sm ' +
      (item.is_active ? "btn-danger" : "btn-success") +
      ' income-category-status" data-id="' + item.category_id +
      '" data-active="' + item.is_active + '">' +
      (item.is_active ? "Deactivate" : "Activate") + "</button>";
    html += "</td></tr>";
  });
  adminIncomeCategoriesTable.innerHTML = html;
  addIncomeCategoryListeners();
}

function addIncomeCategoryListeners() {
  var editButtons = document.getElementsByClassName("income-category-edit");
  for (var i = 0; i < editButtons.length; i++) {
    editButtons[i].addEventListener("click", function () {
      openIncomeCategoryModal(Number(this.getAttribute("data-id")));
    });
  }

  var statusButtons = document.getElementsByClassName("income-category-status");
  for (var j = 0; j < statusButtons.length; j++) {
    statusButtons[j].addEventListener("click", function () {
      var id = Number(this.getAttribute("data-id"));
      var active = this.getAttribute("data-active") === "true";
      changeIncomeCategoryStatus(id, !active);
    });
  }
}

async function changeIncomeCategoryStatus(id, isActive) {
  var action = isActive ? "activate" : "deactivate";
  if (!window.confirm("Are you sure you want to " + action + " this income category?")) {
    return;
  }

  try {
    var response = await fetch(
      API_BASE_URL + "/api/v1/admin/income-categories/" + id + "/status",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ is_active: isActive })
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status === 200) {
      showAdminMessage(data.message || "Income category status updated.", "alert-success");
      await loadIncomeCategories();
    } else {
      showAdminMessage(getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showAdminMessage("Unable to connect to the server.", "alert-danger");
  }
}

function openIncomeCategoryModal(id) {
  editingIncomeCategoryId = null;
  document.getElementById("incomeCategoryForm").reset();
  hideFormMessage(document.getElementById("incomeCategoryMessage"));

  if (id) {
    var category = null;
    for (var i = 0; i < incomeCategories.length; i++) {
      if (Number(incomeCategories[i].category_id) === id) {
        category = incomeCategories[i];
        break;
      }
    }
    if (!category) {
      showAdminMessage("Income category not found.", "alert-danger");
      return;
    }
    editingIncomeCategoryId = id;
    document.getElementById("incomeCategoryModalTitle").textContent = "Edit Income Category";
    document.getElementById("saveIncomeCategoryButton").textContent = "Update Category";
    document.getElementById("incomeCategoryName").value = category.category_name;
    document.getElementById("incomeCategoryType").value = category.income_type;
    document.getElementById("incomeCategoryDescription").value = category.description || "";
  } else {
    document.getElementById("incomeCategoryModalTitle").textContent = "Add Income Category";
    document.getElementById("saveIncomeCategoryButton").textContent = "Save Category";
  }

  incomeCategoryModal = getAdminModal("incomeCategoryModal");
  if (incomeCategoryModal) {
    incomeCategoryModal.show();
  } else {
    showAdminMessage("Unable to open the income category form.", "alert-danger");
  }
}

async function saveIncomeCategory() {
  var name = document.getElementById("incomeCategoryName").value.trim();
  var type = document.getElementById("incomeCategoryType").value;
  var description = document.getElementById("incomeCategoryDescription").value.trim();
  var messageElement = document.getElementById("incomeCategoryMessage");

  hideFormMessage(messageElement);

  if (name === "") {
    showFormMessage(messageElement, "Category name is required.");
    document.getElementById("incomeCategoryName").focus();
    return;
  }
  if (name.length > 100) {
    showFormMessage(messageElement, "Category name cannot exceed 100 characters.");
    return;
  }
  if (type !== "employment" && type !== "freelance" && type !== "other") {
    showFormMessage(messageElement, "Please select a valid income type.");
    return;
  }
  if (description.length > 255) {
    showFormMessage(messageElement, "Description cannot exceed 255 characters.");
    return;
  }

  var url = API_BASE_URL + "/api/v1/admin/income-categories";
  var method = "POST";
  if (editingIncomeCategoryId !== null) {
    url += "/" + editingIncomeCategoryId;
    method = "PUT";
  }

  var saveButton = document.getElementById("saveIncomeCategoryButton");
  saveButton.disabled = true;

  try {
    var response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        category_name: name,
        description: description,
        income_type: type
      })
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status === 200 || response.status === 201) {
      if (incomeCategoryModal) {
        incomeCategoryModal.hide();
      }
      showAdminMessage(data.message || "Income category saved successfully.", "alert-success");
      await loadIncomeCategories();
    } else if (response.status === 409) {
      showFormMessage(messageElement, "This income category already exists.");
    } else {
      showFormMessage(messageElement, getErrorMessage(response.status, data.message));
    }
  } catch (error) {
    showFormMessage(messageElement, "Unable to connect to the server.");
  } finally {
    saveButton.disabled = false;
  }
}

async function loadExpenseCategories() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/admin/expense-categories", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status !== 200) {
      adminExpenseCategoriesTable.innerHTML =
        '<tr><td colspan="4" class="text-center text-secondary">Expense categories unavailable.</td></tr>';
      showAdminMessage(getErrorMessage(response.status, data.message), "alert-danger");
      return;
    }

    expenseCategories = data.categories || [];
    renderExpenseCategories();
  } catch (error) {
    adminExpenseCategoriesTable.innerHTML =
      '<tr><td colspan="4" class="text-center text-secondary">Expense categories unavailable.</td></tr>';
  }

  renderOverview();
}

function renderExpenseCategories() {
  if (expenseCategories.length === 0) {
    adminExpenseCategoriesTable.innerHTML =
      '<tr><td colspan="4" class="text-center text-secondary">No expense categories found.</td></tr>';
    return;
  }

  var html = "";
  expenseCategories.forEach(function (item) {
    var statusLabel = item.is_active ? "Active" : "Inactive";
    var statusClass = item.is_active ? "status-success" : "status-danger";

    html += "<tr>";
    html += "<td>" + escapeText(item.category_name) + "</td>";
    html += "<td>" + escapeText(item.description || "") + "</td>";
    html += '<td><span class="status-label ' + statusClass + '">' + statusLabel + "</span></td>";
    html += "<td>";
    html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 expense-category-edit" data-id="' +
      item.category_id + '">Edit</button>';
    html += '<button type="button" class="btn btn-sm ' +
      (item.is_active ? "btn-danger" : "btn-success") +
      ' expense-category-status" data-id="' + item.category_id +
      '" data-active="' + item.is_active + '">' +
      (item.is_active ? "Deactivate" : "Activate") + "</button>";
    html += "</td></tr>";
  });
  adminExpenseCategoriesTable.innerHTML = html;
  addExpenseCategoryListeners();
}

function addExpenseCategoryListeners() {
  var editButtons = document.getElementsByClassName("expense-category-edit");
  for (var i = 0; i < editButtons.length; i++) {
    editButtons[i].addEventListener("click", function () {
      openExpenseCategoryModal(Number(this.getAttribute("data-id")));
    });
  }

  var statusButtons = document.getElementsByClassName("expense-category-status");
  for (var j = 0; j < statusButtons.length; j++) {
    statusButtons[j].addEventListener("click", function () {
      var id = Number(this.getAttribute("data-id"));
      var active = this.getAttribute("data-active") === "true";
      changeExpenseCategoryStatus(id, !active);
    });
  }
}

async function changeExpenseCategoryStatus(id, isActive) {
  var action = isActive ? "activate" : "deactivate";
  if (!window.confirm("Are you sure you want to " + action + " this expense category?")) {
    return;
  }

  try {
    var response = await fetch(
      API_BASE_URL + "/api/v1/admin/expense-categories/" + id + "/status",
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ is_active: isActive })
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status === 200) {
      showAdminMessage(data.message || "Expense category status updated.", "alert-success");
      await loadExpenseCategories();
    } else {
      showAdminMessage(getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showAdminMessage("Unable to connect to the server.", "alert-danger");
  }
}

function openExpenseCategoryModal(id) {
  editingExpenseCategoryId = null;
  document.getElementById("expenseCategoryForm").reset();
  hideFormMessage(document.getElementById("expenseCategoryMessage"));

  if (id) {
    var category = null;
    for (var i = 0; i < expenseCategories.length; i++) {
      if (Number(expenseCategories[i].category_id) === id) {
        category = expenseCategories[i];
        break;
      }
    }
    if (!category) {
      showAdminMessage("Expense category not found.", "alert-danger");
      return;
    }
    editingExpenseCategoryId = id;
    document.getElementById("expenseCategoryModalTitle").textContent = "Edit Expense Category";
    document.getElementById("saveExpenseCategoryButton").textContent = "Update Category";
    document.getElementById("expenseCategoryName").value = category.category_name;
    document.getElementById("expenseCategoryDescription").value = category.description || "";
  } else {
    document.getElementById("expenseCategoryModalTitle").textContent = "Add Expense Category";
    document.getElementById("saveExpenseCategoryButton").textContent = "Save Category";
  }

  expenseCategoryModal = getAdminModal("expenseCategoryModal");
  if (expenseCategoryModal) {
    expenseCategoryModal.show();
  } else {
    showAdminMessage("Unable to open the expense category form.", "alert-danger");
  }
}

async function saveExpenseCategory() {
  var name = document.getElementById("expenseCategoryName").value.trim();
  var description = document.getElementById("expenseCategoryDescription").value.trim();
  var messageElement = document.getElementById("expenseCategoryMessage");

  hideFormMessage(messageElement);

  if (name === "") {
    showFormMessage(messageElement, "Category name is required.");
    document.getElementById("expenseCategoryName").focus();
    return;
  }
  if (name.length > 100) {
    showFormMessage(messageElement, "Category name cannot exceed 100 characters.");
    return;
  }
  if (description.length > 255) {
    showFormMessage(messageElement, "Description cannot exceed 255 characters.");
    return;
  }

  var url = API_BASE_URL + "/api/v1/admin/expense-categories";
  var method = "POST";
  if (editingExpenseCategoryId !== null) {
    url += "/" + editingExpenseCategoryId;
    method = "PUT";
  }

  var saveButton = document.getElementById("saveExpenseCategoryButton");
  saveButton.disabled = true;

  try {
    var response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        category_name: name,
        description: description
      })
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status === 200 || response.status === 201) {
      if (expenseCategoryModal) {
        expenseCategoryModal.hide();
      }
      showAdminMessage(data.message || "Expense category saved successfully.", "alert-success");
      await loadExpenseCategories();
    } else if (response.status === 409) {
      showFormMessage(messageElement, "This expense category already exists.");
    } else {
      showFormMessage(messageElement, getErrorMessage(response.status, data.message));
    }
  } catch (error) {
    showFormMessage(messageElement, "Unable to connect to the server.");
  } finally {
    saveButton.disabled = false;
  }
}

function renderOverview() {
  var activeUsers = 0;
  var inactiveUsers = 0;
  var administrators = 0;

  users.forEach(function (item) {
    if (item.is_active) {
      activeUsers++;
    } else {
      inactiveUsers++;
    }
    if (item.role === "admin") {
      administrators++;
    }
  });

  var cards = [
    ["Total Users", users.length],
    ["Active Users", activeUsers],
    ["Inactive Users", inactiveUsers],
    ["Administrators", administrators],
    ["Income Categories", incomeCategories.length],
    ["Expense Categories", expenseCategories.length]
  ];

  var html = "";
  cards.forEach(function (item) {
    html += '<div class="col-12 col-sm-6 col-xl-4">';
    html += '<div class="dashboard-summary-card">';
    html += '<p class="dashboard-currency">' + escapeText(item[0]) + "</p>";
    html += "<strong>" + escapeText(item[1]) + "</strong>";
    html += "</div></div>";
  });
  adminOverview.innerHTML = html;
}

async function handleAuthStatus(status) {
  if (status === 401) {
    window.location.href = "login.html";
    return true;
  }
  if (status === 403) {
    window.location.href = "dashboard.html";
    return true;
  }
  return false;
}

function getErrorMessage(status, message) {
  if (message) {
    return message;
  }
  if (status === 400) {
    return "Validation or administrator protection error.";
  }
  if (status === 404) {
    return "Record not found.";
  }
  if (status === 409) {
    return "Duplicate category.";
  }
  if (status === 500) {
    return "Server error.";
  }
  return "The request could not be completed.";
}

function showAdminMessage(message, alertClass) {
  adminMessage.textContent = message;
  adminMessage.className = "alert " + alertClass;
}

function showFormMessage(element, message) {
  element.textContent = message;
  element.className = "alert alert-danger";
}

function hideFormMessage(element) {
  element.textContent = "";
  element.className = "alert d-none";
}

function formatIncomeType(value) {
  if (value === "employment") {
    return "Employment";
  }
  if (value === "freelance") {
    return "Freelance";
  }
  if (value === "other") {
    return "Other";
  }
  return value || "-";
}

function formatDate(dateValue) {
  if (!dateValue) {
    return "-";
  }
  var date = new Date(dateValue);
  if (isNaN(date.getTime())) {
    return dateValue;
  }
  return date.toLocaleDateString();
}

function escapeText(value) {
  if (value === null || value === undefined) {
    return "";
  }
  var text = document.createElement("span");
  text.textContent = String(value);
  return text.innerHTML;
}