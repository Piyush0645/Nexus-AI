
import { useState, useEffect, useRef } from "react";
import { Sparkles, LoaderCircle } from "lucide-react";

import Sidebar from "./components/Sidebar";
import ResponsiveLayout from "./components/ResponsiveLayout";
import Header from "./components/Header";
import ChatArea from "./components/ChatArea";
import ChatInput from "./components/ChatInput";
import VoiceMode from "./components/VoiceMode";
import AuthPage from "./pages/AuthPage";

import {
  getToken,
  setToken,
  removeToken,
  getCurrentUser,
  sendMessage,
  generateImage,
  analyzeImage,
  uploadPDF,
  askPDF,
  removePDF,
  createConversation,
  getConversations,
  getMessages,
  saveMessage,
  renameConversation,
  deleteConversation,
} from "./services/api";


// ======================================
// CHAT DASHBOARD
// ======================================

function ChatDashboard({ user, onLogout, sessionToken }) {

  // UI states
  const [sidebarOpen, setSidebarOpen] = useState(
    () => window.innerWidth >= 768
  );
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("");

  // Multimodal states
  const [imageMode, setImageMode] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [activeDocument, setActiveDocument] = useState(null);

  // Conversation states
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [databaseError, setDatabaseError] = useState("");

  // Voice mode
  const [voiceModeOpen, setVoiceModeOpen] = useState(false);

  // Prevent duplicate requests
  const busyRef = useRef(false);

  // Keep latest voice callback
  const voiceHandlerRef = useRef(null);

  const sessionIsActive = () => {
    return getToken() === sessionToken;
  };

  const requireActiveSession = () => {
    if (!sessionIsActive()) {
      throw new Error("Session ended.");
    }
  };

  const startLoading = (text) => {
    busyRef.current = true;
    setLoading(true);
    setLoadingText(text);
  };

  const stopLoading = () => {
    busyRef.current = false;
    setLoading(false);
    setLoadingText("");
  };


  // ======================================
  // LOAD CONVERSATIONS
  // ======================================

  const loadConversations = async () => {
    try {
      requireActiveSession();

      const data = await getConversations();

      if (!sessionIsActive()) return;

      setConversations(data);
      setDatabaseError("");

    } catch (error) {
      if (!sessionIsActive()) return;

      console.error("History error:", error);
      setDatabaseError("Unable to load chat history.");
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);


  // ======================================
  // MESSAGE UTILITIES
  // ======================================

  const addAssistantMessage = (content, extra = {}) => {
    if (!sessionIsActive()) return;

    setMessages(previous => [
      ...previous,
      {
        role: "assistant",
        content,
        ...extra,
      },
    ]);
  };

  const persistMessage = async (conversationId, data) => {
    requireActiveSession();

    return await saveMessage(conversationId, data);
  };

  const getTextHistory = () => {
    return messages
      .filter(item =>
        !item.isError &&
        !item.image &&
        !item.isImagePrompt &&
        !item.isDocumentMessage &&
        (!item.messageType || item.messageType === "text")
      )
      .slice(-20)
      .map(({ role, content }) => ({
        role,
        content: content.slice(0, 20000),
      }));
  };


  // ======================================
  // STOP SPEECH
  // ======================================

  const stopAllSpeech = () => {
    window.dispatchEvent(
      new Event("nexus:stop-speech")
    );

    window.speechSynthesis?.cancel();
  };


  // ======================================
  // PDF MANAGEMENT
  // ======================================

  const handleRemoveDocument = async () => {
    if (
      !activeDocument ||
      busyRef.current ||
      !sessionIsActive()
    ) return;

    const documentId = activeDocument.document_id;

    setActiveDocument(null);

    try {
      await removePDF(documentId);
    } catch (error) {
      console.error("PDF removal failed:", error);
    }
  };


  // ======================================
  // RESET CHAT
  // ======================================

  const resetChat = () => {

    stopAllSpeech();

    if (activeDocument && sessionIsActive()) {
      removePDF(activeDocument.document_id)
        .catch(console.error);
    }

    setMessages([]);
    setMessage("");
    setImageMode(false);
    setSelectedFile(null);
    setPreview(null);
    setActiveDocument(null);
    setDatabaseError("");
  };


  // ======================================
  // NEW CHAT
  // ======================================

  const handleNewChat = () => {
    if (busyRef.current) return;

    resetChat();
    setActiveConversation(null);
  };


  // ======================================
  // SELECT PREVIOUS CONVERSATION
  // ======================================

  const handleSelectConversation = async (conversationId) => {

    if (busyRef.current) return;

    startLoading("Loading conversation...");

    try {
      requireActiveSession();

      const data = await getMessages(conversationId);

      requireActiveSession();

      resetChat();

      setActiveConversation(conversationId);

      const restoredMessages = data.map(item => ({
        role: item.role,
        content: item.content,
        filename: item.filename || undefined,
        sources: item.sources || [],
        messageType: item.message_type,
        isDocumentMessage: item.message_type === "pdf",
        isImagePrompt:
          item.role === "user" &&
          item.message_type === "image",
      }));

      setMessages(restoredMessages);

    } catch (error) {
      if (!sessionIsActive()) return;

      console.error(error);
      setDatabaseError("Unable to open conversation.");

    } finally {
      stopLoading();
    }
  };


  // ======================================
  // RENAME CONVERSATION
  // ======================================

  const handleRenameConversation = async (
    conversationId,
    title
  ) => {

    if (busyRef.current) return;

    if (!title.trim() || title.length > 100) {
      window.alert("Title must contain 1 to 100 characters.");
      return;
    }

    startLoading("Renaming conversation...");

    try {
      requireActiveSession();

      await renameConversation(conversationId, title);
      await loadConversations();

    } catch (error) {
      if (sessionIsActive()) {
        window.alert("Unable to rename conversation.");
      }

    } finally {
      stopLoading();
    }
  };


  // ======================================
  // DELETE CONVERSATION
  // ======================================

  const handleDeleteConversation = async (conversationId) => {

    if (busyRef.current) return;

    startLoading("Deleting conversation...");

    try {
      requireActiveSession();

      await deleteConversation(conversationId);

      requireActiveSession();

      if (activeConversation === conversationId) {
        resetChat();
        setActiveConversation(null);
      }

      await loadConversations();

    } catch (error) {
      if (sessionIsActive()) {
        window.alert("Unable to delete conversation.");
      }

    } finally {
      stopLoading();
    }
  };


  // ======================================
  // LOGOUT
  // ======================================

  const handleLogout = () => {
    if (busyRef.current) return;

    setVoiceModeOpen(false);
    resetChat();
    onLogout();
  };


  // ======================================
  // NORMAL MULTIMODAL CHAT
  // ======================================

  const handleSend = async () => {

    if (
      busyRef.current ||
      !sessionIsActive() ||
      (!message.trim() && !selectedFile)
    ) return;

    stopAllSpeech();

    const file = selectedFile;

    const isPDF =
      file?.name.toLowerCase().endsWith(".pdf");

    const userMessage =
      message.trim() ||
      (
        isPDF
          ? "Summarize this document."
          : "Describe this image in detail."
      );

    const isDocumentRequest = Boolean(
      isPDF ||
      (!file && activeDocument && !imageMode)
    );

    let messageType = "text";

    if (isDocumentRequest) {
      messageType = "pdf";
    } else if (file) {
      messageType = "vision";
    } else if (imageMode) {
      messageType = "image";
    }

    const history = getTextHistory();

    startLoading("Preparing conversation...");
    setDatabaseError("");

    let conversationId = activeConversation;
    let userSaved = false;
    let assistantSaved = false;

    try {

      requireActiveSession();

      // Create conversation if required
      if (!conversationId) {
        const conversation = await createConversation();

        requireActiveSession();

        conversationId = conversation._id;
        setActiveConversation(conversationId);
      }

      // Save user message
      await persistMessage(conversationId, {
        role: "user",
        content: userMessage,
        message_type: messageType,
        sources: [],
        filename: file?.name || null,
      });

      userSaved = true;

      requireActiveSession();

      setMessages(previous => [
        ...previous,
        {
          role: "user",
          content: userMessage,
          filename: isPDF ? file.name : undefined,
          image: preview ? preview.split(",")[1] : undefined,
          mimeType: file?.type,
          messageType,
          isImagePrompt: imageMode && !file,
          isDocumentMessage: isDocumentRequest,
        },
      ]);

      setMessage("");
      setSelectedFile(null);
      setPreview(null);

      let assistantContent = "";
      let assistantSources = [];
      let assistantFilename = null;


      // PDF upload
      if (isPDF) {

        setLoadingText("Processing your PDF...");

        const document = await uploadPDF(file);

        requireActiveSession();

        const previousDocument = activeDocument;

        setActiveDocument(document);

        if (previousDocument) {
          removePDF(previousDocument.document_id)
            .catch(console.error);
        }

        setLoadingText("Searching your document...");

        const data = await askPDF(
          document.document_id,
          userMessage
        );

        requireActiveSession();

        assistantContent = data.response;
        assistantSources = data.sources || [];
        assistantFilename = document.filename;

        addAssistantMessage(assistantContent, {
          sources: assistantSources,
          isDocumentMessage: true,
          messageType,
        });
      }


      // Image understanding
      else if (file) {

        setLoadingText("Analyzing your image...");

        const data = await analyzeImage(file, userMessage);

        requireActiveSession();

        assistantContent =
          data.response || "No analysis received.";

        addAssistantMessage(assistantContent, {
          messageType,
        });
      }


      // Image generation
      else if (imageMode) {

        setLoadingText("Generating your image...");

        const data = await generateImage(userMessage);

        requireActiveSession();

        if (!data.image) {
          throw new Error("No image received.");
        }

        assistantContent =
          "Generated image. Image data is not stored in chat history yet.";

        addAssistantMessage("Here is your generated image.", {
          image: data.image,
          mimeType: data.mime_type,
          messageType,
        });
      }


      // PDF follow-up questions
      else if (activeDocument) {

        setLoadingText("Searching your document...");

        const data = await askPDF(
          activeDocument.document_id,
          userMessage
        );

        requireActiveSession();

        assistantContent = data.response;
        assistantSources = data.sources || [];
        assistantFilename = activeDocument.filename;

        addAssistantMessage(assistantContent, {
          sources: assistantSources,
          isDocumentMessage: true,
          messageType,
        });
      }


      // Normal text chat
      else {

        setLoadingText("Nexus AI is thinking...");

        const data = await sendMessage(userMessage, history);

        requireActiveSession();

        assistantContent =
          data.response || "No response received.";

        addAssistantMessage(assistantContent, {
          messageType,
        });
      }


      // Save assistant response
      await persistMessage(conversationId, {
        role: "assistant",
        content: assistantContent,
        message_type: messageType,
        sources: assistantSources,
        filename: assistantFilename,
      });

      assistantSaved = true;

    } catch (error) {

      if (!sessionIsActive()) return;

      console.error("Chat error:", error);

      const detail = error.response?.data?.detail;

      if (
        error.response?.status === 404 &&
        isDocumentRequest
      ) {
        setActiveDocument(null);
      }

      addAssistantMessage(
        typeof detail === "string"
          ? detail
          : "Unable to complete your request. Please try again.",
        { isError: true }
      );

    } finally {

      if (sessionIsActive()) {

        await loadConversations();

        if (userSaved && !assistantSaved) {
          setDatabaseError(
            "The assistant response was not saved or could not be generated."
          );
        }
      }

      stopLoading();
    }
  };


  // ======================================
  // OPEN VOICE MODE
  // ======================================

  const handleOpenVoice = () => {

    if (busyRef.current || !sessionIsActive()) return;

    stopAllSpeech();

    setVoiceModeOpen(true);
  };


  // ======================================
  // CLOSE VOICE MODE
  // ======================================

  const handleCloseVoice = () => {

    stopAllSpeech();

    setVoiceModeOpen(false);
  };


  // ======================================
  // PROCESS VOICE QUESTION
  // ======================================

  const handleVoiceQuestion = async (question) => {

    const cleanQuestion = question.trim();

    if (!cleanQuestion) {
      throw new Error("Question cannot be empty.");
    }

    if (busyRef.current) {
      throw new Error("Another request is processing.");
    }

    requireActiveSession();

    const history = getTextHistory();

    startLoading("Processing voice question...");
    setDatabaseError("");

    let conversationId = activeConversation;
    let userSaved = false;
    let assistantSaved = false;

    try {

      // Create conversation
      if (!conversationId) {

        const conversation = await createConversation();

        requireActiveSession();

        conversationId = conversation._id;

        setActiveConversation(conversationId);
      }


      // Save transcribed question
      await persistMessage(conversationId, {
        role: "user",
        content: cleanQuestion,
        message_type: "text",
        sources: [],
        filename: null,
      });

      userSaved = true;

      requireActiveSession();


      // Display user question
      setMessages(previous => [
        ...previous,
        {
          role: "user",
          content: cleanQuestion,
          messageType: "text",
        },
      ]);


      // Generate AI response
      setLoadingText("Nexus AI is thinking...");

      const data = await sendMessage(
        cleanQuestion,
        history
      );

      requireActiveSession();

      const answer = data.response?.trim();

      if (!answer) {
        throw new Error("No AI response received.");
      }


      // Display assistant response
      addAssistantMessage(answer, {
        messageType: "text",
      });


      // Save assistant response
      await persistMessage(conversationId, {
        role: "assistant",
        content: answer,
        message_type: "text",
        sources: [],
        filename: null,
      });

      assistantSaved = true;

      requireActiveSession();


      // Return answer to VoiceMode.jsx
      return answer;

    } catch (error) {

      console.error("Voice request failed:", error);

      if (sessionIsActive()) {
        setDatabaseError(
          "Unable to complete voice conversation."
        );
      }

      throw error;

    } finally {

      if (sessionIsActive()) {

        await loadConversations();

        if (userSaved && !assistantSaved) {
          setDatabaseError(
            "Voice response could not be generated or saved."
          );
        }
      }

      stopLoading();
    }
  };


  // Keep latest conversation state available
  // during continuous voice sessions
  useEffect(() => {
    voiceHandlerRef.current = handleVoiceQuestion;
  });


  const askFromVoiceMode = (question) => {

    if (!voiceHandlerRef.current) {
      return Promise.reject(
        new Error("Voice assistant is not ready.")
      );
    }

    return voiceHandlerRef.current(question);
  };


  // ======================================
  // DASHBOARD UI
  // ======================================

  return (

    <div className="flex h-screen bg-zinc-950 text-white">

      {voiceModeOpen ? (

        <VoiceMode
          onClose={handleCloseVoice}
          onAsk={askFromVoiceMode}
        />

      ) : (

        <>

          
<ResponsiveLayout
  sidebarOpen={sidebarOpen}
  onCloseSidebar={() => setSidebarOpen(false)}
  sidebar={
    <Sidebar
      user={user}
      conversations={conversations}
      activeConversation={activeConversation}
      onNewChat={handleNewChat}
      onSelectConversation={handleSelectConversation}
      onRenameConversation={handleRenameConversation}
      onDeleteConversation={handleDeleteConversation}
      onLogout={handleLogout}
      loading={loading}
    />
  }
>
  <main className="flex-1 min-w-0 min-h-0 flex flex-col">

    <Header
      onToggleSidebar={() =>
        setSidebarOpen(previous => !previous)
      }
      onOpenVoice={handleOpenVoice}
      loading={loading}
    />

    {databaseError && (
      <div className="bg-red-950 border-b border-red-800 px-4 py-2 text-sm text-red-300">
        {databaseError}
      </div>
    )}

    <ChatArea
      messages={messages}
      loading={loading}
      loadingText={loadingText}
      onSelectPrompt={setMessage}
    />

    <ChatInput
      message={message}
      setMessage={setMessage}
      onSend={handleSend}
      loading={loading}
      imageMode={imageMode}
      setImageMode={setImageMode}
      selectedFile={selectedFile}
      setSelectedFile={setSelectedFile}
      preview={preview}
      setPreview={setPreview}
      activeDocument={activeDocument}
      onRemoveDocument={handleRemoveDocument}
    />

  </main>
</ResponsiveLayout>


        </>

      )}

    </div>
  );
}


// ======================================
// MAIN APPLICATION
// ======================================

function App() {

  const [user, setUser] = useState(null);

  const [sessionToken, setSessionToken] = useState(null);

  const [checkingSession, setCheckingSession] =
    useState(true);

  const [sessionError, setSessionError] = useState("");


  // Clear authentication
  const clearSession = () => {

    window.dispatchEvent(
      new Event("nexus:stop-speech")
    );

    window.speechSynthesis?.cancel();

    removeToken();

    setUser(null);
    setSessionToken(null);
    setSessionError("");
    setCheckingSession(false);
  };


  // Restore previous session
  useEffect(() => {

    let cancelled = false;

    const restoreSession = async () => {

      const token = getToken();

      if (!token) {
        setCheckingSession(false);
        return;
      }

      try {

        const currentUser = await getCurrentUser();

        if (
          cancelled ||
          getToken() !== token
        ) return;

        setUser(currentUser);
        setSessionToken(token);

      } catch (error) {

        if (cancelled) return;

        if (error.response?.status === 401) {
          clearSession();
        } else {
          setSessionError(
            "Unable to verify your session. Check the backend connection."
          );
        }

      } finally {

        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    };


    const handleUnauthorized = () => {
      clearSession();
    };

    window.addEventListener(
      "nexus:unauthorized",
      handleUnauthorized
    );

    restoreSession();

    return () => {

      cancelled = true;

      window.removeEventListener(
        "nexus:unauthorized",
        handleUnauthorized
      );
    };

  }, []);


  // Login
  const handleLogin = (loggedInUser, token) => {

    setToken(token);

    setUser(loggedInUser);
    setSessionToken(token);
    setSessionError("");
  };


  // Loading screen
  if (checkingSession) {

    return (

      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-5">

        <div className="bg-violet-600 p-4 rounded-2xl">
          <Sparkles size={36} />
        </div>

        <h1 className="text-3xl font-bold">
          Nexus AI
        </h1>

        <LoaderCircle
          size={28}
          className="animate-spin text-violet-400"
        />

        <p className="text-zinc-400 text-sm">
          Restoring your session...
        </p>

      </div>
    );
  }


  // Session error screen
  if (sessionError) {

    return (

      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center gap-5 p-6">

        <Sparkles
          size={36}
          className="text-violet-400"
        />

        <h1 className="text-2xl font-bold">
          Nexus AI
        </h1>

        <p className="text-red-400 text-center">
          {sessionError}
        </p>

        <button
          onClick={() => window.location.reload()}
          className="bg-violet-600 hover:bg-violet-700 px-6 py-3 rounded-xl"
        >
          Retry Connection
        </button>

        <button
          onClick={clearSession}
          className="text-zinc-400 hover:text-white"
        >
          Return to Sign In
        </button>

      </div>
    );
  }


  // Authentication page
  if (!user || !sessionToken) {

    return (
      <AuthPage onLogin={handleLogin} />
    );
  }


  // Authenticated dashboard
  return (

    <ChatDashboard
      key={`${user.id}:${sessionToken}`}
      user={user}
      sessionToken={sessionToken}
      onLogout={clearSession}
    />

  );
}

export default App;
