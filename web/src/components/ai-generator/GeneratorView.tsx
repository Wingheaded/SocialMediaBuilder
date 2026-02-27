
import React, { useState, useCallback, useEffect } from 'react';
import './GeneratorView.css';
import { InputArea } from './InputArea';
import { Loader } from './Loader';
import { InspirationSources } from './InspirationSources';
import { WeeklyPlanner } from './WeeklyPlanner';
import { ViewPostModal } from './ViewPostModal';
import { RegenerateModal } from './RegenerateModal';
import { geminiService } from '../../services/gemini';
import { InputType } from './types';
import type { PostContent, ViewMode, InspirationSource, Platform, StrategicGoal } from './types';
import { inspirationSources } from '../../data/inspirationSources';
import { CalendarIcon, PostIcon, LinkedinIcon, InstagramIcon, FacebookIcon, XIcon, TrashIcon } from './icons';
import { brandConfig } from '../../config/brandConfig';
import { PostPreview } from './PostPreview';
import { StrategicGoalSelector } from './StrategicGoalSelector';
import { usePosts } from '../../hooks/usePosts';
import type { Post, PostingDay } from '../../types';
import { resolveNextPostingDates, DEFAULT_POSTING_DAYS } from '../../utils/cadenceResolver';
import { useWorkspace } from '../../contexts/WorkspaceContext';
import { useAuth } from '../../contexts/AuthContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';

