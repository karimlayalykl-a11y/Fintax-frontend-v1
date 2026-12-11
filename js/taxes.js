var taxMessage = document.getElementById("taxMessage");
var employeeTaxForm = document.getElementById("employeeTaxForm");
var employeeTaxMessage = document.getElementById("employeeTaxMessage");
var monthlyGrossSalary = document.getElementById("monthlyGrossSalary");
var monthlySocialInsurance = document.getElementById("monthlySocialInsurance");
var calculateEmployeeTaxButton = document.getElementById("calculateEmployeeTaxButton");
var calculateFreelancerTaxButton = document.getElementById("calculateFreelancerTaxButton");
var calculationResults = document.getElementById("calculationResults");
var taxHistoryTable = document.getElementById("taxHistoryTable");
var annualTaxForm = document.getElementById("annualTaxForm");
var annualTaxMessage = document.getElementById("annualTaxMessage");
var taxSummaryYear = document.getElementById("taxSummaryYear");
var annualTaxSummaryTable = document.getElementById("annualTaxSummaryTable");
var loadAnnualTaxSummaryButton = document.getElementById("loadAnnualTaxSummaryButton");

var currentYear = new Date().getFullYear();
taxSummaryYear.value = currentYear;

employeeTaxForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await calculateEmployeeTax();
});

calculateFreelancerTaxButton.addEventListener("click", async function () {
  await calculateFreelancerTax();
});

annualTaxForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await loadAnnualTaxSummary();
});

loadTaxHistory();

async function calculateEmployeeTax() {
  var salary = Number(monthlyGrossSalary.value);
  var insurance = Number(monthlySocialInsurance.value);

  hideFormMessage(employeeTaxMessage);

  if (!monthlyGrossSalary.value) {
    showFormMessage(employeeTaxMessage, "Monthly gross salary is required.");
    monthlyGrossSalary.focus();
    return;
  }

  if (isNaN(salary) || salary <= 0) {
    showFormMessage(employeeTaxMessage, "Monthly gross salary must be greater than zero.");
    monthlyGrossSalary.focus();
    return;
  }

  if (!monthlySocialInsurance.value) {
    showFormMessage(employeeTaxMessage, "Monthly social insurance is required.");
    monthlySocialInsurance.focus();
    return;
  }

  if (isNaN(insurance) || insurance < 0 || insurance > salary) {
    showFormMessage(employeeTaxMessage, "Social insurance must be between zero and gross salary.");
    monthlySocialInsurance.focus();
    return;
  }

  calculateEmployeeTaxButton.disabled = true;

  try {
    var response = await fetch("http://localhost:3000/api/v1/tax/calculate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({
        monthlyGrossSalary: salary,
        monthlySocialInsurance: insurance
      })
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status === 200) {
      showEmployeeResults(data.data);
      showPageMessage(data.message || "Tax calculation completed.", "alert-success");
      await loadTaxHistory();
    } else {
      showFormMessage(employeeTaxMessage, getErrorMessage(response.status, data.message));
    }
  } catch (error) {
    showFormMessage(employeeTaxMessage, "Unable to connect to the server.");
  } finally {
    calculateEmployeeTaxButton.disabled = false;
  }
}

