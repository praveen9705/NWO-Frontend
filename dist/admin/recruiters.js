import { RecruiterService } from "../services/recruiters.js";

const $ = id => document.getElementById(id);

const dashboard = $("dashboard");
const overview = $("overview");

let selectedLeader = null;
let processing = false;
let loadVersion = 0;
let timer = null;

const card = document.createElement("article");

card.innerHTML = `
  <h3>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2L21 6V12Q21 19 12 22Q3 19 3 12V6Z"/>
      <path d="M7 12L11 16L17 9"/>
    </svg>
    Recruiters
    <span class="lr-count" id="rcCount">...</span>
  </h3>
  <button type="button" id="rcOpen">Manage</button>
`;

overview.append(card);

const page = document.createElement("section");

page.id = "recruiterPage";
page.hidden = true;

page.innerHTML = `
  <button type="button" id="rcBack">
    &larr; Dashboard
  </button>

  <div class="lr-heading">
    <h2>RECRUITERS</h2>
    <button type="button" id="rcRefresh">
      Refresh
    </button>
  </div>

  <div id="rcSummary"></div>

  <div id="rcMessage"
       role="status"
       aria-live="polite"></div>

  <div class="lr-grid" id="rcGrid"></div>
`;

dashboard.append(page);

const dialog = document.createElement("dialog");

dialog.id = "rcDialog";
dialog.setAttribute("aria-labelledby", "rcTitle");

dialog.innerHTML = `
  <h3 id="rcTitle"></h3>

  <p id="rcText"></p>

  <p id="rcError" role="alert"></p>

  <div class="lr-actions">
    <button type="button" id="rcCancel">
      Cancel
    </button>

    <button type="button" id="rcConfirm">
      Confirm
    </button>
  </div>
`;

dashboard.append(dialog);

function message(text, error = false) {
  $("rcMessage").textContent = text;

  $("rcMessage").classList.toggle(
    "rc-error",
    error
  );
}

function row(label, value) {
  const element = document.createElement("div");
  element.className = "lr-row";

  const name = document.createElement("span");
  name.textContent = label;

  const detail = document.createElement("strong");
  detail.textContent = String(value);

  element.append(name, detail);

  return element;
}

function openConfirmation(leader) {
  selectedLeader = leader;

  const active = Number(leader.is_recruiter) === 1;

  $("rcTitle").textContent = active
    ? "Remove Recruiter Badge"
    : "Assign Recruiter Badge";

  $("rcText").textContent = active
    ? `Remove recruiter access from ${leader.game_name} (${leader.alliance_name})?`
    : `Grant recruiter access to ${leader.game_name} (${leader.alliance_name})?`;

  $("rcConfirm").textContent = active
    ? "Remove"
    : "Assign";

  $("rcConfirm").className = active
    ? "rc-remove"
    : "rc-assign";

  $("rcError").textContent = "";

  dialog.showModal();
}

function createLeaderCard(leader) {
  const article = document.createElement("article");
  article.className = "lr-card";

  const team = document.createElement("div");
  team.className = "lr-team";

  const logo = document.createElement("img");

  logo.alt = leader.alliance_name;

  logo.onerror = () => {
    logo.onerror = null;
    logo.src = "crest.jpg";
  };

  logo.src = /^alliances\/[\w.-]+$/.test(
    leader.logo_path || ""
  )
    ? "../" + leader.logo_path
    : "crest.jpg";

  const title = document.createElement("h3");
  title.textContent = leader.alliance_name;

  team.append(logo, title);

  const active = Number(leader.is_recruiter) === 1;

  const badge = document.createElement("div");

  badge.className = active
    ? "rc-badge rc-active"
    : "rc-badge";

  badge.textContent = active
    ? "★ RECRUITER"
    : "ALLIANCE LEADER";

  article.append(
    team,
    badge,
    row("Leader", leader.game_name),
    row("Short ID", leader.short_id),
    row("Rank", leader.rank)
  );

  if (active && leader.granted_at) {
    const date = new Date(
      leader.granted_at.replace(" ", "T") + "Z"
    );

    article.append(
      row(
        "Assigned",
        date.toLocaleDateString("en-IN", {
          timeZone: "Asia/Kolkata",
          day: "numeric",
          month: "short",
          year: "numeric"
        })
      )
    );
  }

  const actions = document.createElement("div");
  actions.className = "lr-actions";

  const button = document.createElement("button");
  button.type = "button";

  button.className = active
    ? "rc-remove"
    : "rc-assign";

  button.textContent = active
    ? "Remove Recruiter"
    : "Assign Recruiter";

  button.onclick = () => openConfirmation(leader);

  actions.append(button);
  article.append(actions);

  return article;
}

