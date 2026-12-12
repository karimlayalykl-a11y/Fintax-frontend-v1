(function () {
  "use strict";

  var navItems = [
    { label: "Overview", page: "dashboard", href: "dashboard.html" },
    { label: "Income", page: "income", href: "income.html" },
    { label: "Expenses", page: "expenses", href: "expenses.html" },
    { label: "Recurring Transactions", page: "recurring", href: "recurring.html" },
    { label: "Tax Management", page: "taxes", href: "taxes.html" },
    { label: "Reports", page: "reports", href: "reports.html" },
    { label: "Profile", page: "profile", href: "profile.html" }
  ];

  var body = document.body;
  if (!body || !body.hasAttribute("data-fintax-layout")) {
    return;
  }

  var activePage = body.getAttribute("data-page") || "";
  var pageTitle = body.getAttribute("data-page-title") || "FinTax";

  var aside = document.createElement("aside");
  aside.className = "app-sidebar";
  aside.id = "appSidebar";
  aside.setAttribute("aria-label", "Primary navigation");

  var brand = document.createElement("div");
  brand.className = "app-brand";
  brand.textContent = "FinTax";

  var nav = document.createElement("nav");
  nav.className = "app-sidebar-nav";

  navItems.forEach(function (item) {
    var link = document.createElement("a");
    link.className = "app-nav-link";
    link.href = item.href;
    link.textContent = item.label;
    if (item.page === activePage) {
      link.className += " active";
      link.setAttribute("aria-current", "page");
    }
    nav.appendChild(link);
  });

  loadCurrentUserNavigation(nav);

  var signOutWrap = document.createElement("div");
  signOutWrap.className = "app-sidebar-signout";

  var signOut = document.createElement("a");
  signOut.className = "app-nav-link";
  signOut.href = "login.html";
  signOut.textContent = "Sign Out";
  signOut.addEventListener("click", async function (event) {
    event.preventDefault();
    try {
      await fetch(API_BASE_URL + "/api/v1/auth/logout", {
        method: "POST",
        credentials: "include"
      });
    } catch (error) {
      // The login page is still opened even if the logout request cannot reach the server.
    }
    window.location.href = "login.html";
  });
  signOutWrap.appendChild(signOut);

  aside.appendChild(brand);
  aside.appendChild(nav);
  aside.appendChild(signOutWrap);

  var overlay = document.createElement("button");
  overlay.type = "button";
  overlay.className = "app-sidebar-overlay";
  overlay.setAttribute("aria-label", "Close navigation");

  var workspace = document.createElement("div");
  workspace.className = "app-workspace";

  var topbar = document.createElement("header");
  topbar.className = "app-topbar";

  var heading = document.createElement("div");
  heading.className = "app-topbar-heading";

  var menuButton = document.createElement("button");
  menuButton.type = "button";
  menuButton.className = "app-mobile-toggle";
  menuButton.setAttribute("aria-controls", "appSidebar");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.textContent = "Menu";

  var title = document.createElement("h1");
  title.className = "app-page-title";
  title.textContent = pageTitle;

  heading.appendChild(menuButton);
  heading.appendChild(title);

  var account = document.createElement("span");
  account.className = "app-account-label";
  account.textContent = "User Account";

  topbar.appendChild(heading);
  topbar.appendChild(account);

  var main = document.createElement("main");
  main.className = "app-main";

  var content = document.createElement("section");
  content.className = "app-content";

  var existingContent = body.querySelector("[data-app-content]");
  if (existingContent) {
    content.appendChild(existingContent);
  }

  main.appendChild(content);
  workspace.appendChild(topbar);
  workspace.appendChild(main);

  var shell = document.createElement("div");
  shell.className = "app-shell";
  shell.appendChild(aside);
  shell.appendChild(overlay);
  shell.appendChild(workspace);

  body.replaceChildren(shell);

  function setNavigationOpen(open) {
    aside.classList.toggle("open", open);
    overlay.classList.toggle("open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  }

  menuButton.addEventListener("click", function () {
    setNavigationOpen(!aside.classList.contains("open"));
  });

  overlay.addEventListener("click", function () {
    setNavigationOpen(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      setNavigationOpen(false);
    }
  });

  async function loadCurrentUserNavigation(navigation) {
    try {
      var response = await fetch(API_BASE_URL + "/api/v1/users/me", {
        method: "GET",
        credentials: "include"
      });

      if (response.status !== 200) {
        return;
      }

      var data = await response.json();
      if (!data.user) {
        return;
      }

      var fullName = (data.user.first_name || "") + " " + (data.user.last_name || "");
      account.textContent = fullName.trim() || "User Account";

      if (data.user.role === "admin") {
        var adminLink = document.createElement("a");
        adminLink.className = "app-nav-link";
        adminLink.href = "admin.html";
        adminLink.textContent = "Admin Dashboard";
        if (activePage === "admin") {
          adminLink.className += " active";
          adminLink.setAttribute("aria-current", "page");
        }

        var profileLink = navigation.querySelector('a[href="profile.html"]');
        navigation.insertBefore(adminLink, profileLink);
      }
    } catch (error) {
      account.textContent = "User Account";
    }
  }
}());
