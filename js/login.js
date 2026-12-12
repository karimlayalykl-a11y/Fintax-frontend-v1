var loginForm = document.getElementById("loginForm");
var emailInput = document.getElementById("email");
var passwordInput = document.getElementById("password");
var togglePasswordButton = document.getElementById("togglePassword");
var signInButton = document.getElementById("signInButton");
var loginMessage = document.getElementById("loginMessage");

togglePasswordButton.addEventListener("click", function () {
  if (passwordInput.type === "password") {
    passwordInput.type = "text";
    togglePasswordButton.textContent = "Hide";
  } else {
    passwordInput.type = "password";
    togglePasswordButton.textContent = "Show";
  }
});

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  loginMessage.className = "alert d-none";
  loginMessage.textContent = "";

  var email = emailInput.value.trim();
  var password = passwordInput.value;

  if (email === "") {
    showMessage("Email is required.", "alert-danger");
    emailInput.focus();
    return;
  }

  if (password === "") {
    showMessage("Password is required.", "alert-danger");
    passwordInput.focus();
    return;
  }

  signInButton.disabled = true;
  signInButton.textContent = "Signing In...";

  try {
    var response = await fetch(API_BASE_URL + "/api/v1/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({
        email: email,
        password: password
      })
    });

    var data = await response.json();

    if (response.status === 200) {
      showMessage("Login successful.", "alert-success");
      if (data.user && data.user.role === "admin") {
        window.location.href = "admin.html";
      } else {
        window.location.href = "dashboard.html";
      }
    } else if (response.status === 401) {
      showMessage("Invalid email or password.", "alert-danger");
    } else if (response.status === 403) {
      showMessage("Inactive account or authentication restriction.", "alert-danger");
    } else if (response.status === 429) {
      showMessage("Too many login attempts. Please try again after 15 minutes.", "alert-warning");
    } else if (response.status === 500) {
      showMessage("Server error. Please try again later.", "alert-danger");
    } else if (data.message) {
      showMessage(data.message, "alert-danger");
    } else {
      showMessage("Login failed. Please try again.", "alert-danger");
    }
  } catch (error) {
    showMessage("Unable to connect to the server. Please try again.", "alert-danger");
  } finally {
    signInButton.disabled = false;
    signInButton.textContent = "Sign In";
  }
});

function showMessage(message, alertClass) {
  loginMessage.textContent = message;
  loginMessage.className = "alert " + alertClass;
}