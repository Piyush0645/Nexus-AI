import { useState, useEffect, useRef } from "react";

import {
  Mic,
  MicOff,
  PhoneOff,
  Sparkles,
  X,
  Volume2,
  LoaderCircle,
} from "lucide-react";


function VoiceMode({ onClose, onAsk }) {

  const [status, setStatus] = useState("ready");
  const [transcript, setTranscript] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);
  const utteranceRef = useRef(null);
  const activeRef = useRef(false);
  const mountedRef = useRef(true);
  const busyRef = useRef(false);
  const sessionRef = useRef(0);
  const timerRef = useRef(null);

  const Recognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  const supported = Boolean(
    Recognition &&
    window.speechSynthesis &&
    window.SpeechSynthesisUtterance
  );


  // Verify current voice session
  const isActive = (session) => {

    return (
      mountedRef.current &&
      activeRef.current &&
      sessionRef.current === session
    );

  };


  // Stop all voice operations
  const stopSession = () => {

    activeRef.current = false;
    sessionRef.current++;

    clearTimeout(timerRef.current);

    const recognition = recognitionRef.current;

    recognitionRef.current = null;

    if (recognition) {

      recognition.onresult = null;
      recognition.onend = null;
      recognition.onerror = null;

      recognition.abort();

    }

    const utterance = utteranceRef.current;

    utteranceRef.current = null;

    if (utterance) {

      utterance.onend = null;
      utterance.onerror = null;

    }

    window.speechSynthesis?.cancel();

    if (mountedRef.current) {

      setStatus("ready");

    }

  };


  // Cleanup when component closes
  useEffect(() => {

    mountedRef.current = true;

    return () => {

      mountedRef.current = false;

      stopSession();

    };

  }, []);


  // Select preferred voice
  const selectVoice = () => {

    const voices =
      window.speechSynthesis.getVoices();

    const englishVoices = voices.filter(
      voice => voice.lang.startsWith("en")
    );

    const preferredNames = [
      "zira",
      "heera",
      "samantha",
      "aria",
      "jenny",
      "female",
    ];

    return (

      englishVoices.find(voice =>
        preferredNames.some(name =>
          voice.name.toLowerCase().includes(name)
        )
      ) ||

      englishVoices.find(
        voice => voice.lang === "en-IN"
      ) ||

      englishVoices[0] ||

      null

    );

  };


  // Restart microphone after speech
  const listenAgain = (session) => {

    if (!isActive(session)) return;

    clearTimeout(timerRef.current);

    timerRef.current = setTimeout(() => {

      if (isActive(session)) {

        startListening(session);

      }

    }, 500);

  };


  // Speak assistant response
  const speakAnswer = (text, session) => {

    if (!isActive(session)) return;

    const cleanText = text

      .replace(
        /```[\s\S]*?```/g,
        "Code example omitted."
      )

      .replace(
        /\[([^\]]+)\]\([^)]+\)/g,
        "$1"
      )

      .replace(/https?:\/\/\S+/g, "")

      .replace(/[#*_`~|]/g, "")

      .trim();


    if (!cleanText) {

      listenAgain(session);

      return;

    }

    window.dispatchEvent(
      new Event("nexus:stop-speech")
    );

    window.speechSynthesis.cancel();

    const utterance =
      new SpeechSynthesisUtterance(cleanText);

    const voice = selectVoice();

    if (voice) {

      utterance.voice = voice;
      utterance.lang = voice.lang;

    } else {

      utterance.lang = "en-IN";

    }

    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;

    utteranceRef.current = utterance;

    setStatus("speaking");


    utterance.onend = () => {

      utteranceRef.current = null;

      listenAgain(session);

    };


    utterance.onerror = () => {

      if (!isActive(session)) return;

      stopSession();

      setError("Voice playback failed. Try again.");

    };


    try {

      window.speechSynthesis.speak(utterance);

    } catch {

      stopSession();

      setError("Unable to play AI response.");

    }

  };


  // Send recognized question to chatbot
  const processQuestion = async (
    question,
    session
  ) => {

    if (
      !isActive(session) ||
      busyRef.current
    ) return;

    busyRef.current = true;

    setTranscript(question);
    setAnswer("");
    setStatus("thinking");

    try {

      const response = await onAsk(question);

      if (!isActive(session)) return;

      if (
        typeof response !== "string" ||
        !response.trim()
      ) {

        throw new Error("Empty AI response.");

      }

      setAnswer(response);

      speakAnswer(response, session);

    } catch (err) {

      if (!isActive(session)) return;

      stopSession();

      setError(
        "Unable to generate a response. Please try again."
      );

    } finally {

      busyRef.current = false;

    }

  };


  // Start speech recognition
  const startListening = (session) => {

    if (
      !supported ||
      !isActive(session) ||
      recognitionRef.current
    ) return;

    const recognition = new Recognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = true;

    let finalQuestion = "";
    let recognitionFailed = false;

    recognitionRef.current = recognition;

    setTranscript("");
    setStatus("listening");


    recognition.onresult = (event) => {

      if (!isActive(session)) return;

      let currentText = "";

      for (
        let i = 0;
        i < event.results.length;
        i++
      ) {

        currentText +=
          event.results[i][0].transcript + " ";

      }

      setTranscript(currentText.trim());

      finalQuestion = Array.from(event.results)

        .filter(result => result.isFinal)

        .map(result => result[0].transcript)

        .join(" ")

        .trim();

    };


    recognition.onerror = (event) => {

      if (!isActive(session)) return;

      recognitionFailed = true;

      if (event.error === "no-speech") {

        return;

      }

      stopSession();

      setError(

        event.error === "not-allowed"

          ? "Microphone permission denied."

          : `Microphone error: ${event.error}`

      );

    };


    recognition.onend = () => {

      if (
        recognitionRef.current === recognition
      ) {

        recognitionRef.current = null;

      }

      if (!isActive(session)) return;

      if (finalQuestion && !recognitionFailed) {

        processQuestion(finalQuestion, session);

      } else {

        listenAgain(session);

      }

    };


    try {

      recognition.start();

    } catch {

      stopSession();

      setError("Unable to start microphone.");

    }

  };


  // Start voice conversation
  const startSession = () => {

    if (!supported) {

      setError(
        "Voice mode is unavailable in this browser."
      );

      return;

    }

    if (busyRef.current) {

      setError(
        "Please wait for the previous request."
      );

      return;

    }

    setError("");
    setAnswer("");

    window.dispatchEvent(
      new Event("nexus:stop-speech")
    );

    window.speechSynthesis.cancel();

    activeRef.current = true;

    const session = ++sessionRef.current;

    startListening(session);

  };


  const handleClose = () => {

    stopSession();

    onClose();

  };


  const statusLabels = {

    ready: "Start a conversation",

    listening: "Listening...",

    thinking: "Nexus AI is thinking...",

    speaking: "Nexus AI is speaking...",

  };


  return (

    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nexus AI voice mode"
      className="fixed inset-0 z-50 bg-zinc-950 text-white flex flex-col"
    >

      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-zinc-800">

        <div className="flex items-center gap-3">

          <Sparkles className="text-violet-400" />

          <h1 className="font-semibold text-lg">

            Nexus AI Voice

          </h1>

        </div>

        <button
          onClick={handleClose}
          aria-label="Close voice mode"
          className="p-2 rounded-lg hover:bg-zinc-800"
        >

          <X size={24} />

        </button>

      </div>


      {/* Voice interface */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center justify-center gap-7 p-6">

        <div className="relative flex items-center justify-center">

          <div className={`absolute w-56 h-56 rounded-full bg-violet-600/10 ${
            status !== "ready" ? "animate-pulse" : ""
          }`} />

          <div className="absolute w-48 h-48 rounded-full border border-violet-500/30" />

          <div className="relative w-40 h-40 rounded-full bg-gradient-to-br from-violet-300 via-violet-600 to-indigo-950 shadow-2xl shadow-violet-600/30 flex items-center justify-center">

            {status === "thinking" ? (

              <LoaderCircle
                size={48}
                className="animate-spin"
              />

            ) : status === "speaking" ? (

              <Volume2 size={48} />

            ) : (

              <Mic size={48} />

            )}

          </div>

        </div>


        <h2 className="text-2xl font-semibold text-center">

          {statusLabels[status]}

        </h2>


        <p className="text-zinc-400 text-sm text-center">

          {status === "ready"

            ? "Press the microphone to start."

            : "Have a natural conversation with Nexus AI."}

        </p>


        {/* Error */}
        {error && (

          <p
            role="alert"
            className="text-red-400 text-sm text-center"
          >

            {error}

          </p>

        )}


        {/* Transcript */}
        {transcript && (

          <div className="w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-xl p-4">

            <p className="text-xs text-zinc-500 mb-2">

              You

            </p>

            <p>{transcript}</p>

          </div>

        )}


        {/* AI response */}
        {answer && (

          <div className="w-full max-w-xl bg-violet-500/10 border border-violet-500/20 rounded-xl p-4 max-h-48 overflow-y-auto">

            <p className="text-xs text-violet-400 mb-2">

              Nexus AI

            </p>

            <p className="text-sm whitespace-pre-wrap">

              {answer}

            </p>

          </div>

        )}

      </div>


      {/* Voice controls */}
      <div className="flex items-center justify-center gap-8 p-8">

        <div className="flex flex-col items-center gap-2">

          <button
            onClick={
              status === "ready"
                ? startSession
                : stopSession
            }
            disabled={!supported}
            aria-label={
              status === "ready"
                ? "Start voice session"
                : "Pause voice session"
            }
            className="w-16 h-16 rounded-full bg-zinc-800 hover:bg-zinc-700 flex items-center justify-center disabled:opacity-40"
          >

            {status === "ready"

              ? <Mic size={26} />

              : <MicOff size={26} />}

          </button>

          <span className="text-xs text-zinc-400">

            {status === "ready" ? "Start" : "Pause"}

          </span>

        </div>


        <div className="flex flex-col items-center gap-2">

          <button
            onClick={handleClose}
            aria-label="End voice session"
            className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center"
          >

            <PhoneOff size={26} />

          </button>

          <span className="text-xs text-zinc-400">

            End session

          </span>

        </div>

      </div>

    </div>

  );

}

export default VoiceMode;