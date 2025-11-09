
import React, { useState, useCallback } from 'react';
import { ClipboardIcon, CheckIcon, LinkedinIcon, InstagramIcon, FacebookIcon, XIcon } from './icons';
import { Platform, PlatformContent, InstagramContent } from '../types';
import { appendBrandLinks } from '../utils/textFormatters';

interface PostPreviewProps {
  platform: Platform;
  content: PlatformContent;
}

function isInstagramContent(content: PlatformContent): content is InstagramContent {
  return typeof content === 'object' && content !== null && 'caption' in content && 'hashtags' in content;
}

const platformDetails: Record<Platform, { name: string; icon: React.ReactNode; profileName: string; profileHandle: string }> = {
    linkedin: { name: "LinkedIn", icon: <LinkedinIcon />, profileName: "Paulo André", profileHandle: "Ghostwritten by You" },
    instagram: { name: "Instagram", icon: <InstagramIcon />, profileName: "pauloandre.design", profileHandle: "Traços Interiores" },
    facebook: { name: "Facebook", icon: <FacebookIcon />, profileName: "Paulo André", profileHandle: "Traços Interiores Page" },
    x: { name: "X (Twitter)", icon: <XIcon />, profileName: "Paulo André", profileHandle: "@pauloandre_design" },
};

export const PostPreview: React.FC<PostPreviewProps> = ({ platform, content }) => {
  const [textCopied, setTextCopied] = useState(false);

  const getTextToCopy = useCallback((): string => {
    if (isInstagramContent(content)) {
        return `${content.caption}\n\n...\n\n${content.hashtags}`;
    }
    // LinkedIn is the only one that gets brand links appended automatically
    return platform === 'linkedin' ? appendBrandLinks(content) : content;
  }, [content, platform]);

  const handleCopyText = useCallback(() => {
    const textToCopy = getTextToCopy();
    navigator.clipboard.writeText(textToCopy).then(() => {
      setTextCopied(true);
      setTimeout(() => setTextCopied(false), 2000);
    }).catch(err => {
      console.error('Failed to copy text: ', err);
    });
  }, [getTextToCopy]);

  const details = platformDetails[platform];

  const renderContent = () => {
    if (isInstagramContent(content)) {
        return (
            <>
                <div className="text-gray-300 whitespace-pre-wrap text-sm sm:text-base selection:bg-[var(--primary-color)] selection:text-black">
                    {content.caption}
                </div>
                <div className="mt-4 text-gray-400 whitespace-pre-wrap text-sm selection:bg-[var(--primary-color)] selection:text-black">
                    {content.hashtags}
                </div>
            </>
        );
    }
    return (
        <div className="text-gray-300 whitespace-pre-wrap text-sm sm:text-base selection:bg-[var(--primary-color)] selection:text-black">
            {platform === 'linkedin' ? appendBrandLinks(content) : content}
        </div>
    );
  }

  return (
    <div className="bg-[#222222] rounded-b-lg">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
            <div className='flex items-center'>
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-gray-700 to-gray-800 flex-shrink-0 border border-gray-600 flex items-center justify-center text-[var(--primary-color)]">
                   {details.icon}
                </div>
                <div className="ml-3">
                    <p className="font-bold text-white font-serif-display text-lg">{details.profileName}</p>
                    <p className="text-xs text-gray-400">{details.profileHandle}</p>
                </div>
            </div>
             <button
                onClick={handleCopyText}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-all duration-200 ${textCopied ? 'bg-green-800/50 text-green-300' : 'bg-[var(--primary-color)] text-black hover:bg-opacity-90'}`}
                aria-label="Copiar Texto"
            >
                {textCopied ? <CheckIcon className="w-4 h-4" /> : <ClipboardIcon className="w-4 h-4" />}
                {textCopied ? 'Copiado!' : 'Copiar Texto'}
            </button>
        </div>
        
        {renderContent()}
        
      </div>
    </div>
  );
};
