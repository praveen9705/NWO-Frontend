import { openRecruitment } from "./recruitment.js";
import { PlayerRequests } from "../services/player-requests.js";
import { LeaderAuth } from "../services/leader-auth.js";

let leader = null;
let refreshTimer = null;
let currentView = "dashboard";
let generation = 0;

const $ = id => document.getElementById(id);

const icons = {
  requests: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0114 0v3M19 8v8M15 12h8"/>',
  members: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 7 0 0114 0v3M16 3a4 4 0 010 8M22 21v-3a7 7 0 00-4-6"/>',
  flags: '<path d="M5 22V3M5 4Q10 1 15 4T22 4V15Q18 18 13 15T5 15"/>',
  academy: '<path d="M2 8L12 3L22 8L12 13Z M6 11V17Q12 22 18 17V11M22 8V17"/>',
  performance: '<path d="M3 3V21H22M7 16L12 10L16 13L22 5"/>',
  corrections: '<path d="M4 4H20V17H10L4 22ZM12 7V11M12 14V15"/>',
  recruitment: '<path d="M12 2L21 6V12Q21 19 12 22Q3 19 3 12V6ZM7 12L11 16L17 9"/>'
};

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function createButton(text, action, extraClass = "") {
  const button = createElement(
    "button",
    `ld-button ${extraClass}`,
    text
  );

  button.type = "button";
  button.addEventListener("click", action);

  return button;
}

function showMessage(text, isError = false) {
  const message = $("ldMessage");

  if (!message) return;

  message.textContent = text;
  message.className = isError
    ? "ld-message ld-error"
    : "ld-message";
}

function createCard(title, description, icon, label, action) {
  const card = createElement("article", "ld-card");

  const heading = createElement("div", "ld-title");

  heading.innerHTML = `
    <svg class="ld-icon"
         viewBox="0 0 24 24"
         aria-hidden="true">
      ${icons[icon]}
    </svg>
  `;

  heading.append(createElement("span", "", title));

  const details = createElement(
    "div",
    "ld-description",
    description
  );

  const actions = createElement("div", "ld-actions");

  const button = createButton(
    label,
    action || (() => {})
  );

  if (!action) {
    button.disabled = true;
    button.title = "This feature is under development";
    button.setAttribute(
      "aria-label",
      label + " - Coming soon"
    );
  }

  actions.append(button);
  card.append(heading, details, actions);

  return { card, details };
}

function createLayout() {
  document.body.classList.add("leader-mode");

  $("leaderDashboard")?.remove();

  const root = createElement("div");
  root.id = "leaderDashboard";

  root.innerHTML = `
    <header class="ld-header">
      <div class="ld-identity">
        <img class="ld-logo" id="ldLogo" alt="">
        <div>
          <div class="ld-name" id="ldLeader"></div>
          <div class="ld-caption" id="ldRole"></div>
        </div>
      </div>

      <button class="ld-button" id="ldLogout">
        Sign Out
      </button>
    </header>

    <div class="ld-content">
      <div id="ldNavigation"></div>
      <div id="ldHeading"></div>
      <div id="ldMessage" class="ld-message"
           role="status" aria-live="polite"></div>
      <div id="ldGrid" class="ld-grid"></div>
    </div>

    <dialog class="ld-dialog" id="reviewDialog"
            aria-labelledby="reviewTitle">
      <div class="ld-title" id="reviewTitle"></div>
      <div class="ld-description" id="reviewText"></div>

      <form id="reviewForm">
        <label id="remarksLabel" for="reviewRemarks">
          Rejection reason
        </label>

        <textarea id="reviewRemarks"
          maxlength="1000"
          placeholder="Enter rejection reason"></textarea>

        <div id="reviewError" class="ld-message ld-error"
             role="alert"></div>

        <div class="ld-actions">
          <button class="ld-button ld-back"
                  type="button" id="cancelReview">
            Cancel
          </button>

          <button class="ld-button"
                  type="submit" id="confirmReview">
            Confirm
          </button>
        </div>
      </form>
    </dialog>
  `;

  document.body.append(root);

  const logo = $("ldLogo");

  logo.onerror = () => {
    logo.onerror = null;
    logo.src = "../admin/crest.jpg";
  };

  const logoPath = leader.logo_path || "";

  logo.src = /^alliances\/[\w.-]+$/.test(logoPath)
    ? "../" + logoPath
    : "../admin/crest.jpg";

  $("ldLeader").textContent = leader.game_name;

  $("ldRole").textContent =
    `${leader.rank} · Alliance Leader` +
    (Number(leader.is_recruiter) === 1
      ? " · Recruiter"
      : "");

  $("ldLogout").onclick = async () => {
    const button = $("ldLogout");
    button.disabled = true;

    try {
      await LeaderAuth.logout();
      clearInterval(refreshTimer);
      window.location.reload();
    } catch {
      showMessage("Unable to sign out. Please retry.", true);
      button.disabled = false;
    }
  };
}

