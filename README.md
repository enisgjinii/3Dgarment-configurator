# 3D garment configurator

Automatically synced with your Garment Design 2000+ deployments

[![Deployed on Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-black?style=for-the-badge&logo=vercel)](https://vercel.com/enisenisnisis-projects/v0-3-d-garment-configurator)
![Built with Garment Design 2000+](https://img.shields.io/badge/Built%20with-Garment%20Design%202000%2B-black?style=for-the-badge)

## Overview

This repository contains a 3D Garment Configurator with an integrated admin portal for managing models, user configurations, and design patterns.

### Features

- **3D Garment Visualization**: Interactive 3D model viewer with real-time customization
- **Admin Portal**: Complete management system with authentication
  - Model management (enable/disable models)
  - User configuration viewer and exports
  - Design pattern/texture management
  - Real-time statistics and analytics
- **Supabase Integration**: Secure authentication and database management
- **Responsive Design**: Works on desktop, tablet, and mobile devices

### Admin Portal

Access the admin portal at `/admin` to:

- Manage which 3D models appear in the configurator
- View and export user-saved configurations
- Add, edit, and organize design patterns/textures
- Monitor platform usage and statistics

**Setup Guide**: See [ADMIN-SETUP-GUIDE.md](./ADMIN-SETUP-GUIDE.md) for complete setup instructions.

## Deployment

Use your public deployment URL (for example `https://your-app.vercel.app`) when integrating with WordPress/WooCommerce.

Do not use Vercel dashboard/project links (`https://vercel.com/...`) for customer-facing embeds.

WooCommerce order meta preview links are hard-locked to `https://3d-wearing-configurator.vercel.app`.

## Build your app

Continue building your app on:

**[Garment Design 2000+ project link]**

## How It Works

1. Create and modify your project using Garment Design 2000+
2. Deploy your chats from the v0 interface
3. Changes are automatically pushed to this repository
4. Vercel deploys the latest version from this repository

## Vercel Deployment Fix

This repository was experiencing deployment issues due to large 3D model files exceeding Vercel's serverless function size limits. The issue has been resolved by:

1. Creating a `vercel.json` configuration that excludes large asset files from serverless functions
2. Modifying the API routes to work without direct filesystem access to model files
3. Implementing model compression to reduce file sizes

To compress models locally, run:

```bash
npm run compress-models
```

This will optimize all GLB/GLTF files using Draco compression and generate a compression report.

---

## Author & maintainer

**Enis Gjini** — Full-Stack Engineer & founder of [ANEN Builds](https://anenbuilds.com)  
Kosovo · Available worldwide

I build software for products that don't fit into templates — real-time 3D configurators, custom commerce platforms, business software and AI-powered tools — from the first interface to the infrastructure behind it.

**3D Garment Configurator** is part of my project portfolio. It is built with Next.js, Expo, React, Three.js, Tailwind, TypeScript, Supabase. See [AUTHOR.md](AUTHOR.md) for my full profile.

[GitHub](https://github.com/enisgjinii) · [Portfolio](https://enis-gjini.framer.website/) · [ANEN Builds](https://anenbuilds.com) · [LinkedIn](https://linkedin.com/in/enisgjinii) · [hello@enis.dev](mailto:hello@enis.dev)
