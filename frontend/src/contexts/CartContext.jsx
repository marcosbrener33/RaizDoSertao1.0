import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(new Map());

  // Carregar do localStorage
  useEffect(() => {
    const savedCart = localStorage.getItem('shoppingCart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        const cartMap = new Map(
          parsed.map(([storeId, storeData]) => [
            storeId,
            {
              ...storeData,
              products: new Map(storeData.products), // Recria o Map interno de produtos
            },
          ])
        );
        setCart(cartMap);
      } catch (e) {
        console.error("Erro ao carregar sacola do localStorage:", e);
        // Se houver erro ao carregar, limpa o localStorage inválido
        localStorage.removeItem('shoppingCart');
      }
    }
  }, []); // Roda apenas uma vez na montagem

  // Salvar no localStorage
  useEffect(() => {
    // Evita salvar um localStorage vazio desnecessariamente se já estiver limpo
    if (cart.size === 0 && !localStorage.getItem('shoppingCart')) {
        return;
    }
    try {
        // Converte o Map principal e os Maps internos para arrays para salvar no JSON
        const cartArray = Array.from(cart.entries()).map(([storeId, storeData]) => [
            storeId,
            {
                ...storeData,
                products: Array.from(storeData.products.entries()), // Converte Map de produtos
            },
        ]);
        localStorage.setItem('shoppingCart', JSON.stringify(cartArray));
    } catch (e) {
        console.error("Erro ao salvar sacola no localStorage:", e);
    }
  }, [cart]); // Roda sempre que o 'cart' mudar

  // --- FUNÇÕES PRINCIPAIS ---

  const addToCart = (product, quantity = 1) => {
    setCart((prevCart) => {
      // Cria novas cópias em cada nível para garantir imutabilidade
      const newCart = new Map(prevCart);
      const { storeId, storeName, _id: productId } = product; // Pega o _id aqui

      // Validação básica
      if (!storeId || !productId) {
        console.error("Produto inválido ou sem storeId/productId:", product);
        return prevCart; // Retorna estado anterior se dados estiverem faltando
      }

      // Pega dados da loja existente ou cria uma estrutura padrão
      const existingStore = newCart.get(storeId);
      const storeNameOrDefault = storeName || 'Loja não identificada';

      // Cria um NOVO Map de produtos, copiando os existentes se a loja já estava no carrinho
      const newStoreProducts = existingStore ? new Map(existingStore.products) : new Map();

      const existingProductEntry = newStoreProducts.get(productId);

      let updatedProductEntry;
      if (existingProductEntry) {
        // Cria um NOVO objeto de entrada do produto com quantidade atualizada
        updatedProductEntry = {
          ...existingProductEntry,
          quantity: existingProductEntry.quantity + quantity,
        };
      } else {
        // Cria um NOVO objeto de entrada do produto
        updatedProductEntry = { product, quantity };
      }

      // Adiciona a entrada atualizada/nova ao NOVO Map de produtos
      newStoreProducts.set(productId, updatedProductEntry);

      // Cria um NOVO objeto da loja com o Map de produtos atualizado
      const updatedStore = {
        storeName: storeNameOrDefault, // Garante que o nome da loja esteja presente
        products: newStoreProducts,
      };

      // Define a loja atualizada no NOVO Map principal do carrinho
      newCart.set(storeId, updatedStore);
      return newCart; // Retorna o novo estado imutável do carrinho
    });
  };

  const removeFromCart = (productId, storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      const store = newCart.get(storeId);

      // Procede apenas se a loja existir
      if (store) {
        // Cria um NOVO Map de produtos
        const newStoreProducts = new Map(store.products);

        // Remove o produto do NOVO Map
        const deleted = newStoreProducts.delete(productId);

        // Se algo foi realmente deletado E a loja ficou vazia
        if (deleted && newStoreProducts.size === 0) {
          newCart.delete(storeId); // Remove a loja do Map principal
        }
        // Se algo foi deletado mas a loja ainda tem produtos
        else if (deleted) {
          // Cria um NOVO objeto da loja com o Map de produtos atualizado
           const updatedStore = { ...store, products: newStoreProducts };
           newCart.set(storeId, updatedStore); // Atualiza a loja no Map principal
        }
        // Se nada foi deletado (produto não estava lá), não faz nada
      }
      // Retorna o Map principal (potencialmente modificado)
      return newCart;
    });
  };

  // --- Função Imutável decreaseQuantity ---
  const decreaseQuantity = (productId, storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      const store = newCart.get(storeId);

      // Verifica se loja e produto existem
      if (!store?.products?.has(productId)) {
           console.warn(`decreaseQuantity: Produto ${productId} não encontrado na loja ${storeId}`);
           return prevCart; // Retorna estado anterior
      }

      // Cria novas cópias para imutabilidade
      const newStoreProducts = new Map(store.products);
      const existingProductEntry = newStoreProducts.get(productId);

      // Se quantidade > 1, diminui
      if (existingProductEntry.quantity > 1) {
        const updatedProductEntry = {
          ...existingProductEntry,
          quantity: existingProductEntry.quantity - 1,
        };
        newStoreProducts.set(productId, updatedProductEntry);
        const updatedStore = { ...store, products: newStoreProducts };
        newCart.set(storeId, updatedStore);
      }
      // Se quantidade é 1, remove o produto
      else {
        newStoreProducts.delete(productId);
        if (newStoreProducts.size === 0) {
          newCart.delete(storeId);
        } else {
          const updatedStore = { ...store, products: newStoreProducts };
          newCart.set(storeId, updatedStore);
        }
      }
      return newCart; // Retorna o carrinho modificado
    });
  };

  // --- Função Imutável increaseQuantity ---
  const increaseQuantity = (productId, storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      const store = newCart.get(storeId);

      // Verifica se loja e produto existem
      if (!store?.products?.has(productId)) {
           console.warn(`increaseQuantity: Produto ${productId} não encontrado na loja ${storeId}`);
           return prevCart; // Retorna estado anterior
      }

      // Cria novas cópias para imutabilidade
      const newStoreProducts = new Map(store.products);
      const existingProductEntry = newStoreProducts.get(productId);

      // Cria nova entrada de produto com quantidade incrementada
      const updatedProductEntry = {
        ...existingProductEntry,
        quantity: existingProductEntry.quantity + 1,
      };

      // Atualiza o novo Map de produtos
      newStoreProducts.set(productId, updatedProductEntry);
      // Cria novo objeto de loja com o Map de produtos atualizado
      const updatedStore = { ...store, products: newStoreProducts };
      // Atualiza o Map principal do carrinho
      newCart.set(storeId, updatedStore);

      return newCart; // Retorna o carrinho modificado
    });
  };

  // Remove uma loja inteira do carrinho
  const clearStoreFromCart = (storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      newCart.delete(storeId);
      return newCart;
    });
  };

  // Limpa o carrinho completamente
  const clearCart = () => {
    setCart(new Map());
    localStorage.removeItem('shoppingCart');
  };

  // --- FUNÇÕES AUXILIARES ---

  // Calcula o número total de itens (soma das quantidades)
  const getTotalItemsCount = () => {
    let count = 0;
    for (const storeData of cart.values()) {
      for (const item of storeData.products.values()) {
        count += Number(item.quantity) || 0; // Garante que quantidade é número
      }
    }
    return count;
  };

  // Calcula o valor total do carrinho
  const calculateOverallTotal = () => {
    let total = 0;
    for (const storeData of cart.values()) {
      for (const item of storeData.products.values()) {
        const price = Number(item.product?.price) || 0; // Garante que preço é número
        const quantity = Number(item.quantity) || 0;
        total += price * quantity;
      }
    }
    return total;
  };

  // Objeto de valor fornecido pelo contexto
  const value = {
    cart,
    addToCart,
    removeFromCart,
    decreaseQuantity,   // Versão imutável
    increaseQuantity,   // Versão imutável
    clearStoreFromCart,
    clearCart,
    getTotalItemsCount,
    calculateOverallTotal, // Função adicionada e exportada
  };

  // Retorna o Provider envolvendo os children
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};