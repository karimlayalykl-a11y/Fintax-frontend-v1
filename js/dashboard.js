var monthlyCards = document.getElementById("monthlyCards");
var expenseBreakdownTable = document.getElementById("expenseBreakdownTable");
var recentTransactionsTable = document.getElementById("recentTransactionsTable");
var monthlySummaryTable = document.getElementById("monthlySummaryTable");
var dashboardMessage = document.getElementById("dashboardMessage");

var apiBaseUrl = API_BASE_URL + "/api/v1/dashboard";
var redirectingToLogin = false;

function redirectToLoginFor403() {
  if (!redirectingToLogin) {
    redirectingToLogin = true;
    window.location.href = "login.html";
  }
}

loadDashboard();

async function loadDashboard() {
  await loadMonthlySummary();
  await loadExpenseBreakdown();
  await loadRecentTransactions();
  await loadSixMonthSummary();
}

async function loadMonthlySummary() {
  try {
    var response = await fetch(apiBaseUrl + "/summary", {
      method: "GET",
      credentials: "include"
    });

    if (response.status === 401) {
      window.location.href = "login.html";
      return;
    }

    if (response.status === 403) {
      redirectToLoginFor403();
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      showError(data.message || "Unable to load monthly overview.");
      monthlyCards.innerHTML =
        '<div class="col-12"><div class="empty-state py-4">Monthly overview unavailable.</div></div>';
      return;
    }

    if (!data.monthly_summary || data.monthly_summary.length === 0) {
      monthlyCards.innerHTML =
        '<div class="col-12"><div class="empty-state py-4">No income or expense records for this month.</div></div>';
      return;
    }

    var html = "";

    data.monthly_summary.forEach(function (item) {
      html += '<div class="col-12 col-md-6 col-xl-4">';
      html += '  <div class="dashboard-summary-card">';
      html += '    <p class="dashboard-currency">' + escapeText(item.currency_code) + '</p>';
      html += '    <div class="dashboard-summary-row">';
      html += '      <span>Monthly Income</span>';
      html += '      <strong>' + escapeText(formatAmount(item.total_income)) + '</strong>';
      html += '    </div>';
      html += '    <div class="dashboard-summary-row">';
      html += '      <span>Monthly Expenses</span>';
      html += '      <strong>' + escapeText(formatAmount(item.total_expenses)) + '</strong>';
      html += '    </div>';
      html += '    <div class="dashboard-summary-row">';
      html += '      <span>Net Cash Flow</span>';
      html += '      <strong>' + escapeText(formatAmount(item.net_cash_flow)) + '</strong>';
      html += '    </div>';
      html += '  </div>';
      html += '</div>';
    });

    monthlyCards.innerHTML = html;
  } catch (error) {
    showError("Unable to connect to the server.");
    monthlyCards.innerHTML =
      '<div class="col-12"><div class="empty-state py-4">Monthly overview unavailable.</div></div>';
  }
}

async function loadExpenseBreakdown() {
  try {
    var response = await fetch(apiBaseUrl + "/expense-breakdown", {
      method: "GET",
      credentials: "include"
    });

    if (response.status === 401) {
      window.location.href = "login.html";
      return;
    }

    if (response.status === 403) {
      redirectToLoginFor403();
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      expenseBreakdownTable.innerHTML =
        '<tr><td colspan="4" class="text-center text-secondary">Expense breakdown unavailable.</td></tr>';
      return;
    }

    if (!data.expense_breakdown || data.expense_breakdown.length === 0) {
      expenseBreakdownTable.innerHTML =
        '<tr><td colspan="4" class="text-center text-secondary">No expenses recorded this month.</td></tr>';
      return;
    }

    var html = "";

    data.expense_breakdown.forEach(function (item) {
      html += "<tr>";
      html += "<td>" + escapeText(item.category_name) + "</td>";
      html += "<td>" + escapeText(item.currency_code) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_amount)) + "</td>";
      html += "<td>" + escapeText(item.transaction_count) + "</td>";
      html += "</tr>";
    });

    expenseBreakdownTable.innerHTML = html;
  } catch (error) {
    expenseBreakdownTable.innerHTML =
      '<tr><td colspan="4" class="text-center text-secondary">Expense breakdown unavailable.</td></tr>';
  }
}

async function loadRecentTransactions() {
  try {
    var response = await fetch(apiBaseUrl + "/recent-transactions", {
      method: "GET",
      credentials: "include"
    });

    if (response.status === 401) {
      window.location.href = "login.html";
      return;
    }

    if (response.status === 403) {
      redirectToLoginFor403();
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      recentTransactionsTable.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary">Recent transactions unavailable.</td></tr>';
      return;
    }

    if (!data.recent_transactions || data.recent_transactions.length === 0) {
      recentTransactionsTable.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary">No recent transactions.</td></tr>';
      return;
    }

    var html = "";

    data.recent_transactions.forEach(function (item) {
      var typeLabel = item.transaction_type === "income" ? "Income" : "Expense";
      var typeClass = item.transaction_type === "income" ? "status-success" : "status-danger";

      html += "<tr>";
      html += "<td>" + escapeText(item.transaction_name || "Unnamed transaction") + "</td>";
      html += '<td><span class="status-label ' + typeClass + '">' + typeLabel + "</span></td>";
      html += "<td>" + escapeText(formatAmount(item.amount)) + "</td>";
      html += "<td>" + escapeText(item.currency_code) + "</td>";
      html += "<td>" + escapeText(formatDate(item.transaction_date)) + "</td>";
      html += "</tr>";
    });

    recentTransactionsTable.innerHTML = html;
  } catch (error) {
    recentTransactionsTable.innerHTML =
      '<tr><td colspan="5" class="text-center text-secondary">Recent transactions unavailable.</td></tr>';
  }
}

async function loadSixMonthSummary() {
  try {
    var response = await fetch(apiBaseUrl + "/monthly-summary", {
      method: "GET",
      credentials: "include"
    });

    if (response.status === 401) {
      window.location.href = "login.html";
      return;
    }

    if (response.status === 403) {
      redirectToLoginFor403();
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      monthlySummaryTable.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary">Monthly summary unavailable.</td></tr>';
      return;
    }

    if (!data.monthly_summary || data.monthly_summary.length === 0) {
      monthlySummaryTable.innerHTML =
        '<tr><td colspan="5" class="text-center text-secondary">No monthly financial data.</td></tr>';
      return;
    }

    var html = "";

    data.monthly_summary.forEach(function (item) {
      html += "<tr>";
      html += "<td>" + escapeText(item.transaction_month) + "</td>";
      html += "<td>" + escapeText(item.currency_code) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_income)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.total_expenses)) + "</td>";
      html += "<td>" + escapeText(formatAmount(item.net_cash_flow)) + "</td>";
      html += "</tr>";
    });

    monthlySummaryTable.innerHTML = html;
  } catch (error) {
    monthlySummaryTable.innerHTML =
      '<tr><td colspan="5" class="text-center text-secondary">Monthly summary unavailable.</td></tr>';
  }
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

function showError(message) {
  dashboardMessage.textContent = message;
  dashboardMessage.className = "alert alert-danger";
}