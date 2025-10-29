const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();

// --- NOVO: Imports para Socket.IO ---
const http = require('http'); // Módulo http nativo do Node
const { Server } = require("socket.io"); // Classe Server do socket.io
// --- FIM NOVO ---

// Importação das rotas (sem mudanças)
const userRoutes = require('./routes/user.routes');
const productRoutes = require('./routes/product.routes');
const orderRoutes = require('./routes/order.routes');
const messageRoutes = require('./routes/message.routes');
const feedbackRoutes = require('./routes/feedback.routes');

// --- NOVO: Importar o modelo Message para salvar no DB ---
const Message = require('./models/message.model');
// --- FIM NOVO ---

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

const uri = process.env.MONGO_URI; 

mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
  .then(() => console.log("Conectado ao MongoDB Atlas com sucesso!"))
  .catch(err => console.error("Erro ao conectar ao MongoDB:", err));

// Usar as rotas (sem mudanças)
app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/messages', messageRoutes); // Manteremos a rota GET para buscar histórico
app.use('/api/feedbacks', feedbackRoutes);

// --- NOVO: Configuração do Servidor HTTP e Socket.IO ---
const server = http.createServer(app); // Cria um servidor HTTP usando o app Express

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // URL do seu frontend Vite
    methods: ["GET", "POST"]
  }
});

// Lógica de Conexão do Socket.IO
io.on('connection', (socket) => {
  console.log(`🔌 Usuário conectado: ${socket.id}`);

  // Evento para entrar em uma "sala" de chat específica do pedido
  socket.on('joinOrderRoom', (orderId) => {
    socket.join(orderId);
    console.log(`🚪 Usuário ${socket.id} entrou na sala do pedido: ${orderId}`);
  });

  // Evento para receber uma mensagem do frontend
  socket.on('sendMessage', async (data) => {
    const { orderId, senderId, receiverId, content } = data;
    
    // Simulação básica de validação (poderia verificar se senderId está no pedido, etc.)
    if (!orderId || !senderId || !receiverId || !content) {
        console.error("Dados da mensagem inválidos recebidos:", data);
        // Poderia emitir um erro de volta para o remetente
        socket.emit('messageError', { message: "Dados inválidos." }); 
        return;
    }

    try {
        // 1. Salvar a mensagem no banco de dados
        const newMessage = new Message({
            orderId,
            senderId,
            receiverId,
            content,
            isSystemMessage: false // Mensagens do chat não são do sistema
        });
        const savedMessage = await newMessage.save();
        console.log(`💾 Mensagem salva no DB para pedido ${orderId}`);

        // 2. Emitir a mensagem salva para TODOS na sala do pedido
        io.to(orderId).emit('newMessage', savedMessage); 
        console.log(`📨 Mensagem emitida para a sala ${orderId}`);

    } catch (error) {
        console.error(`❌ Erro ao processar mensagem para ${orderId}:`, error);
        // Emitir um erro de volta para o remetente
        socket.emit('messageError', { message: "Erro ao salvar ou enviar mensagem." });
    }
  });

  // Evento quando o usuário desconecta
  socket.on('disconnect', () => {
    console.log(`🔌 Usuário desconectado: ${socket.id}`);
    // O Socket.IO remove automaticamente o socket das salas ao desconectar
  });
});
// --- FIM NOVO ---


// --- ATENÇÃO: Mudar app.listen para server.listen ---
// Em vez de app.listen, iniciamos o servidor HTTP que contém o app e o Socket.IO
server.listen(PORT, () => {
  console.log(`🚀 Servidor rodando com Express e Socket.IO na porta ${PORT}`);
});
// --- FIM DA MUDANÇA ---