import React from 'react';
import { Link } from 'react-router-dom';
import { FiShoppingBag } from 'react-icons/fi';
import { useCart } from '../contexts/CartContext';

function CartIcon() {
  const { getTotalItemsCount } = useCart();
  const totalItems = getTotalItemsCount();

  // Removemos o style inline do link e do badge.
  // Vamos usar CSS para isso.

  return (
    // O Link agora terá a classe 'icon-btn' para herdar estilos do Header
    <Link to="/sacola" className="icon-btn cart-icon-with-badge" title="Ver sacola"> 
      <FiShoppingBag /> {/* O ícone em si */}
      {totalItems > 0 && (
        <span className="cart-badge">
          {totalItems}
        </span>
      )}
    </Link>
  );
}

// Injetamos um CSS básico para o badge. Idealmente, isso iria para um arquivo CSS.
const cartIconStyles = `
.cart-icon-with-badge {
  position: relative;
  display: flex;
  align-items: center;
  /* Garante que o ícone herde a cor do .icon-btn */
  color: inherit; 
}

.cart-badge {
  position: absolute;
  top: -8px; /* Ajuste conforme necessário */
  right: -10px; /* Ajuste conforme necessário */
  background-color: var(--highlight-color, #ff5722); /* Uma cor de destaque, ou vermelho */
  color: white;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  font-size: 0.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: bold;
  pointer-events: none; /* Para não interferir com o clique no ícone */
}
`;
let cartIconStyleSheet = document.getElementById("cartIconStyle");
if (!cartIconStyleSheet) {
    cartIconStyleSheet = document.createElement("style");
    cartIconStyleSheet.id = "cartIconStyle";
    cartIconStyleSheet.innerText = cartIconStyles;
    document.head.appendChild(cartIconStyleSheet);
}

export default CartIcon;