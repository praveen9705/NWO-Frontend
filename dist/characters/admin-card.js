const card = document.createElement("article");
card.innerHTML = `<h3><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="2" width="18" height="20" rx="3"/><circle cx="12" cy="9" r="3"/><path d="M6 19a6 6 0 0 1 12 0"/></svg>Characters</h3><button type="button">Manage</button>`;
card.onclick = () => location.assign("../characters/?scope=admin");
document.getElementById("overview").append(card);