const platformDetails: Record<Platform, { name: string; icon: React.ReactNode }> = {
  linkedin: { name: "LinkedIn", icon: <LinkedinIcon /> },
  instagram: { name: "Instagram", icon: <InstagramIcon /> },
  facebook: { name: "Facebook", icon: <FacebookIcon /> },
  x: { name: "X (Twitter)", icon: <XIcon /> },
};

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingSources, setIsFetchingSources] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [generatedContent, setGeneratedContent] = useState<PostContent | null>(null);
  const [displayedSources, setDisplayedSources] = useState<InspirationSource[]>([]);
  const [selectedSource, setSelectedSource] = useState<InspirationSource | null>(null);

  const [weeklyPosts, setWeeklyPosts] = useState<(PostContent | null)[]>(Array(5).fill(null));
  const [weekSources, setWeekSources] = useState<InspirationSource[]>([]);
  const [plannerLoading, setPlannerLoading] = useState<boolean[]>(Array(5).fill(false));
  const [isGeneratingWeek, setIsGeneratingWeek] = useState<boolean>(false);
  const [selectedPostForModal, setSelectedPostForModal] = useState<PostContent | null>(null);
  const [regenerateModalInfo, setRegenerateModalInfo] = useState<{
    isOpen: boolean;
    dayIndex: number | null;
    hasOriginalSource: boolean;
  }>({
    isOpen: false,
    dayIndex: null,
    hasOriginalSource: false
  });

  const { addPost } = usePosts();
  const [isSaving, setIsSaving] = useState(false);
  // Phase 3.8: Workspace posting cadence (fetched from workspace config, defaults to Mon-Fri)
  const [workspacePostingDays, setWorkspacePostingDays] = useState<PostingDay[]>(DEFAULT_POSTING_DAYS);
  const { clientId } = useWorkspace();
  const { user } = useAuth();

  const [generateImage, setGenerateImage] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('single');
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>('linkedin');
  const [enableWebSearch, setEnableWebSearch] = useState(false);
  const [strategicGoal, setStrategicGoal] = useState<StrategicGoal>('onlinePresence');
  const [ctaLink, setCtaLink] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [inputAreaKey, setInputAreaKey] = useState(0);


  const weekDays = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];

  useEffect(() => {
    document.title = brandConfig.pageTitle;
    const style = document.createElement('style');
    style.innerHTML = `
      :root {
        --primary-color: ${brandConfig.theme.primary};
        --background-color: ${brandConfig.theme.background};
        --card-background-color: ${brandConfig.theme.cardBackground};
        --font-display: '${brandConfig.fonts.display.name}', serif;
        --font-body: '${brandConfig.fonts.body.name}', sans-serif;
      }
    `;
    document.head.appendChild(style);

    const fontFamilies = [brandConfig.fonts.display, brandConfig.fonts.body]
      .map(font => `family=${font.name.replace(/ /g, '+')}:wght@${font.weights.join(';')}`)
      .join('&');

    const fontLink = document.createElement('link');
    fontLink.href = `https://fonts.googleapis.com/css2?${fontFamilies}&display=swap`;
    fontLink.rel = 'stylesheet';
    document.head.appendChild(fontLink);

  }, []);

  // Phase 3.8: Fetch workspace postingDays cadence config
  useEffect(() => {
    if (!clientId) return;
    getDoc(doc(db, 'clients', clientId)).then(snap => {
      const days = snap.data()?.postingDays;
      if (Array.isArray(days) && days.length > 0) {
        setWorkspacePostingDays(days as PostingDay[]);
      }
    }).catch(err => {
      console.warn('[GeneratorView] Could not fetch postingDays, using default:', err);
    });
  }, [clientId]);


  const getRandomSources = useCallback((count: number): InspirationSource[] => {
    const shuffled = [...inspirationSources].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, count);
  }, []);

  const selectDiverseSources = useCallback((count: number): InspirationSource[] => {
    const categories = [...new Set(inspirationSources.map(s => s.category))];
    const shuffledCategories = categories.sort(() => 0.5 - Math.random());
    const selectedSources: InspirationSource[] = [];
    const usedUrls = new Set<string>();

    for (const category of shuffledCategories) {
      if (selectedSources.length >= count) break;
      const sourcesInCategory = inspirationSources.filter(s => s.category === category);
      if (sourcesInCategory.length > 0) {
        const randomSource = sourcesInCategory[Math.floor(Math.random() * sourcesInCategory.length)];
        if (!usedUrls.has(randomSource.url)) {
          selectedSources.push(randomSource);
          usedUrls.add(randomSource.url);
        }
      }
    }
    while (selectedSources.length < count) {
      const randomSource = inspirationSources[Math.floor(Math.random() * inspirationSources.length)];
      if (!usedUrls.has(randomSource.url)) {
        selectedSources.push(randomSource);
        usedUrls.add(randomSource.url);
      }
    }
    return selectedSources;
  }, []);

  useEffect(() => {
    setDisplayedSources(getRandomSources(4));
  }, [getRandomSources]);

  const handleGeneratePost = useCallback(async (
    content: string,
    type: InputType,
    source?: InspirationSource,
    ctaLink?: string
  ) => {
    if (!content.trim()) {
      setError('Por favor, insira algum conteúdo para começar.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedContent(null);
    setSelectedSource(source || null);

    try {
      const previousPostText = generatedContent?.platforms[selectedPlatform] as string | undefined;

      const result = await geminiService.generateContent({
        workspaceId: clientId,
        content: content,
        inputType: type,
        platform: selectedPlatform,
        strategicGoal: strategicGoal,
        ctaLink: ctaLink,
        previousPostText,
        enableWebSearch,
      });

      const adaptedResult: PostContent = {
        platform: selectedPlatform,
        imageUrl: null,
        platforms: {
          [selectedPlatform]: typeof result.postContent === 'string' ? result.postContent : result.postContent.caption
        },
        strategicGoal: strategicGoal,
      } as any; // Using `as any` temporarily to bypass type errors until types are fully aligned

      // Phase 3.5: If user toggled image generation, call the backend and set the Storage URL
      if (generateImage && result.suggestedImagePrompt) {
        try {
          const imgResult = await geminiService.generateImage({
            workspaceId: clientId,
            prompt: result.suggestedImagePrompt,
          });
          adaptedResult.imageUrl = imgResult.imageUrl;
          adaptedResult.imageType = 'generated';
        } catch (imgErr) {
          console.warn('[GeneratorView] Image generation failed, continuing without image:', imgErr);
        }
      }

      setGeneratedContent(adaptedResult);
      if (source) {
        setDisplayedSources(prevSources => {
          if (prevSources.some(s => s.url === source.url)) {
            return prevSources;
          }
          const newSources = [...prevSources];
          newSources[0] = source;
          return newSources;
        });
      } else {
        setDisplayedSources(getRandomSources(4));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
    } finally {
      setIsLoading(false);
    }
  }, [generateImage, getRandomSources, generatedContent, selectedPlatform, enableWebSearch, strategicGoal, ctaLink]);

  const handleGenerateFromSource = useCallback((source: InspirationSource) => {
    handleGeneratePost(source.url, InputType.URL, source, ctaLink);
  }, [handleGeneratePost, ctaLink]);

  const handleGenerateInspiration = useCallback(() => {
    const randomSource = inspirationSources[Math.floor(Math.random() * inspirationSources.length)];
    handleGenerateFromSource(randomSource);
  }, [handleGenerateFromSource]);

  const handleClearPost = useCallback(() => {
    setGeneratedContent(null);
    setSelectedSource(null);
    setUploadedImage(null);
    setCtaLink('');
    setSelectedPlatform('linkedin');
    setStrategicGoal('onlinePresence');
    setInputAreaKey(prevKey => prevKey + 1);
    setDisplayedSources(getRandomSources(4));
  }, [getRandomSources]);

  const handleRandomizeSources = useCallback(async () => {
    setSelectedSource(null);
    if (!clientId) {
      setDisplayedSources(getRandomSources(4)); // Fallback if no workspace is available for some reason
      return;
    }

    setIsFetchingSources(true);
    try {
      const response = await geminiService.generateInspirationSources(clientId);
      if (response.sources && response.sources.length > 0) {
        setDisplayedSources(response.sources);
      } else {
        console.warn('No sources were returned from the backend, falling back to local.');
        setDisplayedSources(getRandomSources(4));
      }
    } catch (err) {
      console.error('Error fetching new sources:', err);
      // Fallback to local
      setDisplayedSources(getRandomSources(4));
      setError('Ocorreu um erro ao procurar novas fontes (usando fontes offline).');
    } finally {
      setIsFetchingSources(false);
    }
  }, [getRandomSources, clientId]);

  // --- PLANNER FUNCTIONS ---
  const handleGenerateWeek = useCallback(async () => {
    setIsGeneratingWeek(true);
    setError(null);
    setPlannerLoading(Array(5).fill(true));
    setWeeklyPosts(Array(5).fill(null));

    const sourcesForWeek = selectDiverseSources(5);
    setWeekSources(sourcesForWeek);
    const generationPromises = sourcesForWeek.map(source =>
      geminiService.generateContent({
        workspaceId: clientId,
        content: source.url,
        inputType: InputType.URL,
        platform: 'linkedin', // Planner defaults to LinkedIn only
        strategicGoal: 'thoughtLeadership', // Planner defaults to this goal
      }).then(async res => {
        const post: any = {
          platform: 'linkedin',
          imageUrl: null,
          platforms: { linkedin: typeof res.postContent === 'string' ? res.postContent : res.postContent.caption },
          strategicGoal: 'thoughtLeadership',
          source
        };
        // Phase 3.5: Generate and upload cover image via backend if toggled
        if (generateImage && res.suggestedImagePrompt) {
          try {
            const imgResult = await geminiService.generateImage({
              workspaceId: clientId,
              prompt: res.suggestedImagePrompt,
            });
            post.imageUrl = imgResult.imageUrl;
            post.imageType = 'generated';
          } catch (imgErr) {
            console.warn('[GeneratorView] Planner image generation failed for source:', source.title, imgErr);
          }
        }
        return post as unknown as PostContent;
      }).catch(e => new Error(`Failed to generate for ${source.title}: ${e.message}`))
    );

    const results = await Promise.allSettled(generationPromises);

    results.forEach((result, index) => {
      if (result.status === 'fulfilled' && !(result.value instanceof Error)) {
        const post = result.value as PostContent;
        setWeeklyPosts(prev => {
          const newPosts = [...prev];
          newPosts[index] = post;
          return newPosts;
        });
      } else {
        const errorDetail = result.status === 'rejected' ? result.reason : result.value;
        console.error(`Post generation failed for day ${index + 1}:`, errorDetail);
        setError(`Falha ao gerar o post para ${sourcesForWeek[index].title.substring(0, 20)}...`);
      }
      setPlannerLoading(prev => {
        const newLoading = [...prev];
        newLoading[index] = false;
        return newLoading;
      });
    });

    setIsGeneratingWeek(false);
  }, [generateImage, selectDiverseSources]);

  const handleOpenRegenerateModal = (index: number) => {
    const hasSource = !!(weeklyPosts[index]?.source || weekSources[index]);
    setRegenerateModalInfo({ isOpen: true, dayIndex: index, hasOriginalSource: hasSource });
  };

  const handleCloseRegenerateModal = () => {
    setRegenerateModalInfo({ isOpen: false, dayIndex: null, hasOriginalSource: false });
  };

  const handleRegenerateDayWithOptions = useCallback(async (
    index: number,
    content: string,
    type: InputType,
    source?: InspirationSource
  ) => {
    if (!content.trim()) {
      setError("Por favor, insira conteúdo para regenerar.");
      return;
    }

    handleCloseRegenerateModal();
    setPlannerLoading(prev => {
      const newLoading = [...prev];
      newLoading[index] = true;
      return newLoading;
    });
    setError(null);

    try {
      const previousText = weeklyPosts[index]?.platforms.linkedin as string | undefined;
      const result = await geminiService.generateContent({
        workspaceId: clientId,
        content: content,
        inputType: type,
        platform: 'linkedin', // Planner regenerates LinkedIn only
        strategicGoal: 'thoughtLeadership', // Planner defaults to this goal
        previousPostText: previousText
      });

      const adaptedResult: PostContent = {
        platform: 'linkedin',
        imageUrl: null,
        platforms: { linkedin: typeof result.postContent === 'string' ? result.postContent : result.postContent.caption },
        strategicGoal: 'thoughtLeadership',
      } as any;

      setWeeklyPosts(prev => {
        const newPosts = [...prev];
        const newPost: PostContent = { ...adaptedResult };

        if (source) {
          newPost.source = source;
        } else if (type === InputType.TEXT || type === InputType.VOICE) {
          newPost.source = {
            title: type === InputType.VOICE ? `Nota de Voz` : `Tópico: ${content.substring(0, 30)}...`,
            url: '',
            publication: 'Ideia do Utilizador',
            category: 'INSTITUTIONAL'
          };
        } else if (type === InputType.URL) {
          newPost.source = {
            title: content,
            url: content,
            publication: 'URL do Utilizador',
            category: 'INSTITUTIONAL'
          };
        } else if (type === InputType.FILE) {
          newPost.source = {
            title: `Ficheiro do utilizador`,
            url: '',
            publication: 'Ficheiro do Utilizador',
            category: 'INSTITUTIONAL'
          };
        }
        newPosts[index] = newPost;
        return newPosts;
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido ao regenerar.');
    } finally {
      setPlannerLoading(prev => {
        const newLoading = [...prev];
        newLoading[index] = false;
        return newLoading;
      });
    }
  }, [generateImage, weeklyPosts]);


  const handleClearDay = (index: number) => {
    setWeeklyPosts(prev => {
      const newPosts = [...prev];
      newPosts[index] = null;
      return newPosts;
    });
  };

  const handleViewPost = (post: PostContent) => {
    setSelectedPostForModal(post);
  };

  const handleClearModalPost = () => {
    const postIndex = weeklyPosts.findIndex(p => p?.platforms.linkedin === selectedPostForModal?.platforms.linkedin);
    if (postIndex !== -1) {
      handleClearDay(postIndex);
    }
    setSelectedPostForModal(null);
  };

  const ViewModeSwitcher = () => (
    <div className="gen-pill-row">
      <div className="gen-pill-group">
        <button
          onClick={() => setViewMode('single')}
          className={`gen-pill ${viewMode === 'single' ? 'gen-pill--active' : ''}`}
        >
          <PostIcon /> Post Único
        </button>
        <button
          onClick={() => setViewMode('planner')}
          className={`gen-pill ${viewMode === 'planner' ? 'gen-pill--active' : ''}`}
        >
          <CalendarIcon /> Plano Semanal
        </button>
      </div>
    </div>
  );

  const PlatformSelector = () => (
    <div className="gen-pill-row">
      <div className="gen-pill-group">
        {(['linkedin', 'instagram', 'facebook', 'x'] as Platform[]).map(platform => (
          <button
            key={platform}
            onClick={() => setSelectedPlatform(platform)}
            className={`gen-pill ${selectedPlatform === platform ? 'gen-pill--active' : ''}`}
          >
            {platformDetails[platform].icon}
            {platformDetails[platform].name}
          </button>
        ))}
      </div>
    </div>
  );

  const handleSaveToDrafts = async (content: PostContent, date?: Date) => {
    try {
      setIsSaving(true);
      setError(null);

      // Handle Instagram structured content: { caption, hashtags } → flat copy string
      const rawCopy = content.platforms[content.platform];
      const copy = typeof rawCopy === 'string'
        ? rawCopy
        : (rawCopy as any)?.caption
          ? `${(rawCopy as any).caption}\n\n${(rawCopy as any).hashtags || ''}`
          : JSON.stringify(rawCopy);

      const postPayload: Omit<Post, 'id' | 'createdAt' | 'updatedAt'> = {
        title: content.source?.title || `Autogenerated ${content.platform} Post`,
        copy,
        platform: content.platform as Post['platform'],
        format: content.imageUrl ? 'image' : 'text',
        brandId: 'default',
        status: 'draft',
        createdBy: user?.uid || 'system',
        month: (date || new Date()).toLocaleString('default', { month: 'long' }),
        postId: '',
        aiMeta: {
          promptVersion: '1',
          inputType: 'TEXT',
          generationTimestamp: new Date(),
        },
        strategicGoal: content.strategicGoal as any,
      };

      // Persist AI‑generated image URL as Storage media
      if (content.imageUrl) {
        postPayload.media = {
          type: 'storage',
          url: content.imageUrl,
          name: 'AI Generated Image',
        };
      }

      if (date) {
        postPayload.scheduledFor = date;
      }

      await addPost(postPayload);
      alert('Guardado nos rascunhos com sucesso!');
    } catch (err) {
      console.error('Error saving to drafts:', err);
      setError('Erro ao guardar nos rascunhos.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveAllToDrafts = async () => {
    try {
      setIsSaving(true);
      setError(null);

      const validPostSlots = weeklyPosts.reduce<{ post: PostContent; index: number }[]>(
        (acc, post, index) => { if (post) acc.push({ post, index }); return acc; },
        []
      );
      if (validPostSlots.length === 0) return;

      // Phase 3.8: Use cadence resolver to get real posting dates
      const postingDates = resolveNextPostingDates(workspacePostingDays, validPostSlots.length);

      for (let i = 0; i < validPostSlots.length; i++) {
        const { post } = validPostSlots[i];
        const postDate = postingDates[i] || new Date();
        handleSaveToDrafts(post, postDate);
      }
    } catch (err) {
      console.error('Error saving all to drafts:', err);
      setError('Erro ao guardar plano semanal.');

    } finally {
      setIsSaving(false);
    }
  };


  const SinglePostResult = () => {
    if (!generatedContent || isLoading) return null;

    const content = generatedContent.platforms[generatedContent.platform];
    if (!content) return null;

    const handleSaveImage = () => {
      if (!generatedContent.imageUrl) return;
      const link = document.createElement('a');
      link.href = generatedContent.imageUrl;
      link.download = 'post-image.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    };

    return (
      <div className="gen-card gen-result animate-fade-in">
        <div className="gen-result-header">
          <h3>Publicação Gerada</h3>
          <div className="gen-result-actions">
            <button
              onClick={() => handleSaveToDrafts(generatedContent)}
              disabled={isSaving}
              className="gen-btn gen-btn--primary gen-btn--sm"
              aria-label="Guardar como Rascunho"
            >
              <PostIcon />
              <span>{isSaving ? 'A guardar...' : 'Guardar Rascunho'}</span>
            </button>
            {generatedContent.imageUrl && (
              <button
                onClick={handleSaveImage}
                className="gen-btn gen-btn--secondary gen-btn--sm"
                aria-label="Guardar Imagem"
              >
                <CalendarIcon />
                <span>Transferir Capa</span>
              </button>
            )}
            <button
              onClick={handleClearPost}
              className="gen-btn gen-btn--secondary gen-btn--sm"
              aria-label="Limpar Publicação"
            >
              <TrashIcon />
              <span>Limpar</span>
            </button>
          </div>
        </div>
        {generatedContent.imageUrl && (
          <div className="gen-result-image">
            <img
              src={generatedContent.imageUrl}
              alt="Imagem de capa da publicação"
            />
            {generatedContent.imageType && (
              <div className="gen-result-badge">
                {generatedContent.imageType === 'fetched' ? 'Imagem do artigo' : generatedContent.imageType === 'generated' ? 'Imagem gerada por IA' : 'Imagem do utilizador'}
              </div>
            )}
          </div>
        )}
        <PostPreview platform={generatedContent.platform} content={content} />
      </div>
    );
  };


  return (
    <div className="gen-page">
      <div className="gen-container">
        <header className="gen-header">
          <img
            src={brandConfig.logoUrl}
            alt="Tracos Interiores Logo"
          />
          <div>
            <h1>{brandConfig.companyName}</h1>
            <p>{brandConfig.slogan}</p>
          </div>
        </header>

        <main className="gen-main">
          <ViewModeSwitcher />

          {error && (
            <div className="gen-error animate-fade-in">
              <p>{error}</p>
            </div>
          )}

          {viewMode === 'single' ? (
            <>
              <PlatformSelector />
              <StrategicGoalSelector selectedGoal={strategicGoal} onGoalChange={setStrategicGoal} />
              <InputArea
                key={inputAreaKey}
                onGenerate={handleGeneratePost}
                onGenerateInspiration={handleGenerateInspiration}
                isLoading={isLoading}
                generateImage={generateImage}
                onToggleGenerateImage={setGenerateImage}
                enableWebSearch={enableWebSearch}
                onToggleWebSearch={setEnableWebSearch}
                strategicGoal={strategicGoal}
                ctaLink={ctaLink}
                onCtaLinkChange={setCtaLink}
                uploadedImage={uploadedImage}
                onUploadedImageChange={setUploadedImage}
              />
              <InspirationSources
                sources={displayedSources}
                onGenerateFromSource={handleGenerateFromSource}
                isLoading={isLoading}
                isFetchingSources={isFetchingSources}
                onRandomize={handleRandomizeSources}
                selectedSource={selectedSource}
              />
              {isLoading && <Loader />}
              <SinglePostResult />
            </>
          ) : (
            <div className="gen-main">
              <WeeklyPlanner
                posts={weeklyPosts}
                plannerLoading={plannerLoading}
                isGeneratingWeek={isGeneratingWeek}
                onGenerateWeek={handleGenerateWeek}
                onRegenerateDay={handleOpenRegenerateModal}
                onClearDay={handleClearDay}
                onViewPost={handleViewPost}
                generateImage={generateImage}
                onToggleGenerateImage={setGenerateImage}
              />

              {!weeklyPosts.every(p => p === null) && (
                <div className="gen-save-all">
                  <button
                    onClick={handleSaveAllToDrafts}
                    disabled={isSaving || isGeneratingWeek}
                    className="gen-btn gen-btn--primary"
                  >
                    <PostIcon />
                    {isSaving ? 'A guardar plano...' : 'Guardar Plano Semanal nos Rascunhos'}
                  </button>
                </div>
              )}
            </div>
          )}
        </main>

        <footer className="gen-footer">
          <p>Powered by Gemini API</p>
        </footer>
      </div>

      {selectedPostForModal && (
        <ViewPostModal
          post={selectedPostForModal}
          onClose={() => setSelectedPostForModal(null)}
          onClear={handleClearModalPost}
        />
      )}

      {regenerateModalInfo.isOpen && regenerateModalInfo.dayIndex !== null && (
        <RegenerateModal
          isOpen={regenerateModalInfo.isOpen}
          onClose={handleCloseRegenerateModal}
          day={weekDays[regenerateModalInfo.dayIndex]}
          isLoading={plannerLoading[regenerateModalInfo.dayIndex]}
          hasOriginalSource={regenerateModalInfo.hasOriginalSource}
          onRandomRegenerate={() => {
            const dayIndex = regenerateModalInfo.dayIndex!;
            const sourceForDay = weeklyPosts[dayIndex]?.source || weekSources[dayIndex];

            if (sourceForDay) {
              handleRegenerateDayWithOptions(dayIndex, sourceForDay.url, InputType.URL, sourceForDay);
            } else {
              setError("Não foi possível encontrar a fonte original para regenerar.");
              handleCloseRegenerateModal();
            }
          }}
          onRegenerateWithOptions={(content: string, type: InputType) => {
            const dayIndex = regenerateModalInfo.dayIndex!;
            handleRegenerateDayWithOptions(dayIndex, content, type, undefined);
          }}
        />
      )}
    </div>
  );
};

export default App;
