import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { InputType } from '../types';
import { TextIcon, MicrophoneIcon, LinkIcon, UploadIcon } from './icons';

// Set worker source for pdf.js
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;

interface InputAreaProps {
  onGenerate: (inputText: string, inputType: InputType) => void;
  onGenerateInspiration: () => void;
  isLoading: boolean;
  generateImage: boolean;
  onToggleGenerateImage: (checked: boolean) => void;
}

const iconMap: Record<InputType, React.ReactNode> = {
  [InputType.TEXT]: <TextIcon />,
  [InputType.VOICE]: <MicrophoneIcon />,
  [InputType.URL]: <LinkIcon />,
  [InputType.FILE]: <UploadIcon />,
};

// Add minimal types for Web Speech API to resolve TypeScript errors.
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

// Define SpeechRecognition types for browsers that use webkit prefix
declare global {
  interface Window {
    SpeechRecognition: typeof SpeechRecognition;
    webkitSpeechRecognition: typeof SpeechRecognition;
  }
}

export const InputArea: React.FC<InputAreaProps> = ({ onGenerate, onGenerateInspiration, isLoading, generateImage, onToggleGenerateImage }) => {
  const [activeInput, setActiveInput] = useState<InputType>(InputType.TEXT);
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(false);
  const [fileProcessingMessage, setFileProcessingMessage] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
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
    // Cleanup on unmount
    return () => {
      stopRecognition();
    };
  }, [stopRecognition]);
  
  const handleToggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecognition();
      return;
    }

    if (!speechRecognitionSupported) {
      setSpeechError("O reconhecimento de voz não é suportado neste navegador.");
      return;
    }
    
    setSpeechError(null);
    setInputValue(''); 
    
    try {
      const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognitionAPI();
      recognition.lang = 'pt-PT';
      recognition.interimResults = false;
      recognition.continuous = false; // Let browser handle end of speech
      recognitionRef.current = recognition;

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        const transcript = event.results[0][0].transcript;
        setInputValue(transcript);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'network') {
          setSpeechError('Erro de rede. A ligação ao serviço de voz falhou.');
        } else if (event.error === 'no-speech') {
          setSpeechError('Não foi detetada fala. Por favor, tente novamente.');
        } else if (event.error === 'audio-capture') {
          setSpeechError('Não foi possível aceder ao microfone.');
        } else {
          setSpeechError('Ocorreu um erro inesperado na gravação.');
        }
        // onend will be called automatically by the browser, which will clean up
      };

      recognition.onend = () => {
        setIsRecording(false);
        recognitionRef.current = null;
      };

      recognition.start();
      setIsRecording(true);

    } catch (err) {
      console.error("Failed to start speech recognition:", err);
      setSpeechError("Não foi possível iniciar o reconhecimento de voz.");
      setIsRecording(false);
    }

  }, [isRecording, speechRecognitionSupported, stopRecognition]);

  const handlePdfOcr = async (pdf: pdfjsLib.PDFDocumentProxy) => {
    const imageParts = [];
    const numPagesToOcr = Math.min(pdf.numPages, 5); // Limit to 5 pages for performance
    for (let i = 1; i <= numPagesToOcr; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) continue;

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport }).promise;
        const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
        imageParts.push({
            inlineData: { mimeType: 'image/jpeg', data: base64Image },
        });
    }
    const ocrPayload = 'OCR_PDF::' + JSON.stringify(imageParts);
    onGenerate(ocrPayload, InputType.FILE);
  };


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setInputValue('');
    setFileProcessingMessage(null);

    if (file.type === 'text/plain') {
        const reader = new FileReader();
        reader.onload = (event) => {
            const textContent = event.target?.result as string;
            setInputValue(textContent);
            setFileProcessingMessage(`Ficheiro '${file.name}' carregado.`);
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
                
                // Heuristic: If text is very short, assume it's scanned and needs OCR
                if (fullText.trim().length < 100) {
                    setFileProcessingMessage(`O PDF parece ser uma imagem. A extrair texto com OCR...`);
                    await handlePdfOcr(pdf);
                } else {
                    setInputValue(fullText);
                    setFileProcessingMessage(`Conteúdo de '${file.name}' extraído com sucesso.`);
                }
            } catch (error) {
                console.error("Error processing PDF:", error);
                setFileProcessingMessage('Não foi possível processar o ficheiro PDF.');
            }
        };
        reader.readAsArrayBuffer(file);
    } else {
        setFileProcessingMessage('Formato de ficheiro não suportado. Por favor, use .txt ou .pdf.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(inputValue, activeInput);
  };

  const renderInput = () => {
    switch (activeInput) {
      case InputType.VOICE:
        return (
          <div className="flex flex-col items-center justify-center h-48 bg-[#191919] rounded-md">
            <button
              type="button"
              onClick={handleToggleRecording}
              disabled={!speechRecognitionSupported}
              className={`flex items-center justify-center w-20 h-20 rounded-full transition-all duration-300 ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-[#b5a068] hover:bg-opacity-90'} text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#191919] focus:ring-[#b5a068]`}
              aria-label={isRecording ? 'Parar gravação' : 'Iniciar gravação'}
            >
              <MicrophoneIcon className="w-8 h-8"/>
            </button>
            <p className="mt-4 text-gray-400 text-sm">
              {isRecording ? 'A ouvir...' : 'Clique para gravar a sua ideia'}
            </p>
            {inputValue && <p className="text-gray-300 mt-2 text-center text-xs italic p-2 max-h-16 overflow-y-auto">"{inputValue}"</p>}
            {speechError && <p className="text-red-400 text-xs mt-2">{speechError}</p>}
          </div>
        );
      case InputType.FILE:
        return (
             <div className="flex flex-col items-center justify-center w-full h-48">
                <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-full border-2 border-gray-700 border-dashed rounded-md cursor-pointer bg-[#191919] hover:bg-[#222222] transition-colors">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                        <UploadIcon className="w-8 h-8 mb-4 text-gray-500"/>
                        <p className="mb-2 text-sm text-gray-400"><span className="font-semibold text-gray-300">Clique para carregar</span> ou arraste e solte</p>
                        <p className="text-xs text-gray-500">Ficheiros .txt ou .pdf</p>
                    </div>
                    <input id="dropzone-file" type="file" className="hidden" accept=".txt,.pdf" onChange={handleFileChange} />
                </label>
                {fileProcessingMessage && <p className="text-gray-400 text-xs mt-3 text-center">{fileProcessingMessage}</p>}
            </div> 
        );
      case InputType.URL:
      case InputType.TEXT:
      default:
        return (
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder={
              activeInput === InputType.URL 
              ? "Cole aqui um URL para análise..." 
              : "Escreva a sua ideia, insight ou tópico aqui..."
            }
            className="w-full h-48 p-4 bg-[#191919] rounded-md text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[#b5a068] resize-none"
          />
        );
    }
  };

  return (
    <div className="bg-[#191919] rounded-lg shadow-lg p-1">
        <div className="flex border-b border-gray-800">
            {Object.values(InputType).map((type) => (
                <button
                    key={type}
                    onClick={() => { setActiveInput(type); setInputValue(''); setFileProcessingMessage(null); setSpeechError(null); }}
                    className={`flex-1 flex items-center justify-center gap-2 p-3 text-sm font-medium transition-colors border-b-2 ${activeInput === type ? 'border-[#b5a068] text-[#b5a068]' : 'border-transparent text-gray-400 hover:bg-gray-800/50'}`}
                >
                    {iconMap[type]}
                    {type}
                </button>
            ))}
        </div>
      <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-4">
        <div>{renderInput()}</div>
        <div className="flex items-center justify-center pt-2">
            <label htmlFor="generate-image-checkbox" className="flex items-center cursor-pointer text-sm text-gray-400 hover:text-gray-300 transition-colors">
                <input
                    id="generate-image-checkbox"
                    type="checkbox"
                    checked={generateImage}
                    onChange={(e) => onToggleGenerateImage(e.target.checked)}
                    className="w-4 h-4 bg-gray-700 border-gray-600 rounded text-[#b5a068] focus:ring-[#b5a068] focus:ring-2"
                />
                <span className="ml-3">Adicionar imagem de capa</span>
            </label>
        </div>
        <div className="flex flex-col sm:flex-row gap-4">
            <button
                type="button"
                onClick={onGenerateInspiration}
                disabled={isLoading}
                className="w-full border border-[#b5a068] text-[#b5a068] font-bold py-3 px-4 rounded-md hover:bg-[#b5a068] hover:text-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#191919] focus:ring-[#b5a068]"
            >
                {isLoading ? 'A gerar...' : 'Inspiração Rápida'}
            </button>
            <button
                type="submit"
                disabled={isLoading || !inputValue}
                className="w-full bg-[#b5a068] text-black font-bold py-3 px-4 rounded-md hover:bg-opacity-90 transition-opacity disabled:bg-opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#191919] focus:ring-[#b5a068]"
            >
                {isLoading ? 'A gerar...' : 'Gerar Publicação'}
            </button>
        </div>
      </form>
    </div>
  );
};