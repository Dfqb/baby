const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

function cleanText(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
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

  const nickName = cleanText(event.nickName, '亲友') || '亲友';
  const avatarUrl = cleanText(event.avatarUrl);
  const now = db.serverDate();
  const users = db.collection('users');
  const existing = await users.where({ openid }).limit(1).get();

  if (existing.data.length > 0) {
    const user = existing.data[0];
    const updateData = {
      updatedAt: now
    };

    if (event.nickName) {
      updateData.nickName = nickName;
    }

    if (event.avatarUrl) {
      updateData.avatarUrl = avatarUrl;
    }

    await users.doc(user._id).update({
      data: updateData
    });

    return {
      code: 0,
      openid,
      role: user.role || 'user',
      userInfo: {
        nickName: user.nickName || nickName,
        avatarUrl: user.avatarUrl || avatarUrl
      }
    };
  }

  await users.add({
    data: {
      openid,
      role: 'user',
      nickName,
      avatarUrl,
      createdAt: now,
      updatedAt: now
    }
  });

  return {
    code: 0,
    openid,
    role: 'user',
    userInfo: {
      nickName,
      avatarUrl
    }
  };
};
