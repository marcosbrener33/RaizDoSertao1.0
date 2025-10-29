import React, { useState } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import Modal from './Modal';
import '../pages/OrderDetailPage.css'; // Make sure this path is correct

const FEEDBACK_API_URL = 'http://localhost:5000/api/feedbacks';

function FeedbackModal({ isOpen, onClose, order }) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // --- HELPER FUNCTION TO GET PRODUCT INFO ---
  // Determines product ID and name based on order format
  const getProductInfo = (orderData) => {
    // New format (unified order)
    if (orderData?.items && orderData.items.length > 0) {
      // Assume feedback is for the first item in the list
      return {
        id: orderData.items[0].productId,
        name: orderData.items[0].name || 'Produto Principal' 
      };
    }
    // Old format (single product order)
    else if (orderData?.productId?._id) { 
      // Check if productId and its _id exist
      return {
        id: orderData.productId._id,
        name: orderData.productDetails?.name || 'Produto'
      };
    }
    // Invalid or incomplete order data
    return { id: null, name: 'Produto Indisponível' };
  };
  // --- END HELPER FUNCTION ---


  const handleRating = (rate) => {
    setRating(rate);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (rating === 0) return setError('Por favor, selecione uma nota.');
    if (!comment.trim()) return setError('Por favor, deixe um comentário.');
    if (!order || !user) return setError('Erro: Dados do pedido ou usuário não encontrados.');

    // --- USE HELPER FUNCTION ---
    const productInfo = getProductInfo(order);
    if (!productInfo.id) {
        return setError('Erro: Não foi possível identificar o produto para avaliar.');
    }
    // --- END USE HELPER ---

    setIsSubmitting(true);
    try {
      await axios.post(FEEDBACK_API_URL, {
        // --- SEND CORRECT PRODUCT ID ---
        productId: productInfo.id, 
        consumerId: user.id,
        rating: rating,
        comment: comment,
      });
      alert("Feedback enviado com sucesso! Obrigado.");
      setRating(0); 
      setComment('');
      onClose(); 
    } catch (err) {
      setError("Erro ao enviar feedback. Tente novamente.");
      console.error("Erro ao enviar feedback:", err.response?.data || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // StarRating component (sem mudanças)
  const StarRating = () => (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={star <= rating ? 'star filled' : 'star'}
          onClick={() => handleRating(star)}
          style={{ cursor: 'pointer', fontSize: '2rem', color: star <= rating ? '#ffc107' : '#e4e5e9' }}
        >
          ★
        </span>
      ))}
    </div>
  );

  // --- USE HELPER FOR DISPLAY NAME ---
  const displayName = getProductInfo(order).name;
  // --- END USE HELPER ---

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <h3>Deixe seu Feedback</h3>
      <p>Avalie o produto que você recebeu:</p>
      {/* Display name from helper */}
      {displayName && displayName !== 'Produto Indisponível' && <p><strong>{displayName}</strong></p>} 

      <form onSubmit={handleSubmit}>
        <StarRating />
        <textarea
          name="comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Escreva seu comentário aqui..."
          className="form-control"
          rows="4"
          style={{ marginTop: '1rem', marginBottom: '1rem' }}
          required
        />
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <div className="form-actions" style={{ justifyContent: 'space-between' }}>
          <button type="button" onClick={onClose} className="btn btn-secondary" disabled={isSubmitting}>
            Fechar
          </button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Enviando...' : 'Enviar Feedback'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default FeedbackModal;