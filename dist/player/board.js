import {mountAbr} from "./abr.js";
import {mountPvp} from "./pvp.js";
import { PlayerAuth } from "../services/player-auth.js";

export async function showBoard(player) {
  const root = document.createElement("div");
  root.id = "playerBoard";
  root.innerHTML = `
    <header>
      <div class="club"><img alt=""><strong></strong></div>
      <nav aria-label="Player actions">

        <button class="messages"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3H21V17H9L3 21Z M7 8H17 M7 12H14"/></svg>Messages</button>
      </nav>
    </header>
    <nav class="tabs" aria-label="Dashboard">
      <button data-page="alliance" aria-pressed="true">Alliance</button>
      <button data-page="event" hidden>Alliance Event</button>
      <button data-page="pvp">Line Ups</button>
      <button data-page="player">Player Info</button>
    </nav>
    <div class="stage">
      <section class="sheet" data-view="event" hidden><h1>Alliance Event</h1><div class="events"></div></section>
      <section class="sheet pvp" data-view="pvp" hidden></section>
      <section class="sheet pvp abrLineup" data-view="pvp" hidden></section>
      <section class="sheet" data-view="player" hidden><h1>Player Info</h1><div class="profile"></div>
        <h2>My Lineup</h2><a class="signout" style="padding:14px;text-align:center" href="../characters/?scope=player">Choose characters &amp; edit lineup</a>
      </section>
      <section class="sheet" data-view="alliance" aria-labelledby="boardTitle">
        <h1 id="boardTitle">Alliance Leaderboard</h1>
        <div class="scroll" role="region" aria-label="Alliance standings" tabindex="0">
          <table aria-labelledby="boardTitle" aria-describedby="boardNote">
            <thead><tr><th scope="col">#</th><th scope="col">Game Name</th><th scope="col">SR Flags</th><th scope="col">Donations</th><th scope="col">TARGET</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
        <div id="boardNote" role="status">Loading alliance members…</div>
        <button hidden class="retry">Retry</button>
      </section>
    </div>
    <dialog aria-labelledby="popupTitle">
      <button class="close" aria-label="Close">×</button>
      <h2 id="popupTitle"></h2>
      <p class="inbox">Messages are not available yet.</p>
    </dialog>`;
  const find = s => root.querySelector(s);
  const profile = document.getElementById("dashboard");
  const logout = document.getElementById("logout");
  const dialog = find("dialog");
  profile.querySelector("h2").hidden = true;
  find(".profile").append(profile);
  logout.className = "signout";
  find("nav").append(logout);
  find("header").after(document.getElementById("err"));
  find(".club strong").textContent = player.alliance_name;
  const logo = find("img");
  logo.onerror = () => { logo.onerror = null; logo.src = "../admin/crest.jpg"; };
  logo.src = /^alliances\/[\w.-]+$/.test(player.logo_path) ? "../" + player.logo_path : "../admin/crest.jpg";
  document.body.append(root);
  document.body.classList.add("board-open");
  document.title = player.alliance_name + " | Player Dashboard";

  const playerPanel = find('[data-view="player"]');
  const detailsCard = document.createElement("section");
  detailsCard.className = "sheet myDetails";

  const editLink = playerPanel.querySelector('a[href*="scope=player"]');

  playerPanel.querySelector("h2")?.remove();
  detailsCard.append(...playerPanel.childNodes);

  playerPanel.className = "myPair";

  const rosterCard = document.createElement("section");
  rosterCard.className = "sheet myRoster";

  rosterCard.innerHTML =
    '<h2>My Player List</h2>' +
    '<div class="rosterCount"></div>' +
    '<div class="rosterItems"></div>';

  const count = rosterCard.querySelector(".rosterCount");
  const items = rosterCard.querySelector(".rosterItems");

  const lineupLink = editLink || document.createElement("a");
  lineupLink.href = "../characters/?scope=player";
  lineupLink.className = "signout";
  lineupLink.textContent = "Edit Player List";

  rosterCard.append(lineupLink);
  playerPanel.append(detailsCard, rosterCard);

  let rosterVersion = 0;

  async function loadMyRoster() {
    const version = ++rosterVersion;
    count.textContent = "Loading players...";
    items.replaceChildren();

    try {
      const response = await fetch("/api/player/characters", {
        credentials: "same-origin",
        cache: "no-store"
      });

      if (!response.ok) throw new Error();

      const data = await response.json();

      if (version !== rosterVersion) return;

      const characters = new Map(
        data.characters.map(c => [c.id, c])
      );

      const lineup = data.lineup;

      count.textContent = lineup.length + " Players";

      if (!lineup.length) {
        items.textContent = "No players selected yet.";
      }

      lineup.forEach((id, index) => {
        const c = characters.get(id);
        if (!c) return;

        const row = document.createElement("div");
        row.className = "rosterRow";
        row.dataset.tier = data.grades?.[index] || "";

        const number = document.createElement("span");
        number.className = "rosterNumber";
        number.textContent = index + 1;

        const avatar = document.createElement("div");
        avatar.className = "rosterAvatar";

        avatar.textContent = c.name.trim()
          .split(/\s+/)
          .slice(0, 2)
          .map(word => word[0])
          .join("")
          .toUpperCase();

        if (c.has_photo) {
          const img = document.createElement("img");
          img.alt = c.name;
          img.loading = "lazy";
          img.onerror = () => img.remove();
          img.src = "/api/player/characters/" + c.id + "/photo";
          avatar.append(img);
        }

        const info = document.createElement("div");
        info.className = "rosterInfo";

        const name = document.createElement("b");
        name.textContent = c.name;

        const role = document.createElement("small");
        role.textContent = c.role + " · " + (data.grades[index] || "Choose tier");

        info.append(name, role);
        row.append(number, avatar, info);
        items.append(row);
      });

    } catch {
      if (version !== rosterVersion) return;
      count.textContent = "Unable to load player list.";
      const retryButton = document.createElement("button");
      retryButton.textContent = "Retry";
      retryButton.className = "retry";
      retryButton.onclick = loadMyRoster;
      items.replaceChildren(retryButton);
    }
  }

  window.addEventListener("pageshow", event => {
    if (event.persisted && root.isConnected && !playerPanel.hidden) {
      loadMyRoster();
    }
  });

  const loadAbr=mountAbr(find(".abrLineup"));
  const loadPvp=mountPvp(find('.pvp[data-view="pvp"]'));
  const profileCard=find(".myDetails");
  let profileHeading=[...profileCard.querySelectorAll("h2")].find(h=>h.textContent.trim().toLowerCase()==="my lineup");
  if(!profileHeading){
    profileHeading=document.createElement("h2");
    profileHeading.textContent="My Lineup";
    profileCard.append(profileHeading);
  }
  profileHeading.hidden=false;
  profileHeading.classList.add("profileTeamTitle");
  const profileTeam=document.createElement("section");
  profileTeam.className="pvp profileTeam";
  profileTeam.setAttribute("aria-label","Saved PVP lineup");
  profileHeading.after(profileTeam);
  const loadProfilePvp=mountPvp(profileTeam,true);
  function select(key) {
    if(key==="player")loadProfilePvp();
    if(key==="pvp"){loadPvp();loadAbr()}
    if (key === "player") loadMyRoster();

    root.querySelectorAll("[data-page]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.page === key)));
    root.querySelectorAll("[data-view]").forEach(panel => panel.hidden = panel.dataset.view !== key);
  }
  root.querySelectorAll("[data-page]").forEach(b => b.onclick = () => select(b.dataset.page));
  find("#popupTitle").textContent = "Messages";
  find(".messages").onclick = () => dialog.showModal();
  function showUpdates(items) {
    const now = Date.now()/1000;
    for (const key of ["event"]) {
      const list = find(".events");
      list.replaceChildren();
      for (const entry of items.filter(x => x.kind === key && (x.ends_at == null || x.ends_at > now))) {
        const title = document.createElement("h3");
        title.textContent = entry.title;
        const body = document.createElement("p");
        body.textContent = entry.body;
        list.append(title,body);
      }
      if (key === "event") {
        const tab = find('[data-page="event"]');
        tab.hidden = !list.childElementCount;
        if (tab.hidden && tab.getAttribute("aria-pressed") === "true") select("alliance");
      }
    }
  }
  find(".close").onclick = () => dialog.close();
  const note = find("#boardNote");
  const retry = find(".retry");
  async function load() {
    retry.hidden = true;
    note.textContent = "Loading alliance members…";
    try {
      const data = await PlayerAuth.request("leaderboard");
      showUpdates(data.updates ?? []);
      const rows = document.createDocumentFragment();
      data.members.forEach((member, index) => {
        const tr = document.createElement("tr");
        if (member.is_self) {
          tr.className = "self";
          tr.setAttribute("aria-current", "true");
        }
        tr.insertCell().textContent = index + 1;
        const name = document.createElement("th");
        name.scope = "row";
        name.textContent = member.game_name;
        tr.append(name);
        {
          const badge = document.createElement("span");
          badge.className = member.rank;
          badge.textContent = member.rank === "R5" ? "Leader" : member.rank === "R4" ? "Co-Leader" : member.rank;
          name.append(" ", badge);
        }
        tr.insertCell().textContent = member.flags ?? "—";
        tr.insertCell().textContent = member.donations ?? "—";
        const delta = member.target_delta;
        const cell = tr.insertCell();
        cell.textContent = delta > 0 ? "+" + delta : delta ?? "—";
        cell.className = delta > 0 ? "ahead" : delta < 0 ? "behind" : "";
        rows.append(tr);
      });
      find("tbody").replaceChildren(rows);
      note.textContent = "Your row first, then R5 to R1 · — means tracking data is unavailable.";
    } catch (error) {
      find('[data-page="event"]').hidden = true;
      if (!find('[data-view="event"]').hidden) select("alliance");

      find("tbody").replaceChildren();
      note.textContent = error.message;
      retry.hidden = false;
    }
  }
  retry.onclick = load;
  await load();
  const timer = setInterval(async () => {
    if (!root.isConnected) return clearInterval(timer);
    if (!document.hidden) await load();
  }, 60000);
}
