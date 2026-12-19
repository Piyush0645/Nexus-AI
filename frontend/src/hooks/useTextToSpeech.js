import { useState, useRef, useEffect } from "react";

function useTextToSpeech() {

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState([]);
  const [error, setError] = useState("");

  const utteranceRef = useRef(null);

  const isSupported =
    "speechSynthesis" in window &&
    "SpeechSynthesisUtterance" in window;

  const synth = isSupported
    ? window.speechSynthesis
    : null;


  // Load available system voices
  useEffect(() => {

    if (!synth) return;

    const loadVoices = () => {

      setVoices(synth.getVoices());

    };

    loadVoices();

    synth.addEventListener(
      "voiceschanged",
      loadVoices
    );

    return () => {

      synth.removeEventListener(
        "voiceschanged",
        loadVoices
      );

      const utterance = utteranceRef.current;

      if (utterance) {

        utterance.onend = null;
        utterance.onerror = null;

        synth.cancel();

        utteranceRef.current = null;

      }

    };

  }, [synth]);


  // Prefer known female English voices
  const selectVoice = () => {

    const availableVoices = synth.getVoices();

    const englishVoices = availableVoices.filter(
      (voice) =>
        voice.lang.toLowerCase().startsWith("en")
    );

    const preferredNames = [
      "zira",
      "samantha",
      "heera",
      "aria",
      "jenny",
      "female",
      "google uk english female"
    ];

    return (

      englishVoices.find((voice) =>
        preferredNames.some((name) =>
          voice.name.toLowerCase().includes(name)
        )
      ) ||

      englishVoices.find(
        (voice) => voice.lang === "en-IN"
      ) ||

      englishVoices.find(
        (voice) => voice.lang === "en-US"
      ) ||

      englishVoices[0] ||

      availableVoices[0] ||

      null

    );

  };


  // Remove common Markdown formatting
  const cleanText = (text) => {

    return text

      .replace(/```[\s\S]*?```/g, "Code example omitted.")

      .replace(/!\[.*?\]\(.*?\)/g, "")

      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")

      .replace(/https?:\/\/\S+/g, "")

      .replace(/[#*_`~|]/g, "")

      .replace(/\s+/g, " ")

      .trim();

  };


  // Stop current speech
  const stopSpeaking = () => {

    if (!synth) return;

    utteranceRef.current = null;

    synth.cancel();

    setIsSpeaking(false);

  };


  // Speak AI response
  const speak = (text) => {

    if (!isSupported) {

      setError(
        "Text-to-speech is not supported in this browser."
      );

      return;

    }

    if (!text?.trim()) return;

    setError("");

    const cleanedText = cleanText(text);

    if (!cleanedText) return;


    // Stop previous playback
    window.dispatchEvent(
      new Event("nexus:stop-speech")
    );

    synth.cancel();


    const utterance =
      new SpeechSynthesisUtterance(cleanedText);

    const voice = selectVoice();

    if (voice) {

      utterance.voice = voice;
      utterance.lang = voice.lang;

    } else {

      utterance.lang = "en-IN";

    }


    // Voice configuration
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;


    utterance.onstart = () => {

      if (utteranceRef.current === utterance) {

        setIsSpeaking(true);

      }

    };


    utterance.onend = () => {

      if (utteranceRef.current === utterance) {

        utteranceRef.current = null;

        setIsSpeaking(false);

      }

    };


    utterance.onerror = (event) => {

      if (utteranceRef.current !== utterance) return;

      utteranceRef.current = null;

      setIsSpeaking(false);

      if (
        event.error !== "interrupted" &&
        event.error !== "canceled"
      ) {

        setError("Unable to play voice response.");

      }

    };


    utteranceRef.current = utterance;

    setIsSpeaking(true);

    try {

      synth.speak(utterance);

    } catch {

      utteranceRef.current = null;

      setIsSpeaking(false);

      setError("Unable to start voice playback.");

    }

  };


  // Synchronize playback across messages
  useEffect(() => {

    const handleStop = () => {

      utteranceRef.current = null;

      setIsSpeaking(false);

    };

    window.addEventListener(
      "nexus:stop-speech",
      handleStop
    );

    return () => {

      window.removeEventListener(
        "nexus:stop-speech",
        handleStop
      );

    };

  }, []);


  const toggleSpeaking = (text) => {

    if (isSpeaking) {

      stopSpeaking();

    } else {

      speak(text);

    }

  };


  return {

    isSupported,

    isSpeaking,

    voices,

    error,

    speak,

    stopSpeaking,

    toggleSpeaking,

  };

}

export default useTextToSpeech;