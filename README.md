# Gestion des Notes

Application web de gestion des notes universitaires — étudiants, unités d'enseignement, notes et statistiques.

## Prérequis

| Outil | Version minimale | Lien |
|-------|-----------------|------|
| Node.js | 20 | https://nodejs.org |
| pnpm | 9 | https://pnpm.io/installation |

> **Windows** : Git Bash ou PowerShell fonctionnent tous les deux. Évitez l'invite de commandes `cmd.exe` classique.

## Installation

```bash
# 1. Cloner le projet
git clone <url-du-repo>
cd <dossier>

# 2. Installer les dépendances (met à jour le lockfile pour votre plateforme)
pnpm install --no-frozen-lockfile

# 3. Copier et configurer les variables d'environnement du serveur API
cp artifacts/api-server/.env.example artifacts/api-server/.env
```

Le fichier `artifacts/api-server/.env` créé contient des valeurs par défaut prêtes à l'emploi pour le développement local. Vous pouvez les modifier selon vos besoins.

## Lancer le projet

### Option A — Une seule commande (terminal)

```bash
pnpm dev
```

Cela démarre en parallèle :
- **API Server** sur `http://localhost:3001`
- **Frontend** sur `http://localhost:5173`

Ouvrez `http://localhost:5173` dans votre navigateur.

### Option B — VS Code (recommandé)

1. Ouvrez le projet dans VS Code (`code .`)
2. Appuyez sur `Ctrl+Shift+B` (ou `Cmd+Shift+B` sur Mac)
3. Choisissez **Start All (API + Frontend)**

Chaque service s'ouvre dans son propre panneau de terminal intégré.

### Option C — Deux terminaux séparés

**Terminal 1 — API :**
```bash
pnpm --filter @workspace/api-server run dev:local
```

**Terminal 2 — Frontend :**
```bash
pnpm --filter @workspace/grade-manager run dev:local
```

## Identifiants par défaut

| Champ | Valeur |
|-------|--------|
| Identifiant | `admin` |
| Mot de passe | `admin1234` |

Modifiez `ADMIN_USERNAME` et `ADMIN_PASSWORD` dans `artifacts/api-server/.env` pour utiliser d'autres identifiants.

## Variables d'environnement

### `artifacts/api-server/.env`

| Variable | Défaut | Description |
|----------|--------|-------------|
| `PORT` | `3001` | Port du serveur API |
| `NODE_ENV` | `development` | Environnement Node.js |
| `JWT_SECRET` | *(voir fichier)* | Secret JWT — **changez-le en production** |
| `ADMIN_USERNAME` | `admin` | Nom d'utilisateur admin |
| `ADMIN_PASSWORD` | `admin1234` | Mot de passe admin |

### Frontend

Le frontend lit `API_PORT` pour savoir où envoyer ses requêtes (défaut : `3001`). Pour changer le port de l'API, modifiez `API_PORT` dans votre `.env` local ou dans la commande de lancement.

## Structure du projet

```
├── artifacts/
│   ├── api-server/      # Serveur Express + JWT auth
│   └── grade-manager/   # Interface React + Vite
├── lib/
│   ├── api-client-react/  # Client API généré (React Query)
│   ├── api-zod/           # Schémas Zod (validation)
│   └── db/                # Couche base de données
└── pnpm-workspace.yaml
```

## Résolution de problèmes

**`pnpm` n'est pas reconnu** → Installez-le avec `npm install -g pnpm`

**Erreur de lockfile** → Lancez `pnpm install --no-frozen-lockfile` pour régénérer le lockfile pour votre plateforme.

**Port déjà utilisé** → Modifiez `PORT` dans le fichier `.env` correspondant et mettez à jour `API_PORT` dans le script frontend si nécessaire.

**Erreur 401 après connexion** → Vérifiez que l'API server tourne bien sur le port `3001` et que le proxy Vite est actif (visible dans les logs Vite au démarrage).
