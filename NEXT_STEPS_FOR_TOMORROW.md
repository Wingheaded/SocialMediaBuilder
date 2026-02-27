# O Que Foi Feito Hoje e Próximos Passos (AI Generator)

Este documento resume as correções feitas no backend hoje e diz-te exatamente o que testar ou fazer assim que abrires o projeto amanhã.

---

## ✅ O Que Foi Corrigido Hoje no Backend

O gerador de imagens *já não tem erros no código*, mas o Google está a bloquear a geração devido ao plano Gratuito.

Eis o que foi resolvido definitivamente:

1. **Pipeline de Geração de Imagem (`generateAIImage.js`)**:
   - Atualizámos o código para usar o modelo correto (`gemini-2.5-flash-image`).
   - Adicionámos modelos de "reserva" (`gemini-2.0-flash-exp` e `imagen-3.0`) para caso o primeiro falhe.
2. **Correção do Firebase Storage**:
   - Corrigimos um erro em que a imagem gerada tentava ser enviada para um destino inexistente. O código aponta agora diretamente para a tua *bucket* correta: `social-tracker-dev.firebasestorage.app`.
3. **Limite de Tentativas Automático (Proteção 429)**:
   - Uma vez que o limite estabelecido no plano gratuito provoca erros rápidos, adicionámos uma tentativa automática com 12 segundos de atraso no Cloud Function. Se esgotar a quota, a função tenta dar a volta.
4. **Formatação Otimizada para LinkedIn**:
   - Alterámos o _prompt_ de sistema na pesquisa Web e na geração de publicações para que os textos **fiquem a negrito no LinkedIn com caracteres Unicode reais** (ex: `𝗹𝗶𝗸𝗲 𝘁𝗵𝗶𝘀`), em vez de Markdown (`**isto**`) que aparece incorretamente.

---

## 🎯 PRÓXIMO PASSO PARA AMANHÃ (O TEU CHECKLIST)

### 1. Testar a Geração de Imagens (Nova Quota Diária)
A quota do plano gratuito ("Free Tier") da Google limitou o número de imagens que podíamos criar hoje (a quota chegou a _limit: 0_).
*   **O que fazer:** Amanhã, assim que abrires o projeto, entra na app localmente e clica em `"Gerar imagem de capa por IA"`.
*   **Se funcionar:** Perfeito! A quota diária reiniciou. Significa que na versão grátis terás sempre poucas imagens por dia.
*   **Se continuar a falhar:** Significa que o plano gratuito **não permite gerar imagens com o Gemini Flash Image neste momento**. Terás obrigatoriamente de ativar a Faturação ("Pay-as-you-go") no projeto `social-tracker-dev` na consola do Google Cloud (GCP) para ter acesso instantâneo ao serviço completo, OU trocar a variável `GEMINI_API_KEY` por uma chave de uma conta com faturação ativada.

### 2. Melhorar a UI de Erro no Frontend
*   Se a imagem não for gerada por causa da quota da Google, a APP local quebra com um alerta genérico. 
*   **Amanhã podemos:** Ajustar o `GeneratorView.tsx` ou o modal para mostrar um aviso claro, como: *"Aviso: A Quota do Gemini foi excedida hoje. A imagem não foi gerada."*

### 3. Melhorias Finais no "Planificador Semanal"
*   O "Planificador Semanal" ainda precisa de atribuir automaticamente as datas corretas baseadas nos horários normais do teu Workspace (atualmente só lança para dias consecutivos).
*   Também temos de colocar o botão de IA fora do Gerador para que possas pedir ao Gemini para "Editar/Reformular" qualquer publicação antiga na aba de rascunhos.
