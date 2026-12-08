"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, CheckCircle2, XCircle, SkipForward, Power, AlertTriangle, ShieldAlert, Mic, Volume2, Send } from "lucide-react";
import { toast } from "sonner";
// Manual control only - no automatic turn detection needed
// import { TIMING } from "@/lib/interview/turnDetection"; // Not needed for manual control

// Dynamically import the visualizer to avoid SSR issues with Three.js
const AudioWaveVisualizer = dynamic(
  () => import("@/components/interview/AudioWaveVisualizer"),
  { ssr: false, loading: () => <div className="w-full h-full bg-slate-900/50 animate-pulse rounded-2xl" /> }
);

interface InterviewState {
  status: "loading" | "ready" | "interviewing" | "completed" | "terminated";
  questionNumber: number;
  currentQuestion: string;
  questions: string[];
  answers: string[];
  scores: number[];
  evaluations: AnswerInsight[];
  difficultyLevel: string;
  isListening: boolean;
  isSpeaking: boolean;
  overallScore: number | null;
  cvAccuracy: number | null;
  botSubtitle: string;
  userSubtitle: string;
  questionAttempts: number;
  questionStartTime: number;
  transcriptionFailures?: number;
  finalNarrative?: string;
  // Enhanced state for guardrails
  offTopicStrikes: number;
  maxStrikes: number;
  currentPhase: string;
  endReason?: string;
  sessionId?: string;
  keyClaims?: { claim: string; category: string }[];
  contradictions?: { claimA: string; claimB: string }[];
  // Transcript tracking
  questionTimestamps?: number[]; // Track when each question was asked
}

interface AnswerInsight {
  explanation: string;
  strengths: string[];
  gaps: string[];
  followUps: string[];
  experienceSignals: string;
  cheatingRisk?: {
    aiGeneratedRisk: number;
    readingRisk: number;
    genericAnswerRisk: number;
    overallRisk: number;
    indicators: string[];
    confidence: number;
  };
}

