var incomeSummary = document.getElementById("incomeSummary");
var incomeTransactionsTable = document.getElementById("incomeTransactionsTable");
var incomeCategoriesTable = document.getElementById("incomeCategoriesTable");
var incomeMessage = document.getElementById("incomeMessage");
var incomeFormMessage = document.getElementById("incomeFormMessage");
var categoryFormMessage = document.getElementById("categoryFormMessage");

var incomeForm = document.getElementById("incomeForm");
var incomeCategory = document.getElementById("incomeCategory");
var sourceName = document.getElementById("sourceName");
var incomeAmount = document.getElementById("incomeAmount");
var incomeCurrency = document.getElementById("incomeCurrency");
var incomeDate = document.getElementById("incomeDate");
var incomeDescription = document.getElementById("incomeDescription");
var incomeModalTitle = document.getElementById("incomeModalTitle");
var saveIncomeButton = document.getElementById("saveIncomeButton");

var categoryForm = document.getElementById("categoryForm");
var categoryName = document.getElementById("categoryName");
var categoryDescription = document.getElementById("categoryDescription");
var categoryModalTitle = document.getElementById("categoryModalTitle");
var saveCategoryButton = document.getElementById("saveCategoryButton");

var apiBaseUrl = API_BASE_URL + "/api/v1/income";
var incomeList = [];
var categoryList = [];
var editingIncomeId = null;
var editingCategoryId = null;

var incomeModal = null;
var categoryModal = null;

function getIncomeModal(elementId) {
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

var openAddIncomeButton = document.getElementById("openAddIncomeButton");
var openAddCategoryButton = document.getElementById("openAddCategoryButton");

if (openAddIncomeButton) {
  openAddIncomeButton.addEventListener("click", function () {
    openIncomeModal();
  });
}

if (openAddCategoryButton) {
  openAddCategoryButton.addEventListener("click", function () {
    openCategoryModal();
  });
}

if (incomeForm) {
  incomeForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    await saveIncome();
  });
}

if (categoryForm) {
  categoryForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    await saveCategory();
  });
}

loadIncomePage();

async function loadIncomePage() {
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
      showPageMessage(data.message || "Unable to load income categories.", "alert-danger");
      incomeCategoriesTable.innerHTML =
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
      showPageMessage(data.message || "Unable to load income transactions.", "alert-danger");
      incomeTransactionsTable.innerHTML =
        '<tr><td colspan="6" class="text-center text-secondary">Income unavailable.</td></tr>';
      return;
    }

    incomeList = data.income || [];
    renderIncomeTransactions();
    renderIncomeSummary();
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  }
}

