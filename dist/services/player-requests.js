import { LeaderAuth } from "./leader-auth.js";

export const PlayerRequests = {

  async getAll() {
    return LeaderAuth.request("player-requests");
  },

  async review(requestId, decision, remarks = "") {
    return LeaderAuth.request("player-requests/review", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        requestId,
        decision,
        remarks
      })
    });
  }

};
