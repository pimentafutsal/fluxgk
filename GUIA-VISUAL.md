# FluxGK — Guia visual (padrão híbrido)

O FluxGK não usa emojis na interface. Cada elemento visual é **texto**, **ícone de linha** ou **ponto de estado**, seguindo as regras abaixo. Todos os módulos usam o mesmo arquivo de ícones: `fluxgk-icones.js`.

## Base comum (desde 07/12/2026)

Todos os módulos passam a usar a mesma base, em dois arquivos:

- `fluxgk-tema.css`: as variáveis `--fx-*` (cores, texto, cantos, espaços, movimento) nos temas escuro e claro, e as classes prontas `fx-*` (barra de topo, abas, cartão, botões, campos, vazio, carregando, aviso). Não muda nada sozinho: o módulo só muda quando passa a usar as classes.
- `fluxgk-tema.js`: recebe do hub o tema (claro/escuro) e a cor do clube e liga as variáveis.

**Como um módulo entra na base:**

```html
<html lang="en" data-fx-grupo="jogo">        <!-- treino · jogo · gk -->
<link rel="stylesheet" href="fluxgk-tema.css">
<script src="fluxgk-tema.js"></script>
```

O atributo `data-fx-escuro` no `<html>` só entra quando o módulo tiver o modo escuro pronto. Sem ele, o módulo fica claro mesmo com o hub no escuro. Ao ligar o modo escuro num módulo, acrescente também a chave dele em `MOD_ESCURO` no `index.html`, para a barra do hub acompanhar.

**Como foi feito no Estatísticas GK + xG (modelo para os próximos):** um bloco "BASE COMUM" no fim do CSS do módulo liga as variáveis antigas (`--ink`, `--paper`, `--surface`…) às `--fx-*`, alinha barra, abas, cartões, botões e campos, e no escuro troca as cores fixas que vêm do código (texto, fundos, desenhos). Os gráficos pegam as cores do tema em `_chTema()`. O relatório PDF não muda.

**Regras da base:**

| Item | Valor |
|---|---|
| Fontes | Space Grotesk (texto) · JetBrains Mono (números, rótulos, tempos) |
| Texto | rótulo 11 · apoio 13 · corpo 14 · destaque/campo 16 · seção 20 · título 28 · número 26 (mono). **Nada abaixo de 11 px.** |
| Cantos | 6 pequeno · 10 botão/campo · 14 cartão · pílula |
| Espaços | 4 · 8 · 12 · 16 · 24 · 32 |
| Movimento | 150 ms toque/passar o mouse · 220 ms painéis · respeita "reduzir movimento" |
| Cor do clube | só no botão principal de cada tela, no foco e no escudo |
| Cores dos grupos | **tons da cor do clube**: Treino = claro · Jogo = médio · Goleiro = escuro. Aparecem na barra de topo, no ícone do módulo e na aba ativa |
| Cores de situação | verde = bom · âmbar = atenção · vermelho = risco · cinza-azulado = informação. **Sempre com texto ou ícone junto**, nunca só a cor. Não são usadas para identificar grupos |
| Tema | escuro é o padrão; o claro é escolhido no hub e vale para os módulos que já têm `data-fx-escuro` |
| PDF e impressão | sempre claros |

**Toques da etapa 4 (07/12/2026), em `fluxgk-tema.js`:** `data-fx-esqueleto` no `<html>` mostra a tela-esqueleto ao abrir (o módulo chama `FXT.pronto()` quando os dados chegam); `FXT.esqueleto(n)` para listas carregando; `FXT.vazio({icone,titulo,texto,acao:{rotulo,js}})` para telas vazias com o próximo passo; `FXT.abasCelular({...})` para módulos com mais de 5 abas (4 fixas embaixo + "Mais", até 600 px).

**Grupos:** Treino = Planejador, Periodização, Controle de Carga, Feedback · Jogo = Estatísticas GK + xG, Estatísticas GK, Minutagem, Vídeo · Goleiro = Perfil, Scouting.

## Regras

| Elemento | Usa | Exemplos |
|---|---|---|
| Abas, títulos, rótulos | **Texto** | Gravar · Goleiros · Revisar · Histórico |
| Botão com significado próprio | **Texto** (ícone pequeno opcional à esquerda) | Publicar · Apresentar · Adicionar lances · Resumo da IA |
| Ação universal e repetida | **Ícone de linha** (só ícone quando há pouco espaço, sempre com descrição ao passar o mouse) | play, pausa, fechar, apagar, editar, mover, atualizar, recolher/abrir, setas, ferramentas de desenho |
| Estado | **Ponto de cor** | vermelho = a melhorar / erro · âmbar = atenção · verde = evolução / ok · cinza = inativo |
| Contagens e tempos | **Fonte mono** (JetBrains Mono) | `3×` · `00:42` · `12` |

