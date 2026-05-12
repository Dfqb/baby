const envConfig = require('./config/env');

App({
  globalData: {
    envReady: false,
    openid: '',
    role: 'user',
    userInfo: null
  },

  onLaunch() {
    if (!wx.cloud) {
      console.warn('当前基础库不支持 wx.cloud，请使用 2.2.3 或以上基础库。');
      return;
    }

    const initOptions = {
      traceUser: true
    };

    if (envConfig.envId) {
      initOptions.env = envConfig.envId;
    }

    wx.cloud.init(initOptions);
    this.globalData.envReady = true;
  }
});
