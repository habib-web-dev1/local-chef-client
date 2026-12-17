import { useState } from "react";

export default function useEmail() {
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");

  async function send(action, body) {
    if (status === "sending") return;
    setStatus("sending");
    setError("");
    try {
      const base = import.meta.env.VITE_EMAIL_URL || import.meta.env.VITE_SERVER_URL;
      const response = await fetch(base + "/email/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === (action === "confirm" ? 200 : 202) &&
          await response.text() === (action === "confirm" ? "OK" : "Accepted")) {
        setStatus("sent");
        return true;
      }
      const errors = {
        400: "Please check the details and try again.",
        410: "This link has expired or was already used. Request another from the home page.",
        429: "Too many attempts. Please try again in an hour.",
        503: "Email service is currently unavailable. Please try again later.",
      };
      setError(errors[response.status] || "We couldn't complete your request. Please try again later.");
    } catch {
      setError("Could not confirm your request. Check your connection and try again.");
    }
    setStatus("error");
    return false;
  }

  return { send, error, busy: status === "sending", sent: status === "sent" };
}
