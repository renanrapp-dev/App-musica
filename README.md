# MusicFlow (App-musica)

Aplicativo de gestão para professor particular de música: alunos, mensalidades e pagamentos, agenda, frequência e reposições, evolução musical, relatórios e recibos em PDF.

## Como usar

O MusicFlow foi feito para rodar como página (artifact) dentro do Claude, que fornece o banco de dados e o login. Os dados ficam salvos na conta de quem abre a página.

Fora do Claude, por exemplo abrindo o `index.html` direto no navegador ou em um site estático, o app abre mas **não salva nada**: ele mostra um aviso pedindo para abrir pelo Claude. Para publicar em outro lugar é preciso trocar a camada de dados (`src/01-core.js`, funções `put`, `upd`, `del` e `subscribe`) por um banco próprio, como Supabase ou Firebase.

## Estrutura

- `index.html`: app completo, gerado a partir de `src/`.
- `src/`: código-fonte em partes (estilos e marcação, regras financeiras, telas, formulários, ações).
- `build.sh`: junta `src/` em `index.html`. Rode `./build.sh` depois de editar qualquer arquivo de `src/`.

## Recursos

- Início com resumo financeiro, aulas de hoje com presença em um toque e avisos
- Cadastro de alunos em etapas, com perfil individual
- Mensalidades com competência, desconto, pagamentos parciais, estorno e alerta de duplicidade
- Agenda (dia, semana, mês, próximas) com aulas recorrentes e alerta de conflito de horário
- Frequência, reposições e evolução musical com metas e linha do tempo
- Relatórios com exportação em CSV e PDF, recibo em PDF por pagamento
- Lembretes por WhatsApp com texto pronto (o envio é feito por você)
- Aniversariantes da semana, busca geral, backup em JSON, modo claro e escuro
