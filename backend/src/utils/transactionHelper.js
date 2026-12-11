const mongoose = require('mongoose');

/**
 * Checks whether the current MongoDB connection supports multi-document transactions.
 * @returns {Promise<boolean>}
 */
const supportsTransactions = async () => {
  try {
    const info = await mongoose.connection.db.admin().command({ hello: 1 });
    return Boolean(info && info.setName);
  } catch {
    return false;
  }
};

/**
 * Executes work inside a MongoDB transaction when connected to a replica set,
 * or passes session=null on standalone instances (relying on atomic single-doc ops).
 * @param {(session: import('mongoose').ClientSession | null) => Promise<any>} work
 */
const runInOptionalTransaction = async (work) => {
  if (!(await supportsTransactions())) {
    return work(null);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = {
  supportsTransactions,
  runInOptionalTransaction,
};
