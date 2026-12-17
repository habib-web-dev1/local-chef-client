import axios from "axios";
import auth from "../Firebase/firebase.config";

export const api = axios.create({ baseURL: import.meta.env.VITE_SERVER_URL });

api.interceptors.request.use(async config => {
  const current = auth.currentUser;
  if (current) {
    // Firebase refreshes expiring ID tokens before returning them.
    const token = await current.getIdToken();
    if (auth.currentUser !== current) throw new axios.CanceledError("Account changed");
    config.headers.Authorization = "Bearer " + token;
  }
  return config;
});

export default function useAxiosSecure() {
  return api;
}
