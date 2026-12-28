import { LeaderAuth } from "./leader-auth.js";

export const RecruitmentService = {

  async getRequests() {
    return LeaderAuth.request("recruitment");
  },

  async approve(requestId) {
    return LeaderAuth.request("recruitment/review", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        requestId,
        decision: "approved"
      })
    });
  },

  async reject(requestId, remarks) {
    return LeaderAuth.request("recruitment/review", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        requestId,
        decision: "rejected",
        remarks
      })
    });
  }
};
