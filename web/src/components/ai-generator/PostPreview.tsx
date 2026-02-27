
import React, { useState, useCallback } from 'react';
import { ClipboardIcon, CheckIcon, LinkedinIcon, InstagramIcon, FacebookIcon, XIcon } from './icons';
import type { Platform, PlatformContent, InstagramContent } from './types';
import { appendBrandLinks } from '../../utils/textFormatters';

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
          <div style={{ whiteSpace: 'pre-wrap', color: '#d1d5db', fontSize: '.875rem', lineHeight: 1.7 }}>
            {content.caption}
          </div>
          <div style={{ marginTop: '1rem', whiteSpace: 'pre-wrap', color: '#9ca3af', fontSize: '.8rem' }}>
            {content.hashtags}
          </div>
        </>
      );
    }
    return (
      <div style={{ whiteSpace: 'pre-wrap', color: '#d1d5db', fontSize: '.875rem', lineHeight: 1.7 }}>
        {platform === 'linkedin' ? appendBrandLinks(content) : content}
      </div>
    );
  }

  return (
    <div className="gen-post-preview">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem' }}>
          <div style={{ width: '3rem', height: '3rem', borderRadius: '50%', background: 'linear-gradient(135deg, #374151, #1f2937)', border: '1px solid #4b5563', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-color)', flexShrink: 0 }}>
            {details.icon}
          </div>
          <div>
            <p style={{ fontWeight: 700, color: '#fff', fontSize: '1rem', margin: 0 }}>{details.profileName}</p>
            <p style={{ fontSize: '.75rem', color: '#9ca3af', margin: 0 }}>{details.profileHandle}</p>
          </div>
        </div>
        <button
          onClick={handleCopyText}
          className={`gen-btn gen-btn--sm ${textCopied ? 'gen-btn--secondary' : 'gen-btn--primary'}`}
          aria-label="Copiar Texto"
        >
          {textCopied ? <CheckIcon /> : <ClipboardIcon />}
          {textCopied ? 'Copiado!' : 'Copiar Texto'}
        </button>
      </div>

      {renderContent()}
    </div>
  );
};
