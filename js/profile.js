var profileContent = document.getElementById("profileContent");
var profileMessage = document.getElementById("profileMessage");
var editProfileMessage = document.getElementById("editProfileMessage");
var firstName = document.getElementById("firstName");
var lastName = document.getElementById("lastName");
var profileEmail = document.getElementById("profileEmail");
var editProfileForm = document.getElementById("editProfileForm");
var updateProfileButton = document.getElementById("updateProfileButton");

var profileModal = null;
var currentProfile = null;

function getProfileModal() {
  var element = document.getElementById("editProfileModal");
  if (!element || typeof bootstrap === "undefined" || !bootstrap.Modal) {
    return null;
  }

  try {
    return bootstrap.Modal.getOrCreateInstance(element);
  } catch (error) {
    return null;
  }
}

document.getElementById("openEditProfileButton").addEventListener("click", function () {
  openEditProfileModal();
});

editProfileForm.addEventListener("submit", async function (event) {
  event.preventDefault();
  await updateProfile();
});

loadProfile();

async function loadProfile() {
  try {
    var response = await fetch(API_BASE_URL + "/api/v1/users/me", {
      method: "GET",
      credentials: "include"
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status !== 200) {
      showProfileError(getErrorMessage(response.status, data.message));
      return;
    }

    if (!data.user) {
      showProfileError("Profile information is unavailable.");
      return;
    }

    currentProfile = data.user;
    renderProfile(currentProfile);
  } catch (error) {
    showProfileError("Unable to connect to the server.");
  }
}

function renderProfile(profile) {
  var html = "";
  html += '<div class="row g-3">';
  html += createProfileField("First Name", profile.first_name);
  html += createProfileField("Last Name", profile.last_name);
  html += createProfileField("Email", profile.email);
  html += createProfileField("User ID", profile.user_id);
  html += createProfileField("Role", formatRole(profile.role));
  html += createProfileField("Account Status", profile.is_active ? "Active" : "Inactive");
  html += createProfileField("Jurisdiction ID", profile.jurisdiction_id);
  html += createProfileField("Account Created", formatDate(profile.created_at));
  html += "</div>";
  profileContent.innerHTML = html;
}

function createProfileField(label, value) {
  var html = '<div class="col-12 col-md-6">';
  html += '<div class="dashboard-summary-card">';
  html += '<p class="dashboard-currency">' + escapeText(label) + "</p>";
  html += '<strong class="text-break">' + escapeText(value) + "</strong>";
  html += "</div></div>";
  return html;
}

function openEditProfileModal() {
  hideFormMessage(editProfileMessage);

  if (!currentProfile) {
    showProfileMessage("Profile information is unavailable.", "alert-danger");
    return;
  }

  firstName.value = currentProfile.first_name || "";
  lastName.value = currentProfile.last_name || "";
  profileEmail.value = currentProfile.email || "";
  profileModal = getProfileModal();
  if (profileModal) {
    profileModal.show();
  } else {
    showProfileMessage("Unable to open the edit profile form.", "alert-danger");
  }
}

async function updateProfile() {
  var updatedFirstName = firstName.value.trim();
  var updatedLastName = lastName.value.trim();
  var updatedEmail = profileEmail.value.trim().toLowerCase();
  var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  hideFormMessage(editProfileMessage);

  if (updatedFirstName === "") {
    showFormMessage(editProfileMessage, "First name is required.");
    firstName.focus();
    return;
  }

  if (updatedLastName === "") {
    showFormMessage(editProfileMessage, "Last name is required.");
    lastName.focus();
    return;
  }

  if (updatedEmail === "") {
    showFormMessage(editProfileMessage, "Email is required.");
    profileEmail.focus();
    return;
  }

  if (!emailPattern.test(updatedEmail)) {
    showFormMessage(editProfileMessage, "Please provide a valid email address.");
    profileEmail.focus();
    return;
  }

  updateProfileButton.disabled = true;

  try {
    var response = await fetch(API_BASE_URL + "/api/v1/users/me", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({
        first_name: updatedFirstName,
        last_name: updatedLastName,
        email: updatedEmail
      })
    });

    if (await handleAuthStatus(response.status)) {
      return;
    }

    var data = await response.json();

    if (response.status === 200) {
      if (profileModal) {
        profileModal.hide();
      }
      showProfileMessage(data.message || "Profile updated successfully.", "alert-success");
      await loadProfile();
    } else if (response.status === 409) {
      showFormMessage(editProfileMessage, "This email address is already in use.");
    } else {
      showFormMessage(editProfileMessage, getErrorMessage(response.status, data.message));
    }
  } catch (error) {
    showFormMessage(editProfileMessage, "Unable to connect to the server.");
  } finally {
    updateProfileButton.disabled = false;
  }
}

async function handleAuthStatus(status) {
  if (status === 401) {
    window.location.href = "login.html";
    return true;
  }

  if (status === 403) {
    showProfileMessage("Invalid or expired session.", "alert-danger");
    return true;
  }

  return false;
}

function getErrorMessage(status, message) {
  if (message) {
    return message;
  }

  if (status === 400) {
    return "Invalid profile information.";
  }

  if (status === 404) {
    return "User profile not found.";
  }

  if (status === 500) {
    return "Server error.";
  }

  return "The request could not be completed.";
}

function showProfileError(message) {
  profileContent.innerHTML =
    '<div class="empty-state py-4">' + escapeText(message) + "</div>";
  showProfileMessage(message, "alert-danger");
}

function showProfileMessage(message, alertClass) {
  profileMessage.textContent = message;
  profileMessage.className = "alert " + alertClass;
}

function showFormMessage(element, message) {
  element.textContent = message;
  element.className = "alert alert-danger";
}

function hideFormMessage(element) {
  element.textContent = "";
  element.className = "alert d-none";
}

function formatRole(role) {
  if (role === "admin") {
    return "Admin";
  }
  if (role === "user") {
    return "User";
  }
  return role || "-";
}

function formatDate(dateValue) {
  if (!dateValue) {
    return "-";
  }

  var date = new Date(dateValue);
  if (isNaN(date.getTime())) {
    return dateValue;
  }

  return date.toLocaleString();
}

function escapeText(value) {
  if (value === null || value === undefined) {
    return "";
  }

  var text = document.createElement("span");
  text.textContent = String(value);
  return text.innerHTML;
}