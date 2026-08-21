# Saroj Khanal — Portfolio (Next.js)

Anonymous trader portfolio with a password gate and cinematic 3D character.

## Stack

- **Next.js** (App Router)
- **Three.js** character scene (camera/animation adapted from [red1-for-hek/portfolio-website](https://github.com/red1-for-hek/portfolio-website))
- **GSAP** + **Lenis** smooth scroll
- **Motion** for lock/unlock transitions

## Setup

```bash
npm install
cp .env.local.example .env.local   # or edit .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Unlock password

Set in `.env.local`:

```
SITE_PASSWORD=cipher
```

Default password if unset: `cipher`

## Scripts

- `npm run dev` — development
- `npm run build` — production build
- `npm start` — production server
