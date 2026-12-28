(() => {
  const dashboard = document.getElementById("dashboard");
  const overview = document.getElementById("overview");

  const card = document.createElement("article");

  card.innerHTML = `
    <h3>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 5l5 5 5-7 5 7 5-5-3 13H5Z"/>
        <path d="M6 21h12"/>
      </svg>
      Leader Requests
      <span class="lr-count" id="lrCount">...</span>
    </h3>
    <button type="button" id="lrOpen">Review</button>
  `;

  overview.append(card);

  const page = document.createElement("section");

  page.id = "leaderRequestPage";
  page.hidden = true;

  page.innerHTML = `
    <button type="button" id="lrBack">
      ← Dashboard
    </button>

    <div class="lr-heading">
      <h2>LEADER REQUESTS</h2>
      <button type="button" id="lrRefresh">
        Refresh
      </button>
    </div>

    <p id="lrMessage" role="status"></p>

    <div class="lr-grid" id="lrGrid"></div>
  `;

  dashboard.append(page);

  const dialog = document.createElement("dialog");

  dialog.id = "lrDialog";

  dialog.innerHTML = `
    <h3 id="lrDialogTitle"></h3>

    <p id="lrDialogText"></p>

    <textarea
      id="lrRemarks"
      maxlength="500"
      placeholder="Enter rejection reason"
      aria-label="Rejection reason"
    ></textarea>

    <p id="lrError" role="alert"></p>

    <div class="lr-actions">
      <button type="button" id="lrCancel">
        Cancel
      </button>

      <button type="button" id="lrConfirm">
        Confirm
      </button>
    </div>
  `;

  dashboard.append(dialog);

  const $ = id => document.getElementById(id);

  let selected = null;
  let decision = "";
  let processing = false;
  let timer = null;
  let loadVersion = 0;

  function row(label, value) {
    const item = document.createElement("div");

    item.className = "lr-row";

    const name = document.createElement("span");
    const detail = document.createElement("strong");

    name.textContent = label;
    detail.textContent = String(value);

    item.append(name, detail);

    return item;
  }

  function openReview(request, action) {
    selected = request;
    decision = action;

    const approve = action === "approved";

    $("lrDialogTitle").textContent =
      approve ? "APPROVE LEADER" : "REJECT REQUEST";

    $("lrDialogText").textContent = approve
      ? `Assign ${request.game_name} as R5 leader of ${request.alliance_name}?`
      : `Reject the application from ${request.game_name} for ${request.alliance_name}?`;

    $("lrRemarks").hidden = approve;
    $("lrRemarks").value = "";
    $("lrError").textContent = "";

    $("lrConfirm").className =
      approve ? "lr-approve" : "lr-reject";

    $("lrConfirm").textContent =
      approve ? "Approve" : "Reject";

    dialog.showModal();

    if (!approve) $("lrRemarks").focus();
  }

  function renderRequest(request) {
    const item = document.createElement("article");

    item.className = "lr-card";

    const team = document.createElement("div");
    team.className = "lr-team";

    const logo = document.createElement("img");

    logo.src = "/" + request.logo_path.replace(/^\/+/, "");
    logo.alt = request.alliance_name;

    const title = document.createElement("h3");
    title.textContent = request.alliance_name;

    team.append(logo, title);

    const status = document.createElement("div");
    status.className = "lr-status";
    status.textContent = "PENDING APPROVAL";

    const date = new Date(
      request.created_at.replace(" ", "T") + "Z"
    );

    item.append(
      team,
      status,
      row("In-game Name", request.game_name),
      row("Short ID", request.short_id),
      row("Username", request.username),
      row("Requested Rank", "R5 · Leader"),
      row(
        "Alliance Members",
        `${request.member_count}/${request.capacity}`
      ),
      row(
        "Registered",
        date.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short"
        }) + " IST"
      )
    );

    const actions = document.createElement("div");
    actions.className = "lr-actions";

    const approve = document.createElement("button");
    approve.type = "button";
    approve.className = "lr-approve";
    approve.textContent = "✓ Approve";

    approve.disabled =
      Number(request.has_leader) === 1 ||
      request.member_count >= request.capacity;

    if (approve.disabled) {
      status.textContent = "R5 ASSIGNED OR ALLIANCE FULL";
    }

    approve.onclick = () =>
      openReview(request, "approved");

    const reject = document.createElement("button");
    reject.type = "button";
    reject.className = "lr-reject";
    reject.textContent = "✕ Reject";

    reject.onclick = () =>
      openReview(request, "rejected");

    actions.append(approve, reject);
    item.append(actions);

    return item;
  }

  async function refresh(successMessage = "") {
    if (dashboard.hidden) return;

    const current = ++loadVersion;

    try {
      const result =
        await LeaderRequestService.getRequests();

      if (
        current !== loadVersion ||
        dashboard.hidden
      ) return;

      $("lrCount").textContent =
        `${result.pendingCount} pending`;

      if (page.hidden) return;

      $("lrMessage").className = "";
      $("lrMessage").textContent = successMessage;

      $("lrGrid").replaceChildren();

      if (!result.requests.length) {
        const empty = document.createElement("div");

        empty.className = "lr-empty";
        empty.textContent =
          "No pending leader registration requests.";

        $("lrGrid").append(empty);
        return;
      }

      result.requests.forEach(request => {
        $("lrGrid").append(renderRequest(request));
      });

    } catch (error) {
      if (current !== loadVersion) return;

      $("lrCount").textContent = "Unavailable";
      $("lrMessage").className = "error";
      $("lrMessage").textContent = error.message;
      $("lrGrid").replaceChildren();
    }
  }

  $("lrConfirm").onclick = async () => {
    if (!selected || processing) return;

    const remarks = $("lrRemarks").value.trim();

    if (decision === "rejected" && !remarks) {
      $("lrError").textContent =
        "Please enter a rejection reason.";
      return;
    }

    processing = true;
    $("lrConfirm").disabled = true;
    $("lrCancel").disabled = true;

    try {
      const result = await LeaderRequestService.review(
        selected.request_id,
        decision,
        remarks
      );

      dialog.close();
      selected = null;

      await refresh(result.message);

    } catch (error) {
      $("lrError").textContent = error.message;

    } finally {
      processing = false;
      $("lrConfirm").disabled = false;
      $("lrCancel").disabled = false;
    }
  };

  dialog.addEventListener("cancel", event => {
    if (processing) event.preventDefault();
  });

  $("lrCancel").onclick = () => dialog.close();

  card.onclick = () => {
    overview.hidden = true;
    page.hidden = false;

    document.title = "Leader Requests | NWO";

    $("lrMessage").textContent = "Loading requests...";
    $("lrGrid").replaceChildren();

    window.scrollTo(0, 0);

    refresh();
  };

  $("lrBack").onclick = () => {
    page.hidden = true;
    overview.hidden = false;

    document.title = "Admin Dashboard | NWO";

    window.scrollTo(0, 0);
    $("lrOpen").focus();
  };

  $("lrRefresh").onclick = () => refresh();

  function monitorDashboard() {
    clearInterval(timer);

    if (dashboard.hidden) {
      loadVersion++;
      page.hidden = true;
      $("lrGrid").replaceChildren();
      $("lrCount").textContent = "...";

      if (dialog.open) dialog.close();

      selected = null;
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
})();
