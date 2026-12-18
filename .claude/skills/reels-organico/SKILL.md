---
name: reels-organico
description: Planeja, roteiriza e lê o resultado de Reels orgânico de qualquer marca no formato de demonstração-teste com palavra-chave, na voz e nos fatos do perfil da marca. Use quando o destino do vídeo for post orgânico (Reels do perfil, post, conteúdo orgânico) e o pedido for pauta, roteiro, gancho, capa, legenda, mensagem da DM ou análise de um post orgânico. Só vídeo orgânico. Vídeo de anúncio fica com a criativos-anuncio; post e carrossel, com a criativo-estatico.
---

# Reels orgânico

Esta skill planeja a pauta, escreve o roteiro, diz à edição o que fazer e lê o resultado de Reels
orgânico. A edição continua com a skill mestra gerada pela `/fluxo-de-edicao`, com o Remotion como
motor. Os fatos, a voz e os limites vêm do perfil da marca, `brands/<marca>/brand.md`. O que não
está nele não entra no roteiro.

Post orgânico nunca é lido por ROAS ou CPA, e a `analise-trafego` não se aplica a ele. A leitura
fica na seção "Leitura do resultado", mais abaixo.

## De onde vem o formato

O formato saiu da análise de um perfil de referência do nicho de IA para empresas, feita só com
métricas públicas que qualquer pessoa vê num perfil de terceiro: curtidas, comentários e
visualizações exibidas. Os números abaixo medem engajamento público observável. Alcance, retenção e
viralidade real não aparecem em perfil de terceiro, e nenhum peso de algoritmo foi inferido.

| Achado | O dado |
| --- | --- |
| Demonstração-teste com palavra-chave é o formato mais consistente | 63 posts; mediana 656 contra 306,5 do período analisado; 66,7% acima da mediana do período |
| A palavra-chave sustenta o formato | presente em 160 de 177 posts; mediana 421 com ela e 52,5 sem; 100% dos 30 melhores tinham |
| A abertura "o que acontece quando…" puxa | 71 posts; mediana 528 contra 230 dos demais |
| Vencedor repetido continua vencendo | a mesma palavra-chave usada 5 vezes manteve mediana de 6.338 |
| Carrossel-lista rende pouco | mediana 71; serve para reaproveitar, não como formato principal |
| Comentário nesse formato é transação | em 456 comentários, 50,4% eram palavra-chave ou curtos e 2,6% substantivos |

O que traciona é benefício concreto e visível, não conceito abstrato. A conversa de verdade começa
na DM, depois que o material é entregue. Do perfil de referência vem só a mecânica do formato:
tema, promessa e texto ficam com a marca.

## Antes de planejar

1. Ler o perfil da marca inteiro, `brands/<marca>/brand.md`, com a seção "Orgânico".
2. Se a seção "Orgânico" não tiver nome de série, perguntar uma vez e gravar a resposta no
   `brand.md`. Até a resposta, o campo `series` fica em branco.
3. Ler o dossiê do público, `brands/<marca>/audience.md`, para as dores nas palavras do público.
   Se ele não existir, montá-lo pelo método da `criativos-anuncio`.
4. Ler o histórico, `brands/<marca>/organic-posts.md`, para os vencedores e as palavras-chave já
   usadas.
5. Toda data, preço, prazo, número e prova sai do perfil ou da fonte que ele aponta.

## O formato: demonstração-teste com palavra-chave

Um vídeo de 35 a 45 segundos, em cinco blocos:

| Bloco | Tempo | O que faz |
| --- | --- | --- |
| Gancho | 0–3 s | falado e escrito na tela: "O que acontece quando você pede para a IA [processo]? Eu testei." |
| Tensão | 3–10 s | uma frase com o custo de fazer [processo] à mão: tempo, dinheiro ou retrabalho |
| Demonstração | 10–30 s | a tela real do teste rodando, o antes e depois ou o resultado aparecendo |
| Virada | 30–40 s | o que o teste provou, numa frase, e o que muda na rotina de quem assiste |
| Chamada | últimos 3–5 s | "Comenta [PALAVRA] que eu te mando [material]" |

- **Gancho.** [processo] é um processo real do público da marca, nunca um conceito genérico. Nada
  antes dele: sem "fala, pessoal", sem vinheta, sem apresentação.
- **Tensão.** O número do custo vem do `brand.md`. Sem número lá, a frase entra como exemplo
  ilustrativo e diz isso, ou fica sem número.
