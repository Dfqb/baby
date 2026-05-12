const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const _ = db.command;

exports.main = async (event) => {
  const nodeId = typeof event.nodeId === 'string' ? event.nodeId.trim() : '';

  if (!nodeId) {
    return {
      code: 400,
      message: '缺少成长节点 ID'
    };
  }

  let nodeResult;

  try {
    nodeResult = await db.collection('growth_nodes').doc(nodeId).get();
  } catch (error) {
    return {
      code: 404,
      message: '成长节点不存在'
    };
  }

  const node = nodeResult.data;

  if (!node || node.status === 'hidden') {
    return {
      code: 404,
      message: '成长节点不存在'
    };
  }

  const commentsResult = await db
    .collection('comments')
    .where({
      nodeId,
      status: _.neq('hidden')
    })
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get();

  return {
    code: 0,
    node,
    comments: commentsResult.data
  };
};
