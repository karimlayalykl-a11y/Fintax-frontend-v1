var recurringIncomeTable = document.getElementById("recurringIncomeTable");
var recurringExpenseTable = document.getElementById("recurringExpenseTable");
var recurringMessage = document.getElementById("recurringMessage");

var incomeCategoryList = [];
var expenseCategoryList = [];
var recurringIncomeList = [];
var recurringExpenseList = [];
var editingRecurringIncomeId = null;
var editingRecurringExpenseId = null;

var incomeModal = null;
var expenseModal = null;

function getRecurringModal(elementId) {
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

document.getElementById("openAddRecurringIncomeButton").addEventListener("click", function () {
  openRecurringIncomeModal();
});

document.getElementById("openAddRecurringExpenseButton").addEventListener("click", function () {
  openRecurringExpenseModal();
});

document.getElementById("recurringIncomeForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  await saveRecurringIncome();
});

document.getElementById("recurringExpenseForm").addEventListener("submit", async function (event) {
  event.preventDefault();
  await saveRecurringExpense();
});

loadRecurringPage();

async function loadRecurringPage() {
  await loadIncomeCategories();
  await loadExpenseCategories();
  await loadRecurringIncome();
  await loadRecurringExpenses();
}

async function loadIncomeCategories() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/income/categories", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status !== 200) {
      showPageMessage(data.message || "Unable to load income categories.", "alert-danger");
      return;
    }

    incomeCategoryList = data.categories || [];
    var select = document.getElementById("recurringIncomeCategory");
    var html = '<option value="">Select a category</option>';
    incomeCategoryList.forEach(function (item) {
      html += '<option value="' + item.category_id + '">' + escapeText(item.category_name) + "</option>";
    });
    select.innerHTML = html;
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
}

async function loadExpenseCategories() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/expense/categories", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status !== 200) {
      showPageMessage(data.message || "Unable to load expense categories.", "alert-danger");
      return;
    }

    expenseCategoryList = data.categories || [];
    var select = document.getElementById("recurringExpenseCategory");
    var html = '<option value="">Select a category</option>';
    expenseCategoryList.forEach(function (item) {
      html += '<option value="' + item.category_id + '">' + escapeText(item.category_name) + "</option>";
    });
    select.innerHTML = html;
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
}

async function loadRecurringIncome() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/recurring-income", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status !== 200) {
      recurringIncomeTable.innerHTML =
        '<tr><td colspan="10" class="text-center text-secondary">Recurring income unavailable.</td></tr>';
      return;
    }

    recurringIncomeList = data.recurring_income || [];
    renderRecurringIncome();
  } catch (error) {
    recurringIncomeTable.innerHTML =
      '<tr><td colspan="10" class="text-center text-secondary">Recurring income unavailable.</td></tr>';
  }
}

function renderRecurringIncome() {
  if (recurringIncomeList.length === 0) {
    recurringIncomeTable.innerHTML =
      '<tr><td colspan="10" class="text-center text-secondary">No recurring income schedules.</td></tr>';
    return;
  }

  var html = "";
  recurringIncomeList.forEach(function (item) {
    var activeLabel = item.is_active ? "Active" : "Inactive";
    var activeClass = item.is_active ? "status-success" : "status-danger";

    html += "<tr>";
    html += "<td>" + escapeText(item.source_name) + "</td>";
    html += "<td>" + escapeText(getIncomeCategoryName(item.category_id)) + "</td>";
    html += "<td>" + escapeText(formatAmount(item.amount)) + "</td>";
    html += "<td>" + escapeText(item.currency_code || "EGP") + "</td>";
    html += "<td>" + escapeText(formatFrequency(item.frequency)) + "</td>";
    html += "<td>" + escapeText(formatDate(item.start_date)) + "</td>";
    html += "<td>" + escapeText(formatDate(item.next_expected_date)) + "</td>";
    html += "<td>" + escapeText(formatDate(item.end_date)) + "</td>";
    html += '<td><span class="status-label ' + activeClass + '">' + activeLabel + "</span></td>";
    html += "<td>";
    html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 recurring-income-edit" data-id="' +
      item.recurring_income_id + '">Edit</button>';
    html += '<button type="button" class="btn btn-sm btn-danger recurring-income-delete" data-id="' +
      item.recurring_income_id + '">Delete</button>';
    html += "</td></tr>";
  });
  recurringIncomeTable.innerHTML = html;
  addIncomeTableListeners();
}

