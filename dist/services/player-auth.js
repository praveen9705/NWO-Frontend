export const PlayerAuth = {

  async request(endpoint, options = {}) {
    const response = await fetch(`/api/player/${endpoint}`, {
      credentials: "include",
      cache: "no-store",
      ...options
    });

    const data = await response.json().catch(() => null);

    if (response.status === 401 && endpoint === "me") {
      return { authenticated: false };
    }

    if (!response.ok || !data) {
      throw new Error(
        data?.error || "Unable to connect to the server."
      );
    }

    return data;
  },

  login(username, password, rememberMe) {
    return this.request("login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username,
        password,
        rememberMe
      })
    });
  },

  getSession() {
    return this.request("me");
  },

  logout() {
    return this.request("logout", {
      method: "POST"
    });
  }
};
