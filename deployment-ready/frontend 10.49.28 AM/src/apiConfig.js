import axios from "axios";

export const API_BASE_URL = import.meta.env.VITE_API_URL || "";

axios.defaults.baseURL = API_BASE_URL;
axios.defaults.headers.common["Content-Type"] = "application/json";
