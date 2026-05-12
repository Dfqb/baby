const app = getApp();

const DEMO_NODES = [
  {
    _id: 'demo-month',
    title: '满月',
    date: '2025-06-08',
    ageLabel: '满月',
    coverImage: '',
    images: [],
    message: '小小的你来到我们身边，家里的每一天都变得柔软又明亮。',
    branchSide: 'left',
    sortOrder: 10,
    comments: [
      {
        _id: 'demo-comment-1',
        nickName: '外婆',
        avatarUrl: '',
        content: '宝宝健康快乐长大。',
        createdAt: '2025-06-08T08:00:00.000Z'
      }
    ]
  },
  {
    _id: 'demo-one',
    title: '一岁',
    date: '2026-05-08',
    ageLabel: '一岁',
    coverImage: '',
    images: [],
    message: '你学会了挥手、拥抱，也把笑声种进了我们的四季。',
    branchSide: 'right',
    sortOrder: 20,
    comments: []
  },
  {
    _id: 'demo-walk',
    title: '第一次走路',
    date: '2026-08-18',
    ageLabel: '一岁三个月',
    coverImage: '',
    images: [],
    message: '你摇摇晃晃走向我们，那几步路像一棵树第一次伸展枝叶。',
    branchSide: 'left',
    sortOrder: 30,
    comments: []
  },
  {
    _id: 'demo-birthday',
    title: '生日',
    date: '2027-05-08',
    ageLabel: '两岁',
    coverImage: '',
    images: [],
    message: '愿你永远有勇气探索世界，也永远知道回头就有人等你。',
    branchSide: 'right',
    sortOrder: 40,
    comments: []
  },
  {
    _id: 'demo-kindergarten',
    title: '上幼儿园',
    date: '2028-09-01',
    ageLabel: '三岁四个月',
    coverImage: '',
    images: [],
    message: '新的小书包、新的朋友、新的清晨，愿你带着好奇慢慢长大。',
    branchSide: 'left',
    sortOrder: 50,
    comments: []
  }
];

function getShortTitle(title) {
  return Array.from(title || '树').slice(0, 2).join('');
}

function formatDate(value) {
  if (!value) {
    return '';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}.${month}.${day}`;
}

function formatTime(value) {
  if (!value) {
    return '刚刚';
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${month}.${day} ${hour}:${minute}`;
}

function normalizeComment(comment) {
  const nickName = comment.nickName || '亲友';
  return {
    ...comment,
    nickName,
    nickNameInitial: Array.from(nickName).slice(0, 1).join('') || '亲',
    displayTime: formatTime(comment.createdAt)
  };
}

function isCloudFileId(value) {
  return typeof value === 'string' && value.indexOf('cloud://') === 0;
}

function resolveImageValue(value, urlMap) {
  if (!value) {
    return '';
  }

  if (isCloudFileId(value)) {
    return urlMap[value] || '';
  }

  return value;
}

function attachResolvedImages(node, urlMap = {}) {
  const rawCoverImage = node.rawCoverImage || node.coverImage || '';
  const rawImages = Array.isArray(node.rawImages)
    ? node.rawImages
    : (Array.isArray(node.images) ? node.images : []);
  const coverImage = resolveImageValue(rawCoverImage, urlMap);
  const images = rawImages
    .map((image) => resolveImageValue(image, urlMap))
    .filter(Boolean);

  return {
    ...node,
    rawCoverImage,
    rawImages,
    coverImage,
    images,
    imageResolvingFailed: Boolean(
      (isCloudFileId(rawCoverImage) && !coverImage) ||
      rawImages.some((image) => isCloudFileId(image) && !urlMap[image])
    )
  };
}

