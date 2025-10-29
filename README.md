# Plataforma Raiz do Sertão - Loja Colaborativa 🛍️

Este é o repositório do projeto Raiz do Sertão, uma plataforma full-stack desenvolvida para conectar pequenos produtores locais a consumidores, facilitando a compra e venda de produtos regionais.

## ✨ Funcionalidades Principais

* **Autenticação:** Cadastro e Login separados para Produtores e Consumidores.
* **Painel do Produtor:** Gerenciamento completo da loja e dos produtos (Adicionar, Editar, Visualizar, Excluir). Visualização de pedidos recebidos. Edição de perfil.
* **Painel do Consumidor:** Visualização do histórico de pedidos realizados. Edição de perfil.
* **Catálogo de Produtos:** Exibição dos produtos na página inicial com:
    * Busca por nome.
    * Filtro por categoria (com carrossel responsivo).
    * Seções "Melhor Avaliados" e "Produtos em Alta" (Mais Vendidos) baseadas em dados reais.
* **Página de Produto Detalhada:** Informações completas do produto, avaliações (feedbacks), opção de "Comprar Agora" e "Adicionar à Sacola".
* **Sacola de Compras:**
    * Adiciona múltiplos produtos de diferentes vendedores.
    * Agrupa itens por vendedor.
    * Permite ajustar quantidade ou remover itens.
    * Seleção de método de entrega (Retirada/Entrega) por vendedor.
    * Checkout unificado por vendedor (cria 1 pedido com vários itens para cada vendedor).
* **Sistema de Pedidos:**
    * Fluxo de status (Aguardando confirmação, Aceito, Finalizado, Entregue, Cancelado).
    * Atualização automática de estoque ao finalizar o pedido.
    * Histórico de pedidos para consumidores e produtores.
* **Chat em Tempo Real:** Página de detalhes do pedido com chat via Socket.IO para comunicação direta entre consumidor e produtor sobre aquele pedido específico.
* **Feedbacks e Avaliações:** Consumidores podem avaliar produtos após confirmarem o recebimento. A média é exibida na página do produto.
* **Perfis Públicos de Produtores:** Página dedicada exibindo informações e produtos de um vendedor específico.
* **Rotas Protegidas:** Garante acesso seguro aos painéis e funcionalidades específicas de cada tipo de usuário.
* **Persistência de Dados:** Utiliza MongoDB (via MongoDB Atlas) para armazenamento de usuários, produtos, pedidos, mensagens e feedbacks.

## ⚙️ Tecnologias Utilizadas

* **Frontend:**
    * React (com Vite)
    * React Router DOM (para navegação)
    * Context API (para gerenciamento de estado - Auth, Search, Cart)
    * Axios (para requisições HTTP REST)
    * Socket.IO Client (para chat em tempo real)
    * React Slick (para carrossel de categorias)
    * React Icons
* **Backend:**
    * Node.js
    * Express.js (para API REST)
    * MongoDB (Banco de Dados NoSQL)
    * Mongoose (ODM para MongoDB)
    * Socket.IO (para WebSockets / chat em tempo real)
    * jsonwebtoken & bcryptjs (para autenticação)
    * dotenv (para variáveis de ambiente)
    * cors

## 📋 Pré-requisitos

* Node.js (versão LTS recomendada)
* npm (geralmente vem com o Node.js)
* Conta no [MongoDB Atlas](https://cloud.mongodb.com/) (para o banco de dados na nuvem)

## 🚀 Como Instalar e Configurar

1.  **Clone o repositório:**
    ```bash
    git clone [https://github.com/marcosbrener33/RaizDoSertao1.0.git](https://github.com/marcosbrener33/RaizDoSertao1.0.git)
    cd RaizDoSertao1.0 
    ```

2.  **Configurar o Backend:**
    * Navegue até a pasta do backend:
        ```bash
        cd backend
        ```
    * Instale as dependências:
        ```bash
        npm install
        ```
    * **Crie um arquivo `.env`** na pasta `backend/` (copie o conteúdo de um `.env.example` se houver, ou crie do zero).
    * **Adicione sua String de Conexão do MongoDB Atlas** ao arquivo `.env`:
        ```dotenv
        MONGO_URI=mongodb+srv://SEU_USUARIO:SUA_SENHA@SEU_CLUSTER.mongodb.net/NOME_DO_BANCO?retryWrites=true&w=majority 
        ```
        *(Substitua pelos seus dados reais. Certifique-se de que seu IP atual está liberado no Network Access do Atlas!)*
    * **(Opcional) Adicione outras variáveis se necessário (como `JWT_SECRET`).**

3.  **Configurar o Frontend:**
    * Volte para a pasta raiz e entre na pasta do frontend:
        ```bash
        cd ../frontend 
        ```
        *(Se já estiver na raiz, apenas `cd frontend`)*
    * Instale as dependências:
        ```bash
        npm install
        ```

## ▶️ Como Rodar a Aplicação

Você precisará de **dois terminais** abertos.

1.  **Terminal 1 (Backend):**
    * Navegue até a pasta `backend/`.
    * Inicie o servidor backend:
        ```bash
        npm run dev 
        ```
        *(Ou `node server.js` se não tiver script 'dev')*
    * O backend estará rodando em `http://localhost:5000`.

2.  **Terminal 2 (Frontend):**
    * Navegue até a pasta `frontend/`.
    * Inicie o servidor de desenvolvimento do frontend:
        ```bash
        npm run dev
        ```
    * Abra seu navegador e acesse `http://localhost:5173` (ou a porta indicada no terminal).

## 📝 Credenciais de Teste (Exemplo)

Você pode se cadastrar como produtor ou consumidor. Se já existirem usuários no seu banco de dados, você pode usar:

**Produtor (Exemplo):**
* **Email:** `cristiano@email.com`
* **Senha:** `senha123` *(Lembre-se de usar senhas seguras!)*

**Consumidor (Exemplo):**
* **Email:** `messi@email.com`
* **Senha:** `senha123`

*(Estas são apenas exemplos baseados nas capturas de tela, use as credenciais que você cadastrou no seu banco.)*

---

Sinta-se à vontade para ajustar qualquer detalhe, como as tecnologias específicas ou as credenciais de teste!