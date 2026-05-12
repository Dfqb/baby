Page({
  data: {
    backgroundUrl: '/images/home-bg.jpg'
  },

  onLoad() {
    this.loadCloudBackground();
  },

  async loadCloudBackground() {
    const fileID = 'cloud://cloudbase-d1gz1yl1g683883cb.636c-cloudbase-d1gz1yl1g683883cb-1429725902/首页.png';

    if (!wx.cloud) {
      return;
    }

    try {
      const { fileList } = await wx.cloud.getTempFileURL({
        fileList: [fileID]
      });
      const tempFileURL = fileList && fileList[0] && fileList[0].tempFileURL;

      if (tempFileURL) {
        this.setData({
          backgroundUrl: tempFileURL
        });
      }
    } catch (error) {
      console.warn('home background load failed', error);
    }
  },

  enterTree() {
    wx.navigateTo({
      url: '/pages/tree/index'
    });
  }
});
