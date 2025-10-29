import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cart, setCart] = useState(new Map());

  // Load from localStorage (no changes)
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
              products: new Map(storeData.products),
            },
          ])
        );
        setCart(cartMap);
      } catch (e) {
        console.error("Erro ao carregar sacola do localStorage", e);
        localStorage.removeItem('shoppingCart');
      }
    }
  }, []);

  // Save to localStorage (no changes)
  useEffect(() => {
    if (cart.size === 0 && !localStorage.getItem('shoppingCart')) {
        return; 
    }
    try {
        const cartArray = Array.from(cart.entries()).map(([storeId, storeData]) => [
            storeId,
            {
                ...storeData,
                products: Array.from(storeData.products.entries()),
            },
        ]);
        localStorage.setItem('shoppingCart', JSON.stringify(cartArray));
    } catch (e) {
        console.error("Erro ao salvar sacola", e);
    }
  }, [cart]);

  // --- MAIN FUNCTIONS ---

  const addToCart = (product, quantity = 1) => {
    setCart((prevCart) => {
      // Create new copies at each level to ensure immutability
      const newCart = new Map(prevCart);
      const { storeId, storeName } = product;

      if (!storeId) {
        console.error("Produto sem storeId!", product);
        return prevCart;
      }

      // Get existing store data or create a default structure
      const existingStore = newCart.get(storeId);
      const storeNameOrDefault = storeName || 'Loja não identificada';
      
      // Create a new products map, copying existing if store exists
      const newStoreProducts = existingStore ? new Map(existingStore.products) : new Map();
      
      const existingProductEntry = newStoreProducts.get(product._id);
      
      let updatedProductEntry;
      if (existingProductEntry) {
        // Create a new product entry object with updated quantity
        updatedProductEntry = {
          ...existingProductEntry,
          quantity: existingProductEntry.quantity + quantity,
        };
      } else {
        // Create a new product entry object
        updatedProductEntry = { product, quantity };
      }
      
      // Add the updated/new product entry to the new products map
      newStoreProducts.set(product._id, updatedProductEntry);
      
      // Create a new store object with the updated products map
      const updatedStore = {
        storeName: storeNameOrDefault, // Ensure storeName is set
        products: newStoreProducts,
      };

      // Set the updated store in the new cart map
      newCart.set(storeId, updatedStore);
      return newCart;
    });
  };

  const removeFromCart = (productId, storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      const store = newCart.get(storeId);

      // Only proceed if store exists
      if (store) {
        // Create a new map for the store's products
        const newStoreProducts = new Map(store.products);
        
        // Remove the product from the new map
        const deleted = newStoreProducts.delete(productId);

        // If something was actually deleted and the store is now empty
        if (deleted && newStoreProducts.size === 0) {
          newCart.delete(storeId); // Remove the store from the main cart map
        } 
        // If something was deleted but store still has products
        else if (deleted) {
          // Create a new store object with the updated products map
           const updatedStore = { ...store, products: newStoreProducts };
           newCart.set(storeId, updatedStore); // Update the store in the main cart map
        }
      }
      // Return the potentially modified new cart map
      return newCart;
    });
  };

  // --- IMMUTABLE decreaseQuantity ---
  const decreaseQuantity = (productId, storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      const store = newCart.get(storeId);

      // Check if store and product exist
      if (!store?.products?.has(productId)) {
           console.warn(`decreaseQuantity: Produto ${productId} não encontrado na loja ${storeId}`);
           return prevCart; // Return previous state if not found
      }

      // Create new copies for immutability
      const newStoreProducts = new Map(store.products);
      const existingProductEntry = newStoreProducts.get(productId);

      // If quantity is > 1, decrease it
      if (existingProductEntry.quantity > 1) {
        // Create a new product entry object with decremented quantity
        const updatedProductEntry = {
          ...existingProductEntry,
          quantity: existingProductEntry.quantity - 1,
        };
        // Update the new products map
        newStoreProducts.set(productId, updatedProductEntry);
        // Create a new store object with the updated products map
        const updatedStore = { ...store, products: newStoreProducts };
        // Update the main cart map
        newCart.set(storeId, updatedStore);
      } 
      // If quantity is 1, remove the product
      else {
        newStoreProducts.delete(productId); // Remove from the new products map
        // If store becomes empty, remove it from the main cart map
        if (newStoreProducts.size === 0) {
          newCart.delete(storeId);
        } else {
          // Otherwise, update the store in the main cart map
          const updatedStore = { ...store, products: newStoreProducts };
          newCart.set(storeId, updatedStore);
        }
      }
      return newCart; // Return the modified cart map
    });
  };

  // --- IMMUTABLE increaseQuantity ---
  const increaseQuantity = (productId, storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      const store = newCart.get(storeId);

      // Check if store and product exist
      if (!store?.products?.has(productId)) {
           console.warn(`increaseQuantity: Produto ${productId} não encontrado na loja ${storeId}`);
           return prevCart; // Return previous state if not found
      }

      // Create new copies for immutability
      const newStoreProducts = new Map(store.products);
      const existingProductEntry = newStoreProducts.get(productId);

      // Create a new product entry object with incremented quantity
      const updatedProductEntry = {
        ...existingProductEntry,
        quantity: existingProductEntry.quantity + 1,
      };

      // Update the new products map
      newStoreProducts.set(productId, updatedProductEntry);
      // Create a new store object with the updated products map
      const updatedStore = {
        ...store,
        products: newStoreProducts,
      };
      // Update the main cart map
      newCart.set(storeId, updatedStore);

      return newCart; // Return the modified cart map
    });
  };

  const clearStoreFromCart = (storeId) => {
    setCart((prevCart) => {
      const newCart = new Map(prevCart);
      newCart.delete(storeId); 
      return newCart;
    });
  };

  const clearCart = () => {
    setCart(new Map());
    localStorage.removeItem('shoppingCart');
  };

  // --- HELPER FUNCTIONS ---
  const getTotalItemsCount = () => {
    let count = 0;
    for (const store of cart.values()) {
      for (const item of store.products.values()) {
        count += item.quantity;
      }
    }
    return count;
  };

  // Make sure all functions are exported
  const value = {
    cart,
    addToCart,
    removeFromCart,
    decreaseQuantity, // <-- Immutable version
    increaseQuantity, // <-- Immutable version
    clearStoreFromCart,
    clearCart,
    getTotalItemsCount,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};