function addIncomeTableListeners() {
  var editButtons = document.getElementsByClassName("recurring-income-edit");
  for (var i = 0; i < editButtons.length; i++) {
    editButtons[i].addEventListener("click", function () {
      openRecurringIncomeModal(Number(this.getAttribute("data-id")));
    });
  }

  var deleteButtons = document.getElementsByClassName("recurring-income-delete");
  for (var j = 0; j < deleteButtons.length; j++) {
    deleteButtons[j].addEventListener("click", function () {
      deleteRecurringIncome(Number(this.getAttribute("data-id")));
    });
  }
}

async function loadRecurringExpenses() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/recurring-expenses", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status !== 200) {
      recurringExpenseTable.innerHTML =
        '<tr><td colspan="11" class="text-center text-secondary">Recurring expenses unavailable.</td></tr>';
      return;
    }

    recurringExpenseList = data.recurring_expenses || [];
    renderRecurringExpenses();
  } catch (error) {
    recurringExpenseTable.innerHTML =
      '<tr><td colspan="11" class="text-center text-secondary">Recurring expenses unavailable.</td></tr>';
  }
}

function renderRecurringExpenses() {
  if (recurringExpenseList.length === 0) {
    recurringExpenseTable.innerHTML =
      '<tr><td colspan="11" class="text-center text-secondary">No recurring expense schedules.</td></tr>';
    return;
  }

  var html = "";
  recurringExpenseList.forEach(function (item) {
    var typeLabel = item.expense_type === "business" ? "Business" : "Personal";
    var typeClass = item.expense_type === "business" ? "status-primary" : "status-success";
    var activeLabel = item.is_active ? "Active" : "Inactive";
    var activeClass = item.is_active ? "status-success" : "status-danger";

    html += "<tr>";
    html += "<td>" + escapeText(item.expense_name) + "</td>";
    html += "<td>" + escapeText(getExpenseCategoryName(item.category_id)) + "</td>";
    html += '<td><span class="status-label ' + typeClass + '">' + typeLabel + "</span></td>";
    html += "<td>" + escapeText(formatAmount(item.amount)) + "</td>";
    html += "<td>" + escapeText(item.currency_code || "EGP") + "</td>";
    html += "<td>" + escapeText(formatFrequency(item.frequency)) + "</td>";
    html += "<td>" + escapeText(formatDate(item.start_date)) + "</td>";
    html += "<td>" + escapeText(formatDate(item.next_expected_date)) + "</td>";
    html += "<td>" + escapeText(formatDate(item.end_date)) + "</td>";
    html += '<td><span class="status-label ' + activeClass + '">' + activeLabel + "</span></td>";
    html += "<td>";
    html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 recurring-expense-edit" data-id="' +
      item.recurring_expense_id + '">Edit</button>';
    html += '<button type="button" class="btn btn-sm btn-danger recurring-expense-delete" data-id="' +
      item.recurring_expense_id + '">Delete</button>';
    html += "</td></tr>";
  });
  recurringExpenseTable.innerHTML = html;
  addExpenseTableListeners();
}

function addExpenseTableListeners() {
  var editButtons = document.getElementsByClassName("recurring-expense-edit");
  for (var i = 0; i < editButtons.length; i++) {
    editButtons[i].addEventListener("click", function () {
      openRecurringExpenseModal(Number(this.getAttribute("data-id")));
    });
  }

  var deleteButtons = document.getElementsByClassName("recurring-expense-delete");
  for (var j = 0; j < deleteButtons.length; j++) {
    deleteButtons[j].addEventListener("click", function () {
      deleteRecurringExpense(Number(this.getAttribute("data-id")));
    });
  }
}

