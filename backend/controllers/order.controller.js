const Order = require('../models/order.model');
const Product = require('../models/product.model');
const User = require('../models/user.model');
const Store = require('../models/store.model');
const Message = require('../models/message.model');

// --- Criar Pedido (Formato Unificado) ---
exports.createOrder = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { consumerId, producerId, deliveryMethod, items } = req.body;
    if (!items || items.length === 0) return res.status(400).json({ message: "O pedido deve ter pelo menos um item." });
    const consumer = await User.findById(consumerId);
    if (!consumer) return res.status(404).json({ message: "Consumidor não encontrado." });
    const productIds = items.map(item => item.productId);
    const productsFromDB = await Product.find({ '_id': { $in: productIds } });
    const productMap = new Map(productsFromDB.map(p => [p._id.toString(), p]));
    let calculatedTotalPrice = 0;
    const itemsForOrderModel = [];
    let systemMessageProducts = "";
    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) return res.status(404).json({ message: `Produto com ID ${item.productId} não encontrado.` });
      if (item.quantity > product.stock) return res.status(400).json({ message: `Estoque insuficiente para ${product.name}.` });
      const itemTotalPrice = product.price * item.quantity;
      calculatedTotalPrice += itemTotalPrice;
      itemsForOrderModel.push({ productId: product._id, name: product.name, unitPrice: product.price, imageUrl: product.imageUrl, quantity: item.quantity });
      systemMessageProducts += `\n**Produto:** ${product.name}\n**Quantidade:** ${item.quantity}\n**Valor Unitário:** R$ ${product.price.toFixed(2)}\n**Subtotal:** R$ ${itemTotalPrice.toFixed(2)}\n-----------------------------`;
    }
    const newOrder = new Order({ consumerId, producerId, items: itemsForOrderModel, totalPrice: calculatedTotalPrice, deliveryMethod, status: "Aguardando confirmação do produtor" });
    const savedOrder = await newOrder.save();
    const systemMessageContent = `\n**Novo Pedido Recebido!**\n-----------------------------\n**Cliente:** ${consumer.name}\n**Contato:** ${consumer.phone || 'N/A'}\n**Endereço:** ${consumer.address || 'N/A'}, ${consumer.city || 'N/A'}\n-----------------------------${systemMessageProducts}\n**Valor Total:** R$ ${calculatedTotalPrice.toFixed(2)}\n-----------------------------\n**Método de Entrega:** ${deliveryMethod}\n-----------------------------\n*Aguarde a confirmação do produtor.*`;
    const systemMessage = new Message({ orderId: savedOrder._id, senderId: consumerId, receiverId: producerId, content: systemMessageContent, isSystemMessage: true, });
    await systemMessage.save();
    res.status(201).json({ message: "Pedido criado com sucesso!", order: savedOrder });
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    res.status(500).json({ message: "Erro ao criar pedido.", error: error.message });
  }
};

// --- Buscar Pedidos do Consumidor ---
exports.getOrdersByConsumer = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { consumerId } = req.params;
    const orders = await Order.find({ consumerId: consumerId }).sort({ createdAt: -1 }).populate('producerId', 'name');
    res.status(200).json(orders);
  } catch (error) { res.status(500).json({ message: "Erro ao buscar pedidos.", error: error.message }); }
};

// --- Buscar Pedidos do Produtor ---
exports.getOrdersByProducer = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { producerId } = req.params;
    const orders = await Order.find({ producerId: producerId }).sort({ createdAt: -1 }).populate('consumerId', 'name');
    res.status(200).json(orders);
  } catch (error) { res.status(500).json({ message: "Erro ao buscar pedidos recebidos.", error: error.message }); }
};

// --- Buscar Pedido por ID ---
exports.getOrderById = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { orderId } = req.params;
    const order = await Order.findById(orderId).populate('consumerId', 'name email').populate('producerId', 'name email');
    if (!order) return res.status(404).json({ message: "Pedido não encontrado." });
    res.status(200).json(order);
  } catch (error) { res.status(500).json({ message: "Erro ao buscar detalhes do pedido.", error: error.message }); }
};

