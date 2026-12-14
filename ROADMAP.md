# Plano nacional

1. **Fundação.** Manter o código público, as licenças documentadas no README, fontes rastreáveis e validação automática em cada proposta de mudança.
2. **Palmas (TO).** Busca por número, filtro TX, legenda, torres esquemáticas, relevo opcional e consulta de perda em espaço livre implementados. Grade de perda, triagem de obstruções e comparação local implementadas. Indicadores municipais da Anatel integrados por código IBGE e tecnologia. Modo 2D leve, tela cheia, localização opcional e destaque animado implementados. Próximo passo: comparar com medições georreferenciadas de campo. Conferir estações e filtros no mapa 2D/3D, inclusive em celular. Testar navegação por teclado e acesso pela lista. Registrar separadamente medições, estimativas de propagação e áreas sem dados. Ausência de medição não prova ausência de sinal.
3. **Outros municípios do Tocantins.** 03.01 entregue com Araguaína, Gurupi, Porto Nacional e Palmas. Importação SMP, catálogo sob demanda e MCP por IBGE. 03.02 inclui divisas IBGE conferidas e mosaico navegável Sentinel-2. 03.03 inclui vistas aéreas históricas de Palmas e adiciona Paraíso do Tocantins e Miracema do Tocantins no catálogo municipal. 03.04 adiciona Colinas do Tocantins e Guaraí, localização contínua opcional, raios por ponto e outra vista aérea de Palmas. Em 03.05, conferir a divergência de Guaraí, ampliar os acervos municipais e validar o próximo lote.
4. **Tocantins inteiro.** Comparar o catálogo com a lista de municípios do IBGE, publicar a data por recorte e distinguir municípios sem registros de falhas de importação.
5. **Outras UFs e Distrito Federal.** Expandir em lotes, testar desempenho em diferentes níveis de zoom e validar fontes de outros serviços de radiofrequência em camadas separadas.
6. **Brasil inteiro.** Verificar todas as UFs e todos os municípios, acompanhar a atualização das fontes e publicar lacunas de cobertura e qualidade por região.

## Fluxo Git

A branch main reúne entregas verificadas. Para cada mudança, abrir uma issue com objetivo, região, fonte e critério de aceite. Usar uma branch feat/ ou fix/ e enviar um pull request com testes e, para mudanças visuais, capturas em desktop e celular. Executar python3 validate.py e node --check docs/app.js antes do envio.