function openRecurringIncomeModal(id) {
  editingRecurringIncomeId = null;
  document.getElementById("recurringIncomeForm").reset();
  document.getElementById("recurringIncomeCurrency").value = "EGP";
  document.getElementById("recurringIncomeFrequency").value = "monthly";
  hideFormMessage(document.getElementById("recurringIncomeFormMessage"));

  if (id) {
    var record = null;
    for (var i = 0; i < recurringIncomeList.length; i++) {
      if (Number(recurringIncomeList[i].recurring_income_id) === id) {
        record = recurringIncomeList[i];
        break;
      }
    }
    if (!record) {
      showPageMessage("Recurring income record not found.", "alert-danger");
      return;
    }
    editingRecurringIncomeId = id;
    document.getElementById("recurringIncomeModalTitle").textContent = "Edit Recurring Income";
    document.getElementById("saveRecurringIncomeButton").textContent = "Update Income";
    document.getElementById("recurringIncomeSource").value = record.source_name || "";
    document.getElementById("recurringIncomeCategory").value = String(record.category_id);
    document.getElementById("recurringIncomeAmount").value = record.amount;
    document.getElementById("recurringIncomeCurrency").value = record.currency_code || "EGP";
    document.getElementById("recurringIncomeFrequency").value = record.frequency;
    document.getElementById("recurringIncomeDay").value = record.day_of_month || "";
    document.getElementById("recurringIncomeStartDate").value = formatInputDate(record.start_date);
    document.getElementById("recurringIncomeEndDate").value = formatInputDate(record.end_date);
    document.getElementById("recurringIncomeNextDate").value = formatInputDate(record.next_expected_date);
  } else {
    document.getElementById("recurringIncomeModalTitle").textContent = "Add Recurring Income";
    document.getElementById("saveRecurringIncomeButton").textContent = "Save Income";
  }
  incomeModal = getRecurringModal("recurringIncomeModal");
  if (incomeModal) {
    incomeModal.show();
  } else {
    showPageMessage("Unable to open the recurring income form.", "alert-danger");
  }
}

async function saveRecurringIncome() {
  var sourceName = document.getElementById("recurringIncomeSource").value.trim();
  var categoryId = Number(document.getElementById("recurringIncomeCategory").value);
  var amount = Number(document.getElementById("recurringIncomeAmount").value);
  var currency = document.getElementById("recurringIncomeCurrency").value.trim() || "EGP";
  var frequency = document.getElementById("recurringIncomeFrequency").value;
  var dayValue = document.getElementById("recurringIncomeDay").value;
  var dayOfMonth = dayValue === "" ? null : Number(dayValue);
  var startDate = document.getElementById("recurringIncomeStartDate").value;
  var endDate = document.getElementById("recurringIncomeEndDate").value;
  var nextDate = document.getElementById("recurringIncomeNextDate").value;

  var message = validateSchedule(sourceName, categoryId, amount, frequency, dayOfMonth, startDate, endDate, nextDate);
  if (message !== "") {
    showFormMessage(document.getElementById("recurringIncomeFormMessage"), message);
    return;
  }

  var body = {
    category_id: categoryId,
    source_name: sourceName,
    amount: amount,
    currency_code: currency,
    frequency: frequency,
    day_of_month: dayOfMonth,
    start_date: startDate,
    end_date: endDate || null,
    next_expected_date: nextDate
  };

  await sendRecurringRequest(
    editingRecurringIncomeId,
    "income",
    body,
    incomeModal,
    "recurringIncomeFormMessage",
    "Recurring income saved successfully."
  );
}

