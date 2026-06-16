"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslation } from "@/context/LanguageContext";

interface InterviewData {
  uuid: string;
  status: string;
  candidate: { full_name: string; email: string } | null;
  job_profile: { title: string; description: string | null } | null;
}

type SessionStatus =
  | "connecting" // WS connecting + sending START
  | "ai_speaking" // Receiving chunks / TTS playing
  | "ready" // Waiting for the candidate to press Hablar
  | "starting_record" // Opening microphone / preparing
  | "recording" // Mic active, recording
  | "processing" // DONE sent, waiting for transcription + LLM
  | "completed" // Interview finished
  | "error";

interface Props {
  interview: InterviewData;
  initialStream: MediaStream;
}

export default function InterviewSession({ interview, initialStream }: Props) {
  const { t } = useTranslation();
  const [sessionStatus, setSessionStatus] =
    useState<SessionStatus>("connecting");
  const [rawAiText, setRawAiText] = useState("");
  const aiText = rawAiText.replace(/\[q\d+\]|\[end\]/gi, "");
  const [statusMessage, setStatusMessage] = useState(
    "Connecting with interviewer...",
  );
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  const [hasReceivedEnd, setHasReceivedEnd] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const hasReceivedEndRef = useRef(false);
  const videoRefInternal = useRef<HTMLVideoElement | null>(null);

  // Callback ref to bind video element immediately when mounted
  const videoRefCallback = useCallback(
    (node: HTMLVideoElement | null) => {
      videoRefInternal.current = node;
      if (node && mediaStream) {
        node.srcObject = mediaStream;
      }
    },
    [mediaStream],
  );

  // Refs for server TTS audio queue
  const audioQueueRef = useRef<string[]>([]);
  const isPlayingAudioRef = useRef(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  // Detect supported MIME type for MediaRecorder
  const supportedMimeRef = useRef<string>("video/webm");
  useEffect(() => {
    const candidates = [
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8",
      "video/webm",
      "video/mp4",
    ];
    for (const mime of candidates) {
      if (
        typeof MediaRecorder !== "undefined" &&
        MediaRecorder.isTypeSupported(mime)
      ) {
        supportedMimeRef.current = mime;
        if (process.env.NODE_ENV !== "production") {
          console.log(`[MediaRecorder] Using MIME type: ${mime}`);
        }
        break;
      }
    }
  }, []);

  // Sync ref for callback closures
  useEffect(() => {
    hasReceivedEndRef.current = hasReceivedEnd;
  }, [hasReceivedEnd]);

  // Bind mediaStream to videoRef (fallback for when stream changes after mount)
  useEffect(() => {
    if (videoRefInternal.current && mediaStream) {
      videoRefInternal.current.srcObject = mediaStream;
    }
  }, [mediaStream]);

  // Bind pre-granted camera and microphone stream
  useEffect(() => {
    streamRef.current = initialStream;
    const syncStream = () => {
      setMediaStream(initialStream);
    };
    const timer = setTimeout(syncStream, 0);
    return () => clearTimeout(timer);
    // NOTE: Do NOT stop tracks here in cleanup.
    // React Strict Mode double-mounts in dev, which would kill the stream.
    // Track cleanup is handled in the WS effect cleanup and session completion.
  }, [initialStream]);

  // Helper to convert base64 MP3 to a valid Object URL
  const mp3Base64ToBlobUrl = (base64Str: string) => {
    try {
      const binaryString = window.atob(base64Str);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: "audio/mp3" });
      return URL.createObjectURL(blob);
    } catch (err) {
      console.error("Error creating Blob from MP3 base64:", err);
      return "";
    }
  };

  // Process the server TTS audio queue sequentially
  const processServerAudioQueueRef = useRef<() => void>(() => undefined);

  const processServerAudioQueue = useCallback(() => {
    if (isPlayingAudioRef.current || audioQueueRef.current.length === 0) {
      return;
    }

    const nextBase64 = audioQueueRef.current.shift();
    if (!nextBase64) return;

    isPlayingAudioRef.current = true;
    setIsSpeaking(true);

    const audioUrl = mp3Base64ToBlobUrl(nextBase64);
    if (!audioUrl) {
      isPlayingAudioRef.current = false;
      setIsSpeaking(false);
      processServerAudioQueueRef.current();
      return;
    }

    const audio = new Audio(audioUrl);
    currentAudioRef.current = audio;

    audio.onended = () => {
      isPlayingAudioRef.current = false;
      currentAudioRef.current = null;
      URL.revokeObjectURL(audioUrl);
      if (audioQueueRef.current.length === 0) {
        setIsSpeaking(false);
        if (hasReceivedEndRef.current) {
          setSessionStatus("completed");
          setStatusMessage(
            "Interview completed. Thank you very much for your time!",
          );
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
          }
          if (wsRef.current) {
            wsRef.current.close();
          }
        }
      }
      processServerAudioQueueRef.current();
    };

    audio.onerror = () => {
      isPlayingAudioRef.current = false;
      currentAudioRef.current = null;
      URL.revokeObjectURL(audioUrl);
      if (audioQueueRef.current.length === 0) {
        setIsSpeaking(false);
        if (hasReceivedEndRef.current) {
          setSessionStatus("completed");
          setStatusMessage(
            "Interview completed. Thank you very much for your time!",
          );
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
          }
          if (wsRef.current) {
            wsRef.current.close();
          }
        }
      }
      processServerAudioQueueRef.current();
    };

    audio.play().catch((err) => {
      console.error("Failed to play audio:", err);
      isPlayingAudioRef.current = false;
      currentAudioRef.current = null;
      URL.revokeObjectURL(audioUrl);
      if (audioQueueRef.current.length === 0) {
        setIsSpeaking(false);
        if (hasReceivedEndRef.current) {
          setSessionStatus("completed");
          setStatusMessage(
            "Interview completed. Thank you very much for your time!",
          );
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
          }
          if (wsRef.current) {
            wsRef.current.close();
          }
        }
      }
      processServerAudioQueueRef.current();
    });
  }, []);

  // Keep the ref in sync
  useEffect(() => {
    processServerAudioQueueRef.current = processServerAudioQueue;
  }, [processServerAudioQueue]);

  const stopSpeech = useCallback(() => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    audioQueueRef.current = [];
    isPlayingAudioRef.current = false;
    setIsSpeaking(false);
  }, []);

  // ── WebSocket setup ──────────────────────────────────────────────────────────
  useEffect(() => {
    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const mimeForWs = encodeURIComponent(
      supportedMimeRef.current.split(";")[0],
    );
    const wsUrl = `${wsProtocol}//${window.location.host}/api/interviews/ws/${interview.uuid}?tts_mode=server&mime_type=${mimeForWs}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatusMessage("Connected. Starting interview...");
      if (process.env.NODE_ENV !== "production") {
        console.log("[WS SENT] START");
      }
      ws.send("START");
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data as string);

      if (process.env.NODE_ENV !== "production") {
        if (msg.type === "audio") {
          console.log(
            `[WS RECEIVED] {"type":"audio","audio":"[BASE64_TRUNCATED]"}`,
          );
        } else {
          console.log(`[WS RECEIVED]`, msg);
        }
      }

      if (msg.type === "status") {
        setStatusMessage(msg.message);
      } else if (msg.type === "chunk") {
        setRawAiText((prev) => prev + (msg.text as string));
        setSessionStatus("ai_speaking");
      } else if (msg.type === "audio") {
        audioQueueRef.current.push(msg.audio);
        processServerAudioQueue();
      } else if (msg.type === "done") {
        setSessionStatus("ready");
        setStatusMessage("Your turn. Press Speak when you are ready.");
      } else if (msg.type === "end") {
        if (!isPlayingAudioRef.current && audioQueueRef.current.length === 0) {
          setSessionStatus("completed");
          setStatusMessage(
            "Interview completed. Thank you very much for your time!",
          );
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
          }
          ws.close();
        } else {
          setHasReceivedEnd(true);
          setStatusMessage("Finishing interview...");
        }
      } else if (msg.type === "error") {
        setStatusMessage(`Error: ${msg.message as string}`);
        setSessionStatus("error");
      }
    };

    ws.onclose = () => {
      setStatusMessage("Connection closed.");
    };

    ws.onerror = () => {
      setStatusMessage("Connection error with the server.");
      setSessionStatus("error");
    };

    return () => {
      ws.close();
      stopSpeech();
      // NOTE: Do NOT stop media tracks here.
    };
  }, [interview.uuid, stopSpeech, processServerAudioQueue]);

  // ── Recording actions ────────────────────────────────────────────────────────
  const startRecording = async () => {
    stopSpeech();
    setSessionStatus("starting_record");
    setStatusMessage("Starting camera and microphone...");

    try {
      // Check if existing stream has live (not ended) tracks
      const existingStream = streamRef.current;
      const hasLiveTracks =
        existingStream &&
        existingStream.getTracks().length > 0 &&
        existingStream.getTracks().every((t) => t.readyState === "live");

      if (!existingStream || !hasLiveTracks) {
        if (process.env.NODE_ENV !== "production") {
          console.log(
            "[MediaRecorder] Stream missing or tracks ended, requesting fresh getUserMedia",
          );
        }
        const fresh = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: true,
        });
        streamRef.current = fresh;
        setMediaStream(fresh);
      }

      const stream = streamRef.current;
      if (!stream) {
        throw new Error("No stream found");
      }

      const mimeType = supportedMimeRef.current;
      if (process.env.NODE_ENV !== "production") {
        console.log(`[MediaRecorder] Starting with MIME: ${mimeType}`);
        console.log(
          `[MediaRecorder] Stream tracks:`,
          stream.getTracks().map((t) => `${t.kind}:${t.readyState}`),
        );
      }
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (
          e.data &&
          e.data.size > 0 &&
          wsRef.current &&
          wsRef.current.readyState === WebSocket.OPEN
        ) {
          if (process.env.NODE_ENV !== "production") {
            console.log(`[WS SENT] Binary chunk of ${e.data.size} bytes`);
          }
          wsRef.current.send(e.data);
        }
      };

      recorder.onstop = () => {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          if (process.env.NODE_ENV !== "production") {
            console.log("[WS SENT] DONE");
          }
          wsRef.current.send("DONE");
        }
        setSessionStatus("processing");
        setStatusMessage("Processing your video response...");
      };

      recorder.onstart = () => {
        setSessionStatus("recording");
        setStatusMessage("Recording video... Speak now.");
      };

      recorder.start(250);
    } catch (err) {
      console.error("Error initiating MediaRecorder:", err);
      setStatusMessage("Could not access camera or microphone.");
      setSessionStatus("error");
    }
  };

  const stopRecording = () => {
    setRawAiText(""); // Clear AI question when candidate stops recording and sends their response
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  // ── Derived UI values ────────────────────────────────────────────────────────
  const isRecording = sessionStatus === "recording";
  const isPreparing = sessionStatus === "starting_record";
  const isAiThinking =
    sessionStatus === "connecting" ||
    sessionStatus === "ai_speaking" ||
    sessionStatus === "processing";
  const canRecord = sessionStatus === "ready" && !isSpeaking && !hasReceivedEnd;
  const hasError = sessionStatus === "error";

  const candidateName = interview.candidate?.full_name ?? t("Candidate");

  // Full Screen Completed Layout
  if (sessionStatus === "completed") {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col relative overflow-hidden">
        {/* Main Content */}
        <main className="relative flex-1 flex items-center justify-center px-6 py-12 z-10">
          <div className="candidate-panel w-full max-w-2xl text-center p-8 md:p-12 space-y-8">
            <div className="mx-auto w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-4xl animate-bounce">
              ✅
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight md:text-4xl">
                {t("Interview Completed!")}
              </h1>
              <p className="text-slate-550 dark:text-slate-400 text-base md:text-lg max-w-md mx-auto">
                {t("Thank you very much for your time, {name}. Your video and audio responses have been successfully recorded.").replace("{name}", candidateName)}
              </p>
            </div>

            <div className="h-px bg-slate-200 dark:bg-slate-800" />

            <div className="bg-slate-100/50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-left space-y-3 max-w-lg mx-auto">
              <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                {t("📋 What happens next?")}
              </p>
              <ul className="text-sm text-slate-500 dark:text-slate-400 space-y-2">
                <li className="flex gap-2">
                  <span className="text-emerald-500">•</span>
                  <span>
                    {t("Our recruitment team will review the recordings.")}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-emerald-500">•</span>
                  <span>
                    {t("Your technical and methodological responses will be evaluated.")}
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="text-emerald-500">•</span>
                  <span>
                    {t("You will receive an email notification with the results of the process.")}
                  </span>
                </li>
              </ul>
            </div>

            <p className="text-xs text-slate-400 dark:text-slate-500 font-mono">
              {t("Session ID:")} {interview.uuid}
            </p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col relative overflow-hidden">
      {/* ── Main AI response area ── */}
      <main className="relative flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="w-full max-w-4xl space-y-8">
          {/* Split-screen Video Feeds */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-4xl mx-auto py-2">
            {/* AI Card */}
            <div
              className={`relative flex flex-col justify-between p-6 rounded-3xl border transition-all duration-500 aspect-video md:aspect-[4/3] bg-slate-50 dark:bg-slate-900/80 backdrop-blur-md ${
                isSpeaking || isAiThinking
                  ? "border-emerald-500/50 shadow-lg shadow-emerald-500/5 scale-[1.01]"
                  : "border-slate-200 dark:border-slate-800 opacity-80"
              }`}
            >
              {/* Virtual Video Signal Effect / Grid background */}
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#cbd5e1_1px,transparent_1px),linear-gradient(to_bottom,#cbd5e1_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] opacity-30 pointer-events-none rounded-3xl" />
              {isSpeaking && (
                <div className="absolute inset-0 bg-indigo-500/10 animate-pulse pointer-events-none rounded-3xl" />
              )}

              {/* Status Header */}
              <div className="flex justify-end items-center z-10">
                {isSpeaking ? (
                  <span className="bg-indigo-500/20 text-indigo-400 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-indigo-500/30">
                    <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-ping"></span>
                    {t("SPEAKING")}
                  </span>
                ) : isAiThinking ? (
                  <span className="bg-amber-500/20 text-amber-400 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-amber-500/30 animate-pulse">
                    {t("ANALYZING...")}
                  </span>
                ) : (
                  <span className="bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 text-[10px] font-semibold px-2.5 py-1 rounded-full">
                    {t("STANDBY")}
                  </span>
                )}
              </div>

              {/* Center Holographic AI Avatar */}
              <div className="flex flex-col items-center justify-center flex-1 py-4 z-10 relative">
                <div className="relative w-28 h-28 flex items-center justify-center">
                  {/* Outer Ripple Effects */}
                  {isSpeaking && (
                    <>
                      <div
                        className="absolute inset-0 rounded-full border border-indigo-500/30 animate-[ripple_2.5s_infinite]"
                        style={{ animationDelay: "0s" }}
                      />
                      <div
                        className="absolute inset-0 rounded-full border border-indigo-500/20 animate-[ripple_2.5s_infinite]"
                        style={{ animationDelay: "0.8s" }}
                      />
                      <div
                        className="absolute inset-0 rounded-full border border-indigo-500/10 animate-[ripple_2.5s_infinite]"
                        style={{ animationDelay: "1.6s" }}
                      />
                    </>
                  )}
                  {/* Hologram Circle */}
                  <div
                    className={`w-20 h-20 rounded-full bg-slate-100 dark:bg-zinc-950 border-2 flex items-center justify-center text-4xl select-none z-10 shadow-inner transition-all duration-300 ${
                      isSpeaking
                        ? "border-indigo-400 shadow-indigo-500/20 scale-105"
                        : isAiThinking
                          ? "border-amber-400 animate-pulse"
                          : "border-slate-300 dark:border-zinc-700"
                    }`}
                  >
                    🤖
                  </div>
                </div>
              </div>

              {/* Bottom Label Badge */}
              <div className="flex justify-between items-end z-10">
                <span className="bg-indigo-100 dark:bg-indigo-950/80 backdrop-blur border border-indigo-200 dark:border-indigo-800/80 text-xs font-semibold text-indigo-700 dark:text-indigo-300 px-3 py-1.5 rounded-xl shadow-md flex items-center gap-1.5 select-none">
                  {t("🤖 AI Interviewer")}
                </span>

                {/* Audio Waveform HUD */}
                {isSpeaking && (
                  <div className="flex items-end gap-1 h-6 bg-slate-100/90 dark:bg-zinc-950/70 border border-slate-300 dark:border-zinc-700 px-2.5 py-1 rounded-lg">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                      <span
                        key={i}
                        className="w-0.5 bg-indigo-500 rounded-full"
                        style={{
                          height: "100%",
                          transformOrigin: "bottom",
                          animation: "audioWave 0.8s ease-in-out infinite",
                          animationDelay: `${i * 0.12}s`,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Candidate Card */}
            <div
              className={`relative flex flex-col justify-between p-6 rounded-3xl border transition-all duration-500 aspect-video md:aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-900/80 backdrop-blur-md ${
                isRecording
                  ? "border-red-500/50 shadow-lg shadow-red-500/5 scale-[1.01]"
                  : isPreparing
                    ? "border-slate-400 dark:border-slate-600 animate-pulse"
                    : canRecord
                      ? "border-emerald-500/30"
                      : "border-slate-200 dark:border-slate-800 opacity-80"
              }`}
            >
              {/* Live Video Preview Frame */}
              {mediaStream ? (
                <video
                  ref={videoRefCallback}
                  autoPlay
                  muted
                  playsInline
                  className="absolute inset-0 w-full h-full object-cover rounded-3xl scale-x-[-1] pointer-events-none z-0"
                />
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 dark:text-slate-500 space-y-2 rounded-3xl bg-slate-100 dark:bg-slate-950/90 z-0">
                  <span className="text-3xl animate-pulse">📹</span>
                  <p className="text-xs">{t("Starting camera...")}</p>
                </div>
              )}

              {/* Tint overlay during recording */}
              {isRecording && (
                <div className="absolute inset-0 bg-red-500/5 pointer-events-none rounded-3xl z-10" />
              )}

              {/* Status Header */}
              <div className="flex justify-end items-center z-20">
                {isRecording ? (
                  <span className="bg-red-600 text-white text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 animate-pulse shadow-md">
                    <span className="w-1.5 h-1.5 bg-white rounded-full"></span>
                    {t("REC")}
                  </span>
                ) : isPreparing ? (
                  <span className="bg-zinc-200 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 shadow-md">
                    <div className="w-1.5 h-1.5 rounded-full border border-zinc-500 dark:border-zinc-400 border-t-transparent animate-spin" />
                    {t("CONNECTING...")}
                  </span>
                ) : canRecord ? (
                  <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-emerald-500/30 shadow-md">
                    <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping"></span>
                    {t("READY")}
                  </span>
                ) : (
                  <span className="bg-zinc-100/85 dark:bg-zinc-950/85 backdrop-blur border border-zinc-300 dark:border-zinc-800 text-zinc-500 text-[10px] font-semibold px-2.5 py-1 rounded-full shadow-md">
                    {t("INACTIVE")}
                  </span>
                )}
              </div>

              {/* Spacer for center alignment */}
              <div className="flex-1" />

              {/* Bottom Row inside video card */}
              <div className="flex justify-between items-center z-20 mt-auto w-full relative">
                <span className="bg-white/85 dark:bg-zinc-950/85 backdrop-blur border border-slate-300 dark:border-zinc-800 text-xs font-semibold text-zinc-800 dark:text-zinc-200 px-3 py-1.5 rounded-xl shadow-md flex items-center gap-1.5 select-none">
                  {t("👤 {name} (You)").replace("{name}", candidateName)}
                </span>

                {/* Overlaid recording control button */}
                {!hasError && (
                  <button
                    id="talk-stop-btn"
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={
                      (isAiThinking ||
                        isSpeaking ||
                        isPreparing ||
                        hasReceivedEnd) &&
                      !isRecording
                    }
                    className={[
                      "relative px-6 py-2.5 rounded-xl font-bold text-sm transition-all duration-200",
                      "flex items-center justify-center gap-2 shadow-lg cursor-pointer select-none",
                      "disabled:opacity-45 disabled:cursor-not-allowed disabled:scale-100",
                      isRecording
                        ? "bg-red-600 hover:bg-red-500 text-white shadow-red-900/40 hover:scale-105 ring-2 ring-red-500/20"
                        : isPreparing
                          ? "bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 cursor-not-allowed border border-zinc-300 dark:border-zinc-700"
                          : hasReceivedEnd
                            ? "bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 cursor-not-allowed border border-zinc-300 dark:border-zinc-800"
                            : "bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-900/50 hover:scale-105",
                    ].join(" ")}
                  >
                    {isRecording ? (
                      <>
                        <span className="w-2 h-2 rounded-sm bg-white" />
                        {t("Stop")}
                      </>
                    ) : isPreparing ? (
                      <>
                        <div className="w-3 h-3 rounded-full border-2 border-zinc-500/50 border-t-zinc-400 animate-spin" />
                        {t("Loading...")}
                      </>
                    ) : isSpeaking ? (
                      <>
                        <span className="text-sm">🗣️</span>
                        {t("Listening...")}
                      </>
                    ) : hasReceivedEnd ? (
                      <>
                        <span className="text-sm">✅</span>
                        {t("Finished")}
                      </>
                    ) : (
                      <>
                        <span className="text-sm">🎙️</span>
                        {t("Speak")}
                      </>
                    )}

                    {/* Recording pulse ring */}
                    {isRecording && (
                      <span className="absolute inset-0 rounded-xl ring-2 ring-red-500/30 animate-ping" />
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* AI text display */}
          <div className="min-h-[160px] flex items-start justify-center px-4">
            {aiText ? (
              <div className="w-full">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-6 h-6 rounded-full bg-indigo-600/30 border border-indigo-600/50 flex items-center justify-center">
                    <span className="text-xs">🤖</span>
                  </div>
                  <span className="text-xs text-zinc-500 font-medium uppercase tracking-wider">
                    {t("Interviewer")}
                  </span>
                  {isSpeaking && (
                    <span className="flex gap-0.5 ml-1">
                      {[0, 1, 2, 3].map((i) => (
                        <span
                          key={i}
                          className="inline-block w-0.5 bg-indigo-500 rounded-full"
                          style={{
                            height: "12px",
                            animation: "audioWave 0.8s ease-in-out infinite",
                            animationDelay: `${i * 0.15}s`,
                          }}
                        />
                      ))}
                    </span>
                  )}
                </div>
                <p className="text-xl leading-relaxed text-slate-900 dark:text-zinc-100 font-light w-full">
                  {aiText}
                  {sessionStatus === "ai_speaking" && (
                    <span className="inline-block w-0.5 h-5 bg-emerald-500 ml-1 animate-pulse align-middle" />
                  )}
                </p>
              </div>
            ) : (
              <div className="text-center space-y-3 py-6">
                {sessionStatus === "connecting" && (
                  <>
                    <div className="w-12 h-12 rounded-full border-2 border-indigo-700/50 border-t-indigo-500 animate-spin mx-auto" />
                    <p className="text-zinc-500 text-sm">
                      {statusMessage.startsWith("Error:") ? (
                        <>
                          {t("Error:")} {statusMessage.substring(6)}
                        </>
                      ) : (
                        t(statusMessage)
                      )}
                    </p>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── Bottom control bar ── */}
      <footer className="relative border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col items-center justify-center">
        <p className="text-xs text-slate-400 dark:text-slate-500 font-mono tracking-wide">
          {statusMessage.startsWith("Error:") ? (
            <>
              {t("Error:")} {statusMessage.substring(6)}
            </>
          ) : (
            t(statusMessage)
          )}
        </p>
        {sessionStatus === "processing" && (
          <div className="w-full max-w-xs mt-2">
            <div className="h-0.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full animate-[progress_1.5s_ease-in-out_infinite]" />
            </div>
          </div>
        )}
      </footer>

      {/* Keyframe animations */}
      <style>{`
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        @keyframes audioWave {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(2.5); }
        }
        @keyframes progress {
          0% { width: 0%; margin-left: 0; }
          50% { width: 70%; }
          100% { width: 10%; margin-left: 90%; }
        }
        @keyframes ripple {
          0% { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      `}</style>
    </div>
  );
}
