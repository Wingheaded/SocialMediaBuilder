
import React, { useState, useCallback, useEffect } from 'react';
import { InputArea } from './components/InputArea';
import { Loader } from './components/Loader';
import { InspirationSources } from './components/InspirationSources';
import { WeeklyPlanner } from './components/WeeklyPlanner';
import { ViewPostModal } from './components/ViewPostModal';
import { RegenerateModal } from './components/RegenerateModal';
import { generateContent } from './services/geminiService';
import { InputType, PostContent, ViewMode, InspirationSource, Platform, StrategicGoal } from './types';
import { inspirationSources } from './data/inspirationSources';
import { CalendarIcon, PostIcon, LinkedinIcon, InstagramIcon, FacebookIcon, XIcon, TrashIcon } from './components/icons';
import { brandConfig } from './config/brandConfig';
import { PostPreview } from './components/PostPreview';
import { StrategicGoalSelector } from './components/StrategicGoalSelector';

const platformDetails: Record<Platform, { name: string; icon: React.ReactNode }> = {
  linkedin: { name: "LinkedIn", icon: <LinkedinIcon /> },
  instagram: { name: "Instagram", icon: <InstagramIcon /> },
  facebook: { name: "Facebook", icon: <FacebookIcon /> },
  x: { name: "X (Twitter)", icon: <XIcon /> },
};

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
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

      .post-loading-shell svg,
      .post-loading-shell circle,
      .post-loading-shell path {
        display: none !important;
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
      uploadedImageBase64?: string,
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

      const result = await generateContent({
        userInput: content, 
        inputType: type, 
        shouldGenerateImage: generateImage && !uploadedImageBase64, 
        platform: selectedPlatform,
        strategicGoal: strategicGoal,
        ctaLink: ctaLink,
        uploadedImageBase64,
        source, 
        previousPostText,
        enableWebSearch,
      });
      setGeneratedContent(result);
      if (source) {
         // Keep the selected source visible
         setDisplayedSources(prevSources => {
            if (prevSources.some(s => s.url === source.url)) {
                return prevSources;
            }
            // If not visible, replace the first one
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
    handleGeneratePost(source.url, InputType.URL, uploadedImage || undefined, source, ctaLink);
  }, [handleGeneratePost, ctaLink, uploadedImage]);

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

  const handleRandomizeSources = useCallback(() => {
    setDisplayedSources(getRandomSources(4));
    setSelectedSource(null);
  }, [getRandomSources]);

  // --- PLANNER FUNCTIONS ---
  const handleGenerateWeek = useCallback(async () => {
    setIsGeneratingWeek(true);
    setError(null);
    setPlannerLoading(Array(5).fill(true));
    setWeeklyPosts(Array(5).fill(null));

    const sourcesForWeek = selectDiverseSources(5);
    setWeekSources(sourcesForWeek);
    const generationPromises = sourcesForWeek.map(source => 
        generateContent({
            userInput: source.url, 
            inputType: InputType.URL, 
            shouldGenerateImage: generateImage, 
            platform: 'linkedin', // Planner defaults to LinkedIn only
            strategicGoal: 'thoughtLeadership', // Planner defaults to this goal
            source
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
        setError(`Falha ao gerar o post para ${sourcesForWeek[index].title.substring(0,20)}...`);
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
          const result = await generateContent({
            userInput: content, 
            inputType: type, 
            shouldGenerateImage: generateImage,
            platform: 'linkedin', // Planner regenerates LinkedIn only
            strategicGoal: 'thoughtLeadership', // Planner defaults to this goal
            source,
            previousPostText: previousText
          });
          
          setWeeklyPosts(prev => {
              const newPosts = [...prev];
              const newPost: PostContent = { ...result };
              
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
    <div className="flex justify-center mb-8">
      <div className="bg-[var(--card-background-color)] p-1 rounded-full flex items-center border border-gray-800">
        <button 
          onClick={() => setViewMode('single')}
          className={`px-4 py-2 text-sm font-semibold rounded-full flex items-center gap-2 transition-colors ${viewMode === 'single' ? 'bg-[var(--primary-color)] text-black' : 'text-gray-400 hover:bg-gray-700/50'}`}
        >
          <PostIcon className="w-5 h-5"/> Post Único
        </button>
        <button 
          onClick={() => setViewMode('planner')}
          className={`px-4 py-2 text-sm font-semibold rounded-full flex items-center gap-2 transition-colors ${viewMode === 'planner' ? 'bg-[var(--primary-color)] text-black' : 'text-gray-400 hover:bg-gray-700/50'}`}
        >
          <CalendarIcon className="w-5 h-5"/> Plano Semanal
        </button>
      </div>
    </div>
  );

  const PlatformSelector = () => (
    <div className="flex justify-center mb-6">
      <div className="bg-[var(--card-background-color)] p-1 rounded-full flex flex-wrap items-center justify-center border border-gray-800">
        {(['linkedin', 'instagram', 'facebook', 'x'] as Platform[]).map(platform => (
          <button
            key={platform}
            onClick={() => setSelectedPlatform(platform)}
            className={`px-4 py-2 text-sm font-semibold rounded-full flex items-center gap-2 transition-colors ${selectedPlatform === platform ? 'bg-[var(--primary-color)] text-black' : 'text-gray-400 hover:bg-gray-700/50'}`}
          >
            {React.cloneElement(platformDetails[platform].icon as React.ReactElement<any>, { className: 'w-5 h-5' })}
            {platformDetails[platform].name}
          </button>
        ))}
      </div>
    </div>
  );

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
      <div className="bg-[var(--card-background-color)] rounded-lg shadow-xl overflow-hidden animate-fade-in border border-gray-800">
        <div className="p-4 flex items-center justify-between border-b border-gray-800 bg-gray-900/50">
           <h3 className="font-bold text-lg text-white">Publicação Gerada</h3>
           <div className="flex gap-2">
            {generatedContent.imageUrl && (
              <button
                  onClick={handleSaveImage}
                  className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md transition-colors bg-gray-700 text-gray-200 hover:bg-gray-600"
                  aria-label="Guardar Imagem"
              >
                  <CalendarIcon className="w-4 h-4" />
                  <span className="hidden sm:inline">Guardar Imagem</span>
              </button>
            )}
             <button
                onClick={handleClearPost}
                className="flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md transition-colors bg-gray-700 text-gray-200 hover:bg-gray-600"
                aria-label="Limpar Publicação"
            >
                <TrashIcon className="w-4 h-4" />
                 <span className="hidden sm:inline">Limpar</span>
            </button>
           </div>
        </div>
        {generatedContent.imageUrl && (
          <div className="relative">
            <img 
                src={generatedContent.imageUrl} 
                alt="Imagem de capa da publicação" 
                className="w-full max-h-96 object-cover" 
            />
            {generatedContent.imageType && (
              <div className="absolute bottom-2 right-2 bg-black bg-opacity-60 text-white text-xs px-2 py-1 rounded-md">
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
    <div className="min-h-screen text-gray-300 font-sans flex flex-col items-center p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-5xl mx-auto">
        <header className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8 mb-8 md:mb-12">
          <img 
            src={brandConfig.logoUrl} 
            alt="Tracos Interiores Logo" 
            className="h-10 md:h-12 w-auto"
          />
          <div className="text-center sm:text-left">
            <h1 className="text-4xl sm:text-5xl font-bold text-[var(--primary-color)] font-serif-display">
              {brandConfig.companyName}
            </h1>
            <p className="text-gray-400 mt-2 text-base">
              {brandConfig.slogan}
            </p>
          </div>
        </header>

        <main className="space-y-8">
          <ViewModeSwitcher />
          
          {error && (
            <div className="bg-red-900/50 border border-red-700/50 text-red-300 px-4 py-3 rounded-lg text-center my-4 animate-fade-in">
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
                onRandomize={handleRandomizeSources}
                selectedSource={selectedSource}
              />
              {isLoading && (
                <div className="post-loading-shell">
                  <Loader />
                </div>
              )}
              <SinglePostResult />
            </>
          ) : (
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
          )}
        </main>
        
        <footer className="text-center mt-12 text-gray-600 text-sm">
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
              onRegenerateWithOptions={ (content, type) => {
                  const dayIndex = regenerateModalInfo.dayIndex!;
                  handleRegenerateDayWithOptions(dayIndex, content, type, undefined);
              }}
          />
      )}
    </div>
  );
};

export default App;
