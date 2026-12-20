# Colocar o MusicFlow no ar (passo a passo)

Tempo total: cerca de 15 minutos. Dá para fazer tudo pelo celular. Tudo é gratuito no uso de um professor particular (plano Spark do Firebase e GitHub Pages).

Você vai fazer 3 coisas: **publicar o site**, **criar o banco de dados** e **instalar no celular/tablet**.

---

## 1. Publicar o site (GitHub Pages)

1. Abra o repositório `renanrapp-dev/App-musica` no GitHub.
2. Vá em **Settings → Pages**.
3. Em **Build and deployment**, escolha **Deploy from a branch**.
4. Em **Branch**, escolha **main** e a pasta **/ (root)**. Toque em **Save**.
5. Espere 1 a 2 minutos. O endereço aparece no topo da página, no formato:
   `https://renanrapp-dev.github.io/App-musica/`

Guarde esse endereço. Ele é o link do seu app.

---

## 2. Criar o banco de dados (Firebase)

### 2.1 Projeto
1. Entre em <https://console.firebase.google.com> com sua conta Google.
2. **Criar um projeto** → nome `musicflow` → desative o Google Analytics → **Criar**.

### 2.2 Login por e-mail e senha
1. Menu **Build → Authentication → Vamos começar**.
2. Aba **Sign-in method** → **E-mail/senha** → ative a primeira chave → **Salvar**.
3. Aba **Settings → Authorized domains → Add domain** e adicione: `renanrapp-dev.github.io`

### 2.3 Banco de dados
1. Menu **Build → Firestore Database → Criar banco de dados**.
2. Local: **southamerica-east1 (São Paulo)**. Modo: **Produção**.
3. Abra a aba **Regras**, apague tudo e cole o conteúdo do arquivo `firestore.rules` deste repositório:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

4. Toque em **Publicar**.

Essas regras garantem que cada conta só enxerga os próprios dados. Sem elas o banco fica bloqueado ou aberto demais, então não pule este passo.

### 2.4 Pegar a configuração
1. Na engrenagem **Configurações do projeto → Geral**, role até **Seus aplicativos**.
2. Toque no ícone **</>** (Web). Nome: `musicflow`. Não marque o Hosting. **Registrar app**.
3. Copie o bloco `const firebaseConfig = { ... };`.

---

## 3. Primeira abertura

1. Abra o endereço do seu site no celular.
2. Na tela **Conectar o banco de dados**, cole o bloco copiado e toque em **Salvar e continuar**.
3. Toque em **Criar uma conta**, informe seu e-mail e uma senha (mínimo 6 caracteres).
4. Pronto: o MusicFlow abre e tudo o que você cadastrar fica salvo na nuvem.

Em cada aparelho novo, repita só os passos 1 a 3 usando o **mesmo e-mail e senha** (use **Entrar**, não Criar conta). Os dados aparecem iguais em todos.

**Atalho opcional:** se preferir que os aparelhos não peçam a configuração, cole os valores no arquivo `config.js` do repositório e salve (commit). Esses valores não são segredo; quem protege os dados são as regras do passo 2.3 e a sua senha.

**Importante:** depois de criar sua conta, desative novos cadastros se não quiser que outras pessoas criem contas no seu projeto. Em Authentication → Settings → **User actions**, desmarque **Enable create (sign-up)**. Os dados de cada conta continuam isolados pelas regras, mas assim ninguém mais consegue nem tentar se cadastrar.

---

## 4. Instalar como aplicativo (celular e tablet)

O convite de instalação só aparece em celular e tablet.

**Android (Chrome):** toque em **Instalar** no aviso do painel, ou menu ⋮ → **Instalar app** / **Adicionar à tela inicial**.

**iPhone e iPad (Safari):** toque em **Compartilhar** (quadrado com seta) → **Adicionar à Tela de Início** → **Adicionar**. No iPhone/iPad precisa ser o Safari.

O app abre em tela cheia, com ícone próprio, e abre mesmo sem internet (os dados novos sincronizam quando a conexão voltar).

---

## 5. Trazer os dados que já estão no Claude

1. No MusicFlow dentro do Claude: **Configurações → Backup e dados → Exportar backup**.
2. No app novo: **Configurações → Backup e dados → Restaurar backup** e escolha o arquivo.

---

## Problemas comuns

| Mensagem | O que fazer |
| --- | --- |
| "Este endereço não está autorizado" | Passo 2.2, item 3: adicione `renanrapp-dev.github.io` em Authorized domains. |
| "O login por e-mail e senha não está ativado" | Passo 2.2, itens 1 e 2. |
| "Missing or insufficient permissions" ou dados não salvam | Cole e publique as regras do passo 2.3. |
| "Sem conexão" na primeira abertura | O primeiro acesso precisa de internet. Verifique e toque em **Tentar de novo**. |
| Trocar de projeto Firebase | Na tela de login, toque em **Trocar o banco de dados**. |
| Atualizei o site e o app não mudou | Feche o app completamente e abra de novo (pode precisar de 2 vezes). |

Esqueceu a senha? Na tela de login, digite o e-mail e toque em **Esqueci a senha**.
