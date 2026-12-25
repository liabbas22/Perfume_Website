import { storeRequest } from "./storeApi";
export const login = (body) =>
  storeRequest("/auth/login", { method: "POST", body });
export const register = (body) =>
  storeRequest("/auth/register", { method: "POST", body });