async function updatePendingCount() {
  const count = $("pendingCount");

  if (!count) return;

  try {
    const data = await PlayerRequests.getAll();

    count.textContent =
      `${data.pendingCount} pending registration requests`;
  } catch {
    count.textContent = "Unable to load pending requests.";
  }
}

function showDashboard() {
  currentView = "dashboard";
  generation++;

  clearInterval(refreshTimer);

  $("ldNavigation").replaceChildren();
  $("ldGrid").replaceChildren();

  showMessage("");

  const heading = createElement(
    "div",
    "ld-heading",
    leader.alliance_name
  );

  const subtitle = createElement(
    "div",
    "ld-subtitle",
    `${leader.member_count}/${leader.capacity} Players`
  );

  $("ldHeading").replaceChildren(heading, subtitle);

  const rosterCard = createCard(
    "Characters", "Edit character details and photos", "members", "Manage",
    () => location.assign("../characters/?scope=leader")
  );
  $("ldGrid").append(rosterCard.card);

  const requests = createCard(
    "Player Requests",
    "Loading requests...",
    "requests",
    "Review",
    showPlayerRequests
  );

  requests.details.id = "pendingCount";

  $("ldGrid").append(requests.card);

  const cards = [
    [
      "Alliance Members",
      `${leader.member_count}/${leader.capacity} Players`,
      "members",
      "Manage"
    ],
    [
      "Flag Donations",
      "Daily entries and weekly tracking",
      "flags",
      "Update"
    ],
    [
      "Academy Donations",
      "Weekly and two-month tracking",
      "academy",
      "Update"
    ],
    [
      "Player Performance",
      "Last three months of performance",
      "performance",
      "View History"
    ],
    [
      "Correction Requests",
      "Review player-reported entry errors",
      "corrections",
      "Review"
    ]
  ];

  if (Number(leader.is_recruiter) === 1) {
    cards.push([
      "Recruitment",
      "Final registration approvals",

      "recruitment",
      "Open",
      () => {
        if (Number(leader.is_recruiter) !== 1) return;

        currentView = "recruitment";

        const viewGeneration = ++generation;

        clearInterval(refreshTimer);

        $("ldGrid").classList.remove("ld-overview");

        openRecruitment({
          leader,
          showDashboard,
          isCurrent: () =>
            generation === viewGeneration &&
            currentView === "recruitment"
        });
      }
    ]);
  }

  for (const card of cards) {
    $("ldGrid").append(createCard(...card).card);
  }

  updatePendingCount();

  refreshTimer = setInterval(() => {
    if (
      currentView === "dashboard" &&
      !document.hidden
    ) {
      updatePendingCount();
    }
  }, 30000);

  window.scrollTo(0, 0);
}

