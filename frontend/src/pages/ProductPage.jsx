import React, { useState, useEffect, useMemo } from 'react'; // 1. Importar useMemo
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import FeedbackModal from '../components/FeedbackModal';

// URLs das APIs
const PRODUCTS_API_URL = 'http://localhost:5000/api/products';
const ORDERS_API_URL = 'http://localhost:5000/api/orders';
const FEEDBACK_API_URL = 'http://localhost:5000/api/feedbacks';

// Componente para exibir estrelas de avaliação (sem mudanças)
const StarDisplay = ({ rating }) => {
  // Garante que rating seja um número
  const numericRating = Number(rating) || 0; 
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          style={{ fontSize: '1.1rem', color: star <= numericRating ? '#ffc107' : '#e4e5e9', lineHeight: '1' }}
        >
          ★
        </span>
      ))}
    </div>
  );
};


function ProductPage() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [quantity, setQuantity] = useState(1);
  
  // 2. RE-ADICIONAR ESTADO PARA MÉTODO DE ENTREGA
  const [deliveryMethod, setDeliveryMethod] = useState('Retirada');

  useEffect(() => {
    const fetchProductAndFeedbacks = async () => {
      try {
        setLoading(true);
        setError(null);
        const productRes = await axios.get(`${PRODUCTS_API_URL}/${id}`);
        setProduct(productRes.data);
        const feedbackRes = await axios.get(`${FEEDBACK_API_URL}/product/${id}`);
        setFeedbacks(feedbackRes.data);
      } catch (err) {
        setError('Erro ao carregar o produto ou avaliações.');
        console.error("Erro no fetch:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProductAndFeedbacks();
  }, [id]);

  // --- 3. CÁLCULO DA MÉDIA DE AVALIAÇÃO ---
  // Usamos useMemo para calcular apenas quando os feedbacks mudarem
  const averageRating = useMemo(() => {
    if (!feedbacks || feedbacks.length === 0) {
      return 0;
    }
    const sum = feedbacks.reduce((acc, fb) => acc + (Number(fb.rating) || 0), 0);
    return (sum / feedbacks.length);
  }, [feedbacks]);
  // --- FIM DO CÁLCULO ---

  const handleAddToCart = () => { /* ... (sem mudanças) ... */ 
    if (!product) return;
    if (user && user.type === 'producer') return alert("Produtores não podem adicionar itens à sacola.");
    if (quantity > product.stock) return alert("Quantidade indisponível em estoque.");
    addToCart(product, quantity);
    alert(`${quantity}x ${product.name} adicionado(s) à sacola!`);
  };

  // --- FUNÇÃO "COMPRAR AGORA" (ATUALIZADA PARA USAR deliveryMethod DO ESTADO) ---
  const handleBuyNow = async () => {
    if (!isAuthenticated) return navigate('/login');
    if (user.type === 'producer') return alert("Produtores não podem realizar pedidos.");
    if (!product || quantity > product.stock) return alert("Quantidade indisponível.");

    // USA O ESTADO EM VEZ DE HARDCODED
    if (!window.confirm(`Confirmar pedido de ${quantity}x ${product.name} com ${deliveryMethod}?`)) {
       return;
    }

    try {
      const itemsForOrder = [{ productId: product._id, quantity: quantity }];
      const orderData = {
        consumerId: user.id,
        producerId: product.producerId,
        deliveryMethod: deliveryMethod, // <-- USA O VALOR DO ESTADO
        items: itemsForOrder
      };
      
      if (!orderData.producerId) throw new Error("ID do produtor não encontrado.");

      await axios.post(ORDERS_API_URL, orderData);
      alert("Pedido realizado com sucesso! Redirecionando...");
      navigate('/meus-pedidos');

    } catch (err) {
      console.error("Erro Comprar Agora:", err.response?.data?.message || err.message);
      alert(`Erro ao criar pedido: ${err.response?.data?.message || err.message}`);
    }
  };

  if (loading) return <div className="main-content card"><h2>Carregando produto...</h2></div>;
  if (error || !product) return <div className="main-content card"><h2>{error || 'Produto não encontrado.'}</h2></div>;

  const profileLink = product.producerId ? `/produtor/${product.producerId}` : '#';

  return (
    <div className="main-content">
      <div className="product-page-layout">
        
        {/* Card 1: Imagem */}
        <div className="card product-visuals">
          <img src={product.imageUrl} alt={product.name} />
        </div>

        {/* Card 2: Informações e Ações */}
        <div className="card product-info-actions">
          <h2>{product.name}</h2>

          {/* --- 4. EXIBIÇÃO DA AVALIAÇÃO --- */}
          {feedbacks.length > 0 && (
            <div className="product-rating-summary">
              <StarDisplay rating={averageRating} />
              <span className="rating-value">{averageRating.toFixed(1)}</span>
              <span className="rating-count">({feedbacks.length} avaliações)</span>
            </div>
          )}
          {/* --- FIM DA AVALIAÇÃO --- */}

          <p className="price">R$ {product.price.toFixed(2)}</p>
          <p className="description">{product.description}</p>
          <p className="stock">Estoque: {product.stock > 0 ? `${product.stock} unidades` : 'Esgotado'}</p>
          
          <Link to={profileLink} className="store-name-link">
            <p className="store-name">Vendido por: {product.storeName}</p>
          </Link>
          
          <hr style={{margin: '1.5rem 0'}} /> {/* Diminuí a margem */}

          {/* Formulário de Ação */}
          <div className="order-form">
            <div className="form-group">
              <label htmlFor="quantity">Quantidade:</label>
              <input
                id="quantity" type="number" value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Math.min(Number(e.target.value), product.stock)))}
                min="1" max={product.stock} className="form-control"
                style={{width: '80px'}} disabled={product.stock === 0}
              />
            </div>

            {/* --- 5. RE-ADICIONADO SELETOR DE MÉTODO DE ENTREGA --- */}
            {/* Aparece apenas se o usuário NÃO for produtor */}
            {user?.type !== 'producer' && product.stock > 0 && (
              <div className="form-group">
                <label>Método de Entrega (para "Comprar Agora"):</label>
                <div className="delivery-options">
                  <label htmlFor="retirada">
                    <input type="radio" id="retirada" name="deliveryMethod" value="Retirada" checked={deliveryMethod === 'Retirada'} onChange={(e) => setDeliveryMethod(e.target.value)} />
                    Retirada no local
                  </label>
                  <label htmlFor="entrega">
                    <input type="radio" id="entrega" name="deliveryMethod" value="Entrega" checked={deliveryMethod === 'Entrega'} onChange={(e) => setDeliveryMethod(e.target.value)} />
                    Solicitar Entrega
                  </label>
                </div>
              </div>
            )}
            {/* --- FIM DO SELETOR --- */}
          </div>

          {/* --- 6. BOTÕES ATUALIZADOS (Estilo) --- */}
          {product.stock > 0 ? (
            <div className="product-page-buttons"> 
              {/* Botão Comprar Agora continua primário */}
              <button onClick={handleBuyNow} className="btn btn-primary">
                Comprar Agora
              </button>
              {/* Botão Adicionar à Sacola agora usa btn-secondary */}
              <button onClick={handleAddToCart} className="btn btn-secondary">
                Adicionar à Sacola
              </button>
            </div>
          ) : (
            <p className="stock-out-message">Produto esgotado.</p>
          )}
        </div>
      </div>

      {/* --- SEÇÃO: Avaliações (Permanece igual) --- */}
      <div className="card feedback-section">
          {/* ... (código existente da seção de feedbacks) ... */}
          <h3>Avaliações ({feedbacks.length})</h3>
            {feedbacks.length === 0 ? (
            <p>Este produto ainda não possui avaliações.</p>
            ) : (
            <div className="feedback-list">
                {feedbacks.map((fb) => (
                <div key={fb._id} className="feedback-item">
                    <div className="feedback-header">
                    <strong>{fb.consumerName}</strong>
                    <span style={{ marginLeft: '10px' }}> - {new Date(fb.createdAt).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <StarDisplay rating={fb.rating} />
                    <p className="feedback-comment">{fb.comment}</p>
                </div>
                ))}
            </div>
            )}
      </div>
    </div>
  );
}