- **Demonstração.** Quem fala narra o que acontece na tela, sem ler slide. É o bloco que separa o
  formato de uma opinião: ele mostra em vez de afirmar.
- **Virada.** A tese da marca entra aqui, se o perfil tiver uma, em uma frase e sem palestra.
- **Chamada.** Uma palavra só, fácil de digitar e ligada ao material. O material (checklist,
  roteiro, planilha, passo a passo) está na tabela de materiais do perfil antes da gravação. A
  entrega é manual ou pela automação que o perfil registra; a skill não promete outra.

Por baixo está o AIDA: atenção no gancho, interesse na tensão, desejo na demonstração e na virada,
ação na chamada.

## Regras de roteiro

- Um vídeo, um teste, uma palavra. Dois assuntos no mesmo vídeo quebram o formato.
- O assunto vem de um processo que a marca já faz, vende ou testou. Teste encenado, sem prova em
  tela, não entra.
- Frase curta, falada como a pessoa fala, com o vocabulário do perfil.
- Para avatar: escrever como se fala, sem sigla nem número difícil de pronunciar, com a ênfase em
  **negrito** e a pausa marcada com `/`.
- Um vencedor de palavra-chave ou de ângulo volta com assunto novo em até 30 dias. Repetir o que
  venceu é o método, não preguiça.
- Chamada orgânica nunca divide o vídeo com chamada de anúncio. O mesmo bruto pode virar as duas
  versões, em projetos separados.

## O que cada roteiro entrega

1. O roteiro nos cinco blocos, com o texto de tela de cada um.
2. Três ganchos alternativos, no mesmo molde.
3. A capa: até 4 palavras grandes, legíveis em miniatura.
4. A legenda do post, com a palavra-chave na primeira linha.
5. A mensagem da DM pronta para colar: a primeira mensagem, com o material, e uma pergunta de
   qualificação simples sobre a situação de quem pediu.
6. A prova que vai aparecer na tela, descrita: qual tela, qual resultado.

## O pedido à edição

A skill mestra da `/fluxo-de-edicao` recebe, junto do roteiro:

- vertical 9:16, com rosto ou tela ocupando o quadro desde o primeiro frame, que já é o gancho;
  nunca tela preta, logo ou vinheta;
- legenda palavra por palavra, grande, dentro da zona segura, porque boa parte assiste sem som, e a
  palavra-chave da chamada na cor de destaque do perfil;
- corte de silêncio e de respiro longo, ritmo rápido sem atropelar a fala, punch-in na virada e na
  chamada;
- durante a demonstração, a prova em tela cheia ou dividida, com o rosto numa janela menor quando
  for gravação real;
- a capa tirada do primeiro frame ou de um frame da demonstração;
- voz na frente; música só se o perfil permitir, sempre abaixo da voz;
- saída em `projects/<vídeo>/_CLAUDE/`, em versão nova a cada render, com o bruto intocado.

## A origem do material

| Origem | O que muda |
| --- | --- |
| Gravação real | passa por todas as etapas, cortes incluídos |
| Avatar clonado | só da pessoa que autorizou o próprio clone; o roteiro vira fala gerada |
| Avatar criado por IA | exige a ficha fixa do personagem no perfil da marca |

Quando o perfil diz que a marca é uma pessoa, recomendar rosto real: conteúdo de autoridade pede
presença, e o clone serve para dar volume. Nenhum personagem fala como se fosse funcionário ou
cliente real.

## A pauta da semana

A pauta fica em `brands/<marca>/rounds/<AAAA-MM-DD>-organico.md`. Ela sai de quatro fontes: os
testes reais que a marca pode mostrar, as dores literais do dossiê, referências validadas com link e
gancho, e os vencedores do histórico para repetir com assunto novo. Ângulo sem origem fica marcado
como palpite.

O ritmo é o do perfil. Sem ritmo registrado, a sugestão é 3 reels de demonstração por semana e o
melhor teste da semana reaproveitado em carrossel ou stories nos outros dias; o carrossel e o post
saem da `criativo-estatico`. Os dias e a janela de
publicação também vêm do perfil; se ele não tiver, a pauta pergunta ou marca o horário como
hipótese a testar.

| Assunto | Ângulo e origem | Gancho | Prova em tela | Palavra-chave | Material da DM | O que medir |
| --- | --- | --- | --- | --- | --- | --- |
| [processo] | [ângulo] (fonte) | O que acontece quando… | [tela, resultado] | [PALAVRA] | [material] | [métrica] |

