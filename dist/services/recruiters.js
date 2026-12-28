export const RecruiterService = {

  async request(path, options = {}) {
    const response = await fetch(
      `/api/admin/recruiters${path}`,
      {
        credentials: "include",
        cache: "no-store",
        ...options
      }
    );

    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.success) {
      throw new Error(
        data?.error || "Unable to process recruiter request."
      );
    }

    return data;
  },

  getAll() {
    return this.request("");
  },

  assign(userId) {
    return this.request("/badge", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userId,
        action: "assign"
      })
    });
  },

  revoke(userId, badgeId) {
    return this.request("/badge", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        userId,
        badgeId,
        action: "revoke"
      })
    });
  }
};
