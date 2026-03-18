
import { GoogleGenAI, Type, Modality, LiveServerMessage } from "@google/genai";

// --- Initialization ---
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- Text & Reasoning (Gemini 3 Pro) ---
export const analyzeCase = async (transcript: string, notes: string) => {
  const ai = getAI();
  const prompt = `
    Analyze the following customer support case.
    Customer Transcript: "${transcript}"
    Agent Notes: "${notes}"

    Provide a JSON response with the following structure:
    1. sentiment (String: Positive, Neutral, Negative, Frustrated)
    2. summary (String: A very concise 1-2 sentence overview of the issue)
    3. suggestedAction (String: Short actionable step for the agent)
    4. complianceCheck (Boolean: True if PDPA/Privacy compliant, False if personal data was leaked inappropriately)
    5. complianceNotes (String: Explanation of compliance status)
    6. priority (String: Low, Medium, High, Critical)
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentiment: { type: Type.STRING },
            summary: { type: Type.STRING },
            suggestedAction: { type: Type.STRING },
            complianceCheck: { type: Type.BOOLEAN },
            complianceNotes: { type: Type.STRING },
            priority: { type: Type.STRING }
          }
        }
      }
    });
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error("Analysis failed:", error);
    throw error;
  }
};

// --- Audio Transcription (Gemini 3 Flash) ---
export const transcribeAudio = async (base64Audio: string, mimeType: string) => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Audio
            }
          },
          {
            text: "Transcribe this audio exactly. Do not add any commentary."
          }
        ]
      }
    });
    return response.text;
  } catch (error) {
    console.error("Transcription failed:", error);
    return "Error transcribing audio.";
  }
};

// --- Text to Speech (Gemini 2.5 Flash TTS) ---
export const generateSpeech = async (text: string): Promise<ArrayBuffer | null> => {
  const ai = getAI();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      const binaryString = atob(base64Audio);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return bytes.buffer;
    }
    return null;
  } catch (error) {
    console.error("TTS failed:", error);
    return null;
  }
};

// --- Grounding (Search & Maps) ---
export const searchKnowledgeBase = async (query: string, useMaps: boolean = false, userLocation?: {lat: number, lng: number}) => {
  const ai = getAI();
  const tools = useMaps ? [{ googleMaps: {} }] : [{ googleSearch: {} }];
  const toolConfig = useMaps && userLocation ? {
    retrievalConfig: {
      latLng: {
        latitude: userLocation.lat,
        longitude: userLocation.lng
      }
    }
  } : undefined;

  try {
    // Maps grounding is only supported in Gemini 2.5 series models.
    const response = await ai.models.generateContent({
      model: useMaps ? 'gemini-flash-latest' : 'gemini-3-flash-preview',
      contents: query,
      config: {
        tools: tools,
        toolConfig: toolConfig
      }
    });

    // Extract grounding metadata
    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const text = response.text;
    
    return { text, groundingChunks };
  } catch (error) {
    console.error("Grounding search failed:", error);
    throw error;
  }
};

// --- Veo Video Generation ---
export const generateVeoVideo = async (prompt: string, aspectRatio: '16:9' | '9:16' = '16:9') => {
  // Ensure we have a fresh key selected by the user for Veo
  if (window.aistudio && window.aistudio.hasSelectedApiKey) {
    const hasKey = await window.aistudio.hasSelectedApiKey();
    if (!hasKey) {
       await window.aistudio.openSelectKey();
    }
  }

  // Create new instance to ensure key is picked up
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY }); 

  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
      }
    });

    // Poll for completion with 10s interval as recommended by guidelines for Veo
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 10000));
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (videoUri) {
      // Fetch the actual video bytes using the key
      const fetchResponse = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
      const blob = await fetchResponse.blob();
      return URL.createObjectURL(blob);
    }
    return null;
  } catch (error) {
    console.error("Veo generation failed:", error);
    throw error;
  }
};

// --- Live API (Conversational) ---
export const connectLiveAgent = async (
  onAudioData: (buffer: AudioBuffer) => void,
  onTranscription: (text: string, isUser: boolean) => void,
  onClose: () => void
) => {
  const ai = getAI();
  const outputAudioContext = new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 24000 });
  
  // Helper for decoding
  const decodeAudioData = async (data: Uint8Array) => {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length;
    const buffer = outputAudioContext.createBuffer(1, frameCount, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
    }
    return buffer;
  };
  
  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
      },
      systemInstruction: "You are a helpful, expert senior supervisor at a call center. Help the human agent solve complex problems succinctly.",
      inputAudioTranscription: {},
      outputAudioTranscription: {},
    },
    callbacks: {
      onopen: () => {
        console.log("Live API Connected");
      },
      onmessage: async (message: LiveServerMessage) => {
        // Handle Audio Output
        const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
        if (base64Audio) {
            const binaryString = atob(base64Audio);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            const audioBuffer = await decodeAudioData(bytes);
            onAudioData(audioBuffer);
        }

        // Handle Transcriptions
        if (message.serverContent?.outputTranscription?.text) {
            onTranscription(message.serverContent.outputTranscription.text, false);
        }
        if (message.serverContent?.inputTranscription?.text) {
             onTranscription(message.serverContent.inputTranscription.text, true);
        }
      },
      onclose: () => {
        console.log("Live API Closed");
        onClose();
      },
      onerror: (err) => {
        console.error("Live API Error", err);
        onClose();
      }
    }
  });

  return { sessionPromise, outputAudioContext };
};