function renderCategories() {
  if (categoryList.length === 0) {
    incomeCategoriesTable.innerHTML =
      '<tr><td colspan="4" class="text-center text-secondary">No income categories available.</td></tr>';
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

  incomeCategoriesTable.innerHTML = html;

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

  incomeCategory.innerHTML = html;
}

function renderIncomeTransactions() {
  if (incomeList.length === 0) {
    incomeTransactionsTable.innerHTML =
      '<tr><td colspan="6" class="text-center text-secondary">No income transactions.</td></tr>';
    return;
  }

  var html = "";

  incomeList.forEach(function (item) {
    var categoryName = getCategoryName(item.category_id);
    html += "<tr>";
    html += "<td>" + escapeText(item.source_name || "Unnamed income") + "</td>";
    html += "<td>" + escapeText(categoryName) + "</td>";
    html += "<td>" + escapeText(formatAmount(item.amount)) + "</td>";
    html += "<td>" + escapeText(item.currency_code || "EGP") + "</td>";
    html += "<td>" + escapeText(formatDate(item.income_date)) + "</td>";
    html += "<td>";
    html += '<button type="button" class="btn btn-sm btn-outline-secondary me-2 income-edit" data-income-id="' +
      item.income_id + '">Edit</button>';
    html += '<button type="button" class="btn btn-sm btn-danger income-delete" data-income-id="' +
      item.income_id + '">Delete</button>';
    html += "</td>";
    html += "</tr>";
  });

  incomeTransactionsTable.innerHTML = html;

  var editButtons = document.getElementsByClassName("income-edit");
  for (var i = 0; i < editButtons.length; i++) {
    editButtons[i].addEventListener("click", function () {
      var incomeId = Number(this.getAttribute("data-income-id"));
      openIncomeModal(incomeId);
    });
  }

  var deleteButtons = document.getElementsByClassName("income-delete");
  for (var j = 0; j < deleteButtons.length; j++) {
    deleteButtons[j].addEventListener("click", function () {
      var incomeId = Number(this.getAttribute("data-income-id"));
      deleteIncome(incomeId);
    });
  }
}

function renderIncomeSummary() {
  var totals = {};
  var monthTotals = {};
  var yearTotals = {};
  var now = new Date();
  var currentMonth = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
  var currentYear = String(now.getFullYear());

  incomeList.forEach(function (item) {
    var currency = item.currency_code || "EGP";
    var amount = Number(item.amount);

    if (isNaN(amount)) {
      amount = 0;
    }

    if (!totals[currency]) {
      totals[currency] = 0;
      monthTotals[currency] = 0;
      yearTotals[currency] = 0;
    }

    totals[currency] = totals[currency] + amount;

    if (item.income_date) {
      var datePrefix = String(item.income_date).substring(0, 10);
      if (datePrefix.substring(0, 7) === currentMonth) {
        monthTotals[currency] = monthTotals[currency] + amount;
      }
      if (datePrefix.substring(0, 4) === currentYear) {
        yearTotals[currency] = yearTotals[currency] + amount;
      }
    }
  });

  var currencies = Object.keys(totals);

  if (currencies.length === 0) {
    incomeSummary.innerHTML =
      '<div class="col-12"><div class="empty-state py-4">No income data available.</div></div>';
    return;
  }

  var html = "";

  currencies.forEach(function (currency) {
    html += '<div class="col-12 col-md-6 col-xl-4">';
    html += '<div class="dashboard-summary-card">';
    html += '<p class="dashboard-currency">' + escapeText(currency) + "</p>";
    html += '<div class="dashboard-summary-row"><span>Total Income</span><strong>' +
      escapeText(formatAmount(totals[currency])) + "</strong></div>";
    html += '<div class="dashboard-summary-row"><span>Income This Month</span><strong>' +
      escapeText(formatAmount(monthTotals[currency])) + "</strong></div>";
    html += '<div class="dashboard-summary-row"><span>Income This Year</span><strong>' +
      escapeText(formatAmount(yearTotals[currency])) + "</strong></div>";
    html += "</div></div>";
  });

  incomeSummary.innerHTML = html;
}

function openIncomeModal(incomeId) {
  editingIncomeId = null;
  if (!incomeForm) {
    showPageMessage("Unable to open the income form.", "alert-danger");
    return;
  }
  incomeForm.reset();
  incomeCurrency.value = "EGP";
  hideFormMessage(incomeFormMessage);

  if (incomeId) {
    var income = null;

    for (var i = 0; i < incomeList.length; i++) {
      if (Number(incomeList[i].income_id) === Number(incomeId)) {
        income = incomeList[i];
        break;
      }
    }

    if (!income) {
      showPageMessage("Income transaction not found.", "alert-danger");
      return;
    }

    editingIncomeId = incomeId;
    incomeModalTitle.textContent = "Edit Income";
    saveIncomeButton.textContent = "Update Income";
    incomeCategory.value = String(income.category_id);
    sourceName.value = income.source_name || "";
    incomeAmount.value = income.amount;
    incomeCurrency.value = income.currency_code || "EGP";
    incomeDate.value = String(income.income_date).substring(0, 10);
    incomeDescription.value = income.description || "";
  } else {
    incomeModalTitle.textContent = "Add Income";
    saveIncomeButton.textContent = "Save Income";
  }

  incomeModal = getIncomeModal("incomeModal");
  if (incomeModal) {
    incomeModal.show();
  } else {
    showPageMessage("Unable to open the income form.", "alert-danger");
  }
}

async function saveIncome() {
  var categoryId = Number(incomeCategory.value);
  var amount = Number(incomeAmount.value);

  if (!incomeCategory.value || isNaN(categoryId) || categoryId <= 0) {
    showFormMessage(incomeFormMessage, "Please select an income category.", "alert-danger");
    return;
  }

  if (!incomeAmount.value || isNaN(amount) || amount <= 0) {
    showFormMessage(incomeFormMessage, "Amount must be greater than zero.", "alert-danger");
    incomeAmount.focus();
    return;
  }

  if (!incomeDate.value) {
    showFormMessage(incomeFormMessage, "Income date is required.", "alert-danger");
    incomeDate.focus();
    return;
  }

  var requestBody = {
    category_id: categoryId,
    source_name: sourceName.value.trim(),
    amount: amount,
    currency_code: incomeCurrency.value.trim() || "EGP",
    income_date: incomeDate.value,
    description: incomeDescription.value.trim()
  };

  var url = apiBaseUrl + "/transactions";
  var method = "POST";

  if (editingIncomeId !== null) {
    url = apiBaseUrl + "/transactions/" + editingIncomeId;
    method = "PUT";
  }

  saveIncomeButton.disabled = true;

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
      if (incomeModal) {
        incomeModal.hide();
      }
      showPageMessage(data.message || "Income saved successfully.", "alert-success");
      await loadTransactions();
    } else {
      showFormMessage(incomeFormMessage, getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showFormMessage(incomeFormMessage, "Unable to connect to the server.", "alert-danger");
  } finally {
    saveIncomeButton.disabled = false;
  }
}

async function deleteIncome(incomeId) {
  var confirmed = window.confirm("Delete this income transaction?");
  if (!confirmed) {
    return;
  }

  try {
    var response = await fetch(apiBaseUrl + "/transactions/" + incomeId, {
      method: "DELETE",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status === 200) {
      showPageMessage(data.message || "Income transaction deleted successfully.", "alert-success");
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
  if (!categoryForm) {
    showPageMessage("Unable to open the category form.", "alert-danger");
    return;
  }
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

  categoryModal = getIncomeModal("categoryModal");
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
      showPageMessage(data.message || "Income category saved successfully.", "alert-success");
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
      showPageMessage(data.message || "Income category deleted successfully.", "alert-success");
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
  incomeMessage.textContent = message;
  incomeMessage.className = "alert " + alertClass;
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