Pauta sem prova em tela definida não está pronta para gravar.

## O histórico

Cada post publicado ganha uma linha em `brands/<marca>/organic-posts.md`. A pauta nunca entra
aqui: plano misturado com medição contamina a mediana. As decisões desta skill leem só este arquivo.

| Coluna | O que guarda |
| --- | --- |
| data, formato, assunto, ângulo, palavra-chave, link | o post; formato é `reels`, `post` ou `carrossel` |
| visualizações, espectadores únicos, interações, comentários, compartilhamentos, salvamentos | o alcance e o engajamento do próprio perfil |
| visitas ao perfil, cliques no link, novos seguidores | o que o post levou ao perfil |
| palavras-chave comentadas, DMs iniciadas | a conversão do formato |
| duração, taxa de pulo, tempo médio assistido, retenção no último segundo | a retenção, lida nos insights do Reels: a taxa de pulo é a parcela que sai nos 3 primeiros segundos, e a retenção final sai do gráfico |
| abertura, velocidade, palavras por segundo | como o vídeo foi editado, copiado do projeto quando a edição registrar; a abertura é o tipo do gancho (afirmação, pergunta primeiro, imagem primeiro) |
| data da coleta | o dia em que os números foram lidos |

Métrica que a conta não mostra é `indisponível`, nunca 0, e fica fora da mediana. Linha antiga sem
formato conta como `reels`.

## Leitura do resultado

Os números são do próprio perfil, coletados com data. A comparação é com a mediana do próprio
perfil no período, no mesmo formato, e com o desvio de cada post em relação a ela, nunca com o
número absoluto de outro perfil.

Palavra-chave comentada e DM iniciada são a conversão do formato. Volume de comentário de
palavra-chave não é comunidade: é o formato funcionando.

| Situação | Decisão |
| --- | --- |
| Ângulo acima da mediana | repetir em até 30 dias, com assunto novo |
| Ângulo abaixo da mediana em 3 posts seguidos | trocar o ângulo e manter o formato |
| Menos de 12 posts publicados e medidos | o formato não é questionado |
| Taxa de pulo acima da mediana | o problema é a abertura: o próximo vídeo testa outro tipo de abertura, com o assunto mantido |
| Taxa de pulo na mediana ou abaixo, e tempo médio sobre a duração abaixo da mediana | o problema é o meio: ritmo, pausa ou trecho longo sem mudança visual |
| Um tipo de abertura abaixo da mediana de pulo em 3 posts | ele sai da rotação |

O tempo médio assistido conta as repetições e pode passar da duração; por isso a comparação é a razão
tempo médio sobre duração, contra a mediana dessa razão no próprio perfil. Velocidade e palavras por
segundo só entram numa conclusão quando há pelo menos três posts de cada lado da comparação.

O relatório de cada rodada, com número em tudo e sem adjetivo:

1. O período e quantos posts.
2. A mediana do período.
3. Os melhores e os piores, com link e o desvio da mediana.
4. As palavras-chave e as DMs que cada post gerou.
5. A retenção: taxa de pulo e tempo médio sobre a duração de cada post contra a mediana, por tipo de
   abertura.
6. Os próximos testes, no máximo cinco, cada um com a hipótese e o número que decide.

## Limites

- Nenhum depoimento, cliente, avaliação ou resultado inventado. Prova social só com a fonte
  registrada no perfil.
- Sem urgência falsa e sem diminuir concorrente pelo nome.
- Nada de copiar texto, criativo ou promessa de outro perfil. Do outro perfil vem o mecanismo e o
  ângulo; a essência é da marca.
- Nenhuma promessa de alcance, viralidade ou venda. O formato aumenta a chance de engajamento
  público e de DM, e o resultado se mede.

## Checagem final

- [ ] O perfil da marca foi lido, com a seção "Orgânico".
- [ ] O gancho está nos três primeiros segundos, sem nada antes dele.
- [ ] Um teste, uma palavra, e a prova em tela está definida.
- [ ] O material da chamada está na tabela de materiais do perfil.
- [ ] Todo número bate com a fonte do perfil ou está marcado como exemplo ilustrativo.
- [ ] Nenhuma palavra ou promessa da seção "Nunca" do perfil.
- [ ] O roteiro de avatar lê em voz alta sem tropeço.
- [ ] O `project.json` do vídeo diz `"destination": "organic"`.