async function resolveCloudImages(nodes) {
  if (!Array.isArray(nodes) || nodes.length === 0) {
    return nodes || [];
  }

  const fileIds = [];

  nodes.forEach((node) => {
    if (isCloudFileId(node.coverImage)) {
      fileIds.push(node.coverImage);
    }

    if (Array.isArray(node.images)) {
      node.images.forEach((image) => {
        if (isCloudFileId(image)) {
          fileIds.push(image);
        }
      });
    }
  });

  const uniqueFileIds = Array.from(new Set(fileIds));

  if (!wx.cloud) {
    return nodes.map((node) => attachResolvedImages(node));
  }

  if (uniqueFileIds.length === 0) {
    return nodes.map((node) => attachResolvedImages(node));
  }

  try {
    const { fileList } = await wx.cloud.getTempFileURL({
      fileList: uniqueFileIds
    });
    const urlMap = {};

    (fileList || []).forEach((file) => {
      if (file.fileID && file.tempFileURL) {
        urlMap[file.fileID] = file.tempFileURL;
      }
    });

    return nodes.map((node) => attachResolvedImages(node, urlMap));
  } catch (error) {
    console.warn('resolve cloud images failed', error);
    return nodes.map((node) => attachResolvedImages(node));
  }
}

function normalizeDetailNode(node) {
  const images = Array.isArray(node.images) && node.images.length
    ? node.images
    : (node.coverImage ? [node.coverImage] : []);

  return {
    ...node,
    images,
    titleShort: getShortTitle(node.title),
    displayDate: formatDate(node.date)
  };
}

function normalizeNodes(nodes) {
  const ordered = (nodes || [])
    .slice()
    .sort((left, right) => Number(left.sortOrder || 0) - Number(right.sortOrder || 0));

  const treeHeight = Math.max(980, 520 + ordered.length * 220);
  const normalized = ordered.map((node, index) => {
    const side = node.branchSide === 'left' ? 'left' : 'right';

    return {
      ...normalizeDetailNode(node),
      side,
      top: treeHeight - 330 - index * 220
    };
  });

  return {
    nodes: normalized,
    treeHeight
  };
}

