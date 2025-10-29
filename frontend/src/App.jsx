import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { SearchProvider } from './contexts/SearchContext';
import { CartProvider } from './contexts/CartContext';
import Header from './components/Header';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ProductPage from './pages/ProductPage';
import ProducerPanel from './pages/ProducerPanel';
import ProtectedRoute from './components/ProtectedRoute';
import MyOrders from './pages/MyOrders';
import OrderDetailPage from './pages/OrderDetailPage';
import ProducerProfilePage from './pages/ProducerProfilePage';
import ConsumerPanel from './pages/ConsumerPanel';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage'; // 1. IMPORTAMOS A PÁGINA DE CHECKOUT

import './styles/App.css'; // Seu CSS global

function App() {
  return (
    <AuthProvider>
      <SearchProvider>
        <CartProvider>
          <Router>
            <Header />
            <main className="main-content">
              <Routes>
                {/* --- ROTAS PÚBLICAS --- */}
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/products/:id" element={<ProductPage />} />
                <Route path="/produtor/:producerId" element={<ProducerProfilePage />} />

                {/* --- ROTAS PROTEGIDAS PARA CONSUMIDORES --- */}
                <Route element={<ProtectedRoute allowedRoles={['consumer']} />}>
                  <Route path="/meu-painel" element={<ConsumerPanel />} />
                  <Route path="/meus-pedidos" element={<MyOrders />} />
                  <Route path="/sacola" element={<CartPage />} />
                  <Route path="/checkout" element={<CheckoutPage />} /> {/* 2. ROTA DE CHECKOUT ADICIONADA */}
                </Route>

                {/* --- ROTAS PROTEGIDAS PARA PRODUTORES --- */}
                <Route element={<ProtectedRoute allowedRoles={['producer']} />}>
                  <Route path="/panel" element={<ProducerPanel />} />
                </Route>

                {/* --- ROTAS PROTEGIDAS COMPARTILHADAS (Produtor e Consumidor) --- */}
                <Route element={<ProtectedRoute />}>
                  {/* Rota de detalhe do pedido usada por ambos */}
                  <Route path="/pedidos/:orderId" element={<OrderDetailPage />} />
                </Route>

                {/* Opcional: Rota para página não encontrada */}
                {/* <Route path="*" element={<NotFoundPage />} /> */}

              </Routes>
            </main>
            {/* Opcional: Adicionar um Footer aqui */}
            {/* <Footer /> */}
          </Router>
        </CartProvider>
      </SearchProvider>
    </AuthProvider>
  );
}
export default App;