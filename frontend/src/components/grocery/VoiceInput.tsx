import React, { useState, useEffect, useCallback } from 'react';
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '../common/Button';

interface VoiceInputProps {
  onTranscript: (transcript: string) => void;
  onClose: () => void;
  language?: string;
}

export const VoiceInput: React.FC<VoiceInputProps> = ({
  onTranscript,
  onClose,
  language = 'en-US',
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [recognition, setRecognition] = useState<SpeechRecognition | null>(null);

  // Initialize speech recognition
  useEffect(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setError('Speech recognition is not supported in this browser');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognitionInstance = new SpeechRecognition();

    recognitionInstance.continuous = true;
    recognitionInstance.interimResults = true;
    recognitionInstance.lang = language;

    recognitionInstance.onstart = () => {
      setIsListening(true);
      setError(null);
    };

    recognitionInstance.onresult = (event) => {
      let interimTranscript = '';
      let finalText = '';

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      setTranscript(interimTranscript);
      if (finalText) {
        setFinalTranscript(prev => prev + finalText);
      }
    };

    recognitionInstance.onerror = (event) => {
      setError(`Speech recognition error: ${event.error}`);
      setIsListening(false);
    };

    recognitionInstance.onend = () => {
      setIsListening(false);
    };

    setRecognition(recognitionInstance);

    return () => {
      if (recognitionInstance) {
        recognitionInstance.stop();
      }
    };
  }, [language]);

  const startListening = useCallback(() => {
    if (recognition && !isListening) {
      setTranscript('');
      setFinalTranscript('');
      setError(null);
      recognition.start();
    }
  }, [recognition, isListening]);

  const stopListening = useCallback(() => {
    if (recognition && isListening) {
      recognition.stop();
    }
  }, [recognition, isListening]);

  const handleConfirm = useCallback(() => {
    const fullTranscript = (finalTranscript + transcript).trim();
    if (fullTranscript) {
      onTranscript(fullTranscript);
    }
  }, [finalTranscript, transcript, onTranscript]);

  const handleClear = useCallback(() => {
    setTranscript('');
    setFinalTranscript('');
  }, []);

  // Auto-start listening when component mounts
  useEffect(() => {
    if (recognition && !error) {
      startListening();
    }
  }, [recognition, error, startListening]);

  const fullTranscript = (finalTranscript + transcript).trim();

  if (error) {
    return (
      <div className="bg-white rounded-lg border p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Voice Input</h3>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="text-center py-6">
          <Volume2 className="h-12 w-12 mx-auto mb-4 text-red-500" />
          <h4 className="text-lg font-medium text-gray-900 mb-2">Voice Input Error</h4>
          <p className="text-gray-600 mb-4">{error}</p>
          
          <div className="space-y-3">
            <Button
              onClick={() => window.location.reload()}
              className="w-full"
            >
              Refresh Page
            </Button>
            
            <Button
              variant="outline"
              onClick={onClose}
              className="w-full"
            >
              Use Manual Input
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="text-lg font-medium text-gray-900">Voice Input</h3>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="p-6">
        {/* Microphone Visual */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            <motion.div
              animate={isListening ? { scale: [1, 1.1, 1] } : { scale: 1 }}
              transition={{ duration: 1, repeat: isListening ? Infinity : 0 }}
              className={`w-20 h-20 rounded-full flex items-center justify-center ${
                isListening 
                  ? 'bg-red-500 text-white' 
                  : 'bg-gray-200 text-gray-600'
              }`}
            >
              {isListening ? (
                <Mic className="h-8 w-8" />
              ) : (
                <MicOff className="h-8 w-8" />
              )}
            </motion.div>
            
            {isListening && (
              <motion.div
                animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 rounded-full bg-red-500 -z-10"
              />
            )}
          </div>
        </div>

        {/* Status Message */}
        <div className="text-center mb-4">
          <p className="text-lg font-medium text-gray-900 mb-2">
            {isListening ? 'Listening...' : 'Voice input ready'}
          </p>
          <p className="text-sm text-gray-600">
            {isListening 
              ? 'Say items separated by commas (e.g., "milk, bread, eggs")'
              : 'Click the microphone to start speaking'
            }
          </p>
        </div>

        {/* Transcript Display */}
        <div className="bg-gray-50 rounded-lg p-4 min-h-[100px] mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">What you said:</h4>
          <div className="text-gray-900">
            <span className="font-medium">{finalTranscript}</span>
            <span className="text-gray-500 italic">{transcript}</span>
            {!fullTranscript && (
              <span className="text-gray-400 italic">
                Your voice input will appear here...
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center space-x-3">
          {!isListening ? (
            <Button
              onClick={startListening}
              className="flex items-center space-x-2"
            >
              <Mic className="h-4 w-4" />
              <span>Start Listening</span>
            </Button>
          ) : (
            <Button
              onClick={stopListening}
              variant="outline"
              className="flex items-center space-x-2"
            >
              <MicOff className="h-4 w-4" />
              <span>Stop Listening</span>
            </Button>
          )}

          {fullTranscript && (
            <>
              <Button
                onClick={handleConfirm}
                className="flex items-center space-x-2"
              >
                <span>Add Items</span>
              </Button>
              
              <Button
                onClick={handleClear}
                variant="outline"
                size="sm"
              >
                Clear
              </Button>
            </>
          )}
        </div>

        {/* Language Selection */}
        <div className="mt-4 text-center">
          <select
            value={language}
            onChange={(e) => {
              // Note: This would require re-initializing the recognition
              // For simplicity, we'll just show the current language
            }}
            className="text-xs border border-gray-300 rounded px-2 py-1"
            disabled={isListening}
          >
            <option value="en-US">English (US)</option>
            <option value="en-GB">English (UK)</option>
            <option value="es-ES">Spanish</option>
            <option value="fr-FR">French</option>
            <option value="de-DE">German</option>
            <option value="it-IT">Italian</option>
            <option value="pt-PT">Portuguese</option>
            <option value="ru-RU">Russian</option>
            <option value="ja-JP">Japanese</option>
            <option value="ko-KR">Korean</option>
            <option value="zh-CN">Chinese (Mandarin)</option>
          </select>
        </div>

        {/* Tips */}
        <div className="mt-4 text-xs text-gray-500">
          <p className="font-medium mb-1">Tips for better recognition:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Speak clearly and at a normal pace</li>
            <li>Separate items with "comma" or "and"</li>
            <li>Include quantities: "2 bottles of milk"</li>
            <li>Use common product names</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

// Extend the Window interface for TypeScript
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default VoiceInput;