function openRecurringExpenseModal(id) {
  editingRecurringExpenseId = null;
  document.getElementById("recurringExpenseForm").reset();
  document.getElementById("recurringExpenseCurrency").value = "EGP";
  document.getElementById("recurringExpenseFrequency").value = "monthly";
  hideFormMessage(document.getElementById("recurringExpenseFormMessage"));

  if (id) {
    var record = null;
    for (var i = 0; i < recurringExpenseList.length; i++) {
      if (Number(recurringExpenseList[i].recurring_expense_id) === id) {
        record = recurringExpenseList[i];
        break;
      }
    }
    if (!record) {
      showPageMessage("Recurring expense record not found.", "alert-danger");
      return;
    }
    editingRecurringExpenseId = id;
    document.getElementById("recurringExpenseModalTitle").textContent = "Edit Recurring Expense";
    document.getElementById("saveRecurringExpenseButton").textContent = "Update Expense";
    document.getElementById("recurringExpenseName").value = record.expense_name || "";
    document.getElementById("recurringExpenseCategory").value = String(record.category_id);
    document.getElementById("recurringExpenseType").value = record.expense_type;
    document.getElementById("recurringExpenseAmount").value = record.amount;
    document.getElementById("recurringExpenseCurrency").value = record.currency_code || "EGP";
    document.getElementById("recurringExpenseFrequency").value = record.frequency;
    document.getElementById("recurringExpenseDay").value = record.day_of_month || "";
    document.getElementById("recurringExpenseStartDate").value = formatInputDate(record.start_date);
    document.getElementById("recurringExpenseEndDate").value = formatInputDate(record.end_date);
    document.getElementById("recurringExpenseNextDate").value = formatInputDate(record.next_expected_date);
  } else {
    document.getElementById("recurringExpenseModalTitle").textContent = "Add Recurring Expense";
    document.getElementById("saveRecurringExpenseButton").textContent = "Save Expense";
  }
  expenseModal = getRecurringModal("recurringExpenseModal");
  if (expenseModal) {
    expenseModal.show();
  } else {
    showPageMessage("Unable to open the recurring expense form.", "alert-danger");
  }
}

async function saveRecurringExpense() {
  var expenseName = document.getElementById("recurringExpenseName").value.trim();
  var categoryId = Number(document.getElementById("recurringExpenseCategory").value);
  var expenseType = document.getElementById("recurringExpenseType").value;
  var amount = Number(document.getElementById("recurringExpenseAmount").value);
  var currency = document.getElementById("recurringExpenseCurrency").value.trim() || "EGP";
  var frequency = document.getElementById("recurringExpenseFrequency").value;
  var dayValue = document.getElementById("recurringExpenseDay").value;
  var dayOfMonth = dayValue === "" ? null : Number(dayValue);
  var startDate = document.getElementById("recurringExpenseStartDate").value;
  var endDate = document.getElementById("recurringExpenseEndDate").value;
  var nextDate = document.getElementById("recurringExpenseNextDate").value;

  var message = validateSchedule(expenseName, categoryId, amount, frequency, dayOfMonth, startDate, endDate, nextDate);
  if (expenseType !== "personal" && expenseType !== "business") {
    message = "Expense type must be personal or business.";
  }
  if (message !== "") {
    showFormMessage(document.getElementById("recurringExpenseFormMessage"), message);
    return;
  }

  var body = {
    category_id: categoryId,
    expense_name: expenseName,
    amount: amount,
    currency_code: currency,
    expense_type: expenseType,
    frequency: frequency,
    day_of_month: dayOfMonth,
    start_date: startDate,
    end_date: endDate || null,
    next_expected_date: nextDate
  };

  await sendRecurringRequest(
    editingRecurringExpenseId,
    "expense",
    body,
    expenseModal,
    "recurringExpenseFormMessage",
    "Recurring expense saved successfully."
  );
}

