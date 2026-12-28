const $ = id => document.getElementById(id);

const form = $("registrationForm");
const alliance = $("alliance");
const message = $("message");
const submit = $("submit");
const roles = document.querySelectorAll(".role");

let selectedRole = "player";
let alliances = [];
let submitting = false;
let loaded = false;

function updateAlliances() {
  alliance.replaceChildren();
  $("alliancePreview").hidden = true;

  $("approvalFlow").textContent =
    selectedRole === "leader"
      ? "Registration → Admin approval → Leader account activation"
      : "Registration → Alliance Leader approval → Recruitment approval → Player account activation";

  if (!loaded) {
    alliance.add(new Option("Loading alliances...", ""));
    submit.disabled = true;
    return;
  }

  const available = alliances.filter(item =>
    selectedRole === "leader"
      ? Number(item.has_leader) === 0
      : Number(item.has_leader) === 1
  );

  alliance.add(new Option("Choose your alliance", ""));

  for (const item of available) {
    const option = new Option(
      `${item.name} (${item.member_count}/${item.capacity})`,
      String(item.id)
    );

    alliance.add(option);
  }

  submit.disabled = true;

  if (available.length === 0) {
    message.textContent =
      selectedRole === "leader"
        ? "No alliance leader positions are currently available."
        : "No alliances with an assigned leader are currently available.";
  } else {
    message.textContent = "";
  }
}

async function loadAlliances() {
  loaded = false;
  submit.disabled = true;
  $("retry").hidden = true;
  message.textContent = "";

  updateAlliances();

  try {
    const response = await fetch(
      "/api/registration/alliances",
      { cache: "no-store" }
    );

    if (!response.ok) {
      throw new Error("Unable to retrieve alliances");
    }

    const data = await response.json();

    if (!Array.isArray(data.alliances)) {
      throw new Error("Invalid alliance response");
    }

    alliances = data.alliances;
    loaded = true;
    updateAlliances();

  } catch {
    alliance.replaceChildren(
      new Option("Unable to load alliances", "")
    );

    message.textContent =
      "Unable to connect to the server. Please try again.";

    $("retry").hidden = false;
  }
}

roles.forEach(button => {
  button.addEventListener("click", () => {
    if (submitting) return;

    selectedRole = button.dataset.role;

    roles.forEach(item => {
      const active = item === button;

      item.classList.toggle("active", active);
      item.setAttribute("aria-pressed", String(active));
    });

    updateAlliances();
  });
});

alliance.addEventListener("change", () => {
  const selected = alliances.find(
    item => String(item.id) === alliance.value
  );

  if (!selected) {
    $("alliancePreview").hidden = true;
    submit.disabled = true;
    return;
  }

  $("allianceLogo").src =
    "/" + selected.logo_path.replace(/^\/+/, "");

  $("allianceName").textContent = selected.name;

  $("allianceSlots").textContent =
    `${selected.available_slots} available slots · ${selected.member_count}/${selected.capacity} players`;

  $("alliancePreview").hidden = false;

  message.textContent = "";
  submit.disabled = submitting;
});

$("showPassword").addEventListener("change", event => {
  const type = event.target.checked ? "text" : "password";

  $("password").type = type;
  $("confirmPassword").type = type;
});

$("retry").addEventListener("click", loadAlliances);

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (submitting || !alliance.value) return;

  const payload = {
    gameName: $("gameName").value.trim(),
    shortId: $("shortId").value.trim(),
    username: $("username").value.trim(),
    allianceId: Number(alliance.value),
    registrationType: selectedRole,
    password: $("password").value,
    confirmPassword: $("confirmPassword").value
  };

  if (payload.password !== payload.confirmPassword) {
    message.textContent = "Passwords do not match.";
    return;
  }

  submitting = true;
  submit.disabled = true;
  submit.textContent = "SUBMITTING...";
  message.textContent = "";

  try {
    const response = await fetch("/api/auth/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Registration failed.");
    }

    form.reset();
    form.hidden = true;

    $("success").hidden = false;

    $("successMessage").textContent =
      result.status === "pending_admin"
        ? "Your leader registration is waiting for admin approval."
        : "Your player registration is waiting for alliance leader approval.";

    $("success").scrollIntoView({
      block: "center"
    });

  } catch (error) {
    message.textContent = error.message;
  } finally {
    submitting = false;
    submit.disabled = !alliance.value;
    submit.textContent = "SUBMIT REGISTRATION →";
  }
});

loadAlliances();