**Mais regras:**
- **Ícones:** traço fino (1,8), herdam a cor do texto. Em botões de ação discretos ficam **cinzas** e ganham cor ao passar o mouse; o vermelho só aparece em ações de apagar.
- **Botão só com ícone:** sempre leva `title` e `aria-label` com o nome da ação.
- **Botão principal:** a cor do clube (`--accent`) só aparece no botão principal de cada tela.

## Como usar nos módulos

Carregue o arquivo no `<head>`:

```html
<script src="fluxgk-icones.js"></script>
```

No código das telas:

```js
const I = (n, c) => (window.FXI ? FXI.ico(n, c) : '');   // ícone
const DOT = (k) => (window.FXI ? FXI.dot(k) : '');      // ponto de estado

`<button class="btn">${I('refresh')}Atualizar</button>`
`<button class="btn ico" title="Apagar" aria-label="Apagar">${I('trash')}</button>`
`<span class="fx-st">${DOT('crit')}3</span>`               // ponto + número
```

**Tamanhos:** `I('mic', 'sm')` (menor) · `I('mic', 'lg')` (maior) · `I('mic', 'xl')` (botão grande, como o de gravar).
**Estados:** `DOT('crit')` · `DOT('warn')` · `DOT('good')` · `DOT('mut')`.

## Ícones disponíveis

| Nome | Uso |
|---|---|
| `mic` · `stop` | gravar / parar |
| `upload` · `download` | enviar arquivo / baixar |
| `play` · `pause` · `next` · `prev` | reprodução |
| `x` | fechar · tirar um item da lista |
| `plus` · `check` | adicionar · marcar como feito |
| `pencil` | editar · renomear |
| `trash` | apagar |
| `swap` | mover entre colunas |
| `refresh` | atualizar · reforço / repetição |
| `clock` | sem menção recente · recolher por tempo |
| `pin` · `unpin` · `lock` | fixado · soltar · travado |
| `chevR` · `chevD` | recolher / abrir |
| `left` · `right` | voltar · avançar |
| `list` · `book` | conteúdos · diário |
| `users` · `user` | grupo · goleiro |
| `settings` | ajustes |
| `sparkles` | resumo da IA |
| `printer` | imprimir / PDF |
| `alert` | aviso (ex.: citação que não confere) |
| `undo` · `eraser` | desfazer · apagar desenho |
| `pen` · `arrow` (use `right`) · `line` · `circle` · `spot` | ferramentas de desenho |
| `history` · `chart` · `review` | histórico · relatório · revisar |
| `folder` · `film` · `eye` · `search` · `calendar` · `link` · `expand` | pastas · vídeo · ver · buscar · data · ligação · tela cheia |
| `chevU` · `collapseAll` · `expandAll` | subir · recolher tudo · abrir tudo |
| `tag` · `screen` · `target` · `replay` | etiquetas · apresentação · reunir · ver de novo |
| `chevL` · `volume` · `mute` · `slow` · `save` · `move` | voltar · som · sem som · câmera lenta · salvar · mover/arrastar |
| `layout` · `header` · `rect` · `poly` · `frame` · `wide` · `grip` · `measure` · `angle` | layout · cabeçalho · retângulo · polígono · enquadrar · barra larga · redimensionar · medir · ângulo |

Para acrescentar um ícone, ele entra em `fluxgk-icones.js`, no mesmo traço (grade 24×24, linha 1,8, cantos arredondados), e é listado aqui.

## Andamento

| Módulo | Situação |
|---|---|
| Feedback | ✔ ícones (22/11/2026) · ✔ base comum + modo escuro (07/12/2026) |
| Video Lab | ✔ base comum + modo escuro (07/12/2026). Ícones aplicados em 22/11/2026, em 2 entregas. Ficam para a revisão final: o relatório HTML para imprimir e as telas de título dos vídeos exportados |
| Planner | ✔ base comum + modo escuro (07/12/2026) |
| Sistema xG (antigo) | aposentado em 07/12/2026: saiu do hub, não será alinhado |
| Periodização | ✔ base comum + modo escuro (07/12/2026) |
| Estatísticas GK + xG | ✔ base comum + modo escuro (07/12/2026). Primeiro módulo com `data-fx-escuro` |
| Estatísticas GK (antigo) | fica como está até ser aposentado |
| Hub | página inicial em órbita (07/12/2026), já com os tons da cor do clube. Barra dos módulos no padrão da base; escura só para módulos em `MOD_ESCURO` |
| Minutos · Perfil · Scouting · Load Control | ✔ base comum + modo escuro (07/12/2026). O Load Control trocou a fonte Tabler pelos ícones daqui (`FXI.tabler()`) |
