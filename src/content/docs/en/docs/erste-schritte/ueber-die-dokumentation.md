---
title: About this documentation
description: Where the pages come from and where changes belong.
sidebar:
  order: 9
---

The documentation lives in the repository [tutti-verein/tutti-website](https://github.com/tutti-verein/tutti-website)
and is built with [Starlight](https://starlight.astro.build). It has two parts:

- **Guides** are Markdown files in the website repository under `src/content/docs/docs/`.
- **Reference** comes from the server and app repositories. Which file appears on which page is defined in
  the website's `sources.yaml`. During the build, the website pulls these files from the latest release, links
  between them point to the pages here, and images are copied along.

A mistake in a reference page is therefore fixed in the repository it comes from. At the bottom of every reference
page, you can see which file it comes from. After the next release, the correction appears here.

The search at the top covers both parts. It runs in the browser and sends nothing to a third-party server.
