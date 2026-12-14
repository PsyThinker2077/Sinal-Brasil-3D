# Sinal Brasil 3D

Mapa interativo de radiofrequências do Brasil, com código aberto. O primeiro recorte é **Palmas, Tocantins**. A meta é permitir que qualquer pessoa investigue quais redes estão presentes em sua região, em quais frequências transmitem e onde há evidências de cobertura.

[Plano nacional](ROADMAP.md) · [Estações licenciadas da Anatel](https://informacoes.anatel.gov.br/paineis/outorga-e-licenciamento/estacoes-licenciadas) · [Relatar um problema](https://github.com/PsyThinker2077/Sinal-Brasil-3D/issues)

## Explore Palmas

Com Python 3 instalado, execute na raiz do repositório e abra [localhost:8000](http://localhost:8000).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

O mapa usa MapLibre GL JS e o mapa de fundo do OpenStreetMap pela internet. Busque parte do número de uma estação e combine operadora, geração e frequência TX. A geração e a frequência precisam ocorrer no mesmo par. Use **Limpar filtros** para restaurar a lista. Selecione uma coluna ou abra a lista de estações para consultar identificadores e frequências de transmissão em MHz. Alterne entre 2D e 3D para mudar a perspectiva.

**Como interpretar os dados** — A altura das colunas é ilustrativa. Um ponto pode reunir várias estações. Os círculos representam distância horizontal aproximada. A existência de uma estação licenciada não comprova recepção no endereço. A falta de pontos também não comprova uma área sem sinal.

## Expansão nacional

| Fase | Critério para avançar |
| --- | --- |
| Fundação | Publicar o código e validar os dados a cada mudança |
| Palmas · piloto atual | Conferir filtros, acessibilidade e dados locais |
| Mais cidades do Tocantins | Selecionar municípios pelo código IBGE e validar dois novos recortes |
| Tocantins inteiro | Identificar municípios ausentes ou com falhas de importação |
| Demais estados e DF | Testar carregamento regional e novas camadas de radiofrequência |
| Brasil inteiro | Publicar a data e as lacunas de cada região |

A futura camada de cobertura deve distinguir medições, estimativas de propagação e regiões sem dados.

## Atualizar e validar

Baixe o [ZIP do Serviço Móvel Pessoal da Anatel](https://www.anatel.gov.br/dadosabertos/paineis_de_dados/outorga_e_licenciamento/estacoes_smp.zip). Para atualizar o recorte, execute o primeiro comando. Para conferir a versão já incluída, comece pelo segundo.

```sh
python3 update.py estacoes_smp.zip
python3 validate.py
node --check docs/app.js
git diff --stat
```

O importador seleciona estações licenciadas em Palmas (IBGE 1721000), aplica limites regionais de coordenadas e agrupa por posição, empresa e número da estação. A data exibida vem do CSV dentro do ZIP. O resultado em `docs/data.js` é versionado. Antes de enviar alterações, confira a variação nos totais e a origem dos dados.

## Integração local e contribuições

Com Node.js 20 ou superior, um cliente MCP pode iniciar `node server.mjs` via stdio, conforme `.mcp.json`. A consulta de leitura `estacoes_palmas` recebe o parâmetro `operadora` com CLARO, TIM ou VIVO.

Inclua fonte e teste reproduzível no pull request. Revise este README e o `.gitignore` sempre que mudar a execução, o território atendido ou os arquivos gerados. Para ampliar o tráfego, observe a [política de uso dos mapas do OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/).

## Licenças

O repositório foi iniciado com a [licença MIT](LICENSE). O código importado do piloto de Palmas mantém a [licença Apache 2.0](LICENSE-APACHE). Dados, mapas e dependências seguem os termos de suas respectivas fontes.

## Etapa 02 · Conferência do piloto

No recorte de 13/12/2026, há 204 registros em 190 posições. O âmbar identifica mais de um registro na mesma coordenada entre os resultados filtrados. A lista funciona mesmo sem WebGL. Para testar esta versão, filtre VIVO, 4G, 1855 MHz e estação 1016675469. Abra a lista, pressione Enter no resultado e confira a frequência. Alterar o raio deve preservar os detalhes. Limpar os filtros deve restaurar os totais do recorte.

Ainda faltam medições de campo e validação em aparelhos físicos. Os círculos servem apenas para comparar distâncias.

### 02.02 · Relevo e consulta de um ponto

1. Ative **Relevo 3D** para exibir o terreno com escala vertical 1×. A camada usa [Mapterhorn](https://mapterhorn.com/attribution) via Terrarium e precisa de internet. As torres são símbolos ampliados. A dimensão das peças não representa altura de antena.
2. Clique em **Consultar ponto no mapa** e depois no local desejado. Os filtros delimitam as estações candidatas. O marcador permanece no local enquanto você compara operadoras. **Centralizar cidade** encerra a consulta.
3. Ajuste o raio para saber se há algum registro filtrado dentro da distância escolhida. A estação mais próxima pode não ser a que atende o local. O recorte de Palmas exclui antenas de municípios vizinhos.

A distância é calculada pela fórmula de Haversine com raio terrestre de 6.371 km. Para distâncias a partir de 10 m, usamos a aproximação de espaço livre da [UIT-R P.525](https://www.itu.int/rec/R-REC-P.525-5-202411-I/en), com perda em dB igual a 32,4 + 20 log10(f em MHz) + 20 log10(d em km). Exemplo de controle: 1.000 MHz a 1 km resulta em 92,4 dB. O limite de 10 m é uma escolha da interface. A estimativa usa distância horizontal e ignora obstáculos, terreno, potência, ganhos e orientação. Não há estimativa de potência recebida em dBm. Para afirmar ausência de sinal, precisamos de evidências de campo.

### 02.03 · Mapa de calor e comparação por operadora

Em Palmas, escolha **Todas** e **Analisar área**. A grade fica centrada no último ponto consultado ou, sem marcador, no centro do mapa. **Centralizar cidade** remove o marcador. A grade permanece no lugar ao navegar. Mudar os filtros ou consultar outro ponto remove a análise anterior. Para comparar a mesma faixa de frequência, selecione a frequência TX antes de analisar.

- **Área:** 25 × 25 células de aproximadamente 200 m. A distância de cada centro às estações elegíveis deve estar entre 10 m e 5 km. Esse limite é independente do controle de círculos.
- **Cores:** cada operadora usa a menor perda teórica entre as frequências e estações filtradas em cada célula. A grade conjunta exibe a menor dessas perdas. As faixas são <90, de 90 a <100, de 100 a <110 e ≥110 dB. São intervalos visuais, sem classificação de qualidade.
- **Relevo:** o perfil usa dados Terrarium do Mapterhorn no zoom 10, independentemente do botão de relevo 3D. Compara amostras espaçadas em até 75 m com uma reta entre alturas hipotéticas de 30 m e 1,5 m acima do terreno. Laranja indica possível bloqueio da trajetória escolhida. Cinza indica perfil incerto, inclusive em trajetórias menores que 150 m. Áreas transparentes não têm trajetória elegível.
- **Comparação:** a média aritmética em dB inclui trajetórias obstruídas e incertas. Os totais por operadora podem abranger conjuntos diferentes de células. Confira o denominador antes de comparar. A análise não simula difração, vegetação, prédios ou interferência. Obstáculos estreitos podem escapar da amostragem. Nenhuma cor confirma sinal ou ausência de serviço.

Para verificar o comportamento, altere o filtro de operadora após analisar e confira se a camada antiga desaparece. Sem acesso aos arquivos de altitude, as células elegíveis devem permanecer cinza.

### 02.04 · Cobertura municipal e comparação local

Abra o recorte de Palmas por `?ibge=1721000`. Use **Rede** e **Operadora** para consultar a área, os moradores e os domicílios cobertos segundo o [painel da Anatel](https://informacoes.anatel.gov.br/paineis/infraestrutura/cobertura-movel). O total vem da categoria Todas da própria base. Somar operadoras contaria áreas sobrepostas mais de uma vez.

Em setembro de 2026, o 5G em Palmas abrangia, por estimativa, 16,88% da área e 95,20% dos moradores. O cadastro SMP tem data própria. Após selecionar **Analisar área**, leia a perda da grade local ao lado da referência municipal por operadora. O percentual abrange todo o município, mesmo quando a grade cobre só uma parte ou cruza a divisa. Busca por estação e frequência afetam apenas a simulação. A comparação é descritiva. Para validar a recepção por endereço, ainda faltam medições georreferenciadas.

Para atualizar, baixe o [ZIP da Anatel](https://www.anatel.gov.br/dadosabertos/paineis_de_dados/infraestrutura/cobertura_movel.zip) e execute na raiz do repositório:

```sh
python3 importar_cobertura.py cobertura_movel.zip 1721000 1702109 1709500 1718204 1716109 1713205 1705508 1709302
node --check docs/coverage.js
```

O importador seleciona o CSV municipal mais recente e substitui o arquivo de indicadores. Passe juntos todos os códigos IBGE em produção. Para adicionar outra cidade, valide também seu cadastro SMP, centro e zoom e registre o recorte no catálogo de docs/neon.js. As oito cidades estão habilitadas. Um código desconhecido exibe um aviso e abre Palmas. O MCP também aceita o código IBGE.

A pasta estática para GitHub Pages é `/docs` na branch `main`. A página usa caminhos relativos e dispensa servidor de aplicação.

### 02.05 · Exploração e acessibilidade

[Mapa público](https://psythinker2077.github.io/Sinal-Brasil-3D/) · [Abrir diretamente em 2D](https://psythinker2077.github.io/Sinal-Brasil-3D/?modo=2d)

- **Tela cheia** recolhe o painel. Para voltar, clique em **Mostrar painel** ou pressione Esc.
- **2D leve** usa Leaflet e OpenStreetMap quando a inicialização WebGL falha. Inclui filtros, pontos, raio, grade e consulta manual. As torres volumétricas e o relevo visual precisam de WebGL. A consulta pela lista continua disponível se as duas bibliotecas falharem.
- **Animar estação selecionada** exibe pulsos ilustrativos no ponto escolhido. Com redução de movimento ativa, o destaque fica estático. A animação não representa velocidade, alcance ou potência.
- **Minha localização** usa a mira no mapa. Após a permissão, a posição e a precisão são atualizadas até tocar em **Parar**, centralizar a cidade ou sair da página. Toque na mira novamente para recentralizar. O mapa continua no município escolhido mesmo ao localizar você fora dele. A distância considera apenas os pontos filtrados dessa cidade. A página não armazena sua posição em disco. Os provedores de mapas podem inferir a região pelos blocos solicitados.
- **Comparar municípios do Tocantins** mostra os indicadores dos oito municípios conforme os filtros de operadora e rede.

## 03.01 · Cidade Neon

Use o seletor para abrir [Palmas](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1721000), [Araguaína](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1702109), [Gurupi](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1709500) ou [Porto Nacional](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1718204). Cada página carrega somente o arquivo de estações do município. O modo leve aceita o parâmetro adicional &modo=2d. Em regiões densas, aproxime para separar as torres. Verde destaca a seleção e âmbar identifica posições compartilhadas. O mapa noturno usa dados vetoriais OpenFreeMap, OpenMapTiles e OpenStreetMap. Edifícios e torres são esquemáticos.

| Município | Registros SMP | Coordenadas |
|---|---:|---:|
| Palmas | 204 | 190 |
| Araguaína | 81 | 75 |
| Gurupi | 35 | 34 |
| Porto Nacional | 34 | 33 |
| Paraíso do Tocantins | 22 | 22 |
| Miracema do Tocantins | 9 | 9 |
| Colinas do Tocantins | 7 | 7 |
| Guaraí | 11 | 9 |

Base SMP de 13/12/2026. O código IBGE vem do cadastro. Das 379 posições, 378 ficam dentro das divisas municipais do IBGE. A divergência de Guaraí está indicada no mapa. Use python3 update.py estacoes_smp.zip e python3 validate.py. O MCP estacoes_municipio recebe ibge como texto de sete dígitos e operadora. A consulta estacoes_palmas continua disponível.

### Imagens e atualização

O painel Satélite abre prévias regionais Sentinel-2 L2A do Copernicus via Earth Search. A data de aquisição e a fração de nuvens referem-se à cena inteira. A posição do município dentro da cena varia. Fotografias aéreas de terceiros exigem licença e crédito antes da incorporação. Para cada cidade nova, consultar o catálogo por centro e pontos de interesse, registrar aquisição, fonte, nuvens, resolução e licença, conferir visualmente e atualizar as referências em docs/neon.js. Conservar a última cena útil quando a mais recente estiver encoberta.

Referências para revisão técnica no FindSkills: maplibre/maplibre-agent-skills (maplibre-tile-sources e maplibre-pmtiles-patterns), fetcher-sh/fetcher-skills (google-maps), onewave-ai/claude-skills (screenshot-to-code) e imaginasean/lookbook (d3-animated-interactive-websites). Revisar origem, permissões e mudanças antes de instalar.

## 03.02 · Satélite e limites do IBGE

[Abrir por satélite](https://psythinker2077.github.io/Sinal-Brasil-3D/?base=satelite) ou [usar 2D leve](https://psythinker2077.github.io/Sinal-Brasil-3D/?base=satelite&modo=2d). Use **Satélite** e **Neon** na barra superior. A troca preserva a câmera, os filtros e a análise. A opção acompanha o link e o município. O contorno amarelo tracejado marca a divisa municipal e pode ser ocultado.

O fundo é o mosaico anual de 2025 [EOxCloudless](https://cloudless.eox.at/) by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2025), servido por [EOX::Maps](https://maps.eox.at/). Ampliações além do nível 14 aumentam os pixels existentes. O mosaico não é ao vivo. As prévias regionais de 2026 continuam separadas. As imagens não são abrangidas pela licença de código. Não faça download em massa.

Para conferir a base SMP, rode python3 limites.py na raiz após atualizar as estações. O script lê a [API de malhas do IBGE](https://servicodados.ibge.gov.br/api/docs/malhas?versao=3), testa cada posição contra os polígonos da cidade e gera docs/limits.js. Em 14/12/2026, 332 de 332 posições ficaram dentro da malha correspondente. Isso verifica consistência territorial, sem atestar precisão de GPS ou recepção. Verifique divergências antes da publicação.

## 03.03 · Seis municípios e vistas aéreas

[Paraíso do Tocantins](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1716109) e [Miracema do Tocantins](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1713205) elevam o total a 385 registros em 363 posições. Indicadores de cobertura da Anatel de setembro de 2026. As prévias Sentinel-2 L2A de 12 e 2 de dezembro de 2026 têm cerca de 98% e 4% de nuvens na cena 22LGP de Paraíso e 100% e 12% na 22LGQ de Miracema. A base navegável continua sendo o mosaico de 2025.

Em Palmas, abra **Vistas aéreas · 2018**. Cada foto leva à posição da câmera registrada no Wikimedia Commons, com aproximação e inclinação em 3D ou centralização em 2D. O ângulo é ilustrativo. As fotos históricas de Flávio André – MTUR (MTur Destinos) mostram a Praça dos Girassóis, a orla e o Memorial Coluna Prestes em 20 e 21 de março de 2018. Cada imagem remete à ficha de origem com a marca de domínio público (PDM) declarada pelo autor. As miniaturas são carregadas do Commons. As licenças do código não se aplicam às imagens.

## 03.04 · Localização e raios

No painel, ajuste o raio de 200 m a 5 km. A distância inicial de 500 m é ilustrativa e igual para todas as posições. Os discos representam distância horizontal, sem modelar a potência, a orientação das antenas ou o relevo. No mapa inclinado, os círculos aparecem em perspectiva. Use 2D para vê-los de cima.

Em **Cores**, escolha **Por torre** para diferenciar pontos ou **Por operadora** para agrupar Claro, TIM e Vivo. Em locais com mais de um registro filtrado, a segunda opção usa âmbar. Os filtros preservam a cor individual de cada posição.

[Colinas do Tocantins](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1705508) e [Guaraí](https://psythinker2077.github.io/Sinal-Brasil-3D/?ibge=1709302) elevam o total a 403 registros em 379 posições. A estação 1000840686 de Guaraí aparece fora da malha do IBGE e mantém a coordenada original até conferência. As cenas Sentinel-2 de 12/12/2026 têm cerca de 87% e 88% de nuvens. As alternativas de 09/12 para Colinas (22MGS) e 02/12 para Guaraí (22LGR) têm cerca de 40%. A quarta vista aérea de Palmas mostra o lago em março de 2018, com crédito de Flávio André – MTUR e ficha de origem no painel.
