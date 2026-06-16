"use client";

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from "react";
import { getInterviewsAction, getLatestActiveInterviewAction, clearInterviewMessagesAction } from "@/app/admin/interviews/actions";

export type ConnectionStatus = "idle" | "connecting" | "connected" | "starting_record" | "recording" | "transcribing";
export type PermissionStatus = "prompt" | "granted" | "denied" | "checking";

export interface InterviewDetail {
  id: number;
  uuid: string;
  status: string;
  candidate: {
    id: number;
    full_name: string;
    email: string;
  } | null;
  job_profile: {
    id: number;
    title: string;
    description: string | null;
  } | null;
}

interface DebugDashboardContextType {
  permissionStatus: PermissionStatus;
  interviewUuid: string;
  setInterviewUuid: (uuid: string) => void;
  status: ConnectionStatus;
  statusMessage: string;
  transcription: string;
  setTranscription: (text: string) => void;
  aiResponse: string;
  setAiResponse: (text: string) => void;
  isSpeaking: boolean;
  logs: string[];
  setLogs: React.Dispatch<React.SetStateAction<string[]>>;
  isFetchingUuid: boolean;
  interviews: InterviewDetail[];
  selectedInterview: InterviewDetail | null;
  setSelectedInterview: (interview: InterviewDetail | null) => void;
  isFetchingInterviews: boolean;
  fetchInterviews: () => Promise<void>;
  addLog: (message: string) => void;
  requestPermission: () => Promise<void>;
  fetchLatestUuid: () => Promise<void>;
  connectSession: () => Promise<void>;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  resetTest: () => void;
  clearAll: () => Promise<void>;
  mediaStream: MediaStream | null;
}

const DebugDashboardContext = createContext<DebugDashboardContextType | undefined>(undefined);

