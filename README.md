# BIGSCITY Lab 官网

智慧城市大数据智能实验室（Big Data & Intelligence Group on Smart Cities）的中英文网站，使用 Hugo 和 GitHub Pages 发布。网站提供实验室介绍、论文、项目、团队与联系方式。

- [正式站](https://bigscity.ai/)
- [维护预览站](https://lizim1001.github.io/bigscity-hugo/)

## 本地预览

安装 Hugo Extended。在仓库根目录运行以下命令，然后打开 [本地站点](http://localhost:1313/)。GitHub Actions 使用 Hugo Extended 0.170.1。

```bash
hugo server
```

## 日常更新

| 工作 | 修改入口 |
| --- | --- |
| 新增论文 | [论文数据库](data/publications_database.json) |
| 新增项目 | [项目内容](content/projects/)和 [项目封面](static/art/) |
| 新增成员 | [成员内容](content/members/)和 [公开名单配置](hugo.toml) |

## 维护文档

- [项目结构](doc/项目结构.md)说明各目录在网站中的用途。
- [使用说明](doc/使用说明.md)提供日常维护、预览、检查和发布步骤。
- [AGENTS.md](doc/AGENTS.md)提供可直接交给 AI 助手的维护提示词。使用时请在任务开头明确要求先读该文件。
