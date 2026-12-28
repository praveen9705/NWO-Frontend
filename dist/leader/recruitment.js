import { RecruitmentService } from "../services/recruitment.js";

export function openRecruitment({
  leader,
  showDashboard,
  isCurrent
}) {

  const $ = id => document.getElementById(id);

  if (Number(leader.is_recruiter) !== 1) return;

  let loadingVersion = 0;
  let processing = false;

  function element(tag, className, text) {
    const item = document.createElement(tag);

    if (className) item.className = className;
    if (text !== undefined) item.textContent = text;

    return item;
  }

  function button(text, action, style = "") {
    const item = element(
      "button",
      `ld-button ${style}`,
      text
    );

    item.type = "button";
    item.onclick = action;

    return item;
  }

  function row(label, value) {
    const item = element("div", "recruitment-row");

    item.append(
      element("span", "", label),
      element("strong", "", value)
    );

    return item;
  }

  function message(text, error = false) {
    $("ldMessage").textContent = text;

    $("ldMessage").className = error
      ? "ld-message ld-error"
      : "ld-message";
  }

  function formatDate(value) {
    if (!value) return "Unavailable";

    const date = new Date(
      value.replace(" ", "T") + "Z"
    );

    return date.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }) + " IST";
  }

  function review(player, approved) {

    const dialog = $("reviewDialog");
    const remarks = $("reviewRemarks");
    const confirm = $("confirmReview");
    const cancel = $("cancelReview");

    $("reviewTitle").textContent = approved
      ? "Final Approval"
      : "Reject Registration";

    $("reviewText").textContent = approved
      ? `Approve ${player.game_name} for ${player.alliance_name}? This will activate the player account and assign R1 rank.`
      : `Reject ${player.game_name} from ${player.alliance_name}?`;

    remarks.value = "";
    remarks.hidden = approved;
    remarks.required = !approved;

    $("remarksLabel").hidden = approved;
    $("reviewError").textContent = "";

    confirm.textContent = approved
      ? "Approve & Activate"
      : "Reject";

    confirm.className = approved
      ? "ld-button ld-approve"
      : "ld-button ld-reject";

    confirm.disabled = false;
    cancel.disabled = false;

    cancel.onclick = () => dialog.close();

    dialog.oncancel = event => {
      if (processing) event.preventDefault();
    };

    $("reviewForm").onsubmit = async event => {
      event.preventDefault();

      if (processing || !isCurrent()) return;

      if (!approved && !remarks.value.trim()) {
        $("reviewError").textContent =
          "Please enter a rejection reason.";
        return;
      }

      processing = true;
      confirm.disabled = true;
      cancel.disabled = true;

      confirm.textContent = "Processing...";

      try {
        const result = approved
          ? await RecruitmentService.approve(
              player.request_id
            )
          : await RecruitmentService.reject(
              player.request_id,
              remarks.value.trim()
            );

        dialog.close();

        if (isCurrent()) {
          await loadRequests(result.message);
        }

      } catch (error) {
        $("reviewError").textContent = error.message;
      } finally {
        processing = false;
        confirm.disabled = false;
        cancel.disabled = false;

        confirm.textContent = approved
          ? "Approve & Activate"
          : "Reject";
      }
    };

    dialog.showModal();
  }

  function createCard(player) {

    const card = element(
      "article",
      "ld-card recruitment-card"
    );

    const team = element("div", "recruitment-team");

    const logo = document.createElement("img");

    logo.alt = player.alliance_name;

    logo.onerror = () => {
      logo.onerror = null;
      logo.src = "../admin/crest.jpg";
    };

    logo.src = /^alliances\/[\w.-]+$/.test(
      player.logo_path || ""
    )
      ? "../" + player.logo_path
      : "../admin/crest.jpg";

    team.append(
      logo,
      element("h3", "", player.alliance_name)
    );

    const status = element(
      "div",
      "recruitment-status",
      "LEADER APPROVED"
    );

    card.append(
      team,
      status,
      row("Player", player.game_name),
      row("Short ID", player.short_id),
      row(
        "Members",
        `${player.member_count}/${player.capacity}`
      ),
      row("Approved by", player.approved_by),
      row(
        "Approved on",
        formatDate(player.leader_approved_at)
      )
    );

    const actions = element("div", "ld-actions");

    const reject = button(
      "Reject",
      () => review(player, false),
      "ld-reject"
    );

    const approve = button(
      "Approve",
      () => review(player, true),
      "ld-approve"
    );

    if (player.member_count >= player.capacity) {
      approve.disabled = true;
      approve.textContent = "Alliance Full";
    }

    actions.append(reject, approve);
    card.append(actions);

    return card;
  }

  async function loadRequests(successMessage = "") {

    const version = ++loadingVersion;
    const grid = $("ldGrid");

    grid.replaceChildren(
      element("div", "ld-empty", "Loading registrations...")
    );

    message(successMessage);

    try {
      const data = await RecruitmentService.getRequests();

      if (!isCurrent() || version !== loadingVersion) {
        return;
      }

      grid.replaceChildren();

      $("recruitmentSummary").textContent =
        `${data.pendingCount} pending registrations`;

      if (!data.requests.length) {
        grid.append(
          element(
            "div",
            "ld-empty",
            "No pending registrations from other alliances."
          )
        );

        return;
      }

      for (const player of data.requests) {
        grid.append(createCard(player));
      }

    } catch (error) {

      if (!isCurrent() || version !== loadingVersion) {
        return;
      }

      grid.replaceChildren();

      $("recruitmentSummary").textContent = "";

      message(error.message, true);
    }
  }

  const navigation = element("div", "ld-toolbar");

  navigation.append(
    button("← Dashboard", showDashboard, "ld-back"),
    button("Refresh", () => loadRequests())
  );

  $("ldNavigation").replaceChildren(navigation);

  const heading = element(
    "div",
    "ld-heading",
    "Recruitment"
  );

  const summary = element(
    "div",
    "ld-subtitle",
    "Loading registrations..."
  );

  summary.id = "recruitmentSummary";

  $("ldHeading").replaceChildren(heading, summary);

  window.scrollTo(0, 0);

  loadRequests();
}
