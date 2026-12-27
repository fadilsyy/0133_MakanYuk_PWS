const chatbotService = require('../services/chatbotService');
const { sukses } = require('../utils/respons');

const tanya = async (req, res) => {
  const data = await chatbotService.tanya(req.pengguna, req.body);
  return sukses(res, 200, 'Jawaban chatbot berhasil diperoleh', data);
};

module.exports = { tanya };
