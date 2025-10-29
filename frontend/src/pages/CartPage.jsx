import React, { useState, useEffect } from 'react';
import { useCart } from '../contexts/CartContext';
import { Link, useNavigate } from 'react-router-dom';
import { FiTrash2, FiPlusCircle, FiMinusCircle } from 'react-icons/fi';
import { useAuth } from '../contexts/AuthContext';
import axios from 'axios';

const ORDERS_API_URL = 'http://localhost:5000/api/orders';

function CartPage() {
  const { cart, removeFromCart, decreaseQuantity, increaseQuantity, clearStoreFromCart, clearCart, getTotalItemsCount } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loadingCheckout, setLoadingCheckout] = useState(false);

  // Estado para deliveryMethod por storeId
  const [deliveryMethods, setDeliveryMethods] = useState(new Map());

  // Efeito para inicializar/limpar deliveryMethods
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

  // Função para atualizar o método de entrega
  const handleDeliveryMethodChange = (storeId, method) => {
    setDeliveryMethods((prevMethods) => {
      const newMethods = new Map(prevMethods);
      newMethods.set(storeId, method);
      return newMethods;
    });
  };

  // Verifica se produtor
  if (user && user.type === 'producer') {
    return (
      <div className="main-content card">
        <h2>Acesso Negado</h2>
        <p>Produtores não têm acesso à sacola de compras.</p>
        <Link to="/panel" className="btn btn-primary" style={{marginTop: '1rem'}}>Ir para o Painel</Link>
      </div>
    );
  }

  const cartByStores = Array.from(cart.entries());

  // Funções de Cálculo
  const calculateItemTotal = (item) => item.product.price * item.quantity;
  const calculateStoreTotal = (storeProducts) => {
    let total = 0; for (const item of storeProducts.values()) { total += calculateItemTotal(item); } return total;
  };
  const calculateOverallTotal = () => {
    let total = 0; for (const [, storeData] of cart.entries()) { total += calculateStoreTotal(storeData.products); } return total;
  };

  // Funções de Ação
  const handleIncreaseQuantity = (productId, storeId) => { increaseQuantity(productId, storeId); };
  const handleDecreaseQuantity = (productId, storeId) => { decreaseQuantity(productId, storeId); };
  const handleRemoveItem = (productId, storeId) => {
    if (window.confirm("Remover este item?")) { removeFromCart(productId, storeId); }
  };

  // Lógica de Checkout
  const handleCheckoutAll = async () => {
    if (!window.confirm(`Finalizar todos os pedidos (${cartByStores.length} ${cartByStores.length > 1 ? 'lojas' : 'loja'})?`)) {
      return;
    }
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
      console.error("Erro ao finalizar:", err.response?.data?.message || err.message);
      alert(`Falha ao criar pedido(s): ${err.response?.data?.message || err.message}`);
      setLoadingCheckout(false);
    }
  };

  // --- Renderização ---

  // Estado de Sacola Vazia (JSX COMPLETO)
  if (cartByStores.length === 0) {
    return (
      <div className="main-content card cart-page empty-cart">
        <h2>Sua Sacola Está Vazia</h2>
        <p>Adicione produtos para vê-los aqui.</p>
        <Link to="/" className="btn btn-primary" style={{marginTop: '1rem'}}>Ver Produtos</Link>
      </div>
    );
  }

  const overallTotal = calculateOverallTotal();
  const totalItemsCount = getTotalItemsCount();

  return (
    <div className="cart-page-container main-content">
      <div className="cart-items-column">
        <h2>Minha Sacola</h2>

        {cartByStores.map(([storeId, storeData]) => (
          <div key={storeId} className="card cart-store-card">
            {/* Opcional: Header da loja */}
            {/* <h3 className="store-header">...</h3> */}

            <div className="cart-products-list">
              {Array.from(storeData.products.entries()).map(([, item]) => (
                // Linha do Produto (JSX COMPLETO)
                <div key={item.product._id} className="cart-product-row">
                  <div className="product-col-info">
                    <Link to={`/products/${item.product._id}`}>
                      <img src={item.product.imageUrl || '/images/placeholder.png'} alt={item.product.name} className="cart-product-image" />
                    </Link>
                    <div className="product-name-details">
                      <Link to={`/products/${item.product._id}`} className="product-name-link">
                        {item.product.name}
                      </Link>
                      <p className="product-seller">Vendido por: {storeData.storeName}</p>
                    </div>
                  </div>
                  <div className="product-col-price">
                    <span>Preço</span>
                    R$ {item.product.price.toFixed(2)}
                  </div>
                  <div className="product-col-quantity">
                     <span>Quantidade</span>
                    <div className="quantity-controls">
                      <button onClick={() => handleDecreaseQuantity(item.product._id, storeId)} className="btn-qty" disabled={item.quantity <= 1}> <FiMinusCircle /> </button>
                      <span>{item.quantity}</span>
                      <button onClick={() => handleIncreaseQuantity(item.product._id, storeId)} className="btn-qty"> <FiPlusCircle /> </button>
                    </div>
                  </div>
                  <div className="product-col-total">
                    <span>Total</span>
                    R$ {calculateItemTotal(item).toFixed(2)}
                  </div>
                  <div className="product-col-remove">
                    <button onClick={() => handleRemoveItem(item.product._id, storeId)} className="btn-remove-item" title="Remover item"> <FiTrash2 /> </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Seletor de Entrega (JSX COMPLETO) */}
            <div className="cart-store-delivery-method">
              <label className="delivery-method-label">Método de Entrega:</label>
              <div className="delivery-options-cart">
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

          </div> // Fim cart-store-card
        ))}
      </div> {/* Fim cart-items-column */}

      {/* Coluna Lateral (Resumo - JSX COMPLETO) */}
      <aside className="cart-summary-column">
        <div className="card cart-summary-card">
          <h3>Resumo do Pedido</h3>
          <div className="summary-row">
            <span>Subtotal ({totalItemsCount} {totalItemsCount > 1 ? 'itens' : 'item'})</span>
            <span>R$ {overallTotal.toFixed(2)}</span>
          </div>
          <hr className="summary-divider" />
          <div className="summary-row total">
            <span>Total</span>
            <span>R$ {overallTotal.toFixed(2)}</span>
          </div>
          <div className="checkout-button-container">
          <button
          onClick={() => navigate('/checkout')} // <-- onClick CORRIGIDO
          className="btn btn-primary btn-checkout-all"
          // disabled={loadingCheckout} // Pode remover o disabled se remover a função handleCheckoutAll
          >
         Finalizar Pedido {/* O texto que você renomeou */}
         </button>
         </div>
          <div className="cart-actions-bottom">
             <button onClick={() => navigate('/')} className="btn-link">Continuar comprando</button>
             <button onClick={clearCart} className="btn-link clear-cart-link" disabled={loadingCheckout}>
                <FiTrash2 style={{ marginRight: '4px' }}/> Esvaziar Sacola
             </button>
          </div>
        </div>
      </aside> {/* Fim cart-summary-column */}
    </div> // Fim cart-page-container
  );
}

// Estilos (mantidos como antes, incluindo os de entrega)
const newCartStyles = `
/* ... (Todos os estilos que você já tem, incluindo .cart-store-delivery-method) ... */

/* Overall Page Layout */
.cart-page-container { display: flex; flex-direction: row; gap: 2rem; max-width: 1200px; margin: 2rem auto; padding: 0 1rem; }
/* Column for Cart Items */
.cart-items-column { flex: 2.5; display: flex; flex-direction: column; gap: 1.5rem; }
.cart-items-column h2 { font-size: 1.5rem; margin-bottom: 0.5rem; font-weight: 600; }
/* Card for each Store's items */
.cart-store-card { padding: 1rem 1.5rem; border: 1px solid var(--border-color-light, #eee); border-radius: 8px; background-color: #fff; }
/* List structure for products within a store */
.cart-products-list { display: flex; flex-direction: column; }
/* Each Product Row */
.cart-product-row { display: flex; align-items: center; gap: 1.5rem; padding: 1.5rem 0; border-bottom: 1px solid var(--border-color-light, #eee); }
.cart-product-row:last-child { border-bottom: none; padding-bottom: 0.5rem; }
/* Column: Image & Name */
.product-col-info { flex: 3; display: flex; align-items: center; gap: 1rem; }
.cart-product-image { width: 70px; height: 70px; object-fit: cover; border-radius: 4px; flex-shrink: 0; border: 1px solid var(--border-color-light); }
.product-name-details { display: flex; flex-direction: column; }
.product-name-link { font-weight: 500; color: var(--text-color); text-decoration: none; font-size: 0.95rem; margin-bottom: 0.2rem; }
.product-name-link:hover { color: var(--primary-color); }
.product-seller { font-size: 0.8rem; color: #777; }
/* Column: Unit Price */
.product-col-price { flex: 1; text-align: right; font-size: 0.9rem; color: #333; }
.product-col-price span, .product-col-quantity span, .product-col-total span { display: none; }
/* Column: Quantity */
.product-col-quantity { flex: 1.2; display: flex; justify-content: center; }
.quantity-controls { display: flex; align-items: center; gap: 0.8rem; border: 1px solid var(--border-color, #ccc); border-radius: 20px; padding: 4px 8px; background-color: #fff; }
.quantity-controls span { font-weight: 600; min-width: 15px; text-align: center; font-size: 0.95rem;}
.btn-qty { background: none; border: none; color: var(--primary-color); font-size: 1rem; cursor: pointer; padding: 0; display: flex; }
.btn-qty:disabled { color: #ccc; cursor: not-allowed; }
/* Column: Item Total */
.product-col-total { flex: 1; text-align: right; font-weight: 600; font-size: 1rem; }
/* Column: Remove Button */
.product-col-remove { flex: 0.5; text-align: right; }
.btn-remove-item { background: none; border: none; color: #aaa; font-size: 1.2rem; cursor: pointer; display: flex; margin-left: auto; padding: 5px;}
.btn-remove-item:hover { color: #dc3545; }
/* Column: Summary */
.cart-summary-column { flex: 1.5; position: sticky; top: 80px; align-self: flex-start; }
.cart-summary-card { padding: 1.5rem; border: 1px solid var(--border-color-light, #eee); border-radius: 8px; background-color: #fff; }
.cart-summary-card h3 { margin-top: 0; margin-bottom: 1.5rem; padding-bottom: 1rem; border-bottom: 1px solid var(--border-color-light, #eee); font-size: 1.2rem; font-weight: 600; }
.summary-row { display: flex; justify-content: space-between; margin-bottom: 1rem; font-size: 0.95rem; color: #555; }
.summary-row span:last-child { font-weight: 500; color: #333;}
.summary-divider { border: none; border-top: 1px solid var(--border-color-light, #eee); margin: 1.5rem 0; }
.summary-row.total { font-weight: 600; font-size: 1.2rem; color: #000; }
.summary-row.total span:last-child { font-weight: 600; }
.checkout-button-container { margin-top: 1.5rem; }
.btn-checkout-all { width: 100%; padding: 14px; font-size: 1.1rem; font-weight: 600; }
.cart-actions-bottom { margin-top: 1.5rem; display: flex; justify-content: space-between; align-items: center; }
.btn-link { background: none; border: none; color: var(--primary-color); cursor: pointer; text-decoration: none; font-size: 0.9rem; padding: 5px 0; }
.btn-link:hover { text-decoration: underline; color: var(--primary-color-dark); }
.clear-cart-link { color: #777; display: flex; align-items: center; }
.clear-cart-link:hover { color: #dc3545; }
.clear-cart-link:disabled { color: #ccc; cursor: not-allowed; text-decoration: none;}
/* Empty Cart Styling */
.empty-cart { text-align: center; padding: 3rem 1rem; }
.empty-cart h2 { margin-bottom: 1rem; font-weight: 600; }
.empty-cart p { color: #555; margin-bottom: 1.5rem;}
/* ESTILOS PARA O SELETOR DE ENTREGA NA SACOLA */
.cart-store-delivery-method { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px dashed var(--border-color-light, #eee); }
.delivery-method-label { font-weight: 600; font-size: 0.95rem; margin-bottom: 0.8rem; display: block; color: #333; }
.delivery-options-cart { display: flex; gap: 1.5rem; flex-wrap: wrap; }
.delivery-options-cart label { display: flex; align-items: center; cursor: pointer; font-size: 0.9rem; color: #555; margin-bottom: 0; }
.delivery-options-cart input[type="radio"] { margin-right: 6px; cursor: pointer; appearance: none; background-color: #fff; border: 1px solid #ccc; width: 16px; height: 16px; border-radius: 50%; position: relative; top: -1px; }
.delivery-options-cart input[type="radio"]:checked { border-color: var(--primary-color, #8B4513); }
.delivery-options-cart input[type="radio"]:checked::after { content: ''; display: block; width: 8px; height: 8px; border-radius: 50%; background-color: var(--primary-color, #8B4513); position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }
/* --- RESPONSIVENESS --- */
@media (max-width: 992px) { .cart-page-container { flex-direction: column; } .cart-summary-column { position: static; top: auto; margin-top: 2rem;} }
@media (max-width: 768px) { .cart-product-row { gap: 0.8rem; } .product-col-info { flex-basis: 100%; order: 1; margin-bottom: 0.8rem;} .product-col-price, .product-col-quantity, .product-col-total { flex: 1; text-align: center; } .product-col-price { order: 2; font-size: 0.85rem;} .product-col-quantity { order: 3; } .product-col-total { order: 4; font-size: 1rem; } .product-col-remove { flex: 0; order: 5; position: absolute; top: 1rem; right: 0.5rem;} .cart-product-row { position: relative; flex-wrap: wrap; padding-bottom: 1rem;} .product-col-price span, .product-col-quantity span, .product-col-total span { display: block; font-size: 0.75rem; color: #888; margin-bottom: 0.2rem; font-weight: 500; } .product-col-price, .product-col-total { display: flex; flex-direction: column; align-items: center;} .cart-summary-card { padding: 1rem; } .summary-row { font-size: 0.9rem; } .summary-row.total { font-size: 1.1rem; } }
@media (max-width: 576px) { .delivery-options-cart { flex-direction: column; gap: 0.8rem; align-items: flex-start; } .delivery-method-label { margin-bottom: 0.5rem; } }
@media (max-width: 480px) { .cart-items-column h2 { font-size: 1.3rem; } .cart-product-image { width: 50px; height: 50px; } .product-name-link { font-size: 0.9rem; } .product-seller { font-size: 0.75rem;} .quantity-controls { gap: 0.5rem; padding: 2px 4px; } .quantity-controls span { font-size: 0.9rem;} .btn-qty { font-size: 0.9rem;} .product-col-price, .product-col-quantity, .product-col-total { flex-basis: 33%; } .product-col-price, .product-col-total { font-size: 0.85rem;} .btn-checkout-all { font-size: 1rem; padding: 12px; } }
`;
// Injeta os estilos
let newCartStyleSheet = document.getElementById("newCartStyle");
if (!newCartStyleSheet) {
    newCartStyleSheet = document.createElement("style");
    newCartStyleSheet.id = "newCartStyle";
    newCartStyleSheet.innerText = newCartStyles;
    document.head.appendChild(newCartStyleSheet);
} else {
    // Garante que os estilos de entrega sejam incluídos mesmo se a folha já existir
    if (!newCartStyleSheet.innerText.includes('.cart-store-delivery-method')) {
         newCartStyleSheet.innerText += `
/* --- ESTILOS PARA O SELETOR DE ENTREGA NA SACOLA --- */
.cart-store-delivery-method { margin-top: 1.5rem; padding-top: 1rem; border-top: 1px dashed var(--border-color-light, #eee); }
.delivery-method-label { font-weight: 600; font-size: 0.95rem; margin-bottom: 0.8rem; display: block; color: #333; }
.delivery-options-cart { display: flex; gap: 1.5rem; flex-wrap: wrap; }
.delivery-options-cart label { display: flex; align-items: center; cursor: pointer; font-size: 0.9rem; color: #555; margin-bottom: 0; }
.delivery-options-cart input[type="radio"] { margin-right: 6px; cursor: pointer; appearance: none; background-color: #fff; border: 1px solid #ccc; width: 16px; height: 16px; border-radius: 50%; position: relative; top: -1px; }
.delivery-options-cart input[type="radio"]:checked { border-color: var(--primary-color, #8B4513); }
.delivery-options-cart input[type="radio"]:checked::after { content: ''; display: block; width: 8px; height: 8px; border-radius: 50%; background-color: var(--primary-color, #8B4513); position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }
@media (max-width: 576px) { .delivery-options-cart { flex-direction: column; gap: 0.8rem; align-items: flex-start; } .delivery-method-label { margin-bottom: 0.5rem; } }
`;
    }
}


export default CartPage;