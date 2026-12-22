# FRONTLINE — Tactical FPS

Projeto novo e independente, criado como uma base **asset-first** para um FPS tático no navegador, usando referências gerais de combate militar de Call of Duty e identidade visual de hero-shooter de Valorant.

> O projeto não copia código, personagens, mapas, armas, logos ou outros arquivos proprietários desses jogos. O conteúdo vem de bibliotecas 3D com licenças identificadas e de desenvolvimento original.

## O que já está nesta primeira build

- Viewer 3D em Three.js com câmera orbital, iluminação física, IBL de estúdio, sombras e pós-processamento Bloom.
- Cenário tático pronto: Tactical Shooter Hill Town, carregado em GLB diretamente do CDN.
- Cenário alternativo hero-shooter: Harbour Payload, também carregado em GLB.
- Visualizador de operador humano rigado, com normalização de escala por dimensões reais e clips de animação do próprio arquivo.
- Presets gráficos High e Ultra.
- Biblioteca e licenças documentadas em [ASSET_LIBRARY.md](./ASSET_LIBRARY.md).

## Ativar a primeira publicação

Como este repositório acabou de ser criado, é necessário habilitar o Pages uma vez:

1. Abra [Settings → Pages](https://github.com/fansfootballofc-web/o-call-of-duty-com-valorant/settings/pages).
2. Em **Build and deployment**, selecione **GitHub Actions** como Source.
3. Salve. O workflow publica o site a cada atualização na branch `main`.

O site ficará disponível em:

https://fansfootballofc-web.github.io/o-call-of-duty-com-valorant/

## Desenvolvimento local

É necessário servir os arquivos por HTTP, pois o navegador bloqueia módulos ES e alguns carregamentos GLB em `file://`.

```bash
npm run check
python -m http.server 8000
```

Abra `http://localhost:8000`.

## Controles desta build

- Arraste com o botão esquerdo para orbitar a câmera.
- Scroll para aproximar ou afastar.
- Escolha um dos dois cenários no painel esquerdo.
- Inspecione o operador para abrir o estúdio de personagem.
- Alterne High / Ultra no topo.

## Escopo honesto

Esta build é a fundação visual e de assets, não uma partida completa ainda. Movimento FPS, colisão física, armas funcionais, IA, animações de combate, áudio e multiplayer entram nas próximas etapas, depois de validar os modelos e a escala no navegador.

## Plataforma

- Three.js 0.160.0
- GLTFLoader + OrbitControls
- GitHub Pages
- GLB com texturas incorporadas
