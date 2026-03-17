// =============================================================================
// API Configuration — change BASE_URL and endpoints here
// =============================================================================

const BASE_URL = "https://dev-api.unisim.mn";

const API = {
  login:          "/api/auth/admin/login",          // POST { username, password }
  courses:        "/api/courses",                   // GET list, POST create (formdata: name, image)
  course:         "/api/courses/:id",               // PUT update, DELETE remove
  questionsList:  "/api/questions/course/:courseId", // GET list, POST create (formdata: text-content, answers, image)
  question:       "/api/questions/:id",             // PUT update, DELETE remove
  results:        "/api/admin/courses/:courseId/results",  // GET paginated results
};

// Build full URL, replacing path params like :id
function apiUrl(endpoint, params = {}) {
  let url = BASE_URL + endpoint;
  for (const [key, value] of Object.entries(params)) {
    url = url.replace(`:${key}`, encodeURIComponent(value));
  }
  return url;
}

// Centralized fetch wrapper — attaches auth token automatically
async function apiFetch(endpoint, options = {}, params = {}) {
  const url = apiUrl(endpoint, params);
  const token = localStorage.getItem("admin_token");

  const headers = options.headers || {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  // Don't set Content-Type for FormData (browser sets multipart boundary)
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, { ...options, headers });

  if (response.status === 401 && !endpoint.includes("/login")) {
    localStorage.removeItem("admin_token");
    window.location.href = "login.html";
    throw new Error("Нэвтрэлт шаардлагатай");
  }

  return response;
}
