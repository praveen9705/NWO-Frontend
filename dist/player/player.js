import { showBoard } from "./board.js";
import { PlayerAuth } from "../services/player-auth.js";

const $ = id => document.getElementById(id);

const form = $("login");
const dashboard = $("dashboard");
const loading = $("loading");
const error = $("err");

function showLogin() {
  loading.hidden = true;
  dashboard.hidden = true;
  form.hidden = false;

  $("password").value = "";
  $("password").type = "password";

  $("eye").setAttribute("aria-pressed", "false");
  $("eye").setAttribute("aria-label", "Show password");

  document.title = "Player Login | New World Order";
}

function showDashboard(player) {
  queueMicrotask(() => showBoard(player));
  loading.hidden = true;
  form.hidden = true;
  dashboard.hidden = false;

  error.textContent = "";

  $("gameName").textContent = player.game_name;
  $("shortId").textContent = player.short_id;
  $("allianceName").textContent = player.alliance_name;
  $("rank").textContent = player.rank;

  $("leaderName").textContent =
    player.leader_name || "Not assigned";

  $("members").textContent =
    `${player.member_count}/${player.capacity}`;

  const joined = new Date(
    player.joined_at.replace(" ", "T") + "Z"
  );

  $("joinedDate").textContent =
    joined.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric"
    });

  document.title =
    `${player.game_name} | Player Dashboard`;
}

$("eye").onclick = () => {
  const password = $("password");

  const visible = password.type === "password";

  password.type = visible ? "text" : "password";

  $("eye").setAttribute(
    "aria-pressed",
    String(visible)
  );

  $("eye").setAttribute(
    "aria-label",
    visible ? "Hide password" : "Show password"
  );
};

$("forgot").onclick = () => {
  $("help").hidden = !$("help").hidden;
};

form.addEventListener("submit", async event => {
  event.preventDefault();

  const submit = $("submit");

  submit.disabled = true;
  submit.textContent = "Signing in...";

  error.textContent = "";

  try {

    const result = await PlayerAuth.login(
      $("username").value.trim(),
      $("password").value,
      $("remember").checked
    );

    if (!result.success || !result.player) {
      throw new Error("Unable to sign in.");
    }

    form.reset();

    showDashboard(result.player);

  } catch (err) {

    error.textContent = err.message;

  } finally {

    submit.disabled = false;

    submit.textContent =
      "SIGN IN TO DASHBOARD \u2192";
  }
});

$("logout").onclick = async () => {

  $("logout").disabled = true;

  try {

    await PlayerAuth.logout();

    form.reset();

    window.location.reload();

  } catch (err) {

    error.textContent = err.message;
    $("logout").disabled = false;
  }
};

async function initialize() {
  try {

    const result = await PlayerAuth.getSession();

    if (result.authenticated && result.player) {
      showDashboard(result.player);
    } else {
      showLogin();
    }

  } catch {

    showLogin();

    error.textContent =
      "Unable to verify session. Check the server.";
  }
}

initialize();
