# 成长树微信小程序

这是一个基于微信云开发的原生小程序，用来记录孩子从小到大的成长过程。主页面是一棵可纵向浏览的成长树，枝桠上挂载成长照片；点击照片后会在当前页面弹出详情层，展示更多照片、父母寄语和亲友评论。

## 项目结构

```text
Baby/
  miniprogram/                 小程序前端
    pages/tree/index.*         成长树唯一主页面
    config/env.js              云开发环境 ID 配置
  cloudfunctions/              微信云函数
    login/                     登录并维护用户档案
    getGrowthTree/             获取成长树节点
    getNodeDetail/             获取节点详情和评论
    addComment/                添加评论
    manageGrowthNode/          管理员维护成长节点
  docs/
    cloud-database.md          云数据库部署说明
    sample-growth-nodes.json   成长节点示例数据
```

## 本地运行

1. 打开微信开发者工具，选择“导入项目”。
2. 项目目录选择当前文件夹。
3. 将 `project.config.json` 中的 `appid` 替换成你的小程序 AppID。
4. 在微信开发者工具中开通云开发环境。
5. 将云环境 ID 填入 `miniprogram/config/env.js` 的 `envId`。
6. 右键 `cloudfunctions` 下的每个云函数目录，选择“上传并部署：云端安装依赖”。
7. 按照 `docs/cloud-database.md` 创建集合、配置权限、添加管理员和成长节点。

如果云函数还没有部署，前端会自动显示本地预览数据，方便先查看页面效果。

## 已实现功能

- 成长树主页面：节点越多，树越高，枝桠自动左右错落分布。
- 无节点状态：显示种子等待发芽。
- 节点详情弹层：展示相册、成长日期、父母寄语。
- 评论功能：普通用户可在详情弹层中留言。
- 云函数权限：成长节点只能由管理员通过云函数维护。
- 后端照片管理：普通用户前端没有上传入口，照片 fileID 由管理员写入数据库。

## 数据维护方式

v1 没有单独做管理后台。管理员可以先通过微信云开发控制台维护 `growth_nodes`，或调用 `manageGrowthNode` 云函数新增、编辑、隐藏节点。

照片请先上传到云存储，复制得到的 `cloud://...` fileID：

- `coverImage` 填封面图 fileID。
- `images` 填详情页相册 fileID 数组。

## 后续可扩展

- 增加管理员后台页面。
- 增加评论审核、删除和置顶。
- 增加家庭成员白名单访问。
- 用 Canvas 或 Lottie 增强种子发芽和大树生长动画。