async function refresh() {
  const version = ++loadVersion;

  try {
    const data = await RecruiterService.getAll();

    if (version !== loadVersion || dashboard.hidden) {
      return;
    }

    $("rcCount").textContent =
      `${data.totalRecruiters} active`;

    if (page.hidden) return;

    $("rcSummary").textContent =
      `${data.totalLeaders} Alliance Leaders · ${data.totalRecruiters} Active Recruiters`;

    const grid = $("rcGrid");
    grid.replaceChildren();

    if (!data.leaders.length) {
      const empty = document.createElement("div");

      empty.className = "rc-empty";
      empty.textContent = "No eligible alliance leaders found.";

      grid.append(empty);
      return;
    }

    for (const leader of data.leaders) {
      grid.append(createLeaderCard(leader));
    }

  } catch (error) {
    if (version !== loadVersion) return;

    $("rcCount").textContent = "Unavailable";

    if (!page.hidden) {
      message(error.message, true);
    }
  }
}

$("rcConfirm").onclick = async () => {
  if (!selectedLeader || processing) return;

  const leader = selectedLeader;
  const active = Number(leader.is_recruiter) === 1;

  processing = true;

  $("rcConfirm").disabled = true;
  $("rcCancel").disabled = true;
  $("rcError").textContent = "";

  try {
    const result = active
      ? await RecruiterService.revoke(
          leader.user_id,
          leader.badge_id
        )
      : await RecruiterService.assign(
          leader.user_id
        );

    dialog.close();

    selectedLeader = null;

    message(result.message);

    await refresh();

  } catch (error) {
    $("rcError").textContent = error.message;
  } finally {
    processing = false;
    $("rcConfirm").disabled = false;
    $("rcCancel").disabled = false;
  }
};

$("rcCancel").onclick = () => {
  selectedLeader = null;
  dialog.close();
};

dialog.addEventListener("cancel", event => {
  if (processing) event.preventDefault();
});

card.onclick = () => {
  overview.hidden = true;
  page.hidden = false;

  document.title = "Recruiters | NWO";

  $("rcGrid").replaceChildren();
  $("rcSummary").textContent = "Loading leaders...";

  message("");

  window.scrollTo(0, 0);

  refresh();
};

$("rcBack").onclick = () => {
  page.hidden = true;
  overview.hidden = false;

  document.title = "Admin Dashboard | NWO";

  window.scrollTo(0, 0);

  $("rcOpen").focus();

  refresh();
};

$("rcRefresh").onclick = () => {
  message("");
  refresh();
};

function monitorDashboard() {
  clearInterval(timer);

  if (dashboard.hidden) {
    loadVersion++;

    page.hidden = true;
    overview.hidden = false;

    $("rcGrid").replaceChildren();
    $("rcCount").textContent = "...";

    if (dialog.open) dialog.close();

    selectedLeader = null;
    return;
  }

  refresh();

  timer = setInterval(() => {
    if (
      !document.hidden &&
      !dialog.open &&
      !processing
    ) {
      refresh();
    }
  }, 30000);
}

new MutationObserver(monitorDashboard)
  .observe(dashboard, {
    attributes: true,
    attributeFilter: ["hidden"]
  });

monitorDashboard();
