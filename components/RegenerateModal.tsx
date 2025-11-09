import React, { useState, useEffect, useRef, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { InputType } from '../types';
import { RefreshIcon, TextIcon, LinkIcon, MicrophoneIcon, UploadIcon } from './icons';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;

// Add types for Web Speech API to resolve TypeScript errors.
interface SpeechRecognitionAlternative {
    readonly transcript: string;
}
  
interface SpeechRecognitionResult {
    readonly [index: number]: SpeechRecognitionAlternative;
    readonly length: number;
    readonly isFinal: boolean;
}

interface SpeechRecognitionResultList {
    readonly [index: number]: SpeechRecognitionResult;
    readonly length: number;
}

interface SpeechRecognitionEvent extends Event {
    readonly resultIndex: number;
    readonly results: SpeechRecognitionResultList;
}
  
interface SpeechRecognitionErrorEvent extends Event {
    readonly error: string;
}
  
interface SpeechRecognition extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    onend: (() => void) | null;
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    start(): void;
    stop(): void;
}
  
declare var SpeechRecognition: {
    prototype: SpeechRecognition;
    new(): SpeechRecognition;
};
  
declare global {
    interface Window {
      SpeechRecognition: typeof SpeechRecognition;
      webkitSpeechRecognition: typeof SpeechRecognition;
    }
}

interface RegenerateModalProps {
    isOpen: boolean;
    onClose: () => void;
    day: string;
    onRegenerateWithOptions: (content: string, type: InputType) => void;
    onRandomRegenerate: () => void;
    isLoading: boolean;
    hasOriginalSource: boolean;
}

