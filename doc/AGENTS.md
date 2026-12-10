# BIGSCITY Lab 官网维护指引

接受任务时先阅读 [README](../README.md)、[项目结构](项目结构.md)和[使用说明](使用说明.md)。检查工作区与远端差异，沿用当前数据结构，保护其他维护者的改动。仅使用已核实、允许公开的材料。预览与生产发布按使用说明操作。

以下每段都可独立复制给 AI 助手。把尖括号中的占位内容替换成实际资料即可。

## 提示词一 · 新增论文

```text
请先读 README.md、doc/AGENTS.md 和 doc/使用说明.md。为 BIGSCITY Lab 官网新增一篇论文。

正式标题和中文标题或译名 <标题>
作者及顺序 <作者名单，注明可确认的实验室成员>
年份、会议或期刊、DOI <信息>
研究主题、已有分类或等级依据 <信息>
arXiv/PDF、代码、公众号、小红书 <可公开的链接，可留空>

先查重，再在 data/publications_database.json 新增一条，参考同类条目保存双语书目信息、groups 和 links。保持唯一且稳定的论文 ID。核实成员身份后填写 member_ids 和 author_entries，按现有分类映射处理标签。按实际资料填写等级和链接，缺失信息列在交付说明里，不猜测。运行生产构建，在 /publications/#<实际论文 ID> 核对定位、筛选、作者和资源，并核对公开成员页上的关联论文。同步更新 doc/publications.xlsx，并按论文 ID 核对与 JSON 一致。告诉我改了哪些文件和怎样预览。
```

## 提示词二 · 新增项目

```text
请先读 README.md、doc/AGENTS.md 和 doc/使用说明.md。为 BIGSCITY Lab 官网的 Projects 栏目新增一个项目。

项目英文名、中文名、项目官网 <信息>
中英文简介与可选标语 <文案>
封面文件及其替代文字 <素材>
排序位置、是否也列到首页研究方向 <要求>

参考 content/projects/ortopia/index.md。新建 content/projects/<key>/index.md，填写唯一 key、双语名称和简介、order、listed 与 project_url。项目已有独立官网时沿用 ORtopia 的 build.render 配置。封面放在 static/art/<key>-cover.webp。仅在明确要求展示到首页时设置 featured。构建并在 /projects/ 验证项目顺序、双语文案、明暗主题、移动端和外部链接。告诉我改了哪些文件和怎样预览。
```

## 提示词三 · 新增成员

```text
请先读 README.md、doc/AGENTS.md 和 doc/使用说明.md。为 BIGSCITY Lab 官网新增一名团队成员。

中英文姓名、拟用成员 ID <信息>
身份、单位、研究方向和双语简介 <已确认资料>
个人主页、GitHub、论文关联 <可公开的信息，可留空>
已同意公开的照片 <文件，可留空>
资料是否已批准公开 <状态>

参考 content/members/yilong-zhou/index.md。创建 content/members/<member-id>/index.md，保持目录和 member_id 一致。有公开照片时放到 static/photos/ 并在记录中引用。确认允许发布后才将该 ID 加入 hugo.toml 的成员挂载名单。有明确的论文关联时，核对作者身份，更新论文条目的 member_ids 和 author_entries。构建并核对 /members/、成员详情和论文关联。告诉我改了哪些文件和怎样预览。
```

## 交付核对

执行 `git diff --check` 和 Hugo 生产构建。汇报新增记录、预览入口、验证结果以及未确认的材料。先按团队流程走个人站预览，收到本次生产发布确认后再同步组织站。
