# Caligrafia — treino de letra com a S Pen

App Android para **treinar caligrafia com a S Pen** (só a caneta escreve), com pauta de caligrafia de
4 linhas, modo livre, cobrir letras pontilhadas, copiar versículos e um **modo jogo** com pontuação.

## Modos

- **Treino livre**: pauta de caligrafia para escrever à vontade; o traço fica vermelho se sair da pauta.
  A letra fica exatamente como foi escrita (caneta esferográfica por padrão, sem suavização).
- **Cobrir letras**: vogais, alfabeto, sílabas e palavras em letra cursiva ou de forma, pontilhadas.
- **Copiar versículos**: o versículo aparece com a referência bíblica e você copia quantas vezes quiser.
- **Desafio (jogo)**: fases que alternam cobrir e copiar, com número de repetições e tamanho de letra que
  evoluem. Cada linha recebe nota e estrelas conforme a letra respeita as linhas (sem ultrapassá-las, salvo
  quando a letra precisa: hastes e pernas), a proporção, a base, a altura, a inclinação e o tamanho; a leitura
  da escrita (ML Kit) é opcional nos ajustes e só soma pontos (vale a melhor leitura possível). Combos, corações, partículas, estrelas voando para o
  placar, confete, recordes, nível e XP, sequência de dias.
- **Versículo do dia** e progresso (linhas, estrelas, linhas perfeitas).

## Textos bíblicos

Bíblia Livre (BLIVRE), Copyright © 2018 Diego Santos, Mario Sérgio e Marco Teles —
Creative Commons Atribuição 4.0 Brasil (CC BY 4.0). Arquivo: `app/src/main/assets/web/data/biblia.json`.

## Compilar

Abra no Android Studio (ou Gradle 8.13 + Android Gradle Plugin 8.7) e rode `assembleRelease` ou
`assembleDebug`. Para assinar, crie `assinatura.properties` (não versionado).

Código: Copyright (c) 2026 Pedro. Todos os direitos reservados.

---

**English:** handwriting practice for the S Pen — free practice, dotted tracing, copying Bible verses (Bíblia Livre,
CC BY 4.0) and a scored game mode that checks whether letters stay within the guide lines.