export const RegenerateModal: React.FC<RegenerateModalProps> = ({ 
    isOpen, 
    onClose, 
    day, 
    onRegenerateWithOptions, 
    onRandomRegenerate,
    isLoading,
    hasOriginalSource,
}) => {
    const [topic, setTopic] = useState('');
    const [url, setUrl] = useState('');
    const [isRecording, setIsRecording] = useState(false);
    const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(false);
    const [fileProcessingMessage, setFileProcessingMessage] = useState<string | null>(null);
    const [finalTranscript, setFinalTranscript] = useState<string>('');
    const recognitionRef = useRef<SpeechRecognition | null>(null);
    
    useEffect(() => {
        const supported = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
        setSpeechRecognitionSupported(supported);
    }, []);

    const stopRecognition = useCallback(() => {
        if (recognitionRef.current) {
            recognitionRef.current.onresult = null;
            recognitionRef.current.onerror = null;
            recognitionRef.current.onend = null;
            recognitionRef.current.stop();
            recognitionRef.current = null;
            setIsRecording(false);
        }
    }, []);

    useEffect(() => {
        // Cleanup on unmount or when modal closes
        if (!isOpen) {
            setTopic('');
            setUrl('');
            setFileProcessingMessage(null);
            setFinalTranscript('');
            if (isRecording) {
                stopRecognition();
            }
        }
        return () => {
            if (isRecording) {
                stopRecognition();
            }
        }
    }, [isOpen, isRecording, stopRecognition]);

    useEffect(() => {
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => {
            window.removeEventListener('keydown', handleEsc);
        };
    }, [onClose]);

    // Decouple generation from API event via useEffect
    useEffect(() => {
        if (finalTranscript.trim()) {
            onRegenerateWithOptions(finalTranscript, InputType.VOICE);
            setFinalTranscript(''); // Reset after triggering
        }
    }, [finalTranscript, onRegenerateWithOptions]);


    const handleToggleRecording = useCallback(() => {
        if (isRecording) {
          stopRecognition();
          return;
        }
    
        if (!speechRecognitionSupported) {
          setFileProcessingMessage("O reconhecimento de voz não é suportado neste navegador.");
          return;
        }
        
        setFileProcessingMessage(null);
        
        try {
            const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
            const recognition = new SpeechRecognitionAPI();
            recognition.lang = 'pt-PT';
            recognition.interimResults = false;
            recognition.continuous = false; // Let browser handle end of speech
            recognitionRef.current = recognition;
        
            recognition.onresult = (event: SpeechRecognitionEvent) => {
              const transcript = event.results[0][0].transcript;
              setFinalTranscript(transcript); // Set transcript to state instead of calling generate directly
            };
        
            recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
              console.error('Speech recognition error:', event.error);
              if (event.error === 'network') {
                setFileProcessingMessage('Erro de rede. A ligação ao serviço de voz falhou.');
              } else if (event.error === 'no-speech') {
                setFileProcessingMessage('Não foi detetada fala. Tente novamente.');
              } else if (event.error === 'audio-capture') {
                setFileProcessingMessage('Não foi possível aceder ao microfone.');
              } else {
                setFileProcessingMessage('Ocorreu um erro inesperado na gravação.');
              }
            };
        
            recognition.onend = () => {
              setIsRecording(false);
              recognitionRef.current = null;
            };
        
            recognition.start();
            setIsRecording(true);
        } catch (err) {
            console.error("Failed to start speech recognition:", err);
            setFileProcessingMessage("Não foi possível iniciar o reconhecimento de voz.");
            setIsRecording(false);
        }
    
      }, [isRecording, speechRecognitionSupported, stopRecognition]);
    
    const handlePdfOcr = async (pdf: pdfjsLib.PDFDocumentProxy) => {
        const imageParts = [];
        const numPagesToOcr = Math.min(pdf.numPages, 5);
        for (let i = 1; i <= numPagesToOcr; i++) {
            const page = await pdf.getPage(i);
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            if (!context) continue;
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            // FIX: The type definitions for pdfjs-dist in this project seem to require the 'canvas' property in the render parameters.
            await page.render({ canvas, canvasContext: context, viewport }).promise;
            const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
            imageParts.push({ inlineData: { mimeType: 'image/jpeg', data: base64Image } });
        }
        const ocrPayload = 'OCR_PDF::' + JSON.stringify(imageParts);
        onRegenerateWithOptions(ocrPayload, InputType.FILE);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
    
        setFileProcessingMessage(null);
    
        if (file.type === 'text/plain') {
            const reader = new FileReader();
            reader.onload = (event) => {
                const textContent = event.target?.result as string;
                onRegenerateWithOptions(textContent, InputType.FILE);
            };
            reader.readAsText(file);
        } else if (file.type === 'application/pdf') {
            setFileProcessingMessage(`A processar '${file.name}'...`);
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const arrayBuffer = event.target?.result as ArrayBuffer;
                    const loadingTask = pdfjsLib.getDocument(arrayBuffer);
                    const pdf = await loadingTask.promise;
                    let fullText = '';
                    for (let i = 1; i <= pdf.numPages; i++) {
                        const page = await pdf.getPage(i);
                        const textContent = await page.getTextContent();
                        fullText += textContent.items.map(item => (item as any).str).join(' ');
                    }
                    if (fullText.trim().length < 100) {
                        setFileProcessingMessage(`O PDF parece ser uma imagem. A extrair texto com OCR...`);
                        await handlePdfOcr(pdf);
                    } else {
                        onRegenerateWithOptions(fullText, InputType.FILE);
                    }
                } catch (error) {
                    console.error("Error processing PDF:", error);
                    setFileProcessingMessage('Não foi possível processar o ficheiro PDF.');
                }
            };
            reader.readAsArrayBuffer(file);
        } else {
            setFileProcessingMessage('Formato de ficheiro não suportado. Use .txt ou .pdf.');
        }
      };

    if (!isOpen) return null;

    return (
        <div 
            className="fixed inset-0 bg-black/80 z-50 flex justify-center items-center p-4 animate-fade-in"
            onClick={onClose}
            aria-modal="true"
            role="dialog"
        >
            <div 
                className="w-full max-w-md bg-[var(--card-background-color)] rounded-lg shadow-xl border border-gray-800 p-6 space-y-4 max-h-[90vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
            >
                <div className="text-center">
                    <h2 className="text-xl font-bold text-white font-serif-display">Regenerar Publicação</h2>
                    <p className="text-gray-400">para <span className="font-semibold text-[var(--primary-color)]">{day}</span></p>
                </div>
                
                {isLoading ? (
                     <div className="flex justify-center items-center py-8">
                        <svg className="animate-spin h-8 w-8 text-[var(--primary-color)]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="ml-4 text-gray-400">A gerar...</p>
                    </div>
                ) : (
                    <div className="space-y-4 pt-2">
                        <button
                            onClick={onRandomRegenerate}
                            disabled={!hasOriginalSource}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-md transition-colors bg-gray-700/80 text-gray-200 hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <RefreshIcon className="w-5 h-5" />
                            Gerar Nova Versão (mesma fonte)
                        </button>
                        
                        <div className="relative text-center">
                            <hr className="border-gray-700"/>
                            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[var(--card-background-color)] px-2 text-xs text-gray-500">OU</span>
                        </div>
                        
                        <form onSubmit={(e) => { e.preventDefault(); onRegenerateWithOptions(topic, InputType.TEXT); }} className="space-y-2">
                            <label htmlFor="topic-input" className="text-sm font-medium text-gray-300 flex items-center gap-2">
                               <TextIcon className="w-5 h-5 text-gray-500"/> Usar um novo tópico
                            </label>
                            <div className="flex gap-2">
                                <input id="topic-input" type="text" value={topic} onChange={e => setTopic(e.target.value)} placeholder="Ex: Liderança empática..."
                                    className="flex-grow p-2 bg-[#2a2a2a] rounded-md text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]" />
                                <button type="submit" disabled={!topic} className="px-4 py-2 bg-[var(--primary-color)] text-black font-bold rounded-md hover:bg-opacity-90 disabled:bg-opacity-40 disabled:cursor-not-allowed">Gerar</button>
                            </div>
                        </form>

                        <form onSubmit={(e) => { e.preventDefault(); onRegenerateWithOptions(url, InputType.URL); }} className="space-y-2">
                            <label htmlFor="url-input" className="text-sm font-medium text-gray-300 flex items-center gap-2">
                                <LinkIcon className="w-5 h-5 text-gray-500"/> Usar um novo URL
                            </label>
                             <div className="flex gap-2">
                                <input id="url-input" type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://exemplo.com/artigo"
                                    className="flex-grow p-2 bg-[#2a2a2a] rounded-md text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]" />
                                <button type="submit" disabled={!url} className="px-4 py-2 bg-[var(--primary-color)] text-black font-bold rounded-md hover:bg-opacity-90 disabled:bg-opacity-40 disabled:cursor-not-allowed">Gerar</button>
                            </div>
                        </form>

                        <div className="space-y-2">
                             <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                                <MicrophoneIcon className="w-5 h-5 text-gray-500"/> Usar uma nota de voz
                            </label>
                             <button type="button" onClick={handleToggleRecording} disabled={!speechRecognitionSupported}
                                className={`w-full flex items-center justify-center gap-2 p-2 rounded-md transition-colors ${isRecording ? 'bg-red-800/80 text-white animate-pulse' : 'bg-[#2a2a2a] text-gray-300 hover:bg-gray-600'}`}>
                                <MicrophoneIcon className="w-5 h-5" />
                                {isRecording ? 'A ouvir...' : 'Gravar nota de voz'}
                            </button>
                        </div>
                        
                        <div className="space-y-2">
                            <label htmlFor="file-input-modal" className="text-sm font-medium text-gray-300 flex items-center gap-2">
                               <UploadIcon className="w-5 h-5 text-gray-500"/> Usar um ficheiro
                            </label>
                            <label htmlFor="file-input-modal" className="w-full flex items-center justify-center gap-2 p-2 rounded-md transition-colors bg-[#2a2a2a] text-gray-300 hover:bg-gray-600 cursor-pointer">
                                <UploadIcon className="w-5 h-5"/>
                                <span>Selecionar .txt ou .pdf</span>
                            </label>
                            <input id="file-input-modal" type="file" className="hidden" accept=".txt,.pdf" onChange={handleFileChange} />
                             {fileProcessingMessage && <p className={`text-xs mt-1 text-center ${fileProcessingMessage.startsWith('Erro') || fileProcessingMessage.startsWith('Não') ? 'text-red-400' : 'text-gray-400'}`}>{fileProcessingMessage}</p>}
                        </div>

                    </div>
                )}

                 <div className="pt-2">
                    <button onClick={onClose} className="w-full py-2 text-gray-400 hover:text-white transition-colors text-sm">
                        Cancelar
                    </button>
                </div>
            </div>
        </div>
    );
};
