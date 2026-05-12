const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

const ALLOWED_UPDATE_FIELDS = [
  'title',
  'date',
  'ageLabel',
  'coverImage',
  'images',
  'message',
  'branchSide',
  'sortOrder',
  'status'
];

function cleanText(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

async function getCurrentUser(openid) {
  const result = await db.collection('users').where({ openid }).limit(1).get();
  return result.data[0] || null;
}

function normalizeNodePayload(payload) {
  const title = cleanText(payload.title);

  if (!title) {
    throw new Error('成长节点标题不能为空');
  }

  const branchSide = payload.branchSide === 'left' ? 'left' : 'right';
  const images = Array.isArray(payload.images)
    ? payload.images.filter((item) => typeof item === 'string' && item.trim()).map((item) => item.trim())
    : [];

  return {
    title,
    date: cleanText(payload.date),
    ageLabel: cleanText(payload.ageLabel),
    coverImage: cleanText(payload.coverImage),
    images,
    message: cleanText(payload.message),
    branchSide,
    sortOrder: Number(payload.sortOrder || Date.now()),
    status: payload.status === 'hidden' ? 'hidden' : 'visible'
  };
}

exports.main = async (event) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;

  if (!openid) {
    return {
      code: 401,
      message: '未获取到用户身份'
    };
  }

  const currentUser = await getCurrentUser(openid);

  if (!currentUser || currentUser.role !== 'admin') {
    return {
      code: 403,
      message: '只有管理员可以维护成长节点'
    };
  }

  const action = cleanText(event.action);
  const now = db.serverDate();

  try {
    if (action === 'create') {
      const node = normalizeNodePayload(event.node || {});
      const created = await db.collection('growth_nodes').add({
        data: {
          ...node,
          createdAt: now,
          updatedAt: now
        }
      });

      return {
        code: 0,
        nodeId: created._id
      };
    }

    if (action === 'update') {
      const nodeId = cleanText(event.nodeId);

      if (!nodeId) {
        return {
          code: 400,
          message: '缺少成长节点 ID'
        };
      }

      const updateData = {
        updatedAt: now
      };
      const payload = event.node || {};

      ALLOWED_UPDATE_FIELDS.forEach((field) => {
        if (Object.prototype.hasOwnProperty.call(payload, field)) {
          updateData[field] = field === 'sortOrder'
            ? Number(payload[field])
            : payload[field];
        }
      });

      if (updateData.branchSide && updateData.branchSide !== 'left') {
        updateData.branchSide = 'right';
      }

      if (Array.isArray(updateData.images)) {
        updateData.images = updateData.images
          .filter((item) => typeof item === 'string' && item.trim())
          .map((item) => item.trim());
      }

      await db.collection('growth_nodes').doc(nodeId).update({
        data: updateData
      });

      return {
        code: 0,
        nodeId
      };
    }

    if (action === 'hide') {
      const nodeId = cleanText(event.nodeId);

      if (!nodeId) {
        return {
          code: 400,
          message: '缺少成长节点 ID'
        };
      }

      await db.collection('growth_nodes').doc(nodeId).update({
        data: {
          status: 'hidden',
          updatedAt: now
        }
      });

      return {
        code: 0,
        nodeId
      };
    }
  } catch (error) {
    return {
      code: 400,
      message: error.message || '成长节点维护失败'
    };
  }

  return {
    code: 400,
    message: '未知操作'
  };
};
