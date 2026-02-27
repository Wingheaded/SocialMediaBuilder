
import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { InputType } from './types';
import type { StrategicGoal } from './types';
import { TextIcon, MicrophoneIcon, LinkIcon, UploadIcon, ImageIcon } from './icons';

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@4.4.168/build/pdf.worker.min.mjs`;

interface InputAreaProps {
  onGenerate: (inputText: string, inputType: InputType, source?: undefined, ctaLink?: string) => void;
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
      onGenerate(finalTranscript, InputType.VOICE, undefined, ctaLink);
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
      await page.render({ canvasContext: context, viewport }).promise;
      const base64Image = canvas.toDataURL('image/jpeg').split(',')[1];
      imageParts.push({ inlineData: { mimeType: 'image/jpeg', data: base64Image } });
    }
    const ocrPayload = 'OCR_PDF::' + JSON.stringify(imageParts);
    onGenerate(ocrPayload, InputType.FILE, undefined, ctaLink);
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
        onGenerate(textContent, InputType.FILE, undefined, ctaLink);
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
            onGenerate(fullText, InputType.FILE, undefined, ctaLink);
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
    onGenerate(inputValue, activeInput, undefined, ctaLink);
  };

  const renderInput = () => {
    if (activeInput === InputType.VOICE) {
      return (
        <div className="gen-zone">
          <button type="button" onClick={handleToggleRecording} disabled={!speechRecognitionSupported}
            className={`gen-zone-btn ${isRecording ? 'gen-zone-btn--recording animate-pulse' : ''}`}>
            <MicrophoneIcon />
          </button>
          <p>{isRecording ? 'A ouvir...' : 'Clique para gravar a sua ideia'}</p>
          {speechError && <p className="text-red">{speechError}</p>}
          {!speechRecognitionSupported && <p className="text-yellow">Reconhecimento de voz não suportado.</p>}
        </div>
      );
    }

    if (activeInput === InputType.FILE) {
      return (
        <div className="gen-zone gen-zone--file">
          <label htmlFor="file-upload-input" style={{ cursor: 'pointer', textAlign: 'center' }}>
            <UploadIcon />
            <p style={{ fontWeight: 600, color: '#d1d5db' }}>Clique para carregar um ficheiro</p>
            <p style={{ fontSize: '.75rem', color: '#6b7280', marginTop: '.25rem' }}>(.txt ou .pdf)</p>
            <input id="file-upload-input" type="file" style={{ display: 'none' }} accept=".txt,.pdf" onChange={handleFileChange} />
          </label>
          {fileProcessingMessage && <p className="text-yellow">{fileProcessingMessage}</p>}
          {inputValue && !fileProcessingMessage && <p>Ficheiro selecionado: {inputValue}</p>}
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
        className="gen-textarea"
      />
    );
  };

  return (
    <div className="gen-card gen-input-card">
      <div className="gen-input-tabs">
        {Object.values(InputType).map((type) => (
          <button
            key={type}
            onClick={() => { setActiveInput(type); setInputValue(''); setFileProcessingMessage(null); setSpeechError(null); }}
            className={`gen-input-tab ${activeInput === type ? 'gen-input-tab--active' : ''}`}
          >
            {inputIconMap[type]}
            {type}
          </button>
        ))}
      </div>
      <form onSubmit={handleSubmit} className="gen-input-form">
        <div>{renderInput()}</div>

        {strategicGoal === 'leadGeneration' && (
          <div className="gen-cta">
            <label htmlFor="cta-link-input">
              Call-to-Action Link (Opcional)
            </label>
            <input
              id="cta-link-input"
              type="url"
              value={ctaLink}
              onChange={(e) => onCtaLinkChange(e.target.value)}
              placeholder="https://exemplo.com/webinar"
            />
          </div>
        )}

        {(activeInput === InputType.TEXT || activeInput === InputType.VOICE) && (
          <div className="gen-web-search">
            <label htmlFor="web-search-checkbox">
              <input
                id="web-search-checkbox"
                type="checkbox"
                checked={enableWebSearch}
                onChange={(e) => onToggleWebSearch(e.target.checked)}
              />
              <span>Ativar Pesquisa na Web</span>
            </label>
            {enableWebSearch && (
              <p className="gen-hint">A geração pode demorar mais tempo.</p>
            )}
          </div>
        )}

        <div className="gen-image-row">
          <label htmlFor="image-upload-input" className="gen-upload-label">
            <ImageIcon />
            <span>{uploadedImage ? "Alterar Imagem" : "Carregar Imagem"}</span>
            <input id="image-upload-input" type="file" accept="image/*" onChange={handleImageUpload} />
          </label>

          <label
            htmlFor="generate-image-checkbox"
            className={`gen-generate-img-check ${uploadedImage ? 'gen-generate-img-check--disabled' : ''}`}
          >
            <input
              id="generate-image-checkbox"
              type="checkbox"
              checked={generateImage}
              onChange={(e) => onToggleGenerateImage(e.target.checked)}
              disabled={!!uploadedImage}
            />
            <span>Gerar imagem de capa por IA</span>
          </label>
        </div>

        {uploadedImage && (
          <div className="gen-uploaded-preview">
            <img src={uploadedImage} alt="Pré-visualização da imagem" />
            <button
              type="button"
              onClick={() => onUploadedImageChange(null)}
              aria-label="Remover imagem"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )}

        <div className="gen-actions">
          <button
            type="button"
            onClick={() => onGenerateInspiration()}
            disabled={isLoading}
            className="gen-btn gen-btn--outline"
          >
            {isLoading ? 'A gerar...' : 'Inspiração Rápida'}
          </button>
          <button
            type="submit"
            disabled={isLoading || (activeInput !== InputType.FILE && activeInput !== InputType.VOICE && !inputValue)}
            className="gen-btn gen-btn--primary"
          >
            {isLoading ? 'A gerar...' : 'Gerar Publicação'}
          </button>
        </div>
      </form>
    </div>
  );
};
