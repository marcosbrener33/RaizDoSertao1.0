const mongoose = require('mongoose');
const Schema = mongoose.Schema;

// --- NOVO SCHEMA PARA OS ITENS DENTRO DO PEDIDO ---
const orderItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  unitPrice: { type: Number, required: true },
  imageUrl: { type: String },
  quantity: { type: Number, required: true }
}, { _id: false }); // _id: false para não criar IDs desnecessários para os sub-itens

// --- SCHEMA PRINCIPAL DO PEDIDO (ATUALIZADO) ---
const orderSchema = new Schema({
  consumerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  producerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  
  // --- SUBSTITUÍDO ---
  // Removemos: productId, productDetails, quantity
  // Adicionamos: items (uma lista)
  items: [orderItemSchema],
  
  totalPrice: { type: Number, required: true },
  
  deliveryMethod: {
    type: String,
    required: true,
    enum: ['Entrega', 'Retirada'] 
  },
  
  status: {
    type: String,
    required: true,
    enum: [ 
      "Aguardando confirmação do produtor",
      "Aceito pelo produtor",
      "Em andamento",
      "Finalizado", 
      "Entregue",
      "Cancelado"
    ],
    default: "Aguardando confirmação do produtor"
  }
}, {
  timestamps: true,
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;