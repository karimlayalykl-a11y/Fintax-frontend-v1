var reportYearForm = document.getElementById("reportYearForm");
var reportYear = document.getElementById("reportYear");
var generateReportsButton = document.getElementById("generateReportsButton");
var reportsMessage = document.getElementById("reportsMessage");

var annualIncomeTable = document.getElementById("annualIncomeTable");
var annualExpensesTable = document.getElementById("annualExpensesTable");
var annualFinancialTable = document.getElementById("annualFinancialTable");
var annualTaxTable = document.getElementById("annualTaxTable");

reportYearForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await generateReports();
});

async function generateReports() {
  var year = Number(reportYear.value);

  if (!reportYear.value) {
    showReportsMessage("Year is required.", "alert-danger");
    reportYear.focus();
    return;
  }

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    showReportsMessage("Year must be an integer between 2000 and 2100.", "alert-danger");
    reportYear.focus();
    return;
  }

  hideReportsMessage();
  generateReportsButton.disabled = true;

  setLoadingRows();

  await Promise.all([
    loadAnnualIncome(year),
    loadAnnualExpenses(year),
    loadAnnualFinancial(year),
    loadAnnualTax(year)
  ]);

  generateReportsButton.disabled = false;
}

function setLoadingRows() {
  annualIncomeTable.innerHTML =
    '<tr><td colspan="3" class="text-center text-secondary">Loading annual income...</td></tr>';
  annualExpensesTable.innerHTML =
    '<tr><td colspan="3" class="text-center text-secondary">Loading annual expenses...</td></tr>';
  annualFinancialTable.innerHTML =
    '<tr><td colspan="6" class="text-center text-secondary">Loading financial summary...</td></tr>';
  annualTaxTable.innerHTML =
    '<tr><td colspan="6" class="text-center text-secondary">Loading annual tax summary...</td></tr>';
}

async function loadAnnualIncome(year) {
  try {
    var response = await fetch(
      "http://localhost:3000/api/v1/reports/annual-income?year=" + year,
      {
        method: "GET",
        credentials: "include"
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      setReportError(annualIncomeTable, 3, getErrorMessage(response.status, data.message));
      return;
    }

    if (!data.annual_income || data.annual_income.length === 0) {
      setEmptyRow(annualIncomeTable, 3, "No annual income data.");
      return;
    }

    var html = "";

    data.annual_income.forEach(function (item) {
      html += "<tr>";
      html += "<td>" + escapeText(item.currency_code) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_income)) + "</td>";
      html += "<td>" + escapeText(item.transaction_count) + "</td>";
      html += "</tr>";
    });

    annualIncomeTable.innerHTML = html;
  } catch (error) {
    setReportError(annualIncomeTable, 3, "Unable to connect to the server.");
  }
}

async function loadAnnualExpenses(year) {
  try {
    var response = await fetch(
      "http://localhost:3000/api/v1/reports/annual-expenses?year=" + year,
      {
        method: "GET",
        credentials: "include"
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      setReportError(annualExpensesTable, 3, getErrorMessage(response.status, data.message));
      return;
    }

    if (!data.annual_expenses || data.annual_expenses.length === 0) {
      setEmptyRow(annualExpensesTable, 3, "No annual expense data.");
      return;
    }

    var html = "";

    data.annual_expenses.forEach(function (item) {
      html += "<tr>";
      html += "<td>" + escapeText(item.currency_code) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_expenses)) + "</td>";
      html += "<td>" + escapeText(item.transaction_count) + "</td>";
      html += "</tr>";
    });

    annualExpensesTable.innerHTML = html;
  } catch (error) {
    setReportError(annualExpensesTable, 3, "Unable to connect to the server.");
  }
}

async function loadAnnualFinancial(year) {
  try {
    var response = await fetch(
      "http://localhost:3000/api/v1/reports/financial-summary?year=" + year,
      {
        method: "GET",
        credentials: "include"
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      setReportError(annualFinancialTable, 6, getErrorMessage(response.status, data.message));
      return;
    }

    if (!data.financial_summary || data.financial_summary.length === 0) {
      setEmptyRow(annualFinancialTable, 6, "No annual financial summary data.");
      return;
    }

    var html = "";

    data.financial_summary.forEach(function (item) {
      html += "<tr>";
      html += "<td>" + escapeText(item.currency_code) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_expenses)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.net_cash_flow)) + "</td>";
      html += "<td>" + escapeText(item.income_transactions) + "</td>";
      html += "<td>" + escapeText(item.expense_transactions) + "</td>";
      html += "</tr>";
    });

    annualFinancialTable.innerHTML = html;
  } catch (error) {
    setReportError(annualFinancialTable, 6, "Unable to connect to the server.");
  }
}

async function loadAnnualTax(year) {
  try {
    var response = await fetch(
      "http://localhost:3000/api/v1/reports/tax-summary?year=" + year,
      {
        method: "GET",
        credentials: "include"
      }
    );

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      setReportError(annualTaxTable, 6, getErrorMessage(response.status, data.message));
      return;
    }

    if (!data.tax_summary || data.tax_summary.length === 0) {
      setEmptyRow(annualTaxTable, 6, "No annual tax summary data.");
      return;
    }

    var html = "";

    data.tax_summary.forEach(function (item) {
      html += "<tr>";
      html += "<td>" + escapeText(item.currency_code) + "</td>";
      html += "<td>" + escapeText(formatDate(item.calculation_date)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_deductions)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.taxable_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.estimated_tax)) + "</td>";
      html += "</tr>";
    });

    annualTaxTable.innerHTML = html;
  } catch (error) {
    setReportError(annualTaxTable, 6, "Unable to connect to the server.");
  }
}

async function handleAuthStatus(status) {
  if (status === 401) {
    window.location.href = "login.html";
    return true;
  }

  if (status === 403) {
    showReportsMessage("Invalid or expired session.", "alert-danger");
    return true;
  }

  return false;
}

function getErrorMessage(status, message) {
  if (message) {
    return message;
  }

  if (status === 400) {
    return "Invalid year.";
  }

  if (status === 500) {
    return "Server error.";
  }

  return "The report could not be loaded.";
}

function setReportError(table, columns, message) {
  table.innerHTML =
    '<tr><td colspan="' + columns +
    '" class="text-center text-secondary">' + escapeText(message) + "</td></tr>";
}

function setEmptyRow(table, columns, message) {
  table.innerHTML =
    '<tr><td colspan="' + columns +
    '" class="text-center text-secondary">' + escapeText(message) + "</td></tr>";
}

function showReportsMessage(message, alertClass) {
  reportsMessage.textContent = message;
  reportsMessage.className = "alert " + alertClass;
}

function hideReportsMessage() {
  reportsMessage.textContent = "";
  reportsMessage.className = "alert d-none";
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

function escapeText(value) {
  if (value === null || value === undefined) {
    return "";
  }

  var text = document.createElement("span");
  text.textContent = String(value);
  return text.innerHTML;
}