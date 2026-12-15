# Memória descritiva — Holographic Display P5.js

## Objetivo

Protótipo interativo para explorar resultados PISA e questionar o que uma média
esconde. O globo terrestre holográfico é o elemento gráfico principal: as
visualizações, os dados e a navegação organizam-se em torno dele. A figura
humana foi retirada do ecrã; a síntese de voz continua disponível para narrar
os dados.

## Visualizações

O sketch oferece seis modos, selecionáveis pelos botões na parte inferior ou
pelas teclas `1` a `6`:

1. **Média** — apresenta Portugal e OCDE sobre um globo com marcadores
   geográficos.
2. **Distribuição** — transforma a superfície do globo em pontos por nível.
3. **Grupos** — compara os quartos menos e mais favorecidos com globos.
4. **Histórico** — apresenta as edições PISA disponíveis sem interpolar valores.
5. **Previsão** — permite posicionar um palpite antes de revelar Portugal.
6. **PT vs OCDE** — aproxima a vista à localização de Portugal ou recua para
   mostrar a distribuição internacional dos marcadores OCDE.

No modo **PT vs OCDE**, os botões **Portugal** e **OCDE** (ou as teclas `P` e
`O`) animam o globo entre uma vista próxima da região portuguesa e uma vista
mais afastada, com marcadores distribuídos pelo mundo. A esfera roda, pulsa e
ganha brilho durante a narração. A dimensão é um efeito de profundidade e não
representa a pontuação; os valores e a diferença são apresentados em texto.

**Nota geográfica:** a OCDE é uma organização internacional, não um território
contíguo. Os pontos âmbar representam de forma ilustrativa países/regiões
associados à comparação; não são fronteiras nem um mapa oficial dos membros.
O marcador ciano assinala Portugal.

## Narração

O botão **T Narrar** ou a tecla `T` abre o painel para escrever texto, escolher
uma voz instalada e iniciar ou parar a síntese. A fala usa a Web Speech API do
navegador e, enquanto está ativa, aumenta o brilho do globo.

## Dados e limitações

Os valores atualmente definidos em `RAW` são **fictícios e demonstrativos**.
Não devem ser apresentados como resultados oficiais da OCDE ou do PISA. Antes
de usar o protótipo como fonte factual, é necessário substituir esses valores
por dados verificados e acrescentar a respetiva fonte e metodologia.

O globo e os seus continentes são uma ilustração 2D criada no sketch, sem
textura externa nem projeção geográfica rigorosa. Os marcadores OCDE são
esquemáticos.

## Controlos

- `1`–`6`: mudar de visualização.
- `D`: mudar de domínio (Matemática, Leitura, Ciências).
- `←` / `→`: mudar de edição.
- `P` / `O`: aproximar Portugal ou recuar para a rede OCDE no modo de comparação.
- `T`: abrir o painel de narração.
- `M`: espelhar o ecrã.
- `R`: reiniciar a apresentação.
- `Enter`: revelar o resultado no modo de previsão.

## Executar

Na pasta do projeto, inicie um servidor local:

```powershell
npx --yes http-server -p 8000
```

Abra `http://localhost:8000`. O projeto carrega P5.js através de CDN, pelo que
é necessária uma ligação à Internet na primeira utilização.

## Registo do desenvolvimento

- Mantidas as seis visualizações e substituída a figura humana pelo globo como
  elemento visual das comparações, séries e distribuições.
- Criada uma animação de aproximação a Portugal e afastamento para a rede de
  marcadores OCDE, com controlos e atalhos dedicados.
- Mantida a síntese de voz e ligada a sua atividade ao brilho do globo.
- Atualizada esta memória descritiva para documentar a mudança de foco,
  limitações geográficas e natureza demonstrativa dos dados.
