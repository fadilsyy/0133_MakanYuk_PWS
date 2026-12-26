const AppError = require('./appError');

const buatIdBerikutnya = async (Model, kolomPk, prefix, transaction) => {
  const terakhir = await Model.findOne({
    attributes: [kolomPk],
    order: [[kolomPk, 'DESC']],
    lock: transaction ? transaction.LOCK.UPDATE : undefined,
    transaction
  });

  const nomorBaru = terakhir ? Number(terakhir[kolomPk].slice(prefix.length)) + 1 : 1;
  if (nomorBaru > 999) {
    throw new AppError(422, `Kapasitas ${kolomPk} sudah penuh`);
  }

  return `${prefix}${String(nomorBaru).padStart(3, '0')}`;
};

module.exports = { buatIdBerikutnya };
