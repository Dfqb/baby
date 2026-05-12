const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

function cleanText(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

async function checkMessageSecurity(openid, content) {
  try {
    const result = await cloud.openapi.security.msgSecCheck({
      openid,
      scene: 2,
      version: 2,
      content
    });

    if (result && result.errCode && result.errCode !== 0) {
      return false;
    }
  } catch (error) {
    if (error.errCode === 87014) {
      return false;
    }

    console.warn('msgSecCheck skipped', error);
  }

  return true;
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  const nodeId = cleanText(event.nodeId);
  const content = cleanText(event.content);
  const profile = event.userInfo || {};

  if (!openid) {
    return {
      code: 401,
      message: '请先登录后再留言'
    };
  }

  if (!nodeId) {
    return {
      code: 400,
      message: '缺少成长节点 ID'
    };
  }

  if (!content || content.length > 200) {
    return {
      code: 400,
      message: '留言需为 1-200 字'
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

  if (!nodeResult.data || nodeResult.data.status === 'hidden') {
    return {
      code: 404,
      message: '成长节点不存在'
    };
  }

  const messageSafe = await checkMessageSecurity(openid, content);

  if (!messageSafe) {
    return {
      code: 400,
      message: '留言内容需要调整后再发送'
    };
  }

  const comment = {
    nodeId,
    openid,
    nickName: cleanText(profile.nickName, '亲友') || '亲友',
    avatarUrl: cleanText(profile.avatarUrl),
    content,
    status: 'visible',
    createdAt: db.serverDate()
  };
  const created = await db.collection('comments').add({
    data: comment
  });

  return {
    code: 0,
    comment: {
      _id: created._id,
      ...comment,
      createdAt: new Date().toISOString()
    }
  };
};
