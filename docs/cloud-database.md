# 微信云开发配置说明

## 1. 创建云环境

在微信开发者工具中打开“云开发”，创建一个云环境。创建完成后，将环境 ID 填入：

```js
// miniprogram/config/env.js
module.exports = {
  envId: '你的云环境 ID'
};
```

## 2. 创建数据库集合

在云开发控制台创建以下集合：

- `growth_nodes`
- `comments`
- `users`

建议三个集合都设置为“仅云函数可读写”。前端不直接读写数据库，统一通过云函数访问，避免普通用户绕过权限修改照片或成长节点。

## 3. 初始化管理员

1. 先在小程序中打开一次页面，让 `login` 云函数自动创建当前用户。
2. 打开云数据库 `users` 集合。
3. 找到你的用户记录，将 `role` 从 `user` 改成 `admin`。

只有 `role = admin` 的用户可以调用 `manageGrowthNode` 维护成长节点。

## 4. 成长节点字段

`growth_nodes` 示例：

```json
{
  "title": "第一次走路",
  "date": "2026-08-18",
  "ageLabel": "一岁三个月",
  "coverImage": "cloud://cloudbase-d1gz1yl1g683883cb.636c-cloudbase-d1gz1yl1g683883cb-1429725902/u=3794752014,4065500137&fm=253&app=138&f=JPEG.jpg",
  "images": [
    "cloud://cloudbase-d1gz1yl1g683883cb.636c-cloudbase-d1gz1yl1g683883cb-1429725902/u=3794752014,4065500137&fm=253&app=138&f=JPEG.jpg",
    "cloud://cloudbase-d1gz1yl1g683883cb.636c-cloudbase-d1gz1yl1g683883cb-1429725902/u=3794752014,4065500137&fm=253&app=138&f=JPEG.jpg"
  ],
  "message": "你摇摇晃晃走向我们，那几步路像一棵树第一次伸展枝叶。",
  "branchSide": "left",
  "sortOrder": 30,
  "status": "visible"
}
```

字段说明：

- `title`：成长节点标题。
- `date`：成长日期，建议使用 `YYYY-MM-DD`。
- `ageLabel`：页面展示的年龄标签。
- `coverImage`：枝桠上显示的封面图 fileID。
- `images`：详情弹层轮播图 fileID 数组。
- `message`：父母寄语。
- `branchSide`：`left` 或 `right`。
- `sortOrder`：排序值，越大越靠树的上方。
- `status`：`visible` 正常展示，`hidden` 隐藏。

## 5. 评论字段

评论由 `addComment` 云函数自动写入 `comments` 集合：

```json
{
  "nodeId": "growth_nodes 文档 ID",
  "openid": "用户 openid",
  "nickName": "亲友昵称",
  "avatarUrl": "头像地址",
  "content": "留言内容",
  "status": "visible",
  "createdAt": "服务端时间"
}
```

评论内容限制为 1-200 字，并会尝试调用微信内容安全接口检查。

## 6. 云函数部署顺序

右键以下目录，依次选择“上传并部署：云端安装依赖”：

1. `cloudfunctions/login`
2. `cloudfunctions/getGrowthTree`
3. `cloudfunctions/getNodeDetail`
4. `cloudfunctions/addComment`
5. `cloudfunctions/manageGrowthNode`

部署完成后，重新编译小程序。
