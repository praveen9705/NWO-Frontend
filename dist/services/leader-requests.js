const LeaderRequestService = {

  async getRequests() {
    const response = await fetch(
      "/api/admin/leader-requests",
      {
        method: "GET",
        credentials: "include",
        cache: "no-store"
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Unable to load requests"
      );
    }

    return result;
  },

  async review(requestId, decision, remarks = "") {
    const response = await fetch(
      "/api/admin/leader-requests/review",
      {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          requestId,
          decision,
          remarks
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Unable to process request"
      );
    }

    return result;
  }
};
