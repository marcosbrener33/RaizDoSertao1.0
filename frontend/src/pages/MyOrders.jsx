import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FiShoppingBag } from 'react-icons/fi'; // 1. Importar o ícone da sacola

const API_URL = 'http://localhost:5000/api/orders';

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const response = await axios.get(`${API_URL}/my-orders/${user.id}`);
        setOrders(response.data);
        setError(null);
      } catch (err) {
        setError("Não foi possível carregar seus pedidos.");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [user]);

  // --- FUNÇÃO AUXILIAR ATUALIZADA ---
  const getDisplayData = (order) => {
    // 2. Se for o novo formato E tiver MAIS de um item
    if (order.items && order.items.length > 1) {
      return {
        isMultiItem: true, // Indicador para usar o ícone
        itemCount: order.items.length, // Quantidade de itens diferentes
        name: `Pedido com ${order.items.length} itens`, // Nome genérico
      };
    } 
    // Se for novo formato com APENAS UM item
    else if (order.items && order.items.length === 1) {
       return {
        isMultiItem: false,
        name: order.items[0].name || 'Nome Indisponível',
        imageUrl: order.items[0].imageUrl || '/images/placeholder.png'
      };
    }
    // Se for o formato antigo
    else if (order.productDetails) {
      return {
        isMultiItem: false,
        name: order.productDetails.name || 'Nome Indisponível',
        imageUrl: order.productDetails.imageUrl || '/images/placeholder.png'
      };
    }
    // Caso inválido
    return {
      isMultiItem: false, // Trata como item único por segurança
      name: 'Detalhes Indisponíveis',
      imageUrl: '/images/placeholder.png'
    };
  };

  if (loading) {
    return <div className="main-content card"><h2>Carregando seus pedidos...</h2></div>;
  }
  if (error) {
    return <div className="main-content card"><h2>{error}</h2></div>;
  }

  return (
    <div className="main-content">
      <div className="card">
        <h2>Meus Pedidos</h2>
        {orders.length === 0 ? (
          <p>Você ainda não fez nenhum pedido.</p>
        ) : (
          <div className="orders-list">
            {orders.map(order => {
              const displayData = getDisplayData(order);
              
              return (
                <div key={order._id} className="order-item">
                  {/* 3. Lógica Condicional para Imagem ou Ícone */}
                  {displayData.isMultiItem ? (
                    <div className="order-item-icon-container">
                      <FiShoppingBag size={40} /> {/* Ícone da sacola */}
                      <span className="order-item-count-badge">{displayData.itemCount}</span> {/* Badge com a contagem */}
                    </div>
                  ) : (
                    <img 
                      src={displayData.imageUrl} 
                      alt={displayData.name} 
                      className="order-item-image" 
                    />
                  )}
                  {/* Fim da lógica condicional */}

                  <div className="order-item-details">
                    <h4>{displayData.name}</h4> {/* Nome (genérico ou do item) */}
                    <p><strong>Status:</strong> <span className="order-status">{order.status}</span></p>
                    <p><strong>Valor Total:</strong> R$ {order.totalPrice.toFixed(2)}</p>
                    <p><strong>Pedido em:</strong> {new Date(order.createdAt).toLocaleDateString('pt-BR')}</p>
                  </div>
                  <Link to={`/pedidos/${order._id}`} className="btn btn-primary">Ver Conversa</Link>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// Estilos (Adicionamos estilos para o ícone e badge)
const styles = `
.orders-list { display: flex; flex-direction: column; gap: 1.5rem; }
.order-item { display: flex; align-items: center; gap: 1.5rem; padding-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); }
.order-item:last-child { border-bottom: none; }

/* Estilo para imagem (existente) */
.order-item-image { width: 80px; height: 80px; object-fit: cover; border-radius: 8px; flex-shrink: 0; }

/* 4. NOVOS ESTILOS para o contêiner do ícone e o badge */
.order-item-icon-container {
  width: 80px; /* Mesma largura da imagem */
  height: 80px; /* Mesma altura da imagem */
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f0f0f0; /* Fundo cinza claro */
  border-radius: 8px;
  position: relative; /* Para posicionar o badge */
  color: var(--primary-color); /* Cor do ícone */
  flex-shrink: 0;
}
.order-item-count-badge {
  position: absolute;
  top: -5px;
  right: -5px;
  background-color: var(--highlight-color, #ff5722); /* Cor de destaque */
  color: white;
  border-radius: 50%;
  width: 24px;
  height: 24px;
  font-size: 0.8rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  border: 2px solid white; /* Borda branca para destacar */
}
/* Fim dos novos estilos */

.order-item-details { flex-grow: 1; }
.order-item-details h4 { margin: 0 0 0.5rem; }
.order-item-details p { margin: 0.25rem 0; font-size: 0.9rem; }
.order-status { font-weight: 600; }
`;
let styleSheet = document.getElementById("myOrdersStyle");
if (!styleSheet) {
    styleSheet = document.createElement("style");
    styleSheet.id = "myOrdersStyle";
    styleSheet.innerText = styles;
    document.head.appendChild(styleSheet);
}

export default MyOrders;