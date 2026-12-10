# BIGSCITY Lab

**Big Data & Intelligence Group on Smart Cities · Beihang University**

Explore our research in urban computing, AI for management, embodied agents, and AI for operations research. This repository powers the lab’s bilingual website.

[Visit bigscity.ai](https://bigscity.ai/?lang=en) · [Publications](https://bigscity.ai/publications/?lang=en) · [Projects](https://bigscity.ai/projects/?lang=en) · [Team](https://bigscity.ai/members/?lang=en) · [Contact Us](https://bigscity.ai/join/?lang=en)

[![BIGSCITY Lab homepage in dark mode, showing the lab’s research areas](doc/media/homepage.webp)](https://bigscity.ai/?lang=en)

## Explore the website

- **Publications** can be browsed by year, research topic, or venue and ranking. Entries link to papers, code, and research write-ups where available.
- **Projects** introduce the lab’s research platforms and link directly to their websites.
- **Team** profiles the lab director and members. The **Contact Us** page brings together recruitment, collaboration, and social channels.

[![BIGSCITY Lab publications page showing research filters and paper links](doc/media/publications.webp)](https://bigscity.ai/publications/?lang=en&view=category)

## Repository at a glance

| Path | Purpose |
| --- | --- |
| [`data/publications_database.json`](data/publications_database.json) | Publication records, authors, research tags, and resource links |
| [`doc/publications.xlsx`](doc/publications.xlsx) | Browse and filter the same publication records in Excel |
| [`content/projects/`](content/projects/) and [`content/members/`](content/members/) | Project listings and member profiles |
| [`layouts/`](layouts/) and [`assets/`](assets/) | Hugo templates, styles, and interactions |
| [`static/`](static/) | Artwork, photos, and downloadable files |
| [`doc/`](doc/) | Repository structure, maintenance instructions, and prompts for common updates |

Build and preview locally with **Hugo Extended**. GitHub Actions uses version **0.170.1** to publish to GitHub Pages.

```bash
hugo server
```

Open [localhost:1313](http://localhost:1313/). For maintenance, see the [project structure](doc/项目结构.md), [maintenance guide](doc/使用说明.md), and [agent prompts](doc/AGENTS.md).