Page({
  data: {
    loading: true,
    detailLoading: false,
    submitting: false,
    detailVisible: false,
    fallbackMode: false,
    hasCloud: false,
    treeHeight: 980,
    nodes: [],
    comments: [],
    commentText: '',
    selectedNode: {
      images: []
    }
  },

  onLoad() {
    this.setData({
      hasCloud: Boolean(wx.cloud && app.globalData.envReady)
    });
    this.bootstrap();
  },

  onPullDownRefresh() {
    this.fetchTree().finally(() => wx.stopPullDownRefresh());
  },

  async bootstrap() {
    await this.loginIfPossible();
    await this.fetchTree();
  },

  async loginIfPossible() {
    if (!wx.cloud || !app.globalData.envReady) {
      return;
    }

    try {
      const { result } = await wx.cloud.callFunction({
        name: 'login'
      });

      if (result && result.code === 0) {
        app.globalData.openid = result.openid;
        app.globalData.role = result.role || 'user';
        app.globalData.userInfo = result.userInfo || null;
      }
    } catch (error) {
      console.warn('login failed', error);
    }
  },

  async fetchTree() {
    this.setData({
      loading: true
    });

    try {
      if (!wx.cloud || !app.globalData.envReady) {
        throw new Error('cloud is not ready');
      }

      const { result } = await wx.cloud.callFunction({
        name: 'getGrowthTree'
      });

      if (!result || result.code !== 0) {
        throw new Error(result && result.message ? result.message : 'getGrowthTree failed');
      }

      const resolvedNodes = await resolveCloudImages(result.nodes || []);
      this.applyNodes(resolvedNodes, false);
    } catch (error) {
      console.warn('getGrowthTree fallback', error);
      this.applyNodes(DEMO_NODES, true);
      wx.showToast({
        title: '当前为预览数据',
        icon: 'none'
      });
    } finally {
      this.setData({
        loading: false
      });
    }
  },

  applyNodes(nodes, fallbackMode) {
    const normalized = normalizeNodes(nodes);
    this.setData({
      nodes: normalized.nodes,
      treeHeight: normalized.treeHeight,
      fallbackMode
    });
  },

  async openDetail(event) {
    const nodeId = event.currentTarget.dataset.id;
    const localNode = this.data.nodes.find((node) => node._id === nodeId);

    if (!localNode) {
      return;
    }

    this.setData({
      detailVisible: true,
      detailLoading: true,
      commentText: '',
      comments: [],
      selectedNode: normalizeDetailNode(localNode)
    });

    if (this.data.fallbackMode || !wx.cloud || !app.globalData.envReady) {
      this.setData({
        detailLoading: false,
        selectedNode: normalizeDetailNode(localNode),
        comments: (localNode.comments || []).map(normalizeComment)
      });
      return;
    }

    try {
      const { result } = await wx.cloud.callFunction({
        name: 'getNodeDetail',
        data: {
          nodeId
        }
      });

      if (!result || result.code !== 0) {
        throw new Error(result && result.message ? result.message : 'getNodeDetail failed');
      }

      const resolvedNodes = await resolveCloudImages([result.node]);
      this.setData({
        selectedNode: normalizeDetailNode(resolvedNodes[0] || result.node),
        comments: (result.comments || []).map(normalizeComment)
      });
    } catch (error) {
      console.warn('getNodeDetail failed', error);
      wx.showToast({
        title: '记忆详情加载失败',
        icon: 'none'
      });
    } finally {
      this.setData({
        detailLoading: false
      });
    }
  },

  closeDetail() {
    this.setData({
      detailVisible: false,
      detailLoading: false,
      submitting: false,
      commentText: '',
      comments: [],
      selectedNode: {
        images: []
      }
    });
  },

  noop() {},

  onCommentInput(event) {
    this.setData({
      commentText: event.detail.value
    });
  },

  async submitComment() {
    const content = this.data.commentText.trim();

    if (!content) {
      wx.showToast({
        title: '先写一点祝福吧',
        icon: 'none'
      });
      return;
    }

    if (content.length > 200) {
      wx.showToast({
        title: '留言不能超过 200 字',
        icon: 'none'
      });
      return;
    }

    if (this.data.submitting) {
      return;
    }

    this.setData({
      submitting: true
    });

    try {
      const userInfo = await this.ensureUserInfo();

      if (this.data.fallbackMode || !wx.cloud || !app.globalData.envReady) {
        const comment = normalizeComment({
          _id: `local-${Date.now()}`,
          nickName: userInfo.nickName,
          avatarUrl: userInfo.avatarUrl,
          content,
          createdAt: new Date().toISOString()
        });

        this.setData({
          comments: [comment].concat(this.data.comments),
          commentText: ''
        });
        return;
      }

      const { result } = await wx.cloud.callFunction({
        name: 'addComment',
        data: {
          nodeId: this.data.selectedNode._id,
          content,
          userInfo
        }
      });

      if (!result || result.code !== 0) {
        throw new Error(result && result.message ? result.message : '留言失败');
      }

      this.setData({
        comments: [normalizeComment(result.comment)].concat(this.data.comments),
        commentText: ''
      });
      wx.showToast({
        title: '已留言',
        icon: 'success'
      });
    } catch (error) {
      console.warn('addComment failed', error);
      wx.showToast({
        title: error.message || '留言失败',
        icon: 'none'
      });
    } finally {
      this.setData({
        submitting: false
      });
    }
  },

  async ensureUserInfo() {
    const cachedUserInfo = app.globalData.userInfo;

    if (
      cachedUserInfo &&
      cachedUserInfo.nickName &&
      (cachedUserInfo.nickName !== '亲友' || cachedUserInfo.avatarUrl)
    ) {
      return cachedUserInfo;
    }

    if (!wx.getUserProfile) {
      return {
        nickName: '亲友',
        avatarUrl: ''
      };
    }

    try {
      const profile = await wx.getUserProfile({
        desc: '用于在留言中展示头像和昵称'
      });
      const userInfo = {
        nickName: profile.userInfo.nickName || '亲友',
        avatarUrl: profile.userInfo.avatarUrl || ''
      };

      app.globalData.userInfo = userInfo;
      this.syncUserInfo(userInfo);
      return userInfo;
    } catch (error) {
      return {
        nickName: '亲友',
        avatarUrl: ''
      };
    }
  },

  syncUserInfo(userInfo) {
    if (!wx.cloud || !app.globalData.envReady) {
      return;
    }

    wx.cloud.callFunction({
      name: 'login',
      data: userInfo
    }).catch((error) => {
      console.warn('sync user info failed', error);
    });
  }
});
