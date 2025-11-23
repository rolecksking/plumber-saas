"use client";

import { useState, useRef } from "react";
import { Mic, Square, Loader2, FileText, DollarSign, Hammer, Save } from "lucide-react";
import Link from "next/link";
import { GoogleGenerativeAI } from "@google/generative-ai";

export default function VoiceQuotePage() {
    const [isRecording, setIsRecording] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [transcript, setTranscript] = useState("");
    const [jobDetails, setJobDetails] = useState<any>(null);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const mediaRecorderRef = useRef<any>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const startRecording = () => {
        if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
            const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = 'en-US';

            recognition.onstart = () => {
                setIsRecording(true);
                setTranscript("");
            };

            recognition.onresult = (event: any) => {
                let interimTranscript = '';
                let finalTranscript = '';

                for (let i = event.resultIndex; i < event.results.length; ++i) {
                    if (event.results[i].isFinal) {
                        finalTranscript += event.results[i][0].transcript;
                    } else {
                        interimTranscript += event.results[i][0].transcript;
                    }
                }
                setTranscript(prev => prev + finalTranscript + interimTranscript);
            };

            recognition.onerror = (event: any) => {
                console.error("Speech recognition error", event.error);
                setIsRecording(false);
            };

            recognition.onend = () => {
                setIsRecording(false);
            };

            mediaRecorderRef.current = recognition;
            recognition.start();
        } else {
            alert("Speech recognition is not supported in this browser. Please use Chrome.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSelectedImage(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const analyzeJob = async () => {
        if (!transcript && !selectedImage) {
            alert("Please record audio or upload an image first.");
            return;
        }

        setIsProcessing(true);
        setJobDetails(null);
        setError(null);

        try {
            const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
            if (!apiKey) {
                throw new Error("Gemini API Key not found. Please set NEXT_PUBLIC_GEMINI_API_KEY in .env.local");
            }

            const genAI = new GoogleGenerativeAI(apiKey);
            // Dynamically select model based on input
            const modelName = selectedImage ? "gemini-pro-vision" : "gemini-pro";
            const model = genAI.getGenerativeModel({ model: modelName });

            let prompt = `
        You are an expert plumbing estimator. Your goal is to analyze the provided job information (audio transcript and/or image) and generate a detailed quote in JSON format.

        Transcript: "${transcript}"
        
        INSTRUCTIONS:
        1. Identify the core plumbing issue (e.g., "Leaking faucet", "Burst pipe", "Install new toilet").
        2. List ALL necessary materials required for the job. Be specific (e.g., "1/2 inch copper pipe", "Wax ring", "Teflon tape"). Estimate realistic costs for each item.
        3. Estimate the labor hours required for a professional plumber to complete this task.
        4. Use a standard labor rate of $100/hr if not specified.
        5. Calculate the total cost (Materials + Labor).

        If an image is provided, use it to identify specific parts, brands, or access issues that might affect the quote.
        If the transcript is vague, make reasonable professional assumptions for a standard residential job.

        Output JSON format (STRICTLY JSON, no markdown):
        {
          "title": "Short, professional job title",
          "description": "Detailed technical description of the work to be performed",
          "materials": [
            { "name": "Item Name", "cost": 0.00 }
          ],
          "laborHours": 0,
          "laborRate": 100,
          "totalCost": 0.00
        }
      `;

            const parts: any[] = [prompt];

            if (selectedImage) {
                // Remove the data URL prefix to get just the base64 string
                const base64Data = selectedImage.split(',')[1];
                parts.push({
                    inlineData: {
                        data: base64Data,
                        mimeType: "image/jpeg",
                    },
                });
            }

            const result = await model.generateContent(parts);
            const response = await result.response;
            const text = response.text();

            // Clean up markdown code blocks if present
            const cleanJson = text.replace(/```json/g, "").replace(/```/g, "").trim();
            const data = JSON.parse(cleanJson);

            setJobDetails(data);
        } catch (error: any) {
            console.error("Error analyzing job:", error);
            setError(error.message || "Failed to analyze job");
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900">AI Smart Quote</h1>
                <p className="mt-2 text-gray-600">Record your voice or upload a photo to generate a quote.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Voice Section */}
                <div className="bg-white p-6 rounded-lg shadow border border-gray-200 flex flex-col items-center">
                    <h2 className="text-lg font-semibold mb-4">1. Describe the Job</h2>
                    {!isRecording ? (
                        <button
                            onClick={startRecording}
                            className="flex items-center justify-center w-20 h-20 bg-indigo-600 rounded-full shadow-lg hover:bg-indigo-700 transition-all transform hover:scale-105 focus:outline-none"
                        >
                            <Mic className="w-8 h-8 text-white" />
                        </button>
                    ) : (
                        <button
                            onClick={stopRecording}
                            className="flex items-center justify-center w-20 h-20 bg-red-600 rounded-full shadow-lg hover:bg-red-700 transition-all transform hover:scale-105 focus:outline-none animate-pulse"
                        >
                            <Square className="w-8 h-8 text-white" />
                        </button>
                    )}
                    <p className="mt-4 text-sm text-gray-500">{isRecording ? "Recording..." : "Tap to Record"}</p>
                </div>

                {/* Image Section */}
                <div className="bg-white p-6 rounded-lg shadow border border-gray-200 flex flex-col items-center">
                    <h2 className="text-lg font-semibold mb-4">2. Upload Photo (Optional)</h2>
                    <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRef}
                        onChange={handleImageUpload}
                        className="hidden"
                    />
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="flex items-center justify-center w-20 h-20 bg-gray-100 rounded-full border-2 border-dashed border-gray-300 hover:bg-gray-50 transition-all"
                    >
                        {selectedImage ? (
                            <img src={selectedImage} alt="Preview" className="w-full h-full object-cover rounded-full" />
                        ) : (
                            <FileText className="w-8 h-8 text-gray-400" />
                        )}
                    </button>
                    <p className="mt-4 text-sm text-gray-500">
                        {selectedImage ? "Photo selected" : "Tap to Upload"}
                    </p>
                </div>
            </div>

            {/* Transcript Display */}
            <div className="bg-white p-4 rounded-lg shadow border border-gray-200">
                <h3 className="text-sm font-medium text-gray-500 mb-1">Transcript (Edit if needed):</h3>
                <textarea
                    value={transcript}
                    onChange={(e) => setTranscript(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                    rows={4}
                    placeholder="Record voice or type job description here..."
                />
            </div>

            {/* Error Display */}
            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
                    <strong className="font-bold">Error: </strong>
                    <span className="block sm:inline">{error}</span>
                </div>
            )}

            {/* Generate Button */}
            <div className="flex justify-center">
                <button
                    onClick={analyzeJob}
                    disabled={isProcessing || (!transcript && !selectedImage)}
                    className="px-8 py-3 bg-green-600 text-white font-bold rounded-full shadow-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105"
                >
                    {isProcessing ? (
                        <span className="flex items-center">
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                            Analyzing...
                        </span>
                    ) : (
                        <span className="flex items-center">
                            Generate Quote
                        </span>
                    )}
                </button>
            </div>

            {/* Results Display */}
            {jobDetails && !isProcessing && (
                <div className="bg-white rounded-lg shadow overflow-hidden border border-gray-200 animate-fade-in">
                    <div className="bg-indigo-50 p-4 border-b border-indigo-100 flex justify-between items-center">
                        <h2 className="text-xl font-bold text-indigo-900">{jobDetails.title}</h2>
                        <span className="text-2xl font-bold text-indigo-600">${jobDetails.totalCost}</span>
                    </div>

                    <div className="p-6 space-y-6">
                        <div>
                            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2">Description</h3>
                            <p className="text-gray-900">{jobDetails.description}</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2 flex items-center">
                                    <Hammer className="w-4 h-4 mr-1" /> Materials
                                </h3>
                                <ul className="space-y-2">
                                    {jobDetails.materials.map((item: any, index: number) => (
                                        <li key={index} className="flex justify-between text-sm">
                                            <span className="text-gray-700">{item.name}</span>
                                            <span className="font-medium text-gray-900">${item.cost}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-2 flex items-center">
                                    <Loader2 className="w-4 h-4 mr-1" /> Labor
                                </h3>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-700">Hours ({jobDetails.laborHours}h @ ${jobDetails.laborRate}/h)</span>
                                    <span className="font-medium text-gray-900">${jobDetails.laborHours * jobDetails.laborRate}</span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-gray-200 flex justify-end">
                            <Link
                                href={{
                                    pathname: "/dashboard/jobs/new",
                                    query: {
                                        title: jobDetails.title,
                                        client: "New Client", // Placeholder
                                        status: "Pending",
                                        description: jobDetails.description,
                                        materials: JSON.stringify(jobDetails.materials),
                                        laborHours: jobDetails.laborHours,
                                        laborRate: jobDetails.laborRate,
                                    }
                                }}
                                className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                            >
                                <Save className="w-5 h-5 mr-2" />
                                Create Job from Quote
                            </Link>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