// --- Aceitar Pedido ---
exports.acceptOrder = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { orderId } = req.params;
    const updatedOrder = await Order.findByIdAndUpdate(orderId, { status: "Aceito pelo produtor" }, { new: true });
    if (!updatedOrder) return res.status(404).json({ message: "Pedido não encontrado." });
    res.status(200).json({ message: "Pedido aceito!", order: updatedOrder });
  } catch (error) { res.status(500).json({ message: "Erro ao aceitar pedido.", error: error.message }); }
};

// --- Recusar Pedido ---
exports.refuseOrder = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { orderId } = req.params;
    const updatedOrder = await Order.findByIdAndUpdate(orderId, { status: "Cancelado" }, { new: true });
    if (!updatedOrder) return res.status(404).json({ message: "Pedido não encontrado." });
    // OPCIONAL: Adicionar lógica para devolver estoque se recusar? Depende da regra de negócio.
    res.status(200).json({ message: "Pedido recusado!", order: updatedOrder });
  } catch (error) { res.status(500).json({ message: "Erro ao recusar pedido.", error: error.message }); }
};

// --- Finalizar Pedido (ATUALIZADO COM LÓGICA DE ESTOQUE) ---
exports.finalizeOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    // 1. Buscar o pedido para pegar os itens e verificar o status atual
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Pedido não encontrado." });
    }

    // 2. Impedir a finalização se já estiver finalizado, entregue ou cancelado
    if (["Finalizado", "Entregue", "Cancelado"].includes(order.status)) {
      return res.status(400).json({ message: `O pedido já está no status '${order.status}' e não pode ser finalizado novamente.` });
    }

    // 3. Atualizar o estoque para cada item do pedido
    const stockUpdatePromises = order.items.map(item => {
      // Usamos $inc (increment) com um valor negativo para diminuir o estoque
      // Isso é mais seguro contra condições de corrida do que buscar e salvar
      return Product.findByIdAndUpdate(
        item.productId,
        { $inc: { stock: -item.quantity } },
        { new: true } // Retorna o documento atualizado (opcional aqui)
      );
    });

    // 4. Executar todas as atualizações de estoque em paralelo
    // Se uma falhar, o erro será capturado pelo catch geral
    await Promise.all(stockUpdatePromises);
    console.log(`Estoque atualizado para o pedido ${orderId}`);

    // 5. Se as atualizações de estoque foram bem-sucedidas (ou não geraram erro),
    //    atualizar o status do pedido para "Finalizado"
    const updatedOrder = await Order.findByIdAndUpdate(orderId,
      { status: "Finalizado" },
      { new: true } // Retorna o pedido com o status atualizado
    );

    // 6. Retornar a resposta de sucesso
    res.status(200).json({ message: "Pedido finalizado e estoque atualizado!", order: updatedOrder });

  } catch (error) {
    console.error(`Erro ao finalizar pedido ${req.params.orderId}:`, error);
    // Verificar se o erro foi por estoque insuficiente (embora a validação inicial devesse pegar)
    if (error.message.includes('stock')) { // Verificação simples
         return res.status(400).json({ message: "Erro ao atualizar estoque: Quantidade insuficiente.", error: error.message });
    }
    res.status(500).json({ message: "Erro ao finalizar pedido ou atualizar estoque.", error: error.message });
  }
};

// --- Cancelar Pedido ---
exports.cancelOrder = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { orderId } = req.params;
    const updatedOrder = await Order.findByIdAndUpdate(orderId, { status: "Cancelado" }, { new: true });
    if (!updatedOrder) return res.status(404).json({ message: "Pedido não encontrado." });
    // OPCIONAL: Adicionar lógica para devolver estoque se cancelar? Depende da regra de negócio.
    res.status(200).json({ message: "Pedido cancelado!", order: updatedOrder });
  } catch (error) { res.status(500).json({ message: "Erro ao cancelar pedido.", error: error.message }); }
};

// --- Consumidor confirma o recebimento ---
exports.confirmDelivery = async (req, res) => {
  // ... (código existente, sem mudanças)
  try {
    const { orderId } = req.params;
    const updatedOrder = await Order.findByIdAndUpdate(orderId, { status: "Entregue" }, { new: true } );
    if (!updatedOrder) return res.status(404).json({ message: "Pedido não encontrado." });
    res.status(200).json({ message: "Recebimento confirmado!", order: updatedOrder });
  } catch (error) {
    res.status(500).json({ message: "Erro ao confirmar recebimento.", error: error.message });
  }
};