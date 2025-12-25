
"use client";

import { useState, useRef } from "react";
import { transcribeAudio } from "@/ai/flows/transcribe-audio-to-text";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  UploadCloud,
  FileAudio,
  Copy,
  Check,
  Download,
  X,
  Loader2,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { Logo } from "@/components/logo";

type AppState = "idle" | "processing" | "success" | "error" | "no_api_key";

// This value is injected by the build process and will be `true` if the
// GOOGLE_API_KEY is not set.
declare const MISSING_GOOGLE_API_KEY: boolean;

export default function Home() {
  const [appState, setAppState] = useState<AppState>(
    typeof MISSING_GOOGLE_API_KEY !== 'undefined' && MISSING_GOOGLE_API_KEY
      ? 'no_api_key'
      : 'idle'
  );
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [isCopied, setIsCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleFileChange = (files: FileList | null) => {
    if (files && files.length > 0) {
      const file = files[0];
      const supportedTypes = [
        "audio/mpeg",
        "audio/wav",
        "audio/mp3",
        "audio/webm",
        "audio/ogg",
        "audio/flac",
        "audio/x-m4a",
      ];
      if (file.type && supportedTypes.includes(file.type)) {
        setFileName(file.name);
        handleTranscription(file);
      } else {
        const errorMessage = `Unsupported file type. Please upload a supported audio file.`;
        setError(errorMessage);
        setAppState("error");
        toast({
          title: "Unsupported File Type",
          description: "Please upload an MP3, WAV, or other supported audio file.",
          variant: "destructive",
        });
      }
    }
  };

  const handleTranscription = async (file: File) => {
    if (
      typeof MISSING_GOOGLE_API_KEY !== 'undefined' &&
      MISSING_GOOGLE_API_KEY
    ) {
      setAppState('no_api_key');
      return;
    }
    setAppState("processing");
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      try {
        const audioDataUri = reader.result as string;
        const result = await transcribeAudio({ audioDataUri });
        setTranscript(result.transcript);
        setAppState("success");
      } catch (e) {
        console.error(e);
        const errorMessage =
          e instanceof Error
            ? e.message
            : "An unknown error occurred during transcription.";
        setError(errorMessage);
        setAppState("error");
        toast({
          title: "Transcription Failed",
          description: errorMessage,
          variant: "destructive",
        });
      }
    };
    reader.onerror = (error) => {
      console.error(error);
      const errorMessage = "Failed to read the file.";
      setError(errorMessage);
      setAppState("error");
      toast({
        title: "File Read Error",
        description: errorMessage,
        variant: "destructive",
      });
    };
  };

  const handleDragEnter = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };
  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFileChange(e.dataTransfer.files);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(transcript);
    setIsCopied(true);
    toast({ title: "Copied to clipboard!" });
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([transcript], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${
      fileName.split(".").slice(0, -1).join(".") || "transcript"
    }.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const resetState = () => {
    const nextState: AppState =
      typeof MISSING_GOOGLE_API_KEY !== 'undefined' && MISSING_GOOGLE_API_KEY
        ? 'no_api_key'
        : 'idle';
    setAppState(nextState);
    setTranscript("");
    setError("");
    setFileName("");
  };
  
  const renderContent = () => {
    switch (appState) {
      case "no_api_key":
        return (
          <Card className="w-full max-w-lg border-destructive">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="bg-destructive/10 p-2 rounded-full">
                  <AlertTriangle className="h-6 w-6 text-destructive" />
                </div>
                <div className="flex flex-col">
                  <CardTitle>Configuration Needed</CardTitle>
                  <CardDescription>
                    Your app is missing an API key.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="destructive">
                <AlertDescription>
                  To use this app, you need to provide a Google AI API key.
                  Please create a file named <code>.env.local</code> in the
                  root of your project and add your key like this:
                  <pre className="mt-2 p-2 bg-muted rounded-md text-xs">
                    GOOGLE_API_KEY=YOUR_API_KEY_HERE
                  </pre>
                  You can get a key from{" "}
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                  >
                    Google AI Studio
                  </a>
                  .
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        );
      case "idle":
        return (
          <Card
            className={`transition-all duration-300 w-full max-w-lg ${
              isDragging
                ? "border-primary ring-2 ring-primary bg-accent/10"
                : ""
            }`}
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
          >
            <CardContent className="p-6 text-center">
              <div
                className="border-2 border-dashed border-muted-foreground/50 rounded-lg p-12 flex flex-col items-center justify-center cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadCloud className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-semibold mb-2 text-foreground">
                  Drag & drop your audio file
                </p>
                <p className="text-sm text-muted-foreground mb-4">or</p>
                <Button type="button">Upload Audio</Button>
                <p className="text-xs text-muted-foreground mt-4">
                  Supported formats: MP3, WAV, FLAC, M4A, etc.
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files)}
                />
              </div>
            </CardContent>
          </Card>
        );
      case "processing":
        return (
          <Card className="w-full max-w-lg">
            <CardHeader>
              <CardTitle>Transcription in Progress</CardTitle>
              <CardDescription>
                Please wait while we process your audio file.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4 py-12">
              <Loader2 className="h-12 w-12 text-primary animate-spin" />
              <div className="flex items-center gap-2 text-muted-foreground mt-4">
                <FileAudio className="h-5 w-5" />
                <span>{fileName}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                This may take a few moments...
              </p>
            </CardContent>
          </Card>
        );
      case "success":
        return (
          <Card className="w-full max-w-2xl">
            <CardHeader>
              <div className="flex justify-between items-start gap-4">
                <div>
                  <CardTitle>Your Transcript is Ready</CardTitle>
                  <CardDescription className="truncate max-w-sm">
                    {fileName}
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={resetState}
                  aria-label="Start over"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <Textarea
                  readOnly
                  value={transcript}
                  className="h-80 resize-y"
                  aria-label="Transcript"
                />
              </div>
              <div className="flex flex-wrap gap-2 mt-4">
                <Button onClick={handleCopy} variant="outline">
                  {isCopied ? (
                    <Check className="text-green-500" />
                  ) : (
                    <Copy />
                  )}
                  {isCopied ? "Copied!" : "Copy to Clipboard"}
                </Button>
                <Button onClick={handleDownload}>
                  <Download />
                  Download (.txt)
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      case "error":
        return (
          <Card className="w-full max-w-lg border-destructive">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className="bg-destructive/10 p-2 rounded-full">
                  <X className="h-6 w-6 text-destructive" />
                </div>
                <div className="flex flex-col">
                  <CardTitle>An Error Occurred</CardTitle>
                  <CardDescription>
                    We couldn't process your file.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
              <Button onClick={resetState} variant="outline">
                <RefreshCw className="mr-2 h-4 w-4" />
                Try Again
              </Button>
            </CardContent>
          </Card>
        );
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-background dark:bg-background">
      <header className="py-6">
        <div className="container mx-auto flex items-center justify-center gap-3 text-center">
          <Logo className="h-8 w-8 text-primary" />
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Transcriptify
          </h1>
        </div>
        <p className="text-center text-muted-foreground mt-2 text-sm">
          A personal project by Aejaz Ahmed
        </p>
      </header>
      <main className="flex-grow flex items-center justify-center p-4">
        {renderContent()}
      </main>
      <footer className="py-4 text-center text-sm text-muted-foreground">
        <p>&copy; {new Date().getFullYear()} Transcriptify. All rights reserved.</p>
      </footer>
    </div>
  );
}

