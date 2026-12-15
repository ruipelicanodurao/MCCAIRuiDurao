# Memória Descritiva — Instalação Orbe PISA (atualizada)

## 1. Enquadramento

O Orbe PISA é uma instalação artística em p5.js. Projeta uma orbe de fios luminosos animados sobre fundo preto e mostra dados fictícios inspirados no PISA. Tem duas páginas, Controlos para o operador e Gráficos para a projeção, que partilham o estado através do Supabase.

Este documento resume o trabalho feito, o estado do repositório e as referências pesquisadas. Os dados são fictícios e estão assinalados como tal na projeção.

## 2. Repositório e tecnologia

- Repositório público: ruipelicanodurao/orbe-pisa, branch main.
- Conteúdo atual: README.md, index.html (raiz), controlos/, graficos/, shared/ (sketch.js, sketch-v1.js, realtime.js) e supabase/.
- Bibliotecas: p5.js 1.11.3 (CDN), Canvas 2D com composição «lighter», Fullscreen API e Supabase Realtime.

## 3. Cronologia de alterações

Commits confirmados pelo GitHub.

| Commit | Alteração |
|---|---|
| a6d8b45 | Três páginas HTML iniciais. |
| 90cf654 | Criação de shared/sketch.js. |
| 8b46d97 | Integração com o Supabase e supabase/orbe-pisa.sql. |
| 197be1d | Botão de ecrã inteiro na página Gráficos. |
| 9f31560 | Remoção dos elementos assinalados na captura; botão de ecrã inteiro no topo; × para sair. |
| e67d970 | Orbe maior e com cores mais vibrantes. |
| eddfcfa | Cópia de segurança graficos/index-v1.html. |
| 967d488 | Cópia de segurança shared/sketch-v1.js. |
| 20733dd | Regras visuais, memória visual da orbe e etiqueta «DADOS FICTÍCIOS». |
| 978b112 | Botão «Rodar 90°» (escala automática, orientação guardada, coordenadas corrigidas). |
| 785670a | Transformação em idle entre as orbes de referência e orbe maior. |

## 4. Controlos e Gráficos

O mesmo sketch serve as duas páginas. O atributo data-page do body decide o papel de cada uma. O utilizador indicou que esta separação ficou a funcionar.

- Controlos (controlos/index.html, data-page=control): página do operador. Tem formulário de email e palavra-passe com «Entrar» e «Sair», estado da ligação e botões desenhados no canvas (modos, domínio, anterior/seguinte, Revelar, Reiniciar, Espelhar). Mostra a régua de previsão e o palpite, mas não desenha a orbe. Exige login e escreve o estado.
- Gráficos (graficos/index.html, data-page=display): página da projeção. Desenha a orbe, os gráficos do modo ativo e a etiqueta «DADOS FICTÍCIOS». Lê o estado em tempo real e reage ao que o operador define. Tem ecrã inteiro, rotação de 90° e transformação em idle, que não existem nos Controlos.
- Em comum: shared/sketch.js, shared/realtime.js, p5.js e os dados fictícios.
- Vantagem: o operador só envia comandos e a projeção só os recebe, por isso a projeção não precisa de botões nem de login e o operador pode estar noutro computador.

| Aspeto | Controlos | Gráficos |
|---|---|---|
| Utilizador | Operador | Projeção |
| Login | Sim | Não |
| Orbe animada | Não | Sim |
| Botões de modo | Sim | Não |
| Ecrã inteiro, rotação, idle | Não | Sim |
| Supabase | Escreve o estado | Lê o estado em tempo real |

## 5. Publicação no GitHub Pages

- Todo o código está na branch main, incluindo um index.html na raiz.
- Ativação: Settings → Pages → Deploy from a branch → main → pasta raiz (/). O conector GitHub não consegue ativar o Pages; este passo faz-se no site do GitHub.
- Endereços: https://ruipelicanodurao.github.io/orbe-pisa/, …/controlos/ e …/graficos/.
- Não consegui abrir estes endereços na verificação, por isso este documento não confirma que o Pages esteja ativo.

## 6. Funcionalidades implementadas

- Ecrã inteiro: botão no canto superior direito, que passa a × em ecrã inteiro. Precisa de um toque do utilizador.
- Projeção limpa: orbe, gráficos do modo ativo e etiqueta de dados fictícios.
- Regras visuais: a dispersão dos níveis abre os fios; a diferença entre os grupos A e B altera o espectro e a espessura; cada modo tem a sua gama de cores.
- Memória visual: abertura, cor e espessura aproximam-se do alvo de forma gradual e cada mudança de modo provoca um pulso de brilho.
- Rotação: «⟳ Rodar 90°» roda o conteúdo 90° por clique, no sentido horário.
- Idle: após 12 s sem interação, ciclo de 40 s (6 s de pausa e 4 s de transição por forma) entre a orbe atual e as formas verde, amarela e rosa. Qualquer interação repõe a orbe normal em cerca de 0,7 s.
- Tamanho: a orbe normal passou de 1,4× para 1,9× e as formas de idle ocupam quase toda a tela.

## 7. Metodologia

- Alterações feitas diretamente no repositório através do conector GitHub, com confirmação prévia.
- Cópias de segurança com sufixo -v1 antes de alterações grandes.
- Referência conceptual: AARON-Lecture.pdf (agente que percebe, decide e age, com memória).

## 8. Ligações pesquisadas

| Ligação | Descrição |
|---|---|
| Pesquisa «animação de planeta até Portugal» | O endereço enviado é uma pesquisa de imagens do Google com os termos «lora cyberpunk professor», que não corresponde ao texto. Os resultados de pesquisa não foram abertos. A ideia pretendida, um globo a aproximar-se de Portugal, não foi implementada. |
| youtube.com/results?search_query=orb+holographic | Pesquisa no YouTube por «orb holographic», usada como inspiração para o aspeto luminoso da orbe. |
| mult.dev/app/edit/8jxWSFNRSk1cay1oDLGS | Projeto no editor do Mult.dev, que não abriu na verificação. O Mult.dev cria animações de mapas e viagens com mapa 3D e rotas animadas. |
| weavesilk.com | Silk, de Yuri Vishnevsky, com música de Mat Jarvis. É uma obra generativa em que o traço é espelhado e vira fios luminosos simétricos. |

## 9. Limitações e pontos em aberto

- A rotação e a transformação em idle não foram testadas por mim no tablet.
- Não verifiquei a execução da migração SQL nem a sincronização; apoio-me na indicação do utilizador de que a separação Controlos/Gráficos funciona.
- As formas de idle são aproximações matemáticas das imagens de referência.
- Os dados continuam fictícios e devem ser substituídos por dados oficiais verificados.
