# MusicFlow (App-musica)

Aplicativo de gestão para professor particular de música: alunos, mensalidades e pagamentos, agenda, frequência e reposições, evolução musical, relatórios e recibos em PDF.

O app é um site instalável (PWA) para **celular e tablet**. Os dados ficam salvos no próprio aparelho (IndexedDB), sem servidor e sem login, e tudo funciona sem internet.

## Colocar no ar

Siga **[INSTALAR.md](INSTALAR.md)**: ativar o GitHub Pages e instalar no aparelho.

## Estrutura

- `index.html`: app independente (gerado por `./build.sh`). É o que o GitHub Pages publica.
- `manifest.webmanifest`, `sw.js`, `icons/`: instalação como aplicativo e uso offline.
- `src/`: código-fonte em partes. `08-adapter.js` é o banco local (IndexedDB) e `09-standalone.js` cuida de instalação e compartilhamento de arquivos.
- `dist/musicflow-claude.html`: versão para abrir dentro do Claude, que usa o banco do próprio Claude (gerada pelo mesmo `build.sh`).

Depois de editar qualquer arquivo em `src/`, rode `./build.sh`. Ao publicar uma versão nova, aumente o número `CACHE` em `sw.js` para os aparelhos receberem a atualização.

## Recursos

- Início com resumo financeiro, aulas de hoje com presença em um toque e avisos
- Cadastro de alunos em etapas, com perfil individual
- Mensalidades com competência, desconto, pagamentos parciais, estorno e alerta de duplicidade
- Agenda (dia, semana, mês, próximas) com aulas recorrentes e alerta de conflito de horário
- Frequência, reposições e evolução musical com metas e linha do tempo
- Relatórios com exportação em CSV e PDF, recibo em PDF por pagamento (compartilhável pelo WhatsApp no celular)
- Lembretes por WhatsApp com texto pronto (o envio é feito por você)
- Aniversariantes da semana, busca geral, backup em JSON, modo claro e escuro

## Limites conhecidos

- Os dados ficam só no aparelho: apagar os dados do navegador ou desinstalar o app apaga tudo. Use o backup (Configurações → Backup e dados).
- Não há sincronização entre aparelhos; para mudar de aparelho, exporte e restaure o backup.
- No iPhone e iPad a instalação é manual (Compartilhar → Adicionar à Tela de Início).
