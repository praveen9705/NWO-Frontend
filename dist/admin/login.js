form.onsubmit = async (event) => {
  event.preventDefault();

  const submitButton = form.querySelector('button[type="submit"]')
    || form.querySelector('button:not([type])');

  err.textContent = "";

  try {
    if (submitButton) submitButton.disabled = true;

    const result = await AuthService.login(
      user.value.trim(),
      pass.value,
      remember.checked
    );

    if (result.success && result.user.role === "admin") {
      displayDashboard(true);
      panel.querySelector("header h1").textContent =
        result.user.username;
    }
  } catch (error) {
    err.textContent = error.message;
    pass.value = "";
    pass.focus();
  } finally {
    if (submitButton) submitButton.disabled = false;
  }
};

byId("logout").onclick = async () => {
  try {
    await AuthService.logout();
    displayDashboard(false);
  } catch {
    alert("Unable to log out. Please try again.");
    location.reload();
  }
};

async function restoreSession() {
  try {
    const result = await AuthService.getSession();

    if (result.authenticated && result.user.role === "admin") {
      displayDashboard(true);
      panel.querySelector("header h1").textContent =
        result.user.username;
    }
  } catch {
    err.textContent = "Unable to connect to the server.";
  }
}

restoreSession();
