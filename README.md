# MusicFlow (App-musica)

Aplicativo de gestão para professor particular de música: alunos, mensalidades e pagamentos, agenda, frequência e reposições, evolução musical, relatórios e recibos em PDF.

O app é um site instalável (PWA) para **celular e tablet**, com **login próprio** e **banco de dados na nuvem** (Firebase Auth + Firestore). Funciona sem internet depois da primeira abertura e sincroniza quando a conexão volta.

## Colocar no ar

Siga o passo a passo em **[FIREBASE.md](FIREBASE.md)**: publicar no GitHub Pages, criar o projeto Firebase, colar as regras de segurança (`firestore.rules`) e instalar no aparelho.

## Estrutura

- `index.html`: app independente (gerado por `./build.sh`). É o que o GitHub Pages publica.
- `manifest.webmanifest`, `sw.js`, `icons/`: instalação como aplicativo e uso offline.
- `config.js`: configuração opcional do Firebase (se vazio, o app pede para colar no primeiro acesso).
- `firestore.rules`: regras que isolam os dados de cada conta.
- `src/`: código-fonte em partes. `08-adapter.js` liga o app ao Firestore e `09-standalone.js` cuida de login, instalação e modo offline.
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

- A integração com o Firebase real foi testada apenas com um Firebase simulado (login, gravação, leitura, sair, offline, instalação). O primeiro teste com o seu projeto confirma o resto.
- No iPhone e iPad a instalação é manual (Compartilhar → Adicionar à Tela de Início); o Safari não oferece o botão automático.
- Se desativar o cadastro de novos usuários no Firebase depois de criar sua conta, ninguém mais consegue criar contas no seu projeto.
