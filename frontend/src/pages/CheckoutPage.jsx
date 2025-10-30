import React, { useState, useEffect } from 'react';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const ORDERS_API_URL = 'http://localhost:5000/api/orders';

function CheckoutPage() {
  // --- Toda a lógica (useState, useEffect, functions) ---
  const { cart, clearCart, getTotalItemsCount, calculateOverallTotal } = useCart(); 
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loadingCheckout, setLoadingCheckout] = useState(false);
  const [errorCheckout, setErrorCheckout] = useState('');

  const [deliveryMethods, setDeliveryMethods] = useState(new Map());

  useEffect(() => {
    setDeliveryMethods((prevMethods) => {
      const newMethods = new Map(prevMethods);
      for (const storeId of cart.keys()) {
        if (!newMethods.has(storeId)) {
          newMethods.set(storeId, 'Retirada'); // Padrão
        }
      }
      for (const storeId of newMethods.keys()){
        if (!cart.has(storeId)){
            newMethods.delete(storeId);
        }
      }
      return newMethods;
    });
  }, [cart]); 

  const handleDeliveryMethodChange = (storeId, method) => {
    setDeliveryMethods((prevMethods) => {
      const newMethods = new Map(prevMethods);
      newMethods.set(storeId, method);
      return newMethods;
    });
  };

  useEffect(() => {
    if (!user || cart.size === 0) {
      console.log("CheckoutPage Effect: Carrinho vazio ou usuário não logado. Redirecionando...");
      navigate('/'); 
    }
  }, [user, cart.size, navigate]); 

  const cartByStores = (user && cart.size > 0) ? Array.from(cart.entries()) : [];

  const handleConfirmAndCheckout = async () => { 
    setErrorCheckout(''); 
    setLoadingCheckout(true);
    try {
      const checkoutPromises = cartByStores.map(([storeId, storeData]) => {
        const itemsFromCart = Array.from(storeData.products.values());
        const itemsForOrder = itemsFromCart.map(item => ({ productId: item.product._id, quantity: item.quantity }));
        const producerId = itemsFromCart[0]?.product?.producerId;
        
        const deliveryMethod = deliveryMethods.get(storeId) || 'Retirada'; 
        
        if (!producerId) return Promise.reject(new Error(`ID produtor não encontrado para ${storeData.storeName}.`));
        const orderData = { consumerId: user.id, producerId: producerId, deliveryMethod: deliveryMethod, items: itemsForOrder };
        return axios.post(ORDERS_API_URL, orderData);
      });
      await Promise.all(checkoutPromises);
      clearCart();
      setDeliveryMethods(new Map()); 
      setLoadingCheckout(false);
      alert("Pedidos realizados com sucesso! Redirecionando...");
      navigate('/meus-pedidos');
    } catch (err) {
      console.error("Erro ao finalizar checkout:", err.response?.data?.message || err.message);
      setErrorCheckout(`Falha ao criar pedido(s): ${err.response?.data?.message || err.message}`);
      setLoadingCheckout(false);
    }
  };

  const overallTotal = (user && cart.size > 0 && typeof calculateOverallTotal === 'function') ? calculateOverallTotal() : 0;
  const totalItemsCount = (user && cart.size > 0 && typeof getTotalItemsCount === 'function') ? getTotalItemsCount() : 0;

  if (!user || cart.size === 0) {
      return null; 
  }
  // --- Fim da lógica ---


  // --- Início da Renderização (com a mudança de ordem) ---
  return (
    <div className="checkout-page-container main-content">
      <h2>Finalizar Compra</h2>
      <div className="checkout-layout">
        {/* Left Column: Details */}
        <div className="checkout-details-column">
          {/* Address Section */}
          <div className="card checkout-section">
            <h3>Endereço de Entrega/Retirada</h3>
            <div className="address-info">
              <p><strong>{user.name}</strong></p>
              <p>{user.address || 'Endereço não cadastrado'}</p>
              <p>{user.city || 'Cidade não cadastrada'} </p>
              <p>Telefone: {user.phone || 'Não cadastrado'}</p>
              <Link to="/meu-painel" style={{ fontSize: '0.9em', marginTop: '10px', display: 'inline-block' }}>Editar dados</Link>
            </div>
          </div>

          {/* Item Summary per Store */}
          {cartByStores.map(([storeId, storeData]) => (
            <div key={storeId} className="card checkout-section checkout-store-summary">
              <h4>Pedido para: {storeData.storeName}</h4>
              
              {/* --- MUDANÇA: Lista de itens agora vem PRIMEIRO --- */}
              <ul className="checkout-item-list">
                {Array.from(storeData.products.values()).map(item => (
                  <li key={item.product._id} className="checkout-item">
                    <img src={item.product.imageUrl || '/images/placeholder.png'} alt={item.product.name} />
                    <div className="item-details">
                      <span>{item.product.name}</span>
                      <span className="item-qty">Qtd: {item.quantity}</span>
                    </div>
                    <span className="item-price">R$ {(item.product.price * item.quantity).toFixed(2)}</span>
                  </li>
                ))}
              </ul>
              {/* --- FIM DA LISTA DE ITENS --- */}

              
              {/* --- MUDANÇA: Seletor de entrega agora vem DEPOIS --- */}
              <div className="checkout-store-delivery-method">
                <label className="delivery-method-label">Método de Entrega:</label>
                <div className="delivery-options-checkout">
                  <label htmlFor={`retirada-${storeId}`}>
                    <input
                      type="radio"
                      id={`retirada-${storeId}`}
                      name={`deliveryMethod-${storeId}`}
                      value="Retirada"
                      checked={deliveryMethods.get(storeId) === 'Retirada'}
                      onChange={() => handleDeliveryMethodChange(storeId, 'Retirada')}
                    />
                    Retirada no local
                  </label>
                  <label htmlFor={`entrega-${storeId}`}>
                    <input
                      type="radio"
                      id={`entrega-${storeId}`}
                      name={`deliveryMethod-${storeId}`}
                      value="Entrega"
                      checked={deliveryMethods.get(storeId) === 'Entrega'}
                      onChange={() => handleDeliveryMethodChange(storeId, 'Entrega')}
                    />
                    Solicitar Entrega
                  </label>
                </div>
              </div>
              {/* --- FIM DO SELETOR DE ENTREGA --- */}

            </div>
          ))}
        </div>

        {/* Right Column: Financial Summary */}
        <aside className="checkout-summary-column">
          <div className="card checkout-summary-card">
            <h3>Resumo Financeiro</h3>
            <div className="summary-row">
              <span>Subtotal ({totalItemsCount} {totalItemsCount > 1 ? 'itens' : 'item'})</span>
              <span>R$ {overallTotal.toFixed(2)}</span>
            </div>
            <hr className="summary-divider" />
            <div className="summary-row total">
              <span>Total a pagar</span>
              <span>R$ {overallTotal.toFixed(2)}</span>
            </div>
            {errorCheckout && <p className="error-message-checkout">{errorCheckout}</p>}
            <button
              onClick={handleConfirmAndCheckout}
              className="btn btn-primary btn-checkout-confirm"
              disabled={loadingCheckout}
            >
              {loadingCheckout ? 'Processando...' : 'Confirmar e Finalizar Pedido'}
            </button>
              <Link to="/sacola" className="btn-link back-to-cart-link">← Voltar para a Sacola</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

// --- ESTILOS PARA CHECKOUT (Com ajuste no espaçamento) ---
const checkoutPageStyles = `
.checkout-page-container h2 {
    margin-bottom: 2rem;
    font-size: 1.8rem;
    color: var(--primary-color);
    text-align: center;
}
.checkout-layout {
    display: flex;
    flex-direction: row;
    gap: 2rem;
    align-items: flex-start;
}
.checkout-details-column {
    flex: 2; /* Ocupa mais espaço */
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
}
.checkout-summary-column {
    flex: 1;
    position: sticky;
    top: calc(var(--header-height) + 2rem); /* Altura do header + margem */
    align-self: flex-start;
}
.checkout-section {
    padding: 1.5rem; /* Padding interno dos cards */
}
.checkout-section h3, .checkout-section h4 {
    margin-top: 0;
    margin-bottom: 1rem;
    padding-bottom: 0.8rem;
    border-bottom: 1px solid var(--border-color-light);
    font-size: 1.2rem;
    color: var(--text-color);
}
.checkout-section h4 { /* Subtítulo da loja */
    font-size: 1.1rem;
    color: var(--primary-color);
}

.address-info p {
    margin: 0.3rem 0;
    font-size: 0.95rem;
    color: var(--text-color-light);
}
.address-info p strong {
    color: var(--text-color);
}

.checkout-item-list {
    list-style: none;
    padding: 0;
    margin: 0;
}
.checkout-item {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.8rem 0;
    border-bottom: 1px solid var(--border-color-light);
    font-size: 0.9rem;
}
.checkout-item:last-child {
    border-bottom: none;
    padding-bottom: 0;
}
.checkout-item img {
    width: 45px;
    height: 45px;
    object-fit: cover;
    border-radius: 4px;
    flex-shrink: 0;
}
.checkout-item .item-details {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
}
.checkout-item .item-qty {
    font-size: 0.8em;
    color: #777;
}
.checkout-item .item-price {
    font-weight: 500;
    text-align: right;
    flex-shrink: 0;
}

/* Estilos do Resumo Financeiro */
.checkout-summary-card { padding: 1.5rem; }
.checkout-summary-card h3 { 
    margin-top: 0; 
    margin-bottom: 1.5rem; 
    padding-bottom: 1rem; 
    border-bottom: 1px solid var(--border-color-light, #eee); 
    font-size: 1.2rem; 
    font-weight: 600; 
}
.summary-row { 
    display: flex; 
    justify-content: space-between; 
    margin-bottom: 1rem; 
    font-size: 0.95rem; 
    color: #555; 
}
.summary-row span:last-child { 
    font-weight: 500; 
    color: #333;
}
.summary-divider { 
    border: none; 
    border-top: 1px solid var(--border-color-light, #eee); 
    margin: 1.5rem 0; 
}
.summary-row.total { 
    font-weight: 600; 
    font-size: 1.2rem; 
    color: #000; 
}
.summary-row.total span:last-child { 
    font-weight: 600; 
}

.btn-checkout-confirm {
    width: 100%;
    padding: 14px;
    font-size: 1.1rem;
    font-weight: 600;
    margin-top: 1.5rem;
}
.error-message-checkout {
    color: var(--danger-color);
    font-size: 0.9rem;
    margin-top: 1rem;
    text-align: center;
}
.back-to-cart-link {
    display: block;
    text-align: center;
    margin-top: 1.5rem;
    font-size: 0.9rem;
}

/* --- ESTILOS PARA O SELETOR DE ENTREGA NO CHECKOUT --- */
.checkout-store-delivery-method {
    margin-top: 1.5rem; /* Adiciona espaço ACIMA (depois da lista) */
    margin-bottom: 0;   /* Remove espaço abaixo */
    padding-top: 1rem;
    border-top: 1px dashed var(--border-color-light, #eee);
}
.delivery-method-label {
    font-weight: 600;
    font-size: 0.95rem;
    margin-bottom: 0.8rem;
    display: block;
    color: #333;
}
.delivery-options-checkout {
    display: flex;
    gap: 1.5rem;
    flex-wrap: wrap;
}
.delivery-options-checkout label {
    display: flex;
    align-items: center;
    cursor: pointer;
    font-size: 0.9rem;
    color: #555;
    margin-bottom: 0;
}
.delivery-options-checkout input[type="radio"] {
    margin-right: 6px;
    cursor: pointer;
    appearance: none;
    background-color: #fff;
    border: 1px solid #ccc;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    position: relative;
    top: -1px;
}
.delivery-options-checkout input[type="radio"]:checked {
    border-color: var(--primary-color, #8B4513);
}
.delivery-options-checkout input[type="radio"]:checked::after {
    content: '';
    display: block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: var(--primary-color, #8B4513);
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
}
/* --- FIM DOS ESTILOS ADICIONADOS --- */


/* Responsividade */
@media (max-width: 992px) {
    .checkout-layout { flex-direction: column; }
    .checkout-summary-column { position: static; top: auto; width: 100%; margin-top: 0; /* Remove margem extra */ }
}
@media (max-width: 576px) {
    .delivery-options-checkout { 
        flex-direction: column; 
        gap: 0.8rem; 
        align-items: flex-start; 
    }
    .delivery-method-label { 
        margin-bottom: 0.5rem; 
    }
}
`;
// Injeta os estilos
let checkoutPageStyleSheet = document.getElementById("checkoutPageStyle");
if (!checkoutPageStyleSheet) {
    checkoutPageStyleSheet = document.createElement("style");
    checkoutPageStyleSheet.id = "checkoutPageStyle";
    checkoutPageStyleSheet.innerText = checkoutPageStyles;
    document.head.appendChild(checkoutPageStyleSheet);
} else {
    // Atualiza os estilos
    checkoutPageStyleSheet.innerText = checkoutPageStyles;
}

export default CheckoutPage;