# FRONTLINE — Biblioteca de assets e licenças

A regra do projeto é usar modelos existentes, prontos e inspecionáveis. Cada arquivo externo precisa ter fonte e licença registradas antes de entrar no jogo.

## Cenário tático principal — Tactical Shooter Hill Town

- Página: https://3dassets.dev/packs/tactical-shooter-hill-town
- Cena inicial usada no viewer: https://cdn.3dassets.dev/assets/27595/v1/model.glb
- Demo/layout de referência: https://3dassets.dev/demos/tactical-shooter-hill-town
- Manifesto: https://3dassets.dev/api/v1/packs/tactical-shooter-hill-town
- Licença informada: CC0 1.0 Universal.
- Pacote: 85 modelos GLB, aproximadamente 10,1 MB e 444.317 triângulos.
- Layout de demo: 200 posicionamentos de 48 modelos distintos.
- A cena inicial é um conjunto montado com edifícios, praça, fonte, barracas, caixas, barreiras e personagens em poses estáticas.

## Cenário alternativo — Hero Shooter Harbour Payload

- Página: https://3dassets.dev/packs/hero-shooter-harbour-payload
- Cena inicial: https://cdn.3dassets.dev/assets/27722/v1/model.glb
- Manifesto: https://3dassets.dev/api/v1/packs/hero-shooter-harbour-payload
- Licença informada: CC0 1.0 Universal.
- Pacote: 76 modelos GLB, aproximadamente 9,1 MB e 315.564 triângulos.
- Inclui oito silhuetas de heróis, peças de habilidade, armas estilizadas, payload e kit de cidade costeira.
- Limitação importante: os heróis são modelos rígidos em poses; o fornecedor informa que não há skinning/esqueleto humano. Alguns componentes mecânicos têm partes móveis.

## Operador militar rigado — Grab3D Female Soldier

- Página: https://grab3d.com/models/characters/female-soldier/
- GLB rigado usado pelo viewer: https://grab3d.com/dl/female-soldier-rigged/female-soldier-rigged.glb
- Licença informada: CC0 1.0.
- A página descreve uniforme oliva, colete, bolsas, capacete, joelheiras e botas; altura nominal de 1,70 m.
- O fornecedor oferece versão rigada com animações Walk e Run; a versão rigada é listada com cerca de 14 MB.
- A versão High Detail anunciada separadamente tem 800 mil triângulos e texturas 4K; a versão Light tem cerca de 400 mil triângulos e texturas 1K. A variante rigada tem seus próprios limites e não deve ser confundida com o arquivo estático High Detail.
- O código mede o bounding box do GLB carregado e normaliza a altura final para 1,70 m.

## Personagens civis — Microsoft Rocketbox / Avatar Studio

- Projeto de integração: https://github.com/memoriesrohit/avatar-studio
- Modelos GLB incluem Andre, Carlos, Emma e Priya, além de outras variações.
- O projeto documenta 52 blendshapes faciais ARKit, olhos, expressões e animações mocap.
- Licença documentada pelo projeto: MIT para a biblioteca Rocketbox integrada; os avisos de terceiros devem ser mantidos.
- Esses modelos podem ser usados para civis/personagens sem uniforme militar; não são a base do operador tático atual.

## Referências visuais

Call of Duty e Valorant são referências gerais de ritmo, leitura visual e apresentação. Seus arquivos proprietários não são copiados para este repositório.

## Regras antes de adicionar novos assets

1. Verificar licença e permissão de uso comercial.
2. Medir altura, largura e profundidade reais do GLB antes de posicionar personagens.
3. Verificar rig, esqueleto e nomes dos clips antes de ativar animações.
4. Não usar cenas/atores estáticos como se fossem personagens animados.
5. Registrar origem, licença, tamanho e custo aproximado de renderização.
6. Preferir versões Light/LOD para NPCs distantes e modelos de alta qualidade para personagens próximos à câmera.
