var registerForm = document.getElementById("registerForm");
var firstNameInput = document.getElementById("firstName");
var lastNameInput = document.getElementById("lastName");
var emailInput = document.getElementById("email");
var passwordInput = document.getElementById("password");
var togglePasswordButton = document.getElementById("togglePassword");
var createAccountButton = document.getElementById("createAccountButton");
var registerMessage = document.getElementById("registerMessage");

togglePasswordButton.addEventListener("click", function () {
  if (passwordInput.type === "password") {
    passwordInput.type = "text";
    togglePasswordButton.textContent = "Hide";
  } else {
    passwordInput.type = "password";
    togglePasswordButton.textContent = "Show";
  }
});

registerForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  registerMessage.className = "alert d-none";
  registerMessage.textContent = "";

  var firstName = firstNameInput.value.trim();
  var lastName = lastNameInput.value.trim();
  var email = emailInput.value.trim();
  var password = passwordInput.value;
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (firstName === "") {
    showMessage("First name is required.", "alert-danger");
    firstNameInput.focus();
    return;
  }

  if (lastName === "") {
    showMessage("Last name is required.", "alert-danger");
    lastNameInput.focus();
    return;
  }

  if (email === "") {
    showMessage("Email is required.", "alert-danger");
    emailInput.focus();
    return;
  }

  if (!emailPattern.test(email)) {
    showMessage("Please provide a valid email address.", "alert-danger");
    emailInput.focus();
    return;
  }

  if (password === "") {
    showMessage("Password is required.", "alert-danger");
    passwordInput.focus();
    return;
  }

  if (password.length < 8) {
    showMessage("Password must be at least 8 characters long.", "alert-danger");
    passwordInput.focus();
    return;
  }

  createAccountButton.disabled = true;
  createAccountButton.textContent = "Creating Account...";

  try {
    var response = await fetch("http://localhost:3000/api/v1/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({
        first_name: firstName,
        last_name: lastName,
        email: email,
        password: password
      })
    });

    var data = await response.json();

    if (response.status === 201) {
      showMessage("Registration successful. Redirecting to Login...", "alert-success");
      window.setTimeout(function () {
        window.location.href = "login.html";
      }, 800);
    } else if (response.status === 400) {
      if (data.message) {
        showMessage(data.message, "alert-danger");
      } else {
        showMessage("Invalid or missing registration fields.", "alert-danger");
      }
    } else if (response.status === 409) {
      showMessage("Email is already registered.", "alert-danger");
    } else if (response.status === 500) {
      showMessage("Server error. Please try again later.", "alert-danger");
    } else if (data.message) {
      showMessage(data.message, "alert-danger");
    } else {
      showMessage("Registration failed. Please try again.", "alert-danger");
    }
  } catch (error) {
    showMessage("Unable to connect to the server. Please try again.", "alert-danger");
  } finally {
    createAccountButton.disabled = false;
    createAccountButton.textContent = "Create Account";
  }
});

function showMessage(message, alertClass) {
  registerMessage.textContent = message;
  registerMessage.className = "alert " + alertClass;
}