# MusicFlow (App-musica)

Aplicativo de gestão para professor particular de música: alunos, mensalidades e pagamentos, agenda, frequência e reposições, evolução musical, prática em casa, ferramentas musicais, relatórios e recibos em PDF.

O app é um site instalável (PWA) para **celular e tablet**. Os dados ficam salvos no próprio aparelho (IndexedDB), sem servidor e sem login, e tudo funciona sem internet depois da primeira abertura.

## Colocar no ar

Siga **[INSTALAR.md](INSTALAR.md)**: ativar o GitHub Pages e instalar no aparelho.

## O fluxo da aula

- **Antes:** a tela inicial destaca a próxima aula, o que retomar da última e a tarefa que ficou para casa.
- **Durante:** presença em um toque e ferramentas de prática sempre à mão — metrônomo com tap tempo, compassos e subdivisões; tons de referência e cordas do violão; escalas e acordes audíveis.
- **Depois:** diário da aula com conteúdo, repertório, tarefa de casa e próximo passo; resumo pronto para compartilhar com aluno ou responsável.
- **Entre aulas:** registro de prática em minutos, meta semanal, sequência de dias, habilidades por aluno e relatório de prática.

## Recursos

- Início com próxima aula em destaque, avisos, resumo financeiro, prática da semana e lembrete de backup
- Cadastro de alunos em etapas, com perfil individual, música atual, meta de prática e habilidades
- Mensalidades com competência, desconto, pagamentos parciais, estorno e alerta de duplicidade
- Agenda (dia, semana, mês, próximas) com aulas recorrentes, conflito de horário e exportação `.ics` para o calendário
- Frequência, reposições, evolução musical com metas, linha do tempo e diário da aula
- Ferramentas: metrônomo, tons de referência, escalas e acordes (WebAudio, offline)
- Relatórios com exportação em CSV e PDF, recibo em PDF por pagamento (compartilhável pelo WhatsApp no celular)
- Lembretes por WhatsApp com texto pronto (o envio é feito por você) e avisos locais opcionais ao abrir o app
- Aniversariantes da semana, busca geral (inclui repertório e tarefas), backup em JSON, tema claro/escuro/automático
- Atalhos no ícone do app: Hoje, Agenda, Ferramentas e Financeiro

## Estrutura e desenvolvimento

- `index.html`: app independente (gerado). É o que o GitHub Pages publica.
- `manifest.webmanifest`, `sw.js`, `icons/`: instalação como aplicativo e uso offline. A navegação é rede-primeiro para não abrir versão antiga; o restante usa cache.
- `src/00a-music-core.js`: núcleo musical puro e testável (notas, escalas, acordes, metrônomo, prática, ICS, resumo da aula).
- `src/01`–`07`: interface e regras do app. `08-adapter.js` é o banco local (IndexedDB) e `09-standalone.js` cuida de instalação e compartilhamento de arquivos.
- `dist/musicflow-claude.html`: versão para abrir dentro do Claude, gerada pelo mesmo build.
- `core.test.js`: testes do núcleo com `node:test`.
- `nav.test.js`: testes de navegação que simulam cliques de verdade no `index.html` gerado (jsdom, devDependency) e conferem o destino de cada um — rota, aba e filtro. Indicadores do resumo e das telas são clicáveis e abrem o lugar relevante já filtrado (ex.: “Vencido” no resumo abre Financeiro > A receber, a lista de devedores).

```bash
npm install # uma vez, para o jsdom dos testes de navegação
npm test    # núcleo musical + navegação (cliques simulados)
npm run build
npm run check
```

Depois de editar qualquer arquivo em `src/`, rode `npm run build`. Ao publicar uma versão nova, aumente o número `CACHE` em `sw.js`.

## Dados e compatibilidade

Os dados continuam nas mesmas coleções do IndexedDB (`students`, `invoices`, `payments`, `lessons`, `progress`, `goals`, `audit`, configurações), com a nova coleção `practice` para sessões de prática. Campos novos são opcionais e backups antigos continuam restauráveis; backups novos são versão 2 e incluem a prática.

## Limites conhecidos

- Os dados ficam só no aparelho: apagar os dados do navegador ou desinstalar o app apaga tudo. Use o backup (Configurações → Backup e dados) — o app lembra quando ele passa de 30 dias.
- Não há sincronização entre aparelhos; para mudar de aparelho, exporte e restaure o backup.
- Avisos locais aparecem ao abrir o app. Sem servidor de push, o navegador não garante aviso com o app totalmente fechado; para lembrete garantido, exporte a agenda `.ics` para o calendário.
- O afinador é por tons de referência, sem microfone: funciona offline e não pede permissão sensível, mas exige afinar de ouvido.
- No iPhone e iPad a instalação é manual (Compartilhar → Adicionar à Tela de Início).
