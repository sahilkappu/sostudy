import axios from "axios";
import { AI_API_KEY, AI_BASE_URL } from "../constants/environment.js";
// import { API_URL } from "../constants";

const aiApi = axios.create({
  baseURL: AI_BASE_URL,
});

aiApi.interceptors.request.use((config) => {
  config.headers = {
    ...config.headers,
    "x-api-key": AI_API_KEY,
  };

  return config;
});

export default aiApi;
