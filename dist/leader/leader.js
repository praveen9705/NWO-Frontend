import { initializeDashboard } from "./dashboard.js";
import { LeaderAuth } from "../services/leader-auth.js";

const $ = id => document.getElementById(id);

const form = $("login");
const dashboard = $("dashboard");
const error = $("err");
const loading = $("loading");

function showLogin() {
  loading.hidden = true;
  dashboard.hidden = true;
  form.hidden = false;

  $("password").value = "";
  $("password").type = "password";
  $("eye").setAttribute("aria-pressed", "false");
  $("eye").setAttribute("aria-label", "Show password");

  document.title = "Leader Login | New World Order";
}

function showDashboard(leader) {
  initializeDashboard(leader);
  error.textContent = "";
  loading.hidden = true;
  form.hidden = true;
  dashboard.hidden = false;

  $("leaderName").textContent = leader.game_name;
  $("allianceName").textContent = leader.alliance_name;
  $("rank").textContent = leader.rank;

  $("members").textContent =
    `${leader.member_count}/${leader.capacity}`;

  $("recruiterRow").hidden =
    Number(leader.is_recruiter) !== 1;

  document.title = `${leader.alliance_name} | Leader Dashboard`;
}

$("eye").addEventListener("click", () => {
  const password = $("password");
  const visible = password.type === "password";

  password.type = visible ? "text" : "password";

  $("eye").setAttribute("aria-pressed", String(visible));

  $("eye").setAttribute(
    "aria-label",
    visible ? "Hide password" : "Show password"
  );
});

$("forgot").addEventListener("click", () => {
  $("help").hidden = !$("help").hidden;
});

form.addEventListener("submit", async event => {
  event.preventDefault();

  const button = $("submit");

  button.disabled = true;
  button.textContent = "Signing in...";
  error.textContent = "";

  try {
    const result = await LeaderAuth.login(
      $("username").value.trim(),
      $("password").value,
      $("remember").checked
    );

    if (!result.success || !result.leader) {
      throw new Error("Unable to sign in.");
    }

    form.reset();
    showDashboard(result.leader);

  } catch (err) {
    error.textContent = err.message;
  } finally {
    button.disabled = false;
    button.textContent = "Sign in to dashboard \u2192";
  }
});

$("logout").addEventListener("click", async () => {
  $("logout").disabled = true;
  error.textContent = "";

  try {
    await LeaderAuth.logout();
    form.reset();
    showLogin();
  } catch (err) {
    error.textContent = err.message;
  } finally {
    $("logout").disabled = false;
  }
});

async function initialize() {
  try {
    const result = await LeaderAuth.getSession();

    if (result.authenticated && result.leader) {
      showDashboard(result.leader);
    } else {
      showLogin();
    }
  } catch {
    showLogin();
    error.textContent = "Unable to verify session. Check the server.";
  }
}

initialize();