export default function InterviewPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [interviewState, setInterviewState] = useState<InterviewState>({
    status: "loading",
    questionNumber: 0,
    currentQuestion: "",
    questions: [],
    answers: [],
    scores: [],
    evaluations: [],
    difficultyLevel: "medium",
    isListening: false,
    isSpeaking: false,
    overallScore: null,
    cvAccuracy: null,
    botSubtitle: "",
    userSubtitle: "",
    questionAttempts: 0,
    questionStartTime: 0,
    finalNarrative: "",
    // Enhanced state
    offTopicStrikes: 0,
    maxStrikes: 3,
    currentPhase: "INTRO",
  });

  const [profileData, setProfileData] = useState<any>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  
  const profileDataRef = useRef<any>(null);
  const speechRecognitionRef = useRef<any>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const currentAnswerRef = useRef<string>("");
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isProcessingRef = useRef<boolean>(false);
  const interviewStateRef = useRef<InterviewState | null>(null);
  const noAnswerTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioQueueRef = useRef<HTMLAudioElement[]>([]);
  const lastSpeechTimeRef = useRef<number>(0);
  const audioAnalyserRef = useRef<AnalyserNode | null>(null);
  const audioLevelIntervalRef = useRef<NodeJS.Timeout | null>(null);
  
  // Manual control - track transcript for database storage
  const transcriptHistoryRef = useRef<Array<{ text: string; timestamp: number; isFinal: boolean }>>([]);
  const turnCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [listeningStatus, setListeningStatus] = useState<string>("Listening...");

  // Manual control only - no automatic turn detection
  // Users must click "Submit Answer" button to finalize their response
  const startTurnDetectionCheck = useCallback(() => {
    // Clear any existing check interval
    if (turnCheckIntervalRef.current) {
      clearInterval(turnCheckIntervalRef.current);
    }

    // Only update status messages - no auto-finalization
    turnCheckIntervalRef.current = setInterval(() => {
      if (isProcessingRef.current) {
        // Already processing, stop checking
        if (turnCheckIntervalRef.current) {
          clearInterval(turnCheckIntervalRef.current);
          turnCheckIntervalRef.current = null;
        }
        return;
      }

      const now = Date.now();
      const silenceDuration = now - lastSpeechTimeRef.current;
      const transcript = currentAnswerRef.current.trim();

      // Update status message to guide user
      if (transcript.length > 0) {
        setListeningStatus("Click 'Submit Answer' when you're done speaking.");
      } else {
        setListeningStatus("Listening... Speak your answer, then click 'Submit Answer'.");
      }
    }, 500); // Check less frequently since we're not auto-finalizing
  }, []);

  // Cleanup turn detection on unmount
  useEffect(() => {
    return () => {
      if (turnCheckIntervalRef.current) {
        clearInterval(turnCheckIntervalRef.current);
      }
    };
  }, []);

  // Check authentication
  useEffect(() => {
    if (sessionStatus === "loading") return;
    if (!session || (session.user as any)?.role !== "PROVIDER") {
      toast.error("You must be logged in as an expert to take the interview");
      router.push("/login");
      return;
    }
    loadProfileData();
  }, [session, sessionStatus, router]);

  // Initialize audio context for playback
  useEffect(() => {
    if (typeof window !== "undefined" && !audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  }, []);

  const loadProfileData = async () => {
    try {
      const response = await fetch("/api/interview/profile");
      if (!response.ok) {
        throw new Error("Failed to load profile data");
      }
      const data = await response.json();
      if (!data.interviewData) {
        throw new Error("No interview data in response");
      }
      console.log("Profile data loaded successfully", {
        hasName: !!data.interviewData.name,
        hasCvText: !!data.interviewData.cvText,
        hasBio: !!data.interviewData.bio,
      });
      setProfileData(data.interviewData);
      profileDataRef.current = data.interviewData;
      setInterviewState((prev) => ({ ...prev, status: "ready" }));
    } catch (error) {
      console.error("Error loading profile:", error);
      toast.error("Failed to load your profile data");
      setInterviewState((prev) => ({ ...prev, status: "ready" }));
    }
  };

  const speak = async (
    text: string,
    options?: {
      fireAndForget?: boolean;
      timeoutMs?: number;
    }
  ): Promise<void> => {
    try {
      // Set speaking state but don't show subtitles yet
      setInterviewState((prev) => ({ ...prev, isSpeaking: true, botSubtitle: "" }));

      // Call TTS API first with timeout
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 15000);
      const response = await fetch("/api/interview/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      }).catch((err) => {
        console.error("TTS fetch failed:", err);
        return null;
      });
      clearTimeout(timeout);

      if (!response || !response.ok) {
        throw new Error("Failed to generate speech");
      }

      const data = await response.json();
      const audioDataUrl = data.audioDataUrl;

      // Play the audio and sync subtitles with playback
      const playPromise = new Promise<void>((resolve) => {
        const audio = new Audio(audioDataUrl);
        audioQueueRef.current.push(audio);

        // Calculate timing for word-by-word display
        const words = text.split(" ");
        let currentWordIndex = 0;
        let wordTimer: NodeJS.Timeout | null = null;
        let audioLevelTimer: NodeJS.Timeout | null = null;

        // Simulate audio levels for TTS playback (since we can't analyze the audio directly)
        const startAudioLevelSimulation = () => {
          audioLevelTimer = setInterval(() => {
            // Create a natural-looking audio level pattern
            const baseLevel = 0.4 + Math.random() * 0.3;
            const variation = Math.sin(Date.now() * 0.01) * 0.15;
            setAudioLevel(Math.min(1, Math.max(0, baseLevel + variation)));
          }, 50);
        };

        const stopAudioLevelSimulation = () => {
          if (audioLevelTimer) {
            clearInterval(audioLevelTimer);
            audioLevelTimer = null;
          }
          setAudioLevel(0);
        };

        // Start subtitle display when audio starts playing
        audio.onplay = () => {
          startAudioLevelSimulation();
          // Start showing subtitles word by word - faster display
          wordTimer = setInterval(() => {
            if (currentWordIndex < words.length) {
              const displayedText = words.slice(0, currentWordIndex + 1).join(" ");
              setInterviewState((prev) => ({ ...prev, botSubtitle: displayedText }));
              currentWordIndex++;
            } else {
              if (wordTimer) {
                clearInterval(wordTimer);
                wordTimer = null;
              }
            }
          }, 80); // Fixed 80ms per word for faster, consistent display
        };

        audio.onended = () => {
          if (wordTimer) {
            clearInterval(wordTimer);
          }
          stopAudioLevelSimulation();
          setInterviewState((prev) => ({
            ...prev,
            isSpeaking: false,
            botSubtitle: text, // Show full text when done
          }));
          // Remove from queue
          audioQueueRef.current = audioQueueRef.current.filter((a) => a !== audio);
          resolve();
        };

        audio.onerror = () => {
          if (wordTimer) {
            clearInterval(wordTimer);
          }
          stopAudioLevelSimulation();
          setInterviewState((prev) => ({
            ...prev,
            isSpeaking: false,
            botSubtitle: text,
          }));
          audioQueueRef.current = audioQueueRef.current.filter((a) => a !== audio);
          resolve();
        };

        audio.play().catch((error) => {
          console.error("Error playing audio:", error);
          if (wordTimer) {
            clearInterval(wordTimer);
          }
          stopAudioLevelSimulation();
          setInterviewState((prev) => ({
            ...prev,
            isSpeaking: false,
            botSubtitle: text,
          }));
          audioQueueRef.current = audioQueueRef.current.filter((a) => a !== audio);
          resolve();
        });
      });

      if (options?.fireAndForget) {
        // Don't await full playback; resolve after scheduling
        void playPromise;
        return;
      }

      return playPromise;
    } catch (error) {
      console.error("Error in speak function:", error);
      setInterviewState((prev) => ({
        ...prev,
        isSpeaking: false,
        botSubtitle: text,
      }));
    }
  };

  const startListening = async (preserveAnswer: boolean = false) => {
    try {
      // Check if Web Speech API is available
      if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
        toast.error("Speech recognition is not supported in your browser");
        return;
      }

      // Set up audio level monitoring from microphone
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStreamRef.current = stream;
        
        const audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        audioContextRef.current = audioContext;
        
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        audioAnalyserRef.current = analyser;
        
        // Start monitoring audio levels - capture ambient noise too
        // This helps visualize that the mic is working even during silence
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        audioLevelIntervalRef.current = setInterval(() => {
          if (audioAnalyserRef.current) {
            audioAnalyserRef.current.getByteFrequencyData(dataArray);
            // Calculate average but also check for any significant audio activity
            const average = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
            // Lower threshold to show ambient noise (normalized to 0-1)
            // This makes it clear the mic is picking up sound, even if it's just background noise
            const normalizedLevel = Math.min(1, average / 100); // Lower divisor = more sensitive
            setAudioLevel(Math.max(0.05, normalizedLevel)); // Minimum level to show mic is active
          }
        }, 50);
      } catch (micError) {
        console.warn("Could not access microphone for audio level visualization:", micError);
      }

      // Use Web Speech API for real-time transcription
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = "en-US";
      // Improve transcription quality - don't filter out ambient noise as aggressively
      // The browser will handle noise suppression, but we want to capture everything

      recognition.onresult = (event: any) => {
        if (isProcessingRef.current) return;

        let interimTranscript = "";
        let finalTranscript = "";

        // Process all results to capture everything, including during long speech
        // This includes ambient noise that gets transcribed (better than missing it)
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result || !result[0]) continue;
          
          const transcript = result[0].transcript;
          const confidence = result[0].confidence || 0;
          
          // Accept all transcripts, even low confidence ones (might be ambient noise or unclear speech)
          // We'll let the user review and submit manually if needed
          if (result.isFinal) {
            finalTranscript += transcript + " ";
          } else {
            // Include interim results even if confidence is low
            interimTranscript += transcript;
          }
        }

        const now = Date.now();

        // Update current answer with final transcript (preserve existing content)
        if (finalTranscript.trim().length > 0) {
          lastSpeechTimeRef.current = now;
          
          // Append new final transcript to existing answer (don't replace)
          // This ensures we capture everything, including during pauses
          currentAnswerRef.current = (currentAnswerRef.current + " " + finalTranscript).trim();
          
          // Store in transcript history for database
          transcriptHistoryRef.current.push({
            text: finalTranscript.trim(),
            timestamp: now,
            isFinal: true,
          });
          
          // Update user subtitle with both final and interim
          setInterviewState((prev) => ({
            ...prev,
            userSubtitle: currentAnswerRef.current + (interimTranscript ? " " + interimTranscript : ""),
          }));

          // Clear any existing silence timer - user is speaking
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
          
          // Update status to guide user
          setListeningStatus("Click 'Submit Answer' when you're done speaking.");
          
          // Start status check (no auto-finalization)
          startTurnDetectionCheck();
          
        } else if (interimTranscript.trim().length > 0) {
          // Show interim results (user is actively speaking)
          // Even if it's just ambient noise, we show it so user can see what's being captured
          lastSpeechTimeRef.current = now;
          
          // Clear any existing silence timer
          if (silenceTimerRef.current) {
            clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = null;
          }
          
          setListeningStatus("Click 'Submit Answer' when you're done speaking.");
          
          // Show interim transcript - user can review
          setInterviewState((prev) => ({
            ...prev,
            userSubtitle: currentAnswerRef.current + " " + interimTranscript,
          }));
          
          // Start status check
          startTurnDetectionCheck();
        }
      };

      recognition.onerror = (event: any) => {
        // "aborted" often fires when we restart or browser pauses mic; treat as soft warning
        if (event?.error === "aborted") {
          console.warn("Speech recognition aborted, restarting...");
          if (interviewStateRef.current?.isListening && !isProcessingRef.current) {
            // Preserve subtitle before restarting
            const preservedSubtitle = interviewStateRef.current.userSubtitle || currentAnswerRef.current;
            setTimeout(() => {
              try {
                recognition.start();
                // Restore subtitle if it was cleared during restart
                if (preservedSubtitle && preservedSubtitle.trim().length > 0) {
                  setInterviewState((prev) => ({
                    ...prev,
                    userSubtitle: preservedSubtitle,
                  }));
                }
              } catch (e) {
                // ignore re-start race
              }
            }, 150);
          }
          return;
        }
        
        // "no-speech" is a benign error that occurs when no speech is detected
        // This is normal during silence periods (thinking, pauses) and shouldn't be logged as an error
        // We want to allow these silences so users can think
        if (event?.error === "no-speech") {
          // Silently handle - this is expected behavior during silence/thinking
          // Don't restart recognition on no-speech - let the user continue thinking
          return;
        }
        
        // "audio-capture" and "network" errors can occur during long speech
        // Try to restart recognition to continue capturing
        if (event?.error === "audio-capture" || event?.error === "network") {
          console.warn(`Speech recognition ${event.error} error, attempting to restart...`);
          if (interviewStateRef.current?.isListening && !isProcessingRef.current) {
            // Preserve subtitle before restarting
            const preservedSubtitle = interviewStateRef.current.userSubtitle || currentAnswerRef.current;
            setTimeout(() => {
              try {
                recognition.start();
                // Restore subtitle if it was cleared during restart
                if (preservedSubtitle && preservedSubtitle.trim().length > 0) {
                  setInterviewState((prev) => ({
                    ...prev,
                    userSubtitle: preservedSubtitle,
                  }));
                }
              } catch (e) {
                // ignore re-start race
              }
            }, 300);
          }
          return;
        }
        
        // Log other errors but don't block the interview
        console.error("Speech recognition error:", event.error);
      };

      recognition.onend = () => {
        // Restart recognition if we're still listening
        // IMPORTANT: Don't clear currentAnswerRef or userSubtitle - preserve transcript during long speech
        if (interviewStateRef.current?.isListening && !isProcessingRef.current) {
          // Preserve the current subtitle state before restarting
          const preservedSubtitle = interviewStateRef.current.userSubtitle || currentAnswerRef.current;
          
          // Don't reset lastSpeechTimeRef - user might still be speaking
          // This prevents premature silence detection when recognition restarts
          
          setTimeout(() => {
            try {
              recognition.start();
              // Restore subtitle if it was cleared during restart
              if (preservedSubtitle && preservedSubtitle.trim().length > 0) {
                setInterviewState((prev) => ({
                  ...prev,
                  userSubtitle: preservedSubtitle,
                }));
              }
            } catch (e) {
              // Already started, ignore
            }
          }, 150);
        }
      };

      // Store recognition instance for cleanup
      speechRecognitionRef.current = recognition;

      // Only clear answer if starting fresh (not preserving after error)
      if (!preserveAnswer) {
        currentAnswerRef.current = "";
        setInterviewState((prev) => ({
          ...prev,
          isListening: true,
          userSubtitle: "",
        }));
      } else {
        // Preserve existing answer and subtitle when restarting after error
        setInterviewState((prev) => ({
          ...prev,
          isListening: true,
          // Keep existing userSubtitle to show preserved answer
        }));
      }
      
      // Reset state for new question
      lastSpeechTimeRef.current = Date.now();
      transcriptHistoryRef.current = []; // Clear transcript history for new question
      setListeningStatus("Listening... Speak your answer, then click 'Submit Answer'.");

      // Start recognition - this will capture ambient noise and all audio
      recognition.start();
    } catch (error) {
      console.error("Error starting speech recognition:", error);
      toast.error("Failed to start speech recognition. Please allow microphone access.");
      setInterviewState((prev) => ({ ...prev, isListening: false }));
    }
  };

  // transcribeAudio is no longer needed - using Web Speech API directly in startListening

  const stopListening = () => {
    // Stop speech recognition
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch (e) {
        // Already stopped, ignore
      }
      speechRecognitionRef.current = null;
    }
    
    // Stop audio stream
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }

    // Stop audio level monitoring
    if (audioLevelIntervalRef.current) {
      clearInterval(audioLevelIntervalRef.current);
      audioLevelIntervalRef.current = null;
    }
    audioAnalyserRef.current = null;
    setAudioLevel(0);

    // Clear silence timer
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    // Clear turn detection interval
    if (turnCheckIntervalRef.current) {
      clearInterval(turnCheckIntervalRef.current);
      turnCheckIntervalRef.current = null;
    }

    setInterviewState((prev) => ({ ...prev, isListening: false }));
  };

  const startInterview = async () => {
    if (!profileData) {
      toast.error("Profile data not loaded");
      return;
    }

    setInterviewState((prev) => ({
      ...prev,
      status: "interviewing",
      questionNumber: 1,
    }));

    // Start with a greeting, wait for it to finish, then go to first question
    await speak(
      "Hi! Let's get started. I'll ask about 12 questions about your experience.",
      { fireAndForget: false, timeoutMs: 12000 }
    ).catch(() => {});

    await new Promise((resolve) => setTimeout(resolve, 400));
    await askQuestion(1, "medium", [], [], { rephrase: false });
  };

  const askQuestion = async (
    questionNum: number,
    difficulty: string,
    prevQuestions: string[],
    prevAnswers: string[],
    options?: {
      rephrase?: boolean;
      rephraseReason?: string;
      replaceLast?: boolean;
      followUpHint?: string;
    }
  ) => {
    if (isProcessingRef.current) return;

    // Use ref to get latest profile data, fallback to state if ref is null
    let currentProfileData = profileDataRef.current;
    if (!currentProfileData) {
      // Try to get from state as fallback
      currentProfileData = profileData;
      if (currentProfileData) {
        // Update ref if state has it
        profileDataRef.current = currentProfileData;
      }
    }

    // If still missing, try to reload it
    if (!currentProfileData) {
      console.warn("Profile data missing, attempting to reload...");
      try {
        await loadProfileData();
        // Wait a bit for the data to load
        await new Promise((resolve) => setTimeout(resolve, 500));
        currentProfileData = profileDataRef.current || profileData;
      } catch (error) {
        console.error("Failed to reload profile data:", error);
      }
    }

    if (!currentProfileData) {
      console.error("Profile data is missing when trying to ask question", {
        refValue: profileDataRef.current,
        stateValue: profileData,
      });
      toast.error("Profile data not loaded. Please refresh the page.");
      setInterviewState((prev) => ({ ...prev, isSpeaking: false }));
      isProcessingRef.current = false;
      return;
    }

    try {
      const response = await fetch("/api/interview/question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileData: currentProfileData,
          questionNumber: questionNum,
          previousQuestions: prevQuestions || [],
          previousAnswers: prevAnswers || [],
          difficultyLevel: difficulty || "medium",
          rephrase: options?.rephrase || false,
          rephraseReason: options?.rephraseReason || "",
          followUpHint: options?.followUpHint || "",
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMessage = errorData.error || `HTTP ${response.status}: ${response.statusText}`;
        console.error("Question API error:", errorData);
        throw new Error(errorMessage);
      }

      const data = await response.json();
      const question = data.question;

      const newQuestions = options?.replaceLast
        ? [...prevQuestions.slice(0, -1), question]
        : [...prevQuestions, question];

      const questionTimestamp = Date.now();
      setInterviewState((prev) => ({
        ...prev,
        currentQuestion: question,
        questions: newQuestions,
        questionNumber: questionNum,
        difficultyLevel: data.difficultyLevel || difficulty,
        botSubtitle: "",
        questionAttempts: 0,
        questionStartTime: questionTimestamp,
        questionTimestamps: [...(prev.questionTimestamps || []), questionTimestamp],
      }));

      // Speak the question
      await speak(question);

      // Auto-start listening after bot finishes speaking
      await new Promise((resolve) => setTimeout(resolve, 500));
      startListening();

      // No automatic rephrasing timer - bot will only rephrase if user explicitly asks
    } catch (error) {
      console.error("Error asking question:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to generate question";
      toast.error(`Failed to generate question: ${errorMessage}`);
      setInterviewState((prev) => ({ ...prev, isSpeaking: false }));
      // Reset processing flag so user can try again
      isProcessingRef.current = false;
    }
  };

  // Keep interview state ref in sync
  useEffect(() => {
    interviewStateRef.current = interviewState;
  }, [interviewState]);

  // Keep profile data ref in sync
  useEffect(() => {
    profileDataRef.current = profileData;
  }, [profileData]);

  // Listen for process answer event
  useEffect(() => {
    const handleProcessAnswer = async () => {
      await processAnswer();
    };

    window.addEventListener("processAnswer", handleProcessAnswer);
    return () => {
      window.removeEventListener("processAnswer", handleProcessAnswer);
    };
  }, []);

  const processAnswer = async () => {
    if (isProcessingRef.current) return;
    
    const state = interviewStateRef.current;
    if (!state) return;

    const answer = currentAnswerRef.current.trim();
    const wordCount = answer.split(/\s+/).filter(Boolean).length;
    
      // Require only a very small answer before processing so we don't get "stuck"
      // This also allows short / noisy inputs to still advance the interview after a brief pause
      // Reduced threshold to allow even single words if user manually submitted
      if (!answer || answer.length < 1) {
        isProcessingRef.current = false;
        // Restart listening if it was stopped
        if (
          !interviewStateRef.current?.isListening &&
          interviewStateRef.current?.status === "interviewing"
        ) {
          startListening(true); // Preserve existing answer
        }
        return;
      }

    isProcessingRef.current = true;
    
    // Stop listening and clear all timers immediately
    stopListening();
    
    // Clear silence timer
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }

    // Check if user is explicitly asking for clarification or rephrasing
    // Only rephrase if user explicitly requests it - no automatic rephrasing
    const answerLower = answer.toLowerCase();
    const isAskingForClarification = 
      answerLower.includes("can you repeat") ||
      answerLower.includes("can you rephrase") ||
      answerLower.includes("what do you mean") ||
      answerLower.includes("i don't understand") ||
      answerLower.includes("i dont understand") ||
      answerLower.includes("could you clarify") ||
      answerLower.includes("can you clarify") ||
      answerLower.includes("what does that mean") ||
      answerLower.includes("i'm not sure what you mean") ||
      answerLower.includes("im not sure what you mean") ||
      answerLower.includes("can you say that again") ||
      answerLower.includes("say that again") ||
      answerLower.includes("repeat the question") ||
      answerLower.includes("rephrase the question") ||
      answerLower.includes("i didn't catch that") ||
      answerLower.includes("i didnt catch that") ||
      answerLower.includes("could you repeat that") ||
      answerLower.includes("pardon") ||
      answerLower.includes("what was the question");

    // Only rephrase if user explicitly asks for clarification
    if (isAskingForClarification) {
      isProcessingRef.current = false;
      await speak("Of course, let me rephrase that for you.");
      await new Promise((resolve) => setTimeout(resolve, 500));
      currentAnswerRef.current = "";
      setInterviewState((prev) => ({ ...prev, userSubtitle: "" }));
      await askQuestion(
        state.questionNumber,
        "easy",
        state.questions,
        state.answers,
        {
          rephrase: true,
          rephraseReason: "user requested clarification",
          replaceLast: true,
        }
      );
      return;
    }

    try {
      const currentProfileData = profileDataRef.current;
      if (!currentProfileData) {
        throw new Error("Profile data not available");
      }

      // Step 1: Check guardrails first
      const guardrailResponse = await fetch("/api/interview/check-relevance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: state.currentQuestion,
          answer: answer,
          phase: state.currentPhase,
          currentStrikes: state.offTopicStrikes,
        }),
      });

      if (guardrailResponse.ok) {
        const guardrailData = await guardrailResponse.json();
        
        // Handle off-topic response
        if (!guardrailData.isRelevant) {
          const newStrikes = guardrailData.newStrikeCount;
          
          setInterviewState((prev) => ({
            ...prev,
            offTopicStrikes: newStrikes,
          }));

          // Check if interview should end
          if (guardrailData.shouldEndInterview) {
            isProcessingRef.current = false;
            setInterviewState((prev) => ({
              ...prev,
              status: "terminated",
              endReason: "OFFTOPIC",
            }));
            await speak("I'm ending this interview due to repeated unrelated responses. Please maintain focus on interview questions in future sessions.");
            return;
          }

          // Speak the guardrail message and re-ask question
          if (guardrailData.guardrailMessage) {
            await speak(guardrailData.guardrailMessage);
            await new Promise((resolve) => setTimeout(resolve, 500));
            currentAnswerRef.current = "";
            setInterviewState((prev) => ({ ...prev, userSubtitle: "" }));
            isProcessingRef.current = false;
            startListening();
            return;
          }
        }
      }

      // Step 2: Evaluate the answer
      const response = await fetch("/api/interview/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profileData: currentProfileData,
          question: state.currentQuestion,
          answer: answer,
          questionNumber: state.questionNumber,
          previousQuestions: state.questions.slice(0, -1),
          previousAnswers: state.answers,
          currentDifficulty: state.difficultyLevel,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error("Answer evaluation error:", errorData);
        throw new Error(errorData.error || "Failed to evaluate answer");
      }

      const data = await response.json();
      const newScores = [...state.scores, data.score];
      const newAnswers = [...state.answers, answer];
      const newEvaluation: AnswerInsight = {
        explanation: data.explanation || "Answer evaluated",
        strengths: data.strengths || [],
        gaps: data.gaps || [],
        followUps: data.followUps || [],
        experienceSignals: data.experienceSignals || "",
        cheatingRisk: data.cheatingRisk,
      };
      const newEvaluations = [...state.evaluations, newEvaluation];
      const nextQuestionNumber = state.questionNumber + 1;

      setInterviewState((prev) => ({
        ...prev,
        answers: newAnswers,
        scores: newScores,
        evaluations: newEvaluations,
        difficultyLevel: data.nextDifficulty,
        userSubtitle: answer,
        questionAttempts: 0,
        currentPhase: data.phase || prev.currentPhase,
      }));

      // Clear current answer and reset attempts for next question
      currentAnswerRef.current = "";
      transcriptHistoryRef.current = []; // Clear transcript history for next question
      if (noAnswerTimerRef.current) {
        clearTimeout(noAnswerTimerRef.current);
        noAnswerTimerRef.current = null;
      }
      if (silenceTimerRef.current) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }

      // Check if we've answered 12 questions
      if (nextQuestionNumber > 12) {
        isProcessingRef.current = false;
        await completeInterview(newScores);
      } else {
        // Brief acknowledgment before next question
        await new Promise((resolve) => setTimeout(resolve, 800));
        
        // Set processing to false before asking next question
        // so askQuestion can proceed automatically
        isProcessingRef.current = false;
        
        await askQuestion(
          nextQuestionNumber,
          data.nextDifficulty,
          state.questions,
          newAnswers,
          { rephrase: false, followUpHint: data.followUps?.[0] }
        );
      }
    } catch (error) {
      console.error("Error processing answer:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to evaluate answer";
      toast.error(errorMessage);
      
      // If evaluation fails, preserve the answer and give user another chance
      // Don't clear the answer - user spoke and we captured it, just had an evaluation error
      isProcessingRef.current = false;
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      // Keep the current answer preserved - show it in subtitle so user knows it was captured
      const preservedAnswer = currentAnswerRef.current;
      setInterviewState((prev) => ({ 
        ...prev, 
        userSubtitle: preservedAnswer || prev.userSubtitle 
      }));
      
      // Restart listening to continue capturing (answer is preserved, can append more)
      if (state.status === "interviewing" && !state.isSpeaking) {
        startListening(true); // Preserve existing answer when restarting after error
      }
    } finally {
      isProcessingRef.current = false;
    }
  };

  const moveToNextQuestion = async (currentQuestionNum: number, score: number, answer: string) => {
    if (isProcessingRef.current) return;
    
    isProcessingRef.current = true;
    stopListening();
    
    if (noAnswerTimerRef.current) {
      clearTimeout(noAnswerTimerRef.current);
      noAnswerTimerRef.current = null;
    }

    const state = interviewStateRef.current;
    if (!state) {
      isProcessingRef.current = false;
      return;
    }

    const newScores = [...state.scores, score];
    const newAnswers = [...state.answers, answer];
    const newEvaluation: AnswerInsight = {
      explanation: score > 0 ? "Answered with limited relevance" : "No confident answer",
      strengths: [],
      gaps: ["Needs clearer response or practical detail"],
      followUps: ["Revisit fundamentals with simpler prompts"],
      experienceSignals: score > 0 ? "Partial signal" : "Insufficient signal",
    };
    const newEvaluations = [...state.evaluations, newEvaluation];
    const nextQuestionNumber = currentQuestionNum + 1;

    // Update state and wait for it to be reflected
    setInterviewState((prev) => ({
      ...prev,
      answers: newAnswers,
      scores: newScores,
      evaluations: newEvaluations,
      questionAttempts: 0,
      userSubtitle: answer,
      questionNumber: nextQuestionNumber, // Update question number
    }));

    currentAnswerRef.current = "";

    // Wait a bit for state to update
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Check if we've answered 12 questions
    if (nextQuestionNumber > 12) {
      isProcessingRef.current = false;
      await completeInterview(newScores);
    } else {
      // Brief pause before next question
      await new Promise((resolve) => setTimeout(resolve, 800));
      
      // Ensure profile data is available before asking next question
      let currentProfileData = profileDataRef.current || profileData;
      if (!currentProfileData) {
        console.warn("Profile data missing in moveToNextQuestion, attempting to reload...");
        try {
          await loadProfileData();
          await new Promise((resolve) => setTimeout(resolve, 500));
          currentProfileData = profileDataRef.current || profileData;
        } catch (error) {
          console.error("Failed to reload profile data:", error);
          toast.error("Failed to load profile data. Please refresh the page.");
          isProcessingRef.current = false;
          return;
        }
      }

      if (!currentProfileData) {
        console.error("Profile data still missing after reload attempt");
        toast.error("Profile data not available. Please refresh the page.");
        isProcessingRef.current = false;
        return;
      }

      // Set processing to false before asking next question
      // so askQuestion can proceed
      isProcessingRef.current = false;
      
      // Get fresh state after update
      const updatedState = interviewStateRef.current;
      if (updatedState) {
        await askQuestion(
          nextQuestionNumber,
          updatedState.difficultyLevel,
          updatedState.questions,
          newAnswers,
          { rephrase: false }
        );
      }
    }
  };

  const summarizeInterview = (evaluations: AnswerInsight[], overallScore: number) => {
    const strengths = Array.from(
      new Set(
        evaluations
          .flatMap((e) => e.strengths || [])
          .filter((s) => s && s.trim().length > 0)
      )
    ).slice(0, 3);

    const gaps = Array.from(
      new Set(
        evaluations
          .flatMap((e) => e.gaps || [])
          .filter((g) => g && g.trim().length > 0)
      )
    ).slice(0, 3);

    const signals = evaluations
      .map((e) => e.experienceSignals)
      .filter((s) => s && s.trim().length > 0)
      .slice(-3);

    const strengthText = strengths.length ? strengths.join("; ") : "Strengths not clearly established yet";
    const gapText = gaps.length ? gaps.join("; ") : "Gaps need further probing";
    const signalText = signals.length ? signals.join(" | ") : "Experience signal unclear";

    return `Overall score ${Math.round(overallScore)} suggests ${overallScore >= 75 ? "strong" : overallScore >= 55 ? "moderate" : "limited"} credibility. Strengths: ${strengthText}. Gaps: ${gapText}. Experience signals: ${signalText}.`;
  };

  const completeInterview = async (scores: number[], endReason: string = "NORMAL") => {
    const state = interviewStateRef.current;
    if (!state) return;
    
    const overallScore = scores.length > 0 
      ? scores.reduce((a, b) => a + b, 0) / scores.length 
      : 0;
    const cvAccuracy = overallScore;
    const finalNarrative = summarizeInterview(state.evaluations, overallScore);

    // Build full transcript from all questions and answers
    // Format: Array of { role: 'bot' | 'user', text: string, timestamp: number }
    const transcript: Array<{ role: 'bot' | 'user'; text: string; timestamp: number }> = [];
    
    // Add all Q&A pairs with timestamps
    state.questions.forEach((question, idx) => {
      // Add bot question with actual timestamp if available
      const questionTime = state.questionTimestamps?.[idx] || (Date.now() - (state.questions.length - idx) * 60000);
      transcript.push({
        role: 'bot',
        text: question,
        timestamp: questionTime,
      });
      
      // Add user answer if available (approximate 5-30s after question based on answer length)
      if (state.answers[idx]) {
        const answerLength = state.answers[idx].split(/\s+/).length;
        const estimatedAnswerTime = questionTime + Math.min(30000, Math.max(5000, answerLength * 1000));
        transcript.push({
          role: 'user',
          text: state.answers[idx],
          timestamp: estimatedAnswerTime,
        });
      }
    });

    try {
      const response = await fetch("/api/interview/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questions: state.questions,
          answers: state.answers,
          scores: scores,
          overallScore: overallScore,
          difficultyLevel: state.difficultyLevel,
          cvAccuracy: cvAccuracy,
          // Enhanced data
          endReason: endReason,
          offTopicStrikes: state.offTopicStrikes,
          evaluations: state.evaluations,
          keyClaims: state.keyClaims,
          contradictions: state.contradictions,
          transcript: transcript, // Full transcript with timestamps
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save interview results");
      }

      setInterviewState((prev) => ({
        ...prev,
        status: endReason === "OFFTOPIC" ? "terminated" : "completed",
        overallScore: overallScore,
        cvAccuracy: cvAccuracy,
        isListening: false,
        finalNarrative,
        endReason,
      }));

      stopListening();

      if (endReason === "OFFTOPIC") {
        await speak(
          "This interview has been ended due to repeated off-topic responses. Your session has been recorded."
        );
      } else {
        await speak(
          `Thank you for your time today. I've completed the evaluation. Your credibility score is ${Math.round(overallScore)} out of 100. ${finalNarrative}`
        );
      }
    } catch (error) {
      console.error("Error completing interview:", error);
      toast.error("Failed to save interview results");
    }
  };

  if (sessionStatus === "loading" || interviewState.status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-950">
        <div className="text-center text-slate-100">
          <Loader2 className="h-12 w-12 animate-spin text-indigo-300 mx-auto mb-4" />
          <p className="text-slate-200">Loading interview...</p>
        </div>
      </div>
    );
  }

  // Terminated state (off-topic)
  if (interviewState.status === "terminated") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-red-950 p-4 text-slate-100">
        <Card className="max-w-2xl w-full p-8 bg-slate-900/70 border border-red-800 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-24 h-24 rounded-full bg-red-500/20 flex items-center justify-center mx-auto mb-4">
              <ShieldAlert className="h-12 w-12 text-red-400" />
            </div>
            <h1 className="text-3xl font-bold text-red-200 mb-2">Interview Terminated</h1>
            <p className="text-slate-300 mb-4">
              This interview was ended due to repeated off-topic responses.
            </p>
          </div>

          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-red-200 mb-2 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Why was the interview terminated?
            </h3>
            <ul className="text-sm text-slate-300 space-y-2">
              <li>• You received {interviewState.offTopicStrikes} off-topic warnings</li>
              <li>• Interview questions must be answered directly</li>
              <li>• Requests for help, jokes, or unrelated topics are not permitted</li>
            </ul>
          </div>

          <div className="bg-slate-800/50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-slate-200 mb-2">What you can do:</h3>
            <ul className="text-sm text-slate-300 space-y-2">
              <li>• Review the interview guidelines before retrying</li>
              <li>• Focus on answering questions about your professional experience</li>
              <li>• Contact support if you believe this was an error</li>
            </ul>
          </div>

          <Button
            onClick={() => router.push("/provider-dashboard")}
            variant="outline"
            className="w-full border-slate-600 text-slate-200 hover:bg-slate-800"
          >
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  if (interviewState.status === "completed") {
    const score = interviewState.overallScore || 0;
    const scoreColor =
      score >= 80 ? "text-emerald-300" : score >= 60 ? "text-amber-300" : "text-rose-300";
    const scoreBg =
      score >= 80 ? "bg-emerald-500/10" : score >= 60 ? "bg-amber-500/10" : "bg-rose-500/10";
    const topStrengths = Array.from(
      new Set(
        (interviewState.evaluations || [])
          .flatMap((e) => e.strengths || [])
          .filter(Boolean)
      )
    ).slice(0, 3);
    const topGaps = Array.from(
      new Set(
        (interviewState.evaluations || [])
          .flatMap((e) => e.gaps || [])
          .filter(Boolean)
      )
    ).slice(0, 3);
    const followUpIdeas = Array.from(
      new Set(
        (interviewState.evaluations || [])
          .flatMap((e) => e.followUps || [])
          .filter(Boolean)
      )
    ).slice(0, 3);

    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-indigo-950 p-4 text-slate-100">
        <Card className="max-w-3xl w-full p-8 bg-slate-900/70 border border-slate-800 shadow-2xl">
          <div className="mb-6">
            <div
              className={`w-24 h-24 rounded-full ${scoreBg} flex items-center justify-center mx-auto mb-4`}
            >
              {score >= 60 ? (
                <CheckCircle2 className="h-12 w-12 text-emerald-300" />
              ) : (
                <XCircle className="h-12 w-12 text-rose-300" />
              )}
            </div>
            <h1 className="text-3xl font-bold text-slate-50 mb-2">Interview Completed</h1>
            <p className="text-slate-300 mb-6">Your credibility has been evaluated</p>
          </div>

          <div className="space-y-4 mb-8">
            <div>
              <p className="text-sm text-slate-400 mb-2">Overall Credibility Score</p>
              <div className={`text-6xl font-bold ${scoreColor}`}>
                {Math.round(score)}/100
              </div>
            </div>
            <div>
              <p className="text-sm text-slate-400 mb-2">CV Accuracy</p>
              <div className={`text-4xl font-semibold ${scoreColor}`}>
                {Math.round(interviewState.cvAccuracy || score)}%
              </div>
            </div>
          </div>

          {interviewState.finalNarrative && (
            <div className="mb-8 text-left">
              <h3 className="font-semibold text-slate-100 mb-2">Experience Summary</h3>
              <p className="text-slate-200 leading-relaxed">{interviewState.finalNarrative}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
              <h4 className="font-semibold text-emerald-200 mb-2">Strength Signals</h4>
              {topStrengths.length ? (
                <ul className="text-sm text-emerald-100 space-y-1 list-disc list-inside">
                  {topStrengths.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-emerald-100/80">No clear strengths captured.</p>
              )}
            </div>
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <h4 className="font-semibold text-amber-200 mb-2">Gaps / Risks</h4>
              {topGaps.length ? (
                <ul className="text-sm text-amber-100 space-y-1 list-disc list-inside">
                  {topGaps.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-amber-100/80">No major gaps captured.</p>
              )}
            </div>
            <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
              <h4 className="font-semibold text-indigo-200 mb-2">Suggested Follow-ups</h4>
              {followUpIdeas.length ? (
                <ul className="text-sm text-indigo-100 space-y-1 list-disc list-inside">
                  {followUpIdeas.map((f, idx) => (
                    <li key={idx}>{f}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-indigo-100/80">No follow-ups suggested.</p>
              )}
            </div>
          </div>

          <div className="space-y-2 mb-8 text-left">
            <h3 className="font-semibold text-slate-100 mb-4">Question Breakdown:</h3>
            {interviewState.questions.map((q, idx) => (
              <div key={idx} className="p-3 bg-slate-800/70 border border-slate-700 rounded-lg">
                <p className="text-sm font-medium text-slate-100 mb-1">
                  Q{idx + 1}: {q}
                </p>
                <p className="text-xs text-slate-300 mb-1">
                  Your Answer: {interviewState.answers[idx]}
                </p>
                <p className="text-xs font-semibold text-slate-200">
                  Score: {interviewState.scores[idx]}/100
                </p>
                {interviewState.evaluations[idx]?.explanation && (
                  <p className="text-xs text-slate-300 mt-1">
                    Why: {interviewState.evaluations[idx].explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          <Button
            onClick={() => router.push("/provider-dashboard")}
            className="w-full"
          >
            Return to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  const renderChat = () => {
    const messages: { role: "bot" | "user"; text: string; key: string }[] = [];

    // Show only completed Q/A pairs (exclude current in-progress question)
    const completedCount = Math.max(0, interviewState.questionNumber - 1);
    interviewState.questions.slice(0, completedCount).forEach((q, idx) => {
      messages.push({ role: "bot", text: q, key: `q-${idx}` });
      if (interviewState.answers[idx]) {
        messages.push({ role: "user", text: interviewState.answers[idx], key: `a-${idx}` });
      }
    });

    // Live bot transcript (only the current spoken text)
    if (interviewState.status === "interviewing" && interviewState.botSubtitle) {
      messages.push({ role: "bot", text: interviewState.botSubtitle, key: "bot-subtitle" });
    }

    // Live user transcript for current answer
    if (interviewState.status === "interviewing" && interviewState.userSubtitle) {
      messages.push({ role: "user", text: interviewState.userSubtitle, key: "current-answer" });
    }

    return messages;
  };

  const handleSkipQuestion = async () => {
    const state = interviewStateRef.current;
    if (!state || state.status !== "interviewing") return;
    stopListening();
    currentAnswerRef.current = "";
    await moveToNextQuestion(state.questionNumber, 0, "Skipped");
  };

  const handleEndInterview = async () => {
    const state = interviewStateRef.current;
    if (!state || state.status !== "interviewing") return;
    stopListening();
    const scores = state.scores.length ? state.scores : [0];
    await completeInterview(scores);
  };

  const handleSubmitAnswer = async () => {
    const state = interviewStateRef.current;
    if (!state || state.status !== "interviewing" || isProcessingRef.current) return;
    
    const answer = currentAnswerRef.current.trim();
    if (!answer || answer.length < 1) {
      toast.error("Please speak your answer first");
      return;
    }
    
    // Stop listening and process the answer
    stopListening();
    
    // The full transcript is already stored in currentAnswerRef.current
    // and transcriptHistoryRef.current for this question
    
    // Trigger answer processing
    window.dispatchEvent(new CustomEvent("processAnswer"));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-indigo-950 text-slate-100 px-4 py-6">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        {interviewState.status === "ready" && (
          <Card className="p-8 bg-slate-900/70 border border-slate-800 shadow-2xl">
            <div className="text-center space-y-4">
              <h1 className="text-3xl font-bold text-slate-50">AI Interview</h1>
              <p className="text-slate-300">
                You will be asked 12 questions to verify your credibility based on your CV and
                profile information. The interview will be conducted through voice conversation.
              </p>
              <Button onClick={startInterview} size="lg" className="w-full sm:w-auto">
                Start Interview
              </Button>
            </div>
          </Card>
        )}

        {interviewState.status === "interviewing" && (
          <div className="w-full max-w-4xl mx-auto">
            {/* Strike Warning Banner */}
            {interviewState.offTopicStrikes > 0 && (
              <div className={`mb-4 p-3 rounded-xl flex items-center gap-3 backdrop-blur-xl ${
                interviewState.offTopicStrikes === 1 
                  ? "bg-amber-500/10 border border-amber-500/20"
                  : interviewState.offTopicStrikes === 2
                  ? "bg-orange-500/10 border border-orange-500/20"
                  : "bg-red-500/10 border border-red-500/20"
              }`}>
                {interviewState.offTopicStrikes === 1 ? (
                  <AlertTriangle className="h-5 w-5 text-amber-400 flex-shrink-0" />
                ) : (
                  <ShieldAlert className="h-5 w-5 text-red-400 flex-shrink-0" />
                )}
                <p className={`text-sm font-medium flex-1 ${
                  interviewState.offTopicStrikes === 1 ? "text-amber-200" : "text-red-200"
                }`}>
                  {interviewState.offTopicStrikes === 1 
                    ? "Please focus on interview questions"
                    : interviewState.offTopicStrikes === 2
                    ? "Final warning: Next off-topic response ends the interview"
                    : "Interview terminated"
                  }
                </p>
                <div className="flex gap-1.5">
                  {[...Array(interviewState.maxStrikes)].map((_, i) => (
                    <div
                      key={i}
                      className={`w-2.5 h-2.5 rounded-full transition-colors ${
                        i < interviewState.offTopicStrikes ? "bg-red-500" : "bg-slate-600/50"
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Premium Audio Wave Visualizer */}
            <div className="relative mb-8">
              {/* Visualizer Container */}
              <div className="relative h-[280px] sm:h-[320px] rounded-3xl overflow-hidden bg-gradient-to-b from-slate-900/90 to-slate-950/95 border border-slate-700/50 shadow-2xl">
                {/* Background glow effect */}
                <div 
                  className={`absolute inset-0 transition-opacity duration-700 ${
                    interviewState.isSpeaking || interviewState.isListening ? 'opacity-100' : 'opacity-50'
                  }`}
                  style={{
                    background: interviewState.isSpeaking
                      ? 'radial-gradient(ellipse at center, rgba(59,130,246,0.15) 0%, transparent 70%)'
                      : interviewState.isListening
                      ? 'radial-gradient(ellipse at center, rgba(16,185,129,0.15) 0%, transparent 70%)'
                      : 'radial-gradient(ellipse at center, rgba(99,102,241,0.1) 0%, transparent 70%)'
                  }}
                />
                
                {/* Audio Wave Visualizer */}
                <AudioWaveVisualizer
                  state={interviewState.isSpeaking ? 'speaking' : interviewState.isListening ? 'listening' : 'idle'}
                  audioLevel={audioLevel}
                  className="absolute inset-0"
                />

                {/* Status indicator overlay */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 backdrop-blur-xl border border-slate-700/50">
                  {interviewState.isSpeaking ? (
                    <>
                      <Volume2 className="h-4 w-4 text-blue-400 animate-pulse" />
                      <span className="text-sm font-medium text-blue-200">AI Speaking</span>
                    </>
                  ) : interviewState.isListening ? (
                    <>
                      <Mic className="h-4 w-4 text-emerald-400 animate-pulse" />
                      <span className="text-sm font-medium text-emerald-200">Listening</span>
                    </>
                  ) : (
                    <>
                      <div className="h-2 w-2 rounded-full bg-slate-400" />
                      <span className="text-sm font-medium text-slate-400">Ready</span>
                    </>
                  )}
                </div>

                {/* Question counter */}
                <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur-xl border border-slate-700/50">
                  <span className="text-xs font-medium text-slate-300">
                    Question {interviewState.questionNumber}/12
                  </span>
                </div>
              </div>
            </div>

            {/* Premium Transcript Section */}
            <div className="relative rounded-2xl overflow-hidden bg-gradient-to-b from-slate-900/80 to-slate-950/90 border border-slate-700/30 shadow-xl backdrop-blur-xl">
              {/* Transcript Header */}
              <div className="px-5 py-3 border-b border-slate-700/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={`h-2 w-2 rounded-full ${
                    interviewState.isSpeaking 
                      ? 'bg-blue-400 animate-pulse' 
                      : interviewState.isListening 
                      ? 'bg-emerald-400 animate-pulse' 
                      : 'bg-slate-500'
                  }`} />
                  <span className="text-sm font-medium text-slate-300">Live Transcript</span>
                </div>
                <span className="text-xs text-slate-500">{interviewState.currentPhase}</span>
              </div>

              {/* Live Transcript Display */}
              <div className="p-5 min-h-[180px] max-h-[300px] overflow-y-auto space-y-4">
                {/* Bot message */}
                {interviewState.botSubtitle && (
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <Volume2 className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-xs font-medium text-blue-400 mb-1">Interviewer</p>
                      <p className="text-sm text-slate-200 leading-relaxed">
                        {interviewState.botSubtitle}
                        {interviewState.isSpeaking && (
                          <span className="inline-block w-0.5 h-4 bg-blue-400 ml-1 animate-pulse" />
                        )}
                      </p>
                    </div>
                  </div>
                )}

                {/* User message */}
                {(interviewState.userSubtitle || interviewState.isListening) && (
                  <div className="flex gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                      <Mic className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1 pt-1">
                      <p className="text-xs font-medium text-emerald-400 mb-1">You</p>
                      {interviewState.userSubtitle ? (
                        <div>
                          <p className="text-sm text-slate-200 leading-relaxed">
                            {interviewState.userSubtitle}
                            {interviewState.isListening && (
                              <span className="inline-block w-0.5 h-4 bg-emerald-400 ml-1 animate-pulse" />
                            )}
                          </p>
                          {interviewState.isListening && (
                            <p className="text-xs text-emerald-400 mt-2 italic">
                              {listeningStatus}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-slate-400 italic">{listeningStatus}</span>
                          <div className="flex gap-1">
                            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Empty state */}
                {!interviewState.botSubtitle && !interviewState.userSubtitle && !interviewState.isListening && (
                  <div className="flex items-center justify-center h-32 text-slate-500 text-sm">
                    <span>Waiting for conversation...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Controls */}
            <div className="mt-6 flex items-center justify-center gap-4 flex-wrap">
              {/* Submit Answer Button - always visible when listening */}
              {interviewState.isListening && (
                <Button
                  onClick={handleSubmitAnswer}
                  disabled={!currentAnswerRef.current.trim() || currentAnswerRef.current.trim().length < 1}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500/50 shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                  size="lg"
                >
                  <Send className="h-4 w-4 mr-2" />
                  Submit Answer
                </Button>
              )}
              
              <Button
                variant="outline"
                onClick={handleSkipQuestion}
                className="bg-slate-800/50 text-slate-200 border-slate-600/50 hover:bg-slate-700/50 hover:border-slate-500/50 backdrop-blur-xl"
              >
                <SkipForward className="h-4 w-4 mr-2" />
                Skip
              </Button>
              <Button
                variant="destructive"
                onClick={handleEndInterview}
                className="bg-red-600/80 hover:bg-red-600 border-red-500/50"
              >
                <Power className="h-4 w-4 mr-2" />
                End Interview
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Extend Window interface for TypeScript
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}
