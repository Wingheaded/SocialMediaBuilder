import React, { useState, useCallback } from 'react';
import { ClipboardIcon, CheckIcon, DownloadIcon, TrashIcon } from './icons';
import { PostContent } from '../types';
import { appendBrandLinks } from '../utils/textFormatters';

interface PostPreviewProps {
  content: PostContent;
  onClear: () => void;
}

export const PostPreview: React.FC<PostPreviewProps> = ({ content, onClear }) => {
  const [textCopied, setTextCopied] = useState(false);

  const fullPostTextWithLinks = appendBrandLinks(content.text);

  const handleCopyText = useCallback(() => {
    navigator.clipboard.writeText(fullPostTextWithLinks).then(() => {
      setTextCopied(true);
      setTimeout(() => setTextCopied(false), 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
      // You can add a user-facing error message here if needed
    });
  }, [fullPostTextWithLinks]);


  const handleSaveImage = useCallback(() => {
    if (!content.imageUrl) return;
    const link = document.createElement('a');
    link.href = content.imageUrl;
    link.download = 'linkedin-post-image.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [content.imageUrl]);

  const proxiedImageUrl =
    content.imageUrl && content.imageType === 'fetched'
      ? `https://corsproxy.io/?${encodeURIComponent(content.imageUrl)}`
      : content.imageUrl;

  return (
    <div className="bg-[#191919] rounded-lg shadow-xl overflow-hidden animate-fade-in border border-gray-800">
      {content.imageUrl && (
          <div className="relative">
            <img 
                src={proxiedImageUrl || ''} 
                alt="Imagem de capa da publicação" 
                className="w-full max-h-96 object-cover" 
            />
            {content.imageType && (
              <div className="absolute bottom-2 right-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded-md">
                {content.imageType === 'fetched' ? 'Imagem do artigo original' : 'Imagem gerada por IA'}
              </div>
            )}
          </div>
      )}
      <div className="p-5 sm:p-6">
        <div className="flex items-center mb-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-gray-700 to-gray-800 flex-shrink-0 border border-gray-600"></div>
          <div className="ml-3">
            <p className="font-bold text-white font-serif-display text-lg">Paulo André</p>
            <p className="text-xs text-gray-400">Ghostwritten by You</p>
          </div>
        </div>
        <div className="text-gray-300 whitespace-pre-wrap text-sm sm:text-base selection:bg-[#b5a068] selection:text-black">
            {fullPostTextWithLinks}
        </div>
        
        {/* Action Buttons */}
        <div className="mt-6 pt-4 border-t border-gray-800 flex flex-wrap gap-3 justify-end">
            {content.imageUrl && (
                <button
                    onClick={handleSaveImage}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors bg-gray-700 text-gray-200 hover:bg-gray-600"
                    aria-label="Guardar Imagem"
                >
                    <DownloadIcon className="w-4 h-4" />
                    Guardar Imagem
                </button>
            )}
             <button
                onClick={onClear}
                className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors bg-gray-700 text-gray-200 hover:bg-gray-600"
                aria-label="Limpar Publicação"
            >
                <TrashIcon className="w-4 h-4" />
                Limpar
            </button>
            <button
                onClick={handleCopyText}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-all duration-200 ${textCopied ? 'bg-green-800/50 text-green-300' : 'bg-[#b5a068] text-black hover:bg-opacity-90'}`}
                aria-label="Copiar Texto"
            >
                {textCopied ? <CheckIcon className="w-4 h-4" /> : <ClipboardIcon className="w-4 h-4" />}
                {textCopied ? 'Copiado!' : 'Copiar Texto'}
            </button>
        </div>
      </div>
      {content.imageUrl && (
        <div className="bg-gray-800/50 px-5 py-3 text-center text-xs text-gray-400 border-t border-gray-800">
          <p>
            <b>Para publicar com imagem:</b> 1. Guarde a imagem. 2. Copie o texto e cole no LinkedIn. 3. Anexe a imagem guardada.
          </p>
        </div>
      )}
    </div>
  );
};