async function calculateFreelancerTax() {
  calculateFreelancerTaxButton.disabled = true;

  try {
    var response = await fetch("http://localhost:3000/api/v1/tax/freelancer/calculate", {
      method: "POST",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status === 200) {
      showFreelancerResults(data.data);
      showPageMessage(data.message || "Freelancer tax calculation completed.", "alert-success");
      await loadTaxHistory();
    } else {
      showPageMessage(getErrorMessage(response.status, data.message), "alert-danger");
    }
  } catch (error) {
    showPageMessage("Unable to connect to the server.", "alert-danger");
  } finally {
    calculateFreelancerTaxButton.disabled = false;
  }
}

function showEmployeeResults(result) {
  var html = "";
  html += '<div class="row g-3">';
  html += '<div class="col-12">';
  html += '<div class="dashboard-summary-card">';
  html += '<p class="dashboard-currency">Employee - EGP</p>';
  html += '<div class="dashboard-summary-row"><span>Annual Gross Salary</span><strong>' +
    escapeText(formatAmount(result.annualGrossSalary)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Tax Year ID</span><strong>' +
    escapeText(result.taxYearId) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Annual Social Insurance</span><strong>' +
    escapeText(formatAmount(result.annualSocialInsurance)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Taxable Income</span><strong>' +
    escapeText(formatAmount(result.taxableIncome)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Personal Allowance</span><strong>' +
    escapeText(formatAmount(result.personalAllowance)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Taxable Income After Allowance</span><strong>' +
    escapeText(formatAmount(result.taxableIncomeAfterAllowance)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Annual Tax</span><strong>' +
    escapeText(formatAmount(result.annualTax)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Monthly Tax</span><strong>' +
    escapeText(formatAmount(result.monthlyTax)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Monthly Take-Home Salary</span><strong>' +
    escapeText(formatAmount(result.monthlyTakeHomeSalary)) + "</strong></div>";
  html += "</div></div></div>";
  calculationResults.innerHTML = html;
}

function showFreelancerResults(result) {
  var html = "";
  html += '<div class="row g-3">';
  html += '<div class="col-12">';
  html += '<div class="dashboard-summary-card">';
  html += '<p class="dashboard-currency">Freelancer - ' +
    escapeText(result.currencyCode || "EGP") + "</p>";
  html += '<div class="dashboard-summary-row"><span>Tax Year ID</span><strong>' +
    escapeText(result.taxYearId) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Start Date</span><strong>' +
    escapeText(formatDate(result.startDate)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>End Date</span><strong>' +
    escapeText(formatDate(result.endDate)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Total Income</span><strong>' +
    escapeText(formatAmount(result.totalIncome)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Total Business Expenses</span><strong>' +
    escapeText(formatAmount(result.totalBusinessExpenses)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Net Profit</span><strong>' +
    escapeText(formatAmount(result.netProfit)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Personal Allowance</span><strong>' +
    escapeText(formatAmount(result.personalAllowance)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Taxable Income</span><strong>' +
    escapeText(formatAmount(result.taxableIncome)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Annual Tax</span><strong>' +
    escapeText(formatAmount(result.annualTax)) + "</strong></div>";
  html += '<div class="dashboard-summary-row"><span>Monthly Tax</span><strong>' +
    escapeText(formatAmount(result.monthlyTax)) + "</strong></div>";
  html += "</div></div>";

  if (result.freelanceSummary) {
    html += '<div class="col-12"><div class="dashboard-summary-card">';
    html += '<p class="dashboard-currency">Freelance Summary</p>';
    var currencies = Object.keys(result.freelanceSummary);
    if (currencies.length === 0) {
      html += '<p class="text-secondary mb-0">No freelance summary data.</p>';
    } else {
      currencies.forEach(function (currency) {
        var summary = result.freelanceSummary[currency];
        html += '<div class="dashboard-summary-row"><span>' + escapeText(currency) +
          " Total Income</span><strong>" + escapeText(formatAmount(summary.totalIncome)) + "</strong></div>";
        html += '<div class="dashboard-summary-row"><span>' + escapeText(currency) +
          " Total Expenses</span><strong>" + escapeText(formatAmount(summary.totalExpenses)) + "</strong></div>";
        html += '<div class="dashboard-summary-row"><span>' + escapeText(currency) +
          " Net Profit</span><strong>" + escapeText(formatAmount(summary.netProfit)) + "</strong></div>";
      });
    }
    html += "</div></div>";
  }

  html += "</div>";
  calculationResults.innerHTML = html;
}

async function loadTaxHistory() {
  try {
    var response = await fetch("http://localhost:3000/api/v1/tax/history", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      taxHistoryTable.innerHTML =
        '<tr><td colspan="7" class="text-center text-secondary">Tax history unavailable.</td></tr>';
      return;
    }

    if (!data.data || data.data.length === 0) {
      taxHistoryTable.innerHTML =
        '<tr><td colspan="7" class="text-center text-secondary">No tax history records.</td></tr>';
      return;
    }

    var html = "";

    data.data.forEach(function (item) {
      var incomeType = item.income_type === "freelance" ? "Freelance" : "Employment";
      html += "<tr>";
      html += "<td>" + escapeText(formatDate(item.calculation_date)) + "</td>";
      html += "<td>" + escapeText(incomeType) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_deductions)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.taxable_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.estimated_tax)) + "</td>";
      html += "<td>" + escapeText(item.currency_code || "EGP") + "</td>";
      html += "</tr>";
    });

    taxHistoryTable.innerHTML = html;
  } catch (error) {
    taxHistoryTable.innerHTML =
      '<tr><td colspan="7" class="text-center text-secondary">Tax history unavailable.</td></tr>';
  }
}

async function loadAnnualTaxSummary() {
  hideFormMessage(annualTaxMessage);

  var year = Number(taxSummaryYear.value);

  if (!taxSummaryYear.value) {
    showFormMessage(annualTaxMessage, "Year is required.");
    taxSummaryYear.focus();
    return;
  }

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    showFormMessage(annualTaxMessage, "Year must be an integer between 2000 and 2100.");
    taxSummaryYear.focus();
    return;
  }

  loadAnnualTaxSummaryButton.disabled = true;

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
      annualTaxSummaryTable.innerHTML =
        '<tr><td colspan="7" class="text-center text-secondary">Annual summary unavailable.</td></tr>';
      showFormMessage(annualTaxMessage, getErrorMessage(response.status, data.message));
      return;
    }

    if (!data.tax_summary || data.tax_summary.length === 0) {
      annualTaxSummaryTable.innerHTML =
        '<tr><td colspan="7" class="text-center text-secondary">No tax summary for ' +
        escapeText(year) + ".</td></tr>";
      return;
    }

    var html = "";

    data.tax_summary.forEach(function (item) {
      html += "<tr>";
      html += "<td>" + escapeText(item.calculation_id) + "</td>";
      html += "<td>" + escapeText(formatDate(item.calculation_date)) + "</td>";
      html += "<td>" + escapeText(item.currency_code || "EGP") + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_deductions)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.taxable_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.estimated_tax)) + "</td>";
      html += "</tr>";
    });

    annualTaxSummaryTable.innerHTML = html;
  } catch (error) {
    annualTaxSummaryTable.innerHTML =
      '<tr><td colspan="7" class="text-center text-secondary">Annual summary unavailable.</td></tr>';
    showFormMessage(annualTaxMessage, "Unable to connect to the server.");
  } finally {
    loadAnnualTaxSummaryButton.disabled = false;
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
  if (status === 500) {
    return "Server error.";
  }
  return "The request could not be completed.";
}

function showPageMessage(message, alertClass) {
  taxMessage.textContent = message;
  taxMessage.className = "alert " + alertClass;
}

function showFormMessage(element, message) {
  element.textContent = message;
  element.className = "alert alert-danger";
}

function hideFormMessage(element) {
  element.textContent = "";
  element.className = "alert d-none";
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