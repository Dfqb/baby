const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

exports.main = async () => {
  const result = await db
    .collection('growth_nodes')
    .where({
      status: _.neq('hidden')
    })
    .field({
      title: true,
      date: true,
      ageLabel: true,
      coverImage: true,
      images: true,
      message: true,
      branchSide: true,
      sortOrder: true
    })
    .orderBy('sortOrder', 'asc')
    .limit(100)
    .get();

  return {
    code: 0,
    nodes: result.data
  };
};
