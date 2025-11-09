
import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { InputType, StrategicGoal } from '../types';
import { TextIcon, MicrophoneIcon, LinkIcon, UploadIcon, ImageIcon } from './icons';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;

interface InputAreaProps {
  onGenerate: (inputText: string, inputType: InputType, uploadedImageBase64?: string, source?: undefined, ctaLink?: string) => void;
  onGenerateInspiration: () => void;
  isLoading: boolean;
  generateImage: boolean;
  onToggleGenerateImage: (checked: boolean) => void;
  enableWebSearch: boolean;
  onToggleWebSearch: (checked: boolean) => void;
  strategicGoal: StrategicGoal;
  ctaLink: string;
  onCtaLinkChange: (value: string) => void;
  uploadedImage: string | null;
  onUploadedImageChange: (image: string | null) => void;
}

const inputIconMap: Record<InputType, React.ReactNode> = {
  [InputType.TEXT]: <TextIcon />,
  [InputType.VOICE]: <MicrophoneIcon />,
  [InputType.URL]: <LinkIcon />,
  [InputType.FILE]: <UploadIcon />,
};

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


export const InputArea: React.FC<InputAreaProps> = ({ 
    onGenerate, 
    onGenerateInspiration, 
    isLoading, 
    generateImage, 
    onToggleGenerateImage,
    enableWebSearch,
    onToggleWebSearch,
    strategicGoal,
    ctaLink,
    onCtaLinkChange,
    uploadedImage,
    onUploadedImageChange,
}) => {
  const [activeInput, setActiveInput] = useState<InputType>(InputType.TEXT);
  const [inputValue, setInputValue] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [speechRecognitionSupported, setSpeechRecognitionSupported] = useState(false);
  const [fileProcessingMessage, setFileProcessingMessage] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const [finalTranscript, setFinalTranscript] = useState<string>('');

  useEffect(() => {
    if (strategicGoal !== 'leadGeneration') {
      onCtaLinkChange('');
    }
  }, [strategicGoal, onCtaLinkChange]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = (event) => {
            onUploadedImageChange(event.target?.result as string);
        };
        reader.readAsDataURL(file);
    } else {
        onUploadedImageChange(null);
    }
    e.target.value = '';
  };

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
    return () => {
      stopRecognition();
    };
  }, [stopRecognition]);
  
  // Decouple generation from API event via useEffect
  useEffect(() => {
      if (finalTranscript.trim()) {
          onGenerate(finalTranscript, InputType.VOICE, uploadedImage, undefined, ctaLink);
          setFinalTranscript(''); // Reset after triggering
      }
  }, [finalTranscript, onGenerate, uploadedImage, ctaLink]);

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
            setSpeechError('Erro de rede. A ligação ao serviço de voz falhou.');
          } else if (event.error === 'no-speech') {
            setSpeechError('Não foi detetada fala. Tente novamente.');
          } else if (event.error === 'audio-capture') {
            setSpeechError('Não foi possível aceder ao microfone.');
          } else {
            setSpeechError('Ocorreu um erro inesperado na gravação.');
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
        setSpeechError("Não foi possível iniciar o reconhecimento de voz.");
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
        await page.render({ canvas, canvasContext: context, viewport }).promise;
        const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
        imageParts.push({ inlineData: { mimeType: 'image/jpeg', data: base64Image } });
    }
    const ocrPayload = 'OCR_PDF::' + JSON.stringify(imageParts);
    onGenerate(ocrPayload, InputType.FILE, uploadedImage, undefined, ctaLink);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileProcessingMessage(null);
    setInputValue(file.name); // Show file name

    if (file.type === 'text/plain') {
        const reader = new FileReader();
        reader.onload = (event) => {
            const textContent = event.target?.result as string;
            onGenerate(textContent, InputType.FILE, uploadedImage, undefined, ctaLink);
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
                    onGenerate(fullText, InputType.FILE, uploadedImage, undefined, ctaLink);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGenerate(inputValue, activeInput, uploadedImage, undefined, ctaLink);
  };

  const renderInput = () => {
    if (activeInput === InputType.VOICE) {
        return (
          <div className="w-full h-48 p-4 bg-[#222] rounded-md flex flex-col items-center justify-center text-center">
            <button type="button" onClick={handleToggleRecording} disabled={!speechRecognitionSupported}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-colors ${isRecording ? 'bg-red-800/80 animate-pulse' : 'bg-[var(--primary-color)] text-black'}`}>
              <MicrophoneIcon className="w-10 h-10" />
            </button>
            <p className="mt-4 text-gray-400">{isRecording ? 'A ouvir...' : 'Clique para gravar a sua ideia'}</p>
            {speechError && <p className="mt-2 text-red-400 text-sm">{speechError}</p>}
            {!speechRecognitionSupported && <p className="mt-2 text-yellow-400 text-sm">Reconhecimento de voz não suportado.</p>}
          </div>
        );
    }

    if (activeInput === InputType.FILE) {
        return (
            <div className="w-full h-48 p-4 bg-[#222] rounded-md flex flex-col items-center justify-center text-center border-2 border-dashed border-gray-700">
                <label htmlFor="file-upload-input" className="cursor-pointer text-center">
                    <UploadIcon className="w-10 h-10 mx-auto text-gray-500 mb-2"/>
                    <p className="font-semibold text-gray-300">Clique para carregar um ficheiro</p>
                    <p className="text-xs text-gray-500 mt-1">(.txt ou .pdf)</p>
                    <input id="file-upload-input" type="file" className="hidden" accept=".txt,.pdf" onChange={handleFileChange} />
                </label>
                {fileProcessingMessage && <p className="mt-4 text-sm text-yellow-400">{fileProcessingMessage}</p>}
                {inputValue && !fileProcessingMessage && <p className="mt-4 text-sm text-gray-300">Ficheiro selecionado: {inputValue}</p>}
            </div>
        )
    }

    return (
      <textarea
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        placeholder={
          activeInput === InputType.URL 
          ? "Cole aqui um URL para análise..." 
          : "Escreva a sua ideia, insight ou tópico aqui..."
        }
        className="w-full h-48 p-4 bg-[#222] rounded-md text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)] resize-none"
      />
    );
  };

  return (
    <div className="bg-[var(--card-background-color)] rounded-lg shadow-lg p-1">
      <div className="flex border-b border-gray-800">
        {Object.values(InputType).map((type) => (
          <button
            key={type}
            onClick={() => { setActiveInput(type); setInputValue(''); setFileProcessingMessage(null); setSpeechError(null); }}
            className={`flex-1 flex items-center justify-center gap-2 p-3 text-sm font-medium transition-colors border-b-2 ${activeInput === type ? 'border-[var(--primary-color)] text-[var(--primary-color)]' : 'border-transparent text-gray-400 hover:bg-gray-800/50'}`}
          >
            {inputIconMap[type]}
            {type}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="p-4 md:p-6 space-y-4">
        <div>{renderInput()}</div>

        {strategicGoal === 'leadGeneration' && (
          <div className="animate-fade-in">
            <label htmlFor="cta-link-input" className="block text-sm font-medium text-gray-400 mb-2">
              Call-to-Action Link (Opcional)
            </label>
            <input
              id="cta-link-input"
              type="url"
              value={ctaLink}
              onChange={(e) => onCtaLinkChange(e.target.value)}
              placeholder="https://exemplo.com/webinar"
              className="w-full p-2 bg-[#222] rounded-md text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-[var(--primary-color)]"
            />
          </div>
        )}

        {(activeInput === InputType.TEXT || activeInput === InputType.VOICE) && (
            <div className="pt-2 text-center">
                <label 
                    htmlFor="web-search-checkbox" 
                    className="flex items-center justify-center cursor-pointer text-sm transition-colors text-gray-400 hover:text-gray-300"
                >
                    <input
                        id="web-search-checkbox"
                        type="checkbox"
                        checked={enableWebSearch}
                        onChange={(e) => onToggleWebSearch(e.target.checked)}
                        className="w-4 h-4 bg-gray-700 border-gray-600 rounded text-[var(--primary-color)] focus:ring-[var(--primary-color)] focus:ring-2"
                    />
                    <span className="ml-3">Ativar Pesquisa na Web</span>
                </label>
                {enableWebSearch && (
                    <p className="text-xs text-gray-500 mt-1">A geração pode demorar mais tempo.</p>
                )}
            </div>
        )}

        <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <label htmlFor="image-upload-input" className="w-full flex items-center justify-center gap-3 px-4 py-3 text-sm rounded-md transition-colors bg-gray-700/80 text-gray-200 hover:bg-gray-700 cursor-pointer">
                <ImageIcon className="w-5 h-5" />
                <span>{uploadedImage ? "Alterar Imagem" : "Carregar Imagem"}</span>
                <input id="image-upload-input" type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
            </label>
            
            <label 
                htmlFor="generate-image-checkbox" 
                className={`flex items-center cursor-pointer text-sm transition-colors justify-center ${
                    uploadedImage ? 'text-gray-600 cursor-not-allowed' : 'text-gray-400 hover:text-gray-300'
                }`}
            >
                <input
                    id="generate-image-checkbox"
                    type="checkbox"
                    checked={generateImage}
                    onChange={(e) => onToggleGenerateImage(e.target.checked)}
                    disabled={!!uploadedImage}
                    className="w-4 h-4 bg-gray-700 border-gray-600 rounded text-[var(--primary-color)] focus:ring-[var(--primary-color)] focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
                <span className="ml-3">Gerar imagem de capa por IA</span>
            </label>
        </div>

        {uploadedImage && (
            <div className="relative w-32 h-32 mx-auto rounded-lg overflow-hidden group">
                <img src={uploadedImage} alt="Pré-visualização da imagem" className="w-full h-full object-cover"/>
                <button 
                    type="button"
                    onClick={() => onUploadedImageChange(null)}
                    className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Remover imagem"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 pt-4">
            <button
                type="button"
                onClick={() => onGenerateInspiration()}
                disabled={isLoading}
                className="w-full border border-[var(--primary-color)] text-[var(--primary-color)] font-bold py-3 px-4 rounded-md hover:bg-[var(--primary-color)] hover:text-black transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--card-background-color)] focus:ring-[var(--primary-color)]"
            >
                {isLoading ? 'A gerar...' : 'Inspiração Rápida'}
            </button>
            <button
                type="submit"
                disabled={isLoading || (activeInput !== InputType.FILE && activeInput !== InputType.VOICE && !inputValue)}
                className="w-full bg-[var(--primary-color)] text-black font-bold py-3 px-4 rounded-md hover:bg-opacity-90 transition-opacity disabled:bg-opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[var(--card-background-color)] focus:ring-[var(--primary-color)]"
            >
                {isLoading ? 'A gerar...' : 'Gerar Publicação'}
            </button>
        </div>
      </form>
    </div>
  );
};
