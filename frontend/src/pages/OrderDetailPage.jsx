import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import Modal from '../components/Modal';
import FeedbackModal from '../components/FeedbackModal';
import './OrderDetailPage.css'; // Mantenha a importação do CSS

// Socket.IO client
import { io } from "socket.io-client"; 

const ORDERS_API_URL = 'http://localhost:5000/api/orders';
const MESSAGES_API_URL = 'http://localhost:5000/api/messages';
const SOCKET_SERVER_URL = "http://localhost:5000"; 

function OrderDetailPage() {
  const { orderId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const socketRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // fetchData (busca inicial HTTP) - Sem mudanças
  const fetchData = useCallback(async () => {
    // ... (código existente para buscar pedido e histórico de mensagens) ...
    if (!user || !orderId) { setLoading(false); return; }
    try {
        setLoading(true);
        const orderRes = await axios.get(`${ORDERS_API_URL}/${orderId}`);
        setOrder(orderRes.data);
        const messagesRes = await axios.get(`${MESSAGES_API_URL}/${orderId}`);
        setMessages(messagesRes.data); 
        setError(null);
    } catch (err) {
        setError("Erro ao carregar os detalhes do pedido ou mensagens.");
        console.error("!!! Erro em fetchData:", err);
    } finally {
        setLoading(false);
    }
  }, [orderId, user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // useEffect Socket.IO - Sem mudanças
  useEffect(() => {
    // ... (código existente para conectar, joinOrderRoom, ouvir newMessage, etc.) ...
     if (!orderId || !user) return; 
     socketRef.current = io(SOCKET_SERVER_URL);
     const socket = socketRef.current;
     socket.on('connect', () => {
         console.log(`✅ Conectado ao servidor Socket.IO com ID: ${socket.id}`);
         socket.emit('joinOrderRoom', orderId);
     });
     socket.on('newMessage', (incomingMessage) => {
         console.log('📬 Nova mensagem recebida:', incomingMessage);
         setMessages((prevMessages) => {
             if (prevMessages.some(msg => msg._id === incomingMessage._id)) return prevMessages;
             return [...prevMessages, incomingMessage];
         });
     });
     socket.on('messageError', (errorData) => console.error('❌ Erro do Socket.IO:', errorData.message) );
     socket.on('disconnect', () => console.log('🔌 Desconectado do servidor Socket.IO') );
     return () => { socket.disconnect(); };
  }, [orderId, user]);

  useEffect(() => { scrollToBottom(); }, [messages]);

  // --- FUNÇÕES DE AÇÃO (HTTP - Sem mudanças na lógica interna) ---
  const handleAcceptOrder = async () => { /* ... (código existente) ... */ 
    try { await axios.put(`${ORDERS_API_URL}/${orderId}/accept`); fetchData(); } 
    catch (err) { console.error("Erro ao aceitar:", err); alert("Erro ao aceitar."); }
  };
  const handleRefuseOrder = async () => { /* ... (código existente) ... */
    if (window.confirm("Recusar pedido?")) {
        try { await axios.put(`${ORDERS_API_URL}/${orderId}/refuse`); navigate('/panel'); } 
        catch (err) { console.error("Erro ao recusar:", err); alert("Erro ao recusar."); }
    }
  };
  const handleFinalizeOrder = async () => { /* ... (código existente) ... */
    if (window.confirm("Finalizar pedido?")) {
        try { await axios.put(`${ORDERS_API_URL}/${orderId}/finalize`); fetchData(); } 
        catch (err) { console.error("Erro ao finalizar:", err); alert("Erro ao finalizar."); }
    }
  };
  const handleCancelOrder = async () => { /* ... (código existente) ... */
    if (window.confirm("Cancelar pedido?")) {
        try { await axios.put(`${ORDERS_API_URL}/${orderId}/cancel`); fetchData(); } 
        catch (err) { console.error("Erro ao cancelar:", err); alert("Erro ao cancelar."); }
    }
  };
  const handleConfirmDelivery = async () => { /* ... (código existente) ... */
    if (window.confirm("Confirmar recebimento?")) {
        try { await axios.put(`${ORDERS_API_URL}/${orderId}/confirm-delivery`); fetchData(); setIsFeedbackModalOpen(true); } 
        catch (err) { console.error("Erro ao confirmar:", err); alert("Erro ao confirmar."); }
    }
  };
  // --- FIM FUNÇÕES DE AÇÃO ---

  // handleSendMessage (Socket.IO - Sem mudanças)
  const handleSendMessage = (e) => { /* ... (código existente usando socketRef.current.emit) ... */ 
    e.preventDefault();
    if (!newMessage.trim() || !user || !order || !socketRef.current) return;
    const receiverId = user.id === order.consumerId._id ? order.producerId._id : order.consumerId._id;
    const messageData = { orderId, senderId: user.id, receiverId, content: newMessage.trim() };
    socketRef.current.emit('sendMessage', messageData);
    setNewMessage('');
  };

  // --- Estados de Carregamento e Erro ---
  if (loading) return <div className="main-content card"><h2>Carregando detalhes...</h2></div>;
  if (error || !order) return <div className="main-content card"><h2>{error || 'Pedido não encontrado.'}</h2></div>;

  // --- Variáveis de Controle (sem mudanças) ---
  const isProducer = user && user.id === order.producerId._id;
  const isConsumer = user && user.id === order.consumerId._id;
  const isAwaitingConfirmation = order.status === "Aguardando confirmação do produtor";
  const isChatActive = order.status === "Aceito pelo produtor" || order.status === "Em andamento";
  const canBeManaged = order.status === "Aceito pelo produtor" || order.status === "Em andamento";
  const isFinalized = order.status === "Finalizado";
  const isDelivered = order.status === "Entregue";
  const isNewFormat = order.items && order.items.length > 0;
  const isOldFormat = !isNewFormat && order.productDetails;

  return (
    <>
      <div className="main-content">
        {/* ***** REINTEGRADO: Card Principal ***** */}
        <div className="card order-detail-card"> 
          {/* Cabeçalho */}
          <div className="order-detail-header">
            <h2>Pedido #{orderId.slice(-6)}</h2>
            <Link to={isProducer ? "/panel" : "/meus-pedidos"} className="btn btn-secondary">← Voltar</Link> {/* Botão Voltar */}
          </div>
          <p>Status atual: <strong>{order.status}</strong></p>

          {/* ***** REINTEGRADO: Resumo do Pedido ***** */}
          <div className="order-summary-section">
            <h4>Resumo do Pedido</h4>
            {isNewFormat ? (
              <ul className="order-item-list-detail">
                {order.items.map((item, index) => (
                  <li key={index} className="order-item-detail">
                    <img src={item.imageUrl || '/images/placeholder.png'} alt={item.name} />
                    <div className="item-info"> <span className="item-name">{item.name}</span> <span className="item-qty-price">{item.quantity} x R$ {item.unitPrice.toFixed(2)}</span> </div>
                    <span className="item-subtotal">R$ {(item.quantity * item.unitPrice).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            ) : isOldFormat ? (
              <div className="order-item-detail single">
                 <img src={order.productDetails.imageUrl || '/images/placeholder.png'} alt={order.productDetails.name} />
                 <div className="item-info"> <span className="item-name">{order.productDetails.name}</span> <span className="item-qty-price">{order.quantity} x R$ {order.productDetails.unitPrice.toFixed(2)}</span> </div>
                 <span className="item-subtotal">R$ {order.totalPrice.toFixed(2)}</span>
              </div>
            ) : ( <p>Detalhes dos produtos não disponíveis.</p> )}
            <div className="order-totals-detail">
                <p>Método de Entrega: <strong>{order.deliveryMethod}</strong></p>
                <p>Valor Total: <strong>R$ {order.totalPrice.toFixed(2)}</strong></p>
            </div>
          </div>
          {/* ***** FIM DO RESUMO ***** */}

          {/* ***** REINTEGRADO: Botões de Ação ***** */}
          <div className="order-actions-container">
            {/* Botões do Produtor */}
            {isProducer && isAwaitingConfirmation && (
              <div className="producer-actions">
                <button onClick={handleRefuseOrder} className="btn btn-danger">Recusar</button>
                <button onClick={handleAcceptOrder} className="btn btn-success">Aceitar</button>
              </div>
            )}
            {isProducer && canBeManaged && (
              <div className="order-management-actions">
                <button onClick={handleFinalizeOrder} className="btn btn-success">Finalizar</button>
                <button onClick={handleCancelOrder} className="btn btn-danger">Cancelar</button>
              </div>
            )}
            {/* Botões do Consumidor */}
            {isConsumer && canBeManaged && (
                <div className="order-management-actions">
                  <button onClick={handleCancelOrder} className="btn btn-danger">Cancelar Pedido</button>
                </div>
            )}
            {isConsumer && isFinalized && !isDelivered && (
              <div className="consumer-actions">
                <button onClick={handleConfirmDelivery} className="btn btn-success">Confirmar Recebimento</button>
              </div>
            )}
            {isDelivered && <p className="status-delivered">Recebimento confirmado.</p>}
          </div>
          {/* ***** FIM DOS BOTÕES ***** */}

          {/* Área de Mensagens (sem mudanças no JSX) */}
          <h4>Conversa</h4>
          <div className="messages-container">
            {/* ... (map das mensagens) ... */}
            {messages.map((msg) => (
              <div key={msg._id} className={`message-bubble ${msg.senderId === user?.id ? 'sent' : 'received'} ${msg.isSystemMessage ? 'system' : ''}`}>
                <p dangerouslySetInnerHTML={{ __html: msg.content.replace(/\n/g, '<br />') }} />
                <span className="message-time">{new Date(msg.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Formulário de Envio (sem mudanças no JSX) */}
          <form onSubmit={handleSendMessage} className="message-form">
            <input type="text" value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder={isChatActive ? "Digite sua mensagem..." : "Chat inativo."} className="form-control" disabled={!isChatActive || !socketRef.current?.connected} />
            <button type="submit" className="btn btn-primary" disabled={!isChatActive || !socketRef.current?.connected || !newMessage.trim()}> Enviar </button>
          </form>
        </div> 
        {/* ***** FIM DO Card Principal ***** */}
      </div>

      {/* Modal de Feedback (sem mudanças) */}
      <FeedbackModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} order={order} />
    </>
  );
}

// Estilos adicionais para o resumo do pedido (adicionar ao OrderDetailPage.css ou CSS global)
const orderDetailStyles = `
.order-detail-card { /* Classe principal do card */
  padding: 1.5rem;
}
.order-detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--border-color);
  padding-bottom: 1rem;
  margin-bottom: 1rem;
}
.order-detail-header h2 {
  margin: 0;
}
.order-summary-section {
  background-color: #f9f9f9;
  border: 1px solid var(--border-color-light);
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1.5rem;
}
.order-summary-section h4 {
  margin-top: 0;
  margin-bottom: 1rem;
  font-size: 1.1rem;
}
.order-item-list-detail {
  list-style: none;
  padding: 0;
  margin: 0;
}
.order-item-detail {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.75rem 0;
  border-bottom: 1px solid var(--border-color-light);
}
.order-item-detail:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.order-item-detail.single { /* Estilo para item único (formato antigo) */
    border-bottom: none;
    padding-bottom: 0;
}
.order-item-detail img {
  width: 50px;
  height: 50px;
  object-fit: cover;
  border-radius: 4px;
  flex-shrink: 0;
}
.item-info {
  flex-grow: 1;
  display: flex;
  flex-direction: column;
}
.item-name {
  font-weight: 600;
}
.item-qty-price {
  font-size: 0.85rem;
  color: #555;
}
.item-subtotal {
  font-weight: 600;
  text-align: right;
  flex-shrink: 0;
}
.order-totals-detail {
    border-top: 1px solid var(--border-color-light);
    padding-top: 1rem;
    margin-top: 1rem;
    text-align: right;
}
.order-totals-detail p {
    margin: 0.5rem 0;
}
.order-actions-container {
    margin-bottom: 1.5rem;
    padding-bottom: 1.5rem;
    border-bottom: 1px solid var(--border-color);
}
.producer-actions, .order-management-actions, .consumer-actions {
    display: flex;
    gap: 10px;
    margin-top: 10px;
}
.status-delivered {
    color: green;
    font-weight: bold;
    margin-top: 10px;
}
/* Estilos do chat (do seu OrderDetailPage.css provavelmente já existem) */
`;
// Injeta os estilos no <head>
let orderDetailStyleSheet = document.getElementById("orderDetailStyle");
if (!orderDetailStyleSheet) {
    orderDetailStyleSheet = document.createElement("style");
    orderDetailStyleSheet.id = "orderDetailStyle";
    orderDetailStyleSheet.innerText = orderDetailStyles;
    document.head.appendChild(orderDetailStyleSheet);
}


export default OrderDetailPage;