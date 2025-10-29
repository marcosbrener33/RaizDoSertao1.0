import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useSearch } from '../contexts/SearchContext';
import { FiSearch, FiLogOut, FiUser } from 'react-icons/fi';
import CartIcon from './CartIcon';
// import './Header.css'; // Supondo que os estilos estejam globais ou importados

function Header() {
  const { user, logout } = useAuth();
  const { searchTerm, setSearchTerm } = useSearch();
  const navigate = useNavigate();
  const location = useLocation();
  const [localSearchTerm, setLocalSearchTerm] = useState('');

  useEffect(() => {
    // Sincroniza o input local com o termo global se ele mudar externamente
    // E limpa o input local se o termo global for limpo (ex: clicando na logo)
    setLocalSearchTerm(searchTerm); 
  }, [searchTerm]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const profileLink = user ? (user.type === 'producer' ? '/panel' : '/meu-painel') : '/login';
  const isHomePage = location.pathname === '/';

  // Lida com a submissão da busca (Enter ou botão)
  const handleSearch = (event) => {
    if(event) event.preventDefault();
    setSearchTerm(localSearchTerm); // Atualiza o termo global
    // Navega para home apenas se *não* estiver lá. 
    // Se já estiver, só a atualização do termo já filtra.
    // A navegação agora é feita principalmente pelo clique no ícone fora da home.
  };

  // Atualiza estado local ao digitar
  const handleInputChange = (e) => {
    setLocalSearchTerm(e.target.value);
  };

  // Lida com Enter no input
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <header className="header-main">
      <div className="header-content">
        <Link to="/" className="logo" onClick={() => setSearchTerm('')}> {/* Limpa busca ao clicar na logo */}
          <img src="/images/logo.png" alt="Raiz do Sertão" />
        </Link>

        {/* --- Lógica da Barra de Pesquisa --- */}
        {isHomePage ? (
          // Na Home: Mostra a barra completa FORA da nav
          <form className="search-container-header" onSubmit={handleSearch}>
            <FiSearch className="search-icon" />
            <input
              type="text"
              placeholder="Buscar produtos..."
              value={localSearchTerm}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
            />
            <button type="submit" style={{ display: 'none' }} aria-label="Buscar"></button>
          </form>
        ) : null } {/* Não renderiza a barra fora da home aqui */}
        {/* --- Fim Barra de Pesquisa --- */}


        {/* --- Navegação Principal --- */}
        <nav className="header-nav">
          
          {/* --- Ícone de Lupa (Fora da Home) --- */}
          {!isHomePage && ( 
            // Fora da Home: Mostra o ícone DENTRO da nav para alinhamento/estilo
            <div className="icon-btn-wrapper"> 
              <Link to="/" className="icon-btn" title="Buscar Produtos">
                <FiSearch />
              </Link>
            </div>
          )}
          {/* --- Fim Ícone de Lupa --- */}

          {/* Ícones/Botões do Usuário */}
          {user ? (
            <>
              <div className="icon-btn-wrapper"><CartIcon /></div>
              <Link to={profileLink} className="icon-btn" title="Meu Painel"><FiUser /></Link>
              <button onClick={handleLogout} className="icon-btn" title="Sair"><FiLogOut /></button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary">Login</Link>
              <Link to="/register" className="btn btn-primary">Cadastrar</Link>
            </>
          )}
        </nav>
        {/* --- Fim Navegação --- */}
      </div>
    </header>
  );
}
export default Header;