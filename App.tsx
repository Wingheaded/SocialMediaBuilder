import React, { useState, useCallback, useEffect } from 'react';
import { InputArea } from './components/InputArea';
import { PostPreview } from './components/PostPreview';
import { Loader } from './components/Loader';
import { InspirationSources } from './components/InspirationSources';
import { WeeklyPlanner } from './components/WeeklyPlanner';
import { ViewPostModal } from './components/ViewPostModal';
import { RegenerateModal } from './components/RegenerateModal';
import { generatePostAndImage } from './services/geminiService';
import { InputType, PostContent, ViewMode, InspirationSource } from './types';
import { inspirationSources } from './data/inspirationSources';
import { CalendarIcon, PostIcon } from './components/icons';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Single Post State
  const [generatedPost, setGeneratedPost] = useState<PostContent | null>(null);
  const [displayedSources, setDisplayedSources] = useState<InspirationSource[]>([]);
  
  // Planner State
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

  // Common State
  const [generateImage, setGenerateImage] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('single');

  const weekDays = ["Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira"];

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
    // Fill up with random sources if we couldn't find enough diverse ones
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
      source?: InspirationSource
    ) => {
    if (!content.trim()) {
      setError('Por favor, insira algum conteúdo para começar.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedPost(null);

    try {
      const result = await generatePostAndImage(content, type, generateImage, source, generatedPost?.text);
      setGeneratedPost(result);
      setDisplayedSources(getRandomSources(4)); 
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocorreu um erro desconhecido.');
    } finally {
      setIsLoading(false);
    }
  }, [generateImage, getRandomSources, generatedPost]);
  
  const handleGenerateFromSource = useCallback((source: InspirationSource) => {
    handleGeneratePost(source.url, InputType.URL, source);
  }, [handleGeneratePost]);

  const handleGenerateInspiration = useCallback(() => {
    const randomSource = inspirationSources[Math.floor(Math.random() * inspirationSources.length)];
    handleGenerateFromSource(randomSource);
  }, [handleGenerateFromSource]);

  const handleClearPost = useCallback(() => {
    setGeneratedPost(null);
  }, []);

  const handleRandomizeSources = useCallback(() => {
    setDisplayedSources(getRandomSources(4));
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
        generatePostAndImage(source.url, InputType.URL, generateImage, source)
          .catch(e => new Error(`Failed to generate for ${source.title}: ${e.message}`))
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
        console.error(`Post generation failed for day ${index + 1}:`, result.reason);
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
          const previousText = weeklyPosts[index]?.text;
          const result = await generatePostAndImage(content, type, generateImage, source, previousText);
          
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
  }, [generateImage, weeklyPosts, weekSources]);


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
      const postIndex = weeklyPosts.findIndex(p => p?.text === selectedPostForModal?.text);
      if (postIndex !== -1) {
          handleClearDay(postIndex);
      }
      setSelectedPostForModal(null);
  };

  const ViewModeSwitcher = () => (
    <div className="flex justify-center mb-8">
      <div className="bg-[#191919] p-1 rounded-full flex items-center border border-gray-800">
        <button 
          onClick={() => setViewMode('single')}
          className={`px-4 py-2 text-sm font-semibold rounded-full flex items-center gap-2 transition-colors ${viewMode === 'single' ? 'bg-[#b5a068] text-black' : 'text-gray-400 hover:bg-gray-700/50'}`}
        >
          <PostIcon className="w-5 h-5"/> Post Único
        </button>
        <button 
          onClick={() => setViewMode('planner')}
          className={`px-4 py-2 text-sm font-semibold rounded-full flex items-center gap-2 transition-colors ${viewMode === 'planner' ? 'bg-[#b5a068] text-black' : 'text-gray-400 hover:bg-gray-700/50'}`}
        >
          <CalendarIcon className="w-5 h-5"/> Plano Semanal
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-gray-300 font-sans flex flex-col items-center p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-5xl mx-auto">
        <header className="flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8 mb-8 md:mb-12">
          <img 
            src="https://images.squarespace-cdn.com/content/v1/66a69965f690f044c9574bb9/668f2924-5bdd-42e8-ba87-26304c888f32/Logo_Trac%CC%A7os_Interiores_site.png?format=1500w" 
            alt="Tracos Interiores Logo" 
            className="h-10 md:h-12 w-auto"
          />
          <div className="text-center sm:text-left">
            <h1 className="text-4xl sm:text-5xl font-bold text-[#b5a068] font-serif-display">
              Reflexões Humanizadas
            </h1>
            <p className="text-gray-400 mt-2 text-base">
              Crie publicações de LinkedIn com a essência do design e da liderança.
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
              <InputArea
                onGenerate={(text, type) => handleGeneratePost(text, type)}
                onGenerateInspiration={handleGenerateInspiration}
                isLoading={isLoading}
                generateImage={generateImage}
                onToggleGenerateImage={setGenerateImage}
              />
              <InspirationSources 
                sources={displayedSources}
                onGenerateFromSource={(url) => handleGenerateFromSource(inspirationSources.find(s => s.url === url)!)} 
                isLoading={isLoading} 
                onRandomize={handleRandomizeSources}
              />
              {isLoading && <Loader />}
              {generatedPost && !isLoading && <PostPreview content={generatedPost} onClear={handleClearPost} />}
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
                  // Source is intentionally undefined here; the handler will create a new source based on type
                  handleRegenerateDayWithOptions(dayIndex, content, type, undefined);
              }}
          />
      )}
    </div>
  );
};

export default App;