async function sendRecurringRequest(id, type, body, modal, messageId, successMessage) {
  var url = "";
  var method = "POST";
  var buttonId = "";

  if (type === "income") {
    url = API_BASE_URL + "/api/v1/recurring-income";
    buttonId = "saveRecurringIncomeButton";
  } else {
    url = API_BASE_URL + "/api/v1/recurring-expenses";
    buttonId = "saveRecurringExpenseButton";
  }

  if (id !== null) {
    url += "/" + id;
    method = "PUT";
  }

  var button = document.getElementById(buttonId);
  button.disabled = true;

  try {
    var response = await fetch(url, {
      method: method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body)
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();
    if (response.status === 200 || response.status === 201) {
      if (modal) {
        modal.hide();
      }
      showPageMessage(data.message || successMessage, "alert-success");
      if (type === "income") {
        await loadRecurringIncome();
      } else {
        await loadRecurringExpenses();
      }
    } else {
      showFormMessage(document.getElementById(messageId), getErrorMessage(response.status, data.message));
    }
  } catch (error) {
    showFormMessage(document.getElementById(messageId), "Unable to connect to the server.");
  } finally {
    button.disabled = false;
  }
}

async function deleteRecurringIncome(id) {
  if (!window.confirm("Delete this recurring income schedule?")) {
    return;
  }
  await deleteRecurringRecord("income", id);
}

async function deleteRecurringExpense(id) {
  if (!window.confirm("Delete this recurring expense schedule?")) {
    return;
  }
  await deleteRecurringRecord("expense", id);
}

async function deleteRecurringRecord(type, id) {
  var url = API_BASE_URL + "/api/v1/recurring-" + (type === "income" ? "income" : "expenses") + "/" + id;
  try {
    var response = await fetch(url, {
      method: "DELETE",
      credentials: "include"
    });
    if (await handleAuthStatus(response.status)) {
      return;
    }
    var data = await response.json();
    if (response.status === 200) {
      showPageMessage(data.message || "Recurring schedule deleted successfully.", "alert-success");
      if (type === "income") {
        await loadRecurringIncome();
      } else {
        await loadRecurringExpenses();
      }
    } else {
      showPageMessage(getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
}

function validateSchedule(name, categoryId, amount, frequency, dayOfMonth, startDate, endDate, nextDate) {
  if (name === "") {
    return "Name is required.";
  }
  if (!categoryId || categoryId <= 0) {
    return "Please select a category.";
  }
  if (isNaN(amount) || amount <= 0) {
    return "Amount must be greater than zero.";
  }
  if (frequency !== "weekly" && frequency !== "monthly" && frequency !== "annually") {
    return "Frequency must be weekly, monthly or annually.";
  }
  if (dayOfMonth !== null && (isNaN(dayOfMonth) || dayOfMonth < 1 || dayOfMonth > 31)) {
    return "Day of month must be between 1 and 31.";
  }
  if (!startDate || !nextDate) {
    return "Start date and next expected date are required.";
  }
  if (endDate && endDate < startDate) {
    return "End date cannot be before start date.";
  }
  return "";
}

async function handleAuthStatus(status) {
  if (status === 401) {
    window.location.href = "login.html";
    return true;
  }
  if (status === 403) {
    showPageMessage("Invalid or expired session.", "alert-danger");
    return true;
  }
  return false;
}

function getErrorMessage(status, message) {
  if (message) {
    return message;
  }
  if (status === 400) {
    return "Invalid input.";
  }
  if (status === 404) {
    return "Record or category not found.";
  }
  if (status === 500) {
    return "Server error.";
  }
  return "The request could not be completed.";
}

function getIncomeCategoryName(categoryId) {
  for (var i = 0; i < incomeCategoryList.length; i++) {
    if (Number(incomeCategoryList[i].category_id) === Number(categoryId)) {
      return incomeCategoryList[i].category_name;
    }
  }
  return "Unknown category";
}

function getExpenseCategoryName(categoryId) {
  for (var i = 0; i < expenseCategoryList.length; i++) {
    if (Number(expenseCategoryList[i].category_id) === Number(categoryId)) {
      return expenseCategoryList[i].category_name;
    }
  }
  return "Unknown category";
}

function formatFrequency(value) {
  if (value === "annually") {
    return "Annually";
  }
  if (value === "monthly") {
    return "Monthly";
  }
  if (value === "weekly") {
    return "Weekly";
  }
  return value || "";
}

function formatAmount(amount) {
  var number = Number(amount);
  if (isNaN(number)) {
    return "0.00";
  }
  return number.toFixed(2);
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

function formatInputDate(dateValue) {
  if (!dateValue) {
    return "";
  }
  return String(dateValue).substring(0, 10);
}

function showPageMessage(message, alertClass) {
  recurringMessage.textContent = message;
  recurringMessage.className = "alert " + alertClass;
}

function showFormMessage(element, message) {
  element.textContent = message;
  element.className = "alert alert-danger";
}

function hideFormMessage(element) {
  element.textContent = "";
  element.className = "alert d-none";
}

function escapeText(value) {
  if (value === null || value === undefined) {
    return "";
  }
  var text = document.createElement("span");
  text.textContent = String(value);
  return text.innerHTML;
}