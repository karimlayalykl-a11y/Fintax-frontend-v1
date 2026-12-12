var expenseSummary = document.getElementById("expenseSummary");
var expenseTransactionsTable = document.getElementById("expenseTransactionsTable");
var expenseCategoriesTable = document.getElementById("expenseCategoriesTable");
var expenseMessage = document.getElementById("expenseMessage");
var expenseFormMessage = document.getElementById("expenseFormMessage");
var categoryFormMessage = document.getElementById("categoryFormMessage");

var expenseForm = document.getElementById("expenseForm");
var expenseName = document.getElementById("expenseName");
var expenseCategory = document.getElementById("expenseCategory");
var expenseAmount = document.getElementById("expenseAmount");
var expenseCurrency = document.getElementById("expenseCurrency");
var expenseDate = document.getElementById("expenseDate");
var expenseType = document.getElementById("expenseType");
var taxDeductible = document.getElementById("taxDeductible");
var taxDeductibleField = document.getElementById("taxDeductibleField");
var expenseDescription = document.getElementById("expenseDescription");
var expenseModalTitle = document.getElementById("expenseModalTitle");
var saveExpenseButton = document.getElementById("saveExpenseButton");

var categoryForm = document.getElementById("categoryForm");
var categoryName = document.getElementById("categoryName");
var categoryDescription = document.getElementById("categoryDescription");
var categoryModalTitle = document.getElementById("categoryModalTitle");
var saveCategoryButton = document.getElementById("saveCategoryButton");

var apiBaseUrl = API_BASE_URL + "/api/v1/expense";
var expenseList = [];
var categoryList = [];
var editingExpenseId = null;
var editingCategoryId = null;

var expenseModal = null;
var categoryModal = null;

function getExpenseModal(elementId) {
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

document.getElementById("openAddExpenseButton").addEventListener("click", function () {
  openExpenseModal();
});

document.getElementById("openAddCategoryButton").addEventListener("click", function () {
  openCategoryModal();
});

expenseType.addEventListener("change", function () {
  updateTaxDeductibleField();
});

expenseForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await saveExpense();
});

categoryForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await saveCategory();
});

loadExpensePage();

async function loadExpensePage() {
  await loadCategories();
  await loadTransactions();
}

async function loadCategories() {
  try {
    var response = await fetch(apiBaseUrl + "/categories", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      showPageMessage(data.message || "Unable to load expense categories.", "alert-danger");
      expenseCategoriesTable.innerHTML =
        '<tr><td colspan="4" class="text-center text-secondary">Categories unavailable.</td></tr>';
      return;
    }

    categoryList = data.categories || [];
    renderCategories();
    renderCategoryOptions();
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
}

async function loadTransactions() {
  try {
    var response = await fetch(apiBaseUrl + "/transactions", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      showPageMessage(data.message || "Unable to load expense transactions.", "alert-danger");
      expenseTransactionsTable.innerHTML =
        '<tr><td colspan="8" class="text-center text-secondary">Expenses unavailable.</td></tr>';
      return;
    }

    expenseList = data.expenses || [];
    renderExpenseTransactions();
    renderExpenseSummary();
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
}

function renderCategories() {
  if (categoryList.length === 0) {
    expenseCategoriesTable.innerHTML =
      '<tr><td colspan="4" class="text-center text-secondary">No expense categories available.</td></tr>';
    return;
  }

  var html = "";

  categoryList.forEach(function (item) {
    html += "<tr>";
    html += "<td>" + escapeText(item.category_name) + "</td>";
    html += "<td>" + escapeText(item.description || "") + "</td>";

    if (item.user_id === null) {
      html += "<td>Default</td>";
      html += "<td><span class=\"text-secondary\">Not editable</span></td>";
    } else {
      html += "<td>Custom</td>";
      html += "<td>";
      html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 category-edit" data-category-id="' +
        item.category_id + '">Edit</button>';
      html += '<button type="button" class="btn btn-sm btn-danger category-delete" data-category-id="' +
        item.category_id + '">Delete</button>';
      html += "</td>";
    }

    html += "</tr>";
  });

  expenseCategoriesTable.innerHTML = html;

  var editButtons = document.getElementsByClassName("category-edit");
  for (var i = 0; i < editButtons.length; i++) {
    editButtons[i].addEventListener("click", function () {
      var categoryId = Number(this.getAttribute("data-category-id"));
      openCategoryModal(categoryId);
    });
  }

  var deleteButtons = document.getElementsByClassName("category-delete");
  for (var j = 0; j < deleteButtons.length; j++) {
    deleteButtons[j].addEventListener("click", function () {
      var categoryId = Number(this.getAttribute("data-category-id"));
      deleteCategory(categoryId);
    });
  }
}

function renderCategoryOptions() {
  var html = '<option value="">Select a category</option>';

  categoryList.forEach(function (item) {
    html += '<option value="' + item.category_id + '">' +
      escapeText(item.category_name) + "</option>";
  });

  expenseCategory.innerHTML = html;
}

function renderExpenseTransactions() {
  if (expenseList.length === 0) {
    expenseTransactionsTable.innerHTML =
      '<tr><td colspan="8" class="text-center text-secondary">No expense transactions.</td></tr>';
    return;
  }

  var html = "";

  expenseList.forEach(function (item) {
    var typeLabel = item.expense_type === "business" ? "Business" : "Personal";
    var typeClass = item.expense_type === "business" ? "status-primary" : "status-success";
    var taxLabel = item.is_tax_deductible ? "Yes" : "No";

    html += "<tr>";
    html += "<td>" + escapeText(item.expense_name || "Unnamed expense") + "</td>";
    html += "<td>" + escapeText(getCategoryName(item.category_id)) + "</td>";
    html += '<td><span class="status-label ' + typeClass + '">' + typeLabel + "</span></td>";
    html += "<td>" + escapeText(formatAmount(item.amount)) + "</td>";
    html += "<td>" + escapeText(item.currency_code || "EGP") + "</td>";
    html += "<td>" + escapeText(formatDate(item.expense_date)) + "</td>";
    html += "<td>" + taxLabel + "</td>";
    html += "<td>";
    html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 expense-edit" data-expense-id="' +
      item.expense_id + '">Edit</button>';
    html += '<button type="button" class="btn btn-sm btn-danger expense-delete" data-expense-id="' +
      item.expense_id + '">Delete</button>';
    html += "</td>";
    html += "</tr>";
  });

  expenseTransactionsTable.innerHTML = html;

  var editButtons = document.getElementsByClassName("expense-edit");
  for (var i = 0; i < editButtons.length; i++) {
    editButtons[i].addEventListener("click", function () {
      var expenseId = Number(this.getAttribute("data-expense-id"));
      openExpenseModal(expenseId);
    });
  }

  var deleteButtons = document.getElementsByClassName("expense-delete");
  for (var j = 0; j < deleteButtons.length; j++) {
    deleteButtons[j].addEventListener("click", function () {
      var expenseId = Number(this.getAttribute("data-expense-id"));
      deleteExpense(expenseId);
    });
  }
}

function renderExpenseSummary() {
  var totals = {};
  var personalTotals = {};
  var businessTotals = {};

  expenseList.forEach(function (item) {
    var currency = item.currency_code || "EGP";
    var amount = Number(item.amount);

    if (isNaN(amount)) {
      amount = 0;
    }

    if (!totals[currency]) {
      totals[currency] = 0;
      personalTotals[currency] = 0;
      businessTotals[currency] = 0;
    }

    totals[currency] = totals[currency] + amount;

    if (item.expense_type === "personal") {
      personalTotals[currency] = personalTotals[currency] + amount;
    } else if (item.expense_type === "business") {
      businessTotals[currency] = businessTotals[currency] + amount;
    }
  });

  var currencies = Object.keys(totals);

  if (currencies.length === 0) {
    expenseSummary.innerHTML =
      '<div class="col-12"><div class="empty-state py-4">No expense data available.</div></div>';
    return;
  }

  var html = "";

  currencies.forEach(function (currency) {
    html += '<div class="col-12 col-md-6 col-xl-4">';
    html += '<div class="dashboard-summary-card">';
    html += '<p class="dashboard-currency">' + escapeText(currency) + "</p>";
    html += '<div class="dashboard-summary-row"><span>Total Expenses</span><strong>' +
      escapeText(formatAmount(totals[currency])) + "</strong></div>";
    html += '<div class="dashboard-summary-row"><span>Personal Expenses</span><strong>' +
      escapeText(formatAmount(personalTotals[currency])) + "</strong></div>";
    html += '<div class="dashboard-summary-row"><span>Business Expenses</span><strong>' +
      escapeText(formatAmount(businessTotals[currency])) + "</strong></div>";
    html += "</div></div>";
  });

  expenseSummary.innerHTML = html;
}

function updateTaxDeductibleField() {
  if (expenseType.value === "personal") {
    taxDeductible.checked = false;
    taxDeductible.disabled = true;
    taxDeductibleField.style.display = "none";
  } else if (expenseType.value === "business") {
    taxDeductible.disabled = false;
    taxDeductibleField.style.display = "block";
  } else {
    taxDeductible.checked = false;
    taxDeductible.disabled = true;
    taxDeductibleField.style.display = "none";
  }
}

function openExpenseModal(expenseId) {
  editingExpenseId = null;
  expenseForm.reset();
  expenseCurrency.value = "EGP";
  hideFormMessage(expenseFormMessage);
  updateTaxDeductibleField();

  if (expenseId) {
    var expense = null;

    for (var i = 0; i < expenseList.length; i++) {
      if (Number(expenseList[i].expense_id) === Number(expenseId)) {
        expense = expenseList[i];
        break;
      }
    }

    if (!expense) {
      showPageMessage("Expense transaction not found.", "alert-danger");
      return;
    }

    editingExpenseId = expenseId;
    expenseModalTitle.textContent = "Edit Expense";
    saveExpenseButton.textContent = "Update Expense";
    expenseName.value = expense.expense_name || "";
    expenseCategory.value = String(expense.category_id);
    expenseAmount.value = expense.amount;
    expenseCurrency.value = expense.currency_code || "EGP";
    expenseDate.value = String(expense.expense_date).substring(0, 10);
    expenseType.value = expense.expense_type;
    taxDeductible.checked = expense.expense_type === "business" && expense.is_tax_deductible;
    expenseDescription.value = expense.description || "";
    updateTaxDeductibleField();
  } else {
    expenseModalTitle.textContent = "Add Expense";
    saveExpenseButton.textContent = "Save Expense";
  }

  expenseModal = getExpenseModal("expenseModal");
  if (expenseModal) {
    expenseModal.show();
  } else {
    showPageMessage("Unable to open the expense form.", "alert-danger");
  }
}

async function saveExpense() {
  var categoryId = Number(expenseCategory.value);
  var amount = Number(expenseAmount.value);
  var type = expenseType.value;

  if (!expenseCategory.value || isNaN(categoryId) || categoryId <= 0) {
    showFormMessage(expenseFormMessage, "Please select an expense category.", "alert-danger");
    return;
  }

  if (!expenseAmount.value || isNaN(amount) || amount <= 0) {
    showFormMessage(expenseFormMessage, "Amount must be greater than zero.", "alert-danger");
    expenseAmount.focus();
    return;
  }

  if (!expenseDate.value) {
    showFormMessage(expenseFormMessage, "Expense date is required.", "alert-danger");
    expenseDate.focus();
    return;
  }

  if (type !== "personal" && type !== "business") {
    showFormMessage(expenseFormMessage, "Expense type must be personal or business.", "alert-danger");
    expenseType.focus();
    return;
  }

  var isTaxDeductible = false;
  if (type === "business") {
    isTaxDeductible = taxDeductible.checked;
  }

  var requestBody = {
    category_id: categoryId,
    expense_name: expenseName.value.trim(),
    amount: amount,
    currency_code: expenseCurrency.value.trim() || "EGP",
    expense_date: expenseDate.value,
    expense_type: type,
    is_tax_deductible: isTaxDeductible,
    description: expenseDescription.value.trim()
  };

  var url = apiBaseUrl + "/transactions";
  var method = "POST";

  if (editingExpenseId !== null) {
    url = apiBaseUrl + "/transactions/" + editingExpenseId;
    method = "PUT";
  }

  saveExpenseButton.disabled = true;

  try {
    var response = await fetch(url, {
      method: method,
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify(requestBody)
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status === 200 || response.status === 201) {
      if (expenseModal) {
        expenseModal.hide();
      }
      showPageMessage(data.message || "Expense saved successfully.", "alert-success");
      await loadTransactions();
    } else {
      showFormMessage(expenseFormMessage, getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showFormMessage(expenseFormMessage, "Unable to connect to the server.", "alert-danger");
  } finally {
    saveExpenseButton.disabled = false;
  }
}

async function deleteExpense(expenseId) {
  var confirmed = window.confirm("Delete this expense transaction?");
  if (!confirmed) {
    return;
  }

  try {
    var response = await fetch(apiBaseUrl + "/transactions/" + expenseId, {
      method: "DELETE",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status === 200) {
      showPageMessage(data.message || "Expense transaction deleted successfully.", "alert-success");
      await loadTransactions();
    } else {
      showPageMessage(getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
}

function openCategoryModal(categoryId) {
  editingCategoryId = null;
  categoryForm.reset();
  hideFormMessage(categoryFormMessage);

  if (categoryId) {
    var category = null;

    for (var i = 0; i < categoryList.length; i++) {
      if (Number(categoryList[i].category_id) === Number(categoryId)) {
        category = categoryList[i];
        break;
      }
    }

    if (!category || category.user_id === null) {
      showPageMessage("This category cannot be edited.", "alert-danger");
      return;
    }

    editingCategoryId = categoryId;
    categoryModalTitle.textContent = "Edit Category";
    saveCategoryButton.textContent = "Update Category";
    categoryName.value = category.category_name;
    categoryDescription.value = category.description || "";
  } else {
    categoryModalTitle.textContent = "Add Category";
    saveCategoryButton.textContent = "Save Category";
  }

  categoryModal = getExpenseModal("categoryModal");
  if (categoryModal) {
    categoryModal.show();
  } else {
    showPageMessage("Unable to open the category form.", "alert-danger");
  }
}

async function saveCategory() {
  var name = categoryName.value.trim();
  var description = categoryDescription.value.trim();

  if (name === "") {
    showFormMessage(categoryFormMessage, "Category name is required.", "alert-danger");
    categoryName.focus();
    return;
  }

  var url = apiBaseUrl + "/categories";
  var method = "POST";

  if (editingCategoryId !== null) {
    url = apiBaseUrl + "/categories/" + editingCategoryId;
    method = "PUT";
  }

  saveCategoryButton.disabled = true;

  try {
    var response = await fetch(url, {
      method: method,
      headers: {
        "Content-Type": "application/json"
      },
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
      if (categoryModal) {
        categoryModal.hide();
      }
      showPageMessage(data.message || "Expense category saved successfully.", "alert-success");
      await loadCategories();
    } else {
      showFormMessage(categoryFormMessage, getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showFormMessage(categoryFormMessage, "Unable to connect to the server.", "alert-danger");
  } finally {
    saveCategoryButton.disabled = false;
  }
}

async function deleteCategory(categoryId) {
  var confirmed = window.confirm("Delete this custom category?");
  if (!confirmed) {
    return;
  }

  try {
    var response = await fetch(apiBaseUrl + "/categories/" + categoryId, {
      method: "DELETE",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status === 200) {
      showPageMessage(data.message || "Expense category deleted successfully.", "alert-success");
      await loadCategories();
    } else {
      showPageMessage(getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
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
  if (status === 409) {
    return "Duplicate category name.";
  }
  if (status === 500) {
    return "Server error.";
  }

  return "The request could not be completed.";
}

function showPageMessage(message, alertClass) {
  expenseMessage.textContent = message;
  expenseMessage.className = "alert " + alertClass;
}

function showFormMessage(element, message, alertClass) {
  element.textContent = message;
  element.className = "alert " + alertClass;
}

function hideFormMessage(element) {
  element.textContent = "";
  element.className = "alert d-none";
}

function getCategoryName(categoryId) {
  for (var i = 0; i < categoryList.length; i++) {
    if (Number(categoryList[i].category_id) === Number(categoryId)) {
      return categoryList[i].category_name;
    }
  }
  return "Unknown category";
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
    return "";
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