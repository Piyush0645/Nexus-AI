import axios from "axios";

const API = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:8000",

  timeout: 180000,
});


// Token management
export const getToken = () => {
  return sessionStorage.getItem("nexus_token");
};


export const setToken = (token) => {
  sessionStorage.setItem("nexus_token", token);
};


export const removeToken = () => {
  sessionStorage.removeItem("nexus_token");
};


// Automatically attach JWT token
API.interceptors.request.use(
  (config) => {

    const token = getToken();

    const isPublicAuth =
      config.url === "/auth/login" ||
      config.url === "/auth/register";

    if (token && !isPublicAuth) {

      config.headers.Authorization =
        `Bearer ${token}`;

    }

    return config;
  },

  (error) => Promise.reject(error)
);


// Handle expired or invalid tokens
API.interceptors.response.use(

  (response) => response,

  (error) => {

    const url = error.config?.url;

    const isPublicAuth =
      url === "/auth/login" ||
      url === "/auth/register";

    const requestToken =
      error.config?.headers?.Authorization;

    if (
      error.response?.status === 401 &&
      !isPublicAuth &&
      getToken() &&
      requestToken === `Bearer ${getToken()}`
    ) {

      removeToken();

      window.dispatchEvent(
        new Event("nexus:unauthorized")
      );

    }

    return Promise.reject(error);
  }
);


// =============================
// Authentication APIs
// =============================


// Register user
export const registerUser = async (
  name,
  email,
  password
) => {

  const response = await API.post(
    "/auth/register",
    {
      name,
      email,
      password,
    }
  );

  return response.data;
};


// Login user
export const loginUser = async (
  email,
  password
) => {

  const response = await API.post(
    "/auth/login",
    {
      email,
      password,
    }
  );

  return response.data;
};


// Get current user
export const getCurrentUser = async () => {

  const response = await API.get("/auth/me");

  return response.data;
};


// =============================
// AI Chat APIs
// =============================


// Text chat
export const sendMessage = async (
  message,
  history = []
) => {

  const response = await API.post("/chat", {
    message,
    history,
  });

  return response.data;
};


// Image generation
export const generateImage = async (prompt) => {

  const response = await API.post(
    "/generate-image",
    { prompt }
  );

  return response.data;
};


// Image understanding
export const analyzeImage = async (
  file,
  prompt
) => {

  const formData = new FormData();

  formData.append("file", file);
  formData.append("prompt", prompt);

  const response = await API.post(
    "/analyze-image",
    formData
  );

  return response.data;
};


// =============================
// PDF APIs
// =============================


// Upload PDF
export const uploadPDF = async (file) => {

  const formData = new FormData();

  formData.append("file", file);

  const response = await API.post(
    "/upload-pdf",
    formData
  );

  return response.data;
};


// Ask PDF questions
export const askPDF = async (
  documentId,
  question
) => {

  const response = await API.post(
    "/ask-pdf",
    {
      document_id: documentId,
      question,
    }
  );

  return response.data;
};


// Remove PDF
export const removePDF = async (documentId) => {

  const response = await API.delete(
    `/document/${documentId}`
  );

  return response.data;
};


// =============================
// Conversation APIs
// =============================


// Create conversation
export const createConversation = async (
  title = "New Chat"
) => {

  const response = await API.post(
    "/conversations",
    { title }
  );

  return response.data;
};


// Get conversations
export const getConversations = async () => {

  const response = await API.get(
    "/conversations"
  );

  return response.data;
};


// Get messages
export const getMessages = async (
  conversationId
) => {

  const response = await API.get(
    `/conversations/${conversationId}/messages`
  );

  return response.data;
};


// Save message
export const saveMessage = async (
  conversationId,
  message
) => {

  const response = await API.post(
    `/conversations/${conversationId}/messages`,
    message
  );

  return response.data;
};


// Rename conversation
export const renameConversation = async (
  conversationId,
  title
) => {

  const response = await API.patch(
    `/conversations/${conversationId}`,
    { title }
  );

  return response.data;
};


// Delete conversation
export const deleteConversation = async (
  conversationId
) => {

  const response = await API.delete(
    `/conversations/${conversationId}`
  );

  return response.data;
};


export default API;