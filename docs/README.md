<p align="center">
  <img src="./assets/banner.svg" alt="3dms" width="100%" />
</p>

# 🧊 3D Management System (3DMS)

<img src="../assets/logo.png" alt="3DMS Logo" width="200">

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](../LICENSE)
[![PHP Version](https://img.shields.io/badge/php-%3E%3D%208.2-8892bf.svg)](https://www.php.net/)
[![Laravel Version](https://img.shields.io/badge/laravel-%3E%3D%2011.x-ff2d20.svg)](https://laravel.com/)
[![Next.js Version](https://img.shields.io/badge/next.js-%3E%3D%2015.x-black.svg)](https://nextjs.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/beydah/3DMS/pulls)

> **"The WordPress of 3D Printing"** — A modular, enterprise-ready powerhouse for managing 3D catalogs, orders, and manufacturing workflows.

---

## 🌟 Vision
3DMS is designed to be the ultimate open-source/extensible ecosystem for 3D printing businesses. Just as WordPress democratized web content, 3DMS democratizes **3D Manufacturing Lifecycle Management (MLM)**. It bridges the gap between 3D model repositories, customer orders, and physical production.

---

## 👥 Who is it for?

| Persona | Benefit |
| :--- | :--- |
| **Customers** | Browse stunning 3D catalogs, request quotes, and track production in real-time. |
| **Developers** | Enjoy a clean, modular architecture (Laravel + Next.js) that is easy to extend. |
| **Operations (Staff)** | Manage filament stocks, printer queues, and administrative workflows with ease. |
| **Talent Acquisition (HR)** | A showcase of modern engineering excellence: Monorepo, Clean Architecture, and 3D Visuals. |

---

## 🛠 Tech Stack

Our stack is chosen for maximum performance, scalability, and developer happiness.

- **Server:** [Laravel](https://laravel.com) (API-first, Modular Monolith)
- **Client:** [Next.js](https://nextjs.org) (App Router, ISR/CSR Hybrid)
- **3D Engine:** [Three.js](https://threejs.org) (React-Three-Fiber for .stl/.glb previews)
- **Database:** [MySQL](https://www.mysql.com) (Relational logic with JSON snapshots)
- **Cache & Queue:** [Redis](https://redis.io) (Real-time events and high-speed processing)
- **Styling:** [Tailwind CSS](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com)

---

## 🏗 System Architecture

We utilize a **Monorepo** structure to keep the backend, frontend, and shared types in one place, ensuring a unified development experience.

```mermaid
graph TD
    subgraph "Monorepo (Project Root)"
        S[apps/server - Laravel]
        C[apps/client - Next.js]
        P[apps/packages - Shared]
        I[apps/infra - Config]
    end
    
    S <-->|API / Shared Types| C
    S -->|Data| D[(MySQL)]
    S -->|Queue/Cache| E[(Redis)]
    C -->|3D Preview| F[Three.js Engine]
```

### Key Architectural Highlights:
- **Clean Architecture:** Domain-driven modular structure in Laravel.
- **Shared Package:** Single source of truth for order statuses, user roles, and API contracts.
- **Polymorphic File System:** Handles images, 3D models, and documents seamlessly.
- **Data Snapshots:** Preserves historical order data even if products or prices change.

---

## 🚀 Deployment

The project is designed to be production-ready from day one, leveraging **Docker** for consistency.

### Automated VPS Deployment
We recommend managing the deployment via **[Dokploy](https://dokploy.com/)** on a VPS.

1.  **Connect VPS:** Link your server to Dokploy.
2.  **Dockerize:** Use the providing `docker-compose.yml` and `infra/` configurations.
3.  **CI/CD:** Automatic builds triggered on git push.
4.  **Scaling:** Easily horizontal scale using Dokploy's built-in management tools.

---

## 📂 Documentation Deep-Dive

For more granular details, explore our specialized documentation:

- 🛠️ **[Technology & Data Stack](./STACK.md)**
- 🏛️ **[System Architecture](./ARCHITECH.md)**
- 🛡️ **[Security Policy](./SECURITY.md)**
- 🤝 **[Contributing Guide](./CONTRIBUTING.md)**

---

## 📞 Connect with Me

Have questions, contributions, or career opportunities? Let's connect!

- 🌐 **Website:** [beydahsaglam.com](https://beydahsaglam.com)
- 📧 **Email:** [info.beydahsaglam@gmail.com](mailto:info.beydahsaglam@gmail.com)
- 🐙 **GitHub:** [@beydah](https://github.com/beydah)
- 💼 **LinkedIn:** [beydah](https://linkedin.com/in/beydah)

---

<p align="center">
  <b>Home</b> | 
  <a href="./STACK.md">Next: Technology Stack →</a>
</p>

<p align="center">Made with ❤️ for the 3D Printing Community</p>