async function showPlayerRequests(successMessage = "") {
  currentView = "requests";

  const viewGeneration = ++generation;

  clearInterval(refreshTimer);

  const navigation = createElement("div", "ld-toolbar");

  navigation.append(
    createButton("← Dashboard", showDashboard, "ld-back"),
    createButton("Refresh", () => showPlayerRequests())
  );

  $("ldNavigation").replaceChildren(navigation);

  $("ldHeading").replaceChildren(
    createElement("div", "ld-heading", "Player Requests"),
    createElement("div", "ld-subtitle", leader.alliance_name)
  );

  const grid = $("ldGrid");

  grid.replaceChildren(
    createElement("div", "ld-empty", "Loading requests...")
  );

  showMessage(successMessage);

  window.scrollTo(0, 0);

  try {
    const data = await PlayerRequests.getAll();

    if (generation !== viewGeneration) return;

    grid.replaceChildren();

    if (!data.requests.length) {
      grid.append(
        createElement(
          "div",
          "ld-empty",
          "No pending player registration requests."
        )
      );

      return;
    }

    for (const player of data.requests) {
      const card = createElement("article", "ld-card");

      const title = createElement(
        "div",
        "ld-title",
        player.game_name
      );

      const details = createElement(
        "div",
        "ld-description"
      );

      const shortId = createElement(
        "div",
        "",
        `Short ID: ${player.short_id}`
      );

      const alliance = createElement(
        "div",
        "",
        `Alliance: ${player.alliance_name}`
      );

      const date = new Date(
        player.created_at.replace(" ", "T") + "Z"
      );

      const registered = createElement(
        "div",
        "",
        `Registered: ${date.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata"
        })} IST`
      );

      details.append(shortId, alliance, registered);

      const actions = createElement("div", "ld-actions");

      actions.append(
        createButton(
          "Reject",
          () => openReview(player, "rejected"),
          "ld-reject"
        ),
        createButton(
          "Approve",
          () => openReview(player, "approved"),
          "ld-approve"
        )
      );

      card.append(title, details, actions);
      grid.append(card);
    }

  } catch (error) {
    if (generation !== viewGeneration) return;

    grid.replaceChildren(
      createElement(
        "div",
        "ld-empty",
        "Unable to load player requests."
      )
    );

    showMessage(error.message, true);
  }
}

function openReview(player, decision) {
  const approved = decision === "approved";
  const dialog = $("reviewDialog");
  const remarks = $("reviewRemarks");
  const confirm = $("confirmReview");
  const cancel = $("cancelReview");

  $("reviewTitle").textContent = approved
    ? "Approve Registration"
    : "Reject Registration";

  $("reviewText").textContent = approved
    ? `Forward ${player.game_name} to the recruitment team for final approval?`
    : `Reject the registration request from ${player.game_name}?`;

  remarks.value = "";
  remarks.hidden = approved;
  remarks.required = !approved;

  $("remarksLabel").hidden = approved;
  $("reviewError").textContent = "";

  confirm.textContent = approved ? "Approve" : "Reject";

  confirm.className = approved
    ? "ld-button ld-approve"
    : "ld-button ld-reject";

  confirm.disabled = false;
  cancel.disabled = false;

  cancel.onclick = () => dialog.close();

  dialog.oncancel = event => {
    if (confirm.disabled) event.preventDefault();
  };

  $("reviewForm").onsubmit = async event => {
    event.preventDefault();

    if (confirm.disabled) return;

    if (!approved && !remarks.value.trim()) {
      $("reviewError").textContent =
        "Please enter a rejection reason.";
      return;
    }

    confirm.disabled = true;
    cancel.disabled = true;
    confirm.textContent = "Processing...";

    try {
      const result = await PlayerRequests.review(
        player.request_id,
        decision,
        remarks.value.trim()
      );

      dialog.close();

      await showPlayerRequests(result.message);

    } catch (error) {
      $("reviewError").textContent = error.message;
    } finally {
      confirm.disabled = false;
      cancel.disabled = false;
      confirm.textContent = approved ? "Approve" : "Reject";
    }
  };

  dialog.showModal();
}

export function initializeDashboard(profile) {
  leader = profile;
  createLayout();
  showDashboard();
}