// Estilos para a página (antigos + novos + ajustados)
const pageStyles = `
/* Layout (Mercado Livre - sem mudanças) */
.product-page-layout { display: flex; gap: 2rem; align-items: flex-start; }
.product-visuals { flex: 1.5; padding: 0; overflow: hidden; }
.product-visuals img { width: 100%; display: block; }
.product-info-actions { flex: 1; display: flex; flex-direction: column; }
.product-info-actions h2 { margin-bottom: 0.5rem; } /* Ajuste margem nome */
.product-info-actions .price { font-size: 2rem; font-weight: 600; color: var(--text-color); margin: 0.5rem 0; }
.product-info-actions .description { font-size: 0.95rem; margin-top: 1rem; color: #444; } /* Descrição um pouco menor e mais escura */
.product-info-actions .stock { font-size: 0.9rem; color: #555; }
.store-name-link { text-decoration: none; }
.store-name { color: var(--primary-color); font-weight: 600; margin-top: 0.5rem; }
.store-name:hover { text-decoration: underline; }

/* --- 7. NOVOS ESTILOS PARA AVALIAÇÃO --- */
.product-rating-summary {
  display: flex;
  align-items: center;
  gap: 8px; /* Espaçamento entre estrelas, nota e contagem */
  margin-bottom: 0.8rem;
  font-size: 0.9rem;
  color: #555;
}
.rating-value {
  font-weight: bold;
  color: #333;
}
.rating-count {
  color: #777;
}
/* --- FIM ESTILOS AVALIAÇÃO --- */

/* --- 8. NOVOS ESTILOS PARA OPÇÕES DE ENTREGA --- */
.delivery-options {
  display: flex;
  flex-direction: column; /* Opções uma abaixo da outra */
  gap: 0.5rem; /* Espaçamento entre as opções */
  margin-top: 0.5rem;
}
.delivery-options label {
  display: flex;
  align-items: center;
  cursor: pointer;
  font-size: 0.9rem;
}
.delivery-options input[type="radio"] {
  margin-right: 8px;
}
/* --- FIM ESTILOS ENTREGA --- */

/* Responsivo (sem mudanças) */
@media (max-width: 768px) { .product-page-layout { flex-direction: column; } }

/* Estilos para os botões (sem mudanças lógicas, apenas visuais) */
.product-page-buttons { display: flex; flex-direction: column; gap: 10px; margin-top: 1.5rem; width: 100%; }
.product-page-buttons .btn-primary,
.product-page-buttons .btn-secondary {
  width: 100%;
  padding: 12px;
  font-size: 1rem;
  font-weight: 600;
  box-sizing: border-box; 
  text-align: center;
  text-decoration: none;
  border-radius: 6px; /* Bordas um pouco mais arredondadas */
  transition: background-color 0.2s ease, border-color 0.2s ease; /* Transição suave */
}

/* 9. ESTILO ATUALIZADO PARA btn-secondary (Estilo "Outline") */
.btn-secondary {
  background-color: #fff; /* Fundo branco */
  color: var(--primary-color); /* Texto na cor primária */
  border: 2px solid var(--primary-color); /* Borda na cor primária */
}
.btn-secondary:hover {
  background-color: var(--primary-color-light, #f0eada); /* Fundo levemente colorido no hover */
  border-color: var(--primary-color); /* Mantém a cor da borda */
}
/* --- FIM ESTILO BOTÃO --- */

.stock-out-message {
  margin-top: 1.5rem;
  font-weight: bold;
  color: #dc3545; /* Vermelho */
}

/* Estilos de Feedback (sem mudanças) */
.feedback-section { margin-top: 2rem; }
.feedback-list { display: flex; flex-direction: column; gap: 1.5rem; margin-top: 1.5rem; }
.feedback-item { padding-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); }
.feedback-item:last-child { border-bottom: none; }
.feedback-header { margin-bottom: 0.5rem; }
.feedback-comment { margin-top: 0.5rem; }
.form-group { margin-bottom: 1rem; }
`;
let pageStyleSheet = document.getElementById("productPageStyle");
if (!pageStyleSheet) {
  pageStyleSheet = document.createElement("style");
  pageStyleSheet.id = "productPageStyle";
  pageStyleSheet.innerText = pageStyles;
  document.head.appendChild(pageStyleSheet);
}

export default ProductPage;