export function DebugDashboardProvider({ children }: { children: React.ReactNode }) {
  const [permissionStatus, setPermissionStatus] = useState<PermissionStatus>("checking");
  const [interviewUuid, setInterviewUuid] = useState("");
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [statusMessage, setStatusMessage] = useState("");
  const [transcription, setTranscription] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [isFetchingUuid, setIsFetchingUuid] = useState(false);
  const [interviews, setInterviews] = useState<InterviewDetail[]>([]);
  const [selectedInterview, setSelectedInterview] = useState<InterviewDetail | null>(null);
  const [isFetchingInterviews, setIsFetchingInterviews] = useState(false);
  const [mediaStream, setMediaStream] = useState<MediaStream | null>(null);
  // Refs for Web API objects
  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  // Refs for server TTS audio queue
  const audioQueueRef = useRef<string[]>([]);
  const isPlayingAudioRef = useRef(false);
  const currentAudioRef = useRef<HTMLAudioElement | null>(null);

  // Helper to convert base64 MP3 to a valid Object URL
  const mp3Base64ToBlobUrl = (base64Str: string) => {
    try {
      const binaryString = window.atob(base64Str);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'audio/mp3' });
      return URL.createObjectURL(blob);
    } catch (err) {
      console.error("Error creating Blob from MP3 base64:", err);
      return "";
    }
  };

  // Process the server TTS audio queue sequentially
  const processServerAudioQueue = () => {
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
      processServerAudioQueue();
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
      }
      processServerAudioQueue();
    };

    audio.onerror = (e) => {
      console.error("Audio playback error:", e);
      isPlayingAudioRef.current = false;
      currentAudioRef.current = null;
      URL.revokeObjectURL(audioUrl);
      setIsSpeaking(false);
      processServerAudioQueue();
    };

    audio.play().catch((err) => {
      console.error("Failed to play audio:", err);
      isPlayingAudioRef.current = false;
      currentAudioRef.current = null;
      URL.revokeObjectURL(audioUrl);
      setIsSpeaking(false);
      processServerAudioQueue();
    });
  };

  // Stop and cancel speech synthesis (server queue only)
  const stopSpeech = () => {
    if (currentAudioRef.current) {
      currentAudioRef.current.pause();
      currentAudioRef.current = null;
    }
    audioQueueRef.current = [];
    isPlayingAudioRef.current = false;
    setIsSpeaking(false);
  };

  // Helper to push a logs message
  const addLog = useCallback((message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs((prev) => [...prev, `[${timestamp}] ${message}`]);
  }, []);

  // Check initial permission
  useEffect(() => {
    const checkDevicesPermissionDirectly = async () => {
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const hasMic = devices.some((device) => device.kind === "audioinput");
        const hasCam = devices.some((device) => device.kind === "videoinput");
        if (hasMic && hasCam) {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
          stream.getTracks().forEach((track) => track.stop());
          setPermissionStatus("granted");
        } else {
          setPermissionStatus("denied");
        }
      } catch {
        setPermissionStatus("prompt");
      }
    };

    if (typeof window !== "undefined" && navigator.permissions && navigator.permissions.query) {
      Promise.all([
        navigator.permissions.query({ name: "microphone" as PermissionName }),
        navigator.permissions.query({ name: "camera" as PermissionName }),
      ])
        .then(([micResult, camResult]) => {
          const updateStatus = () => {
            if (micResult.state === "granted" && camResult.state === "granted") {
              setPermissionStatus("granted");
            } else if (micResult.state === "denied" || camResult.state === "denied") {
              setPermissionStatus("denied");
            } else {
              setPermissionStatus("prompt");
            }
          };
          updateStatus();
          micResult.onchange = updateStatus;
          camResult.onchange = updateStatus;
        })
        .catch(() => {
          void checkDevicesPermissionDirectly();
        });
    } else {
      void checkDevicesPermissionDirectly();
    }
  }, []);

  const requestPermission = async () => {
    setPermissionStatus("checking");
    try {
      addLog("Requesting microphone and camera access...");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      stream.getTracks().forEach((track) => track.stop());
      setPermissionStatus("granted");
      addLog("Microphone and camera access GRANTED.");
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setPermissionStatus("denied");
      addLog(`Devices access DENIED: ${message}`);
    }
  };
  // Fetch latest active UUID
  const fetchLatestUuid = async () => {
    setIsFetchingUuid(true);
    addLog("Querying database for the latest active UUID...");
    try {
      const data = await getLatestActiveInterviewAction();
      setInterviewUuid(data.uuid);
      addLog(`UUID loaded successfully: ${data.uuid}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      addLog(`Error loading UUID: ${message}`);
      alert("No active interviews. Make sure to run the seed script ('seed.py') in the backend.");
    } finally {
      setIsFetchingUuid(false);
    }
  };

  // Fetch list of active interviews
  const fetchInterviews = useCallback(async () => {
    setIsFetchingInterviews(true);
    addLog("Querying database for active interviews...");
    try {
      const data = await getInterviewsAction({ status: "active", limit: 100 });
      const items: InterviewDetail[] = data.items || [];
      setInterviews(items);
      addLog(`Loaded ${items.length} active interviews.`);
      
      // Auto-select the first active interview if available
      if (items.length > 0) {
        setSelectedInterview(items[0]);
        setInterviewUuid(items[0].uuid);
      } else {
        setSelectedInterview(null);
        setInterviewUuid("");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      addLog(`Error fetching interviews: ${message}`);
    } finally {
      setIsFetchingInterviews(false);
    }
  }, [addLog, setInterviewUuid]);

  // Fetch interviews automatically when permission is granted
  useEffect(() => {
    if (permissionStatus === "granted") {
      const timer = setTimeout(() => {
        void fetchInterviews();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [permissionStatus, fetchInterviews]);
  const connectSession = async () => {
    if (!interviewUuid.trim()) {
      alert("Please enter an active interview UUID.");
      return;
    }

    addLog(`Initiating WebSocket connection for interview: ${interviewUuid} with TTS mode: server`);
    setStatus("connecting");
    setTranscription("");
    setAiResponse("");
    setStatusMessage("Opening communication channel...");

    try {
      addLog(`Requesting microphone and camera stream for live video preview...`);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
      streamRef.current = stream;
      setMediaStream(stream);
      addLog("Microphone and camera stream obtained successfully.");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      addLog(`Failed to acquire microphone/camera: ${errMsg}`);
      alert(`Could not start video preview: ${errMsg}`);
      return;
    }

    addLog(`Initiating WebSocket connection for interview: ${interviewUuid} with video/webm mime type`);
    setStatus("connecting");
    setTranscription("");
    setAiResponse("");
    setStatusMessage("Opening communication channel...");

    try {
      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${wsProtocol}//${window.location.host}/api/interviews/ws/${interviewUuid}?tts_mode=server&mime_type=video/webm`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        addLog("WebSocket connection established. Sending START signal to initiate interview...");
        setStatus("connecting"); // Wait for the welcome question
        setStatusMessage("Connected. AI is generating question...");
        if (process.env.NODE_ENV !== "production") {
          console.log("[WS SENT] START");
        }
        ws.send("START");
      };

      ws.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === "audio") {
          addLog(`[WS RECEIVED] {"type":"audio","audio":"[BASE64_TRUNCATED]"}`);
        } else {
          addLog(`[WS RECEIVED] ${JSON.stringify(message)}`);
        }

        if (process.env.NODE_ENV !== "production") {
          if (message.type === "audio") {
            console.log(`[WS RECEIVED] {"type":"audio","audio":"[BASE64_TRUNCATED]"}`);
          } else {
            console.log(`[WS RECEIVED]`, message);
          }
        }

        if (message.type === "status") {
          setStatusMessage(message.message);
          // Only change status to transcribing if we were not already recording or connecting
          if (wsRef.current && status !== "recording" && status !== "connecting") {
            setStatus("transcribing");
          }
        } else if (message.type === "transcription") {
          setTranscription(message.text);
        } else if (message.type === "chunk") {
          setStatusMessage("Generating response...");
          setAiResponse((prev) => prev + message.text);
        } else if (message.type === "audio") {
          addLog(`[TTS RECEIVED] Neural voice chunk received.`);
          audioQueueRef.current.push(message.audio);
          processServerAudioQueue();
        } else if (message.type === "done") {
          setStatus("connected");
          setStatusMessage("AI finished. Ready for your response.");
          addLog("LLM streaming completed.");
        } else if (message.type === "end") {
          addLog("[SERVER END] AI requested to end the interview. Closing connection.");
          setStatusMessage("Entrevista finalizada. Conexión cerrada.");
          if (wsRef.current) {
            wsRef.current.close();
            wsRef.current = null;
          }
          setStatus("idle");
        } else if (message.type === "error") {
          addLog(`[SERVER ERROR] ${message.message}`);
          setStatusMessage(`Error: ${message.message}`);
          setStatus("idle");
        }
      };

      ws.onclose = (event) => {
        addLog(`Connection closed. Code: ${event.code}. Reason: ${event.reason || "None"}`);
        stopMicrophone();
        setStatus("idle");
      };

      ws.onerror = () => {
        addLog(`WebSocket error.`);
        setStatus("idle");
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      addLog(`Error initializing connection: ${errMsg}`);
      setStatus("idle");
    }
  };

  const startRecording = async () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      alert("Session is not connected. Please connect first.");
      return;
    }
    if (!streamRef.current) {
      alert("Microphone/Camera stream is not active. Please reconnect.");
      return;
    }

    stopSpeech();
    setTranscription("");
    setStatus("starting_record");
    setStatusMessage("Iniciando grabación de video...");

    try {
      addLog("Initializing MediaRecorder (video/webm) on continuous stream...");
      const mediaRecorder = new MediaRecorder(streamRef.current, {
        mimeType: "video/webm",
      });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0 && wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          if (process.env.NODE_ENV !== "production") {
            console.log(`[WS SENT] Binary chunk of ${event.data.size} bytes`);
          }
          wsRef.current.send(event.data);
          addLog(`[STREAM] Sent binary chunk of ${event.data.size} bytes.`);
        }
      };

      mediaRecorder.onstop = () => {
        // Keep streamRef active so camera preview remains alive!
        setAiResponse(""); // Clear AI response when candidate sends their video response
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          addLog("MediaRecorder stopped. Sending 'DONE' signal to start transcription...");
          if (process.env.NODE_ENV !== "production") {
            console.log("[WS SENT] DONE");
          }
          wsRef.current.send("DONE");
          setStatus("transcribing");
          setStatusMessage("Processing video...");
        } else {
          setStatus("idle");
        }
      };

      mediaRecorder.onstart = () => {
        setStatus("recording");
        setStatusMessage("¡Habla ahora! Grabando video...");
        addLog("MediaRecorder started recording video. Candidate can speak now.");
      };

      mediaRecorder.start(250);
      addLog("Recording started successfully...");
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      addLog(`Error starting MediaRecorder: ${errMsg}`);
      setStatus("connected");
    }
  };

  const stopRecording = () => {
    addLog("Stopping recording...");
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const stopMicrophone = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setMediaStream(null);
  };

  const resetTest = () => {
    addLog("Resetting test. Disconnecting sockets...");
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    stopMicrophone();
    stopSpeech();
    setTranscription("");
    setAiResponse("");
    setStatusMessage("");
    setStatus("idle");
    addLog("Ready to start a new test.");
  };

  const clearAll = async () => {
    stopSpeech();
    setTranscription("");
    setAiResponse("");
    setStatusMessage("");
    setLogs([]);
    addLog("Fields and operation logs cleared in UI.");

    if (interviewUuid) {
      addLog(`Sending request to delete database messages for interview: ${interviewUuid}...`);
      try {
        await clearInterviewMessagesAction(interviewUuid);
        addLog("Database messages deleted successfully.");
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        addLog(`Failed to clear database messages: ${msg}`);
      }
    }
  };

  return (
    <DebugDashboardContext.Provider
      value={{
        permissionStatus,
        interviewUuid,
        setInterviewUuid,
        status,
        statusMessage,
        transcription,
        setTranscription,
        aiResponse,
        setAiResponse,
        isSpeaking,
        logs,
        setLogs,
        isFetchingUuid,
        interviews,
        selectedInterview,
        setSelectedInterview,
        isFetchingInterviews,
        fetchInterviews,
        addLog,
        requestPermission,
        fetchLatestUuid,
        connectSession,
        startRecording,
        stopRecording,
        resetTest,
        clearAll,
        mediaStream,
      }}
    >
      {children}
    </DebugDashboardContext.Provider>
  );
}

export function useDebugDashboard() {
  const context = useContext(DebugDashboardContext);
  if (!context) {
    throw new Error("useDebugDashboard must be used within a DebugDashboardProvider");
  }
  return context;
}
