# Simulateur de parc

Décembre 2026. Pour montrer le produit sans matériel, essayer l'app vacancier
de bout en bout et alimenter la carte du dashboard avec un parc qui vit, l'API
sait tourner sur **huit bornes fictives réparties dans six campings** de la
côte atlantique. Tout est en mémoire : ni base de données, ni MQTT.

Le simulateur n'ajoute rien au modèle du produit. Pas de prix, pas de caution,
pas de compte : un emprunt est gratuit et nominatif au séjour, comme dans le
régime « clients » de `docs/API-VACANCIER.md`.

## Lancer

```bash
SIM_FLEET=1 SIM_SPEED=60 pnpm --filter @sportlocker/api dev
# ou : pnpm --filter @sportlocker/api dev:sim
```

| Variable | Défaut | Rôle |
|---|---|---|
| `SIM_FLEET` | absent | `1` monte `/v1/sim` et remplace `/v1/kiosk` par la version simulée |
| `SIM_SPEED` | `1` | secondes simulées par seconde réelle (`60` : une heure en une minute, max `3600`) |
| `SIM_SEED` | `20261208` | graine du hasard : même graine, même journée |
| `SIM_OVERDUE_MIN` | `120` | âge, en minutes simulées, à partir duquel un emprunt est « non rendu » |

**Jamais en production.** Avec `NODE_ENV=production`, `SIM_FLEET` est ignoré
(un avertissement `sim_fleet_ignored_in_production` est journalisé) et les
routes du parcours vacancier restent celles qui parlent à la base. Seule exception :
un service de démonstration séparé, validé par un garde-fou (voir « Déployer la démo »).

Quand `SIM_FLEET=1`, les cinq routes du parcours vacancier sont **réécrites**
sur le parc simulé : l'app (`apps/citizen`) n'a rien à changer, elle pointe
simplement sur cette API. Les routes du libre-service (`/v1/kiosk/me/...`) ne
sont pas simulées : `GET /v1/kiosk/me` répond `401 account_required`. Les
autres familles de routes (`/v1/admin/*`, `/v1/auth/*`…) restent branchées sur
la base et ne voient pas le parc simulé.

## Le parc

Les campings s'appellent « … (démo) » et ne correspondent à aucun
établissement réel.

| Camping | Département | Bornes |
|---|---|---|
| Les Dunes (démo) | Vendée | SL-001, SL-002 |
| Les Mouettes (démo) | Vendée | SL-003 |
| Le Grand Pavois (démo) | Loire-Atlantique | SL-004, SL-005 |
| Les Pins de La Baule (démo) | Loire-Atlantique | SL-006 |
| Les Embruns (démo) | Charente-Maritime | SL-007 |
| Les Mimosas (démo) | Charente-Maritime | SL-008 |

Chaque borne a huit casiers : sept articles et un casier vide pour les
retours. Sur SL-004, le huitième casier est en maintenance (aucun casier libre
tant qu'un article n'est pas sorti : bon cas pour tester `no_free_locker`).

États d'un casier dans `GET /v1/sim/fleet` :

| `state` | `kind` | Sens |
|---|---|---|
| `idle` | un article | article en place, empruntable |
| `idle` | `null` | casier vide, libre pour un retour |
| `active` | un article | porte ouverte, l'article est en train d'être pris (20 s simulées) |
| `returning` | un article | porte ouverte, l'article est en train d'être déposé (20 s simulées) |
| `maintenance` | `null` | hors service |

États d'une borne (`status`) : `offline` (hors ligne), `door_open` (une porte
est ouverte), `low_stock` (deux articles ou moins), sinon `online`.

### Séjours fictifs

Valables sur toutes les bornes simulées. Le nom se compare sans tenir compte
de la casse ni des accents.

| Séjour | Nom | Particularité |
|---|---|---|
| `214` | Martin (Camille) | aucun emprunt : parcours de départ |
| `118` | Dupont (Léa) | aucun emprunt |
| `305` | Lefèvre (Hugo) | a déjà un ballon de basket dehors, sorti de SL-001 : l'app propose de rendre |
| `42` | Garcia (Inès) | aucun emprunt |
| `77` | Nguyen (Minh) | aucun emprunt |

Le `stayId` renvoyé par `identify` vit 30 minutes réelles et ne vaut que sur la
borne où il a été émis.

## Routes du simulateur

Toutes sous `/v1/sim`, sans authentification (elles n'existent pas en production).

| Route | Rôle |
|---|---|
| `GET /fleet` | le parc : `{ updatedAt, sites:[{ id, name, lat, lng, kiosks:[{ serial, status, available, lastSeen, lockers:[{ n, state, kind }] }] }] }` |
| `GET /stream` | flux SSE d'évènements : `{ type, serial, locker, at, kind? }` |
| `GET /scenario` | `{ name, since, speed, overdueAfterMin }` |
| `POST /scenario` | `{ "name": "journee-calme" \| "pic-apres-midi" \| "panne-reseau" \| "non-rendu" }` |
| `POST /reset` | remet le parc à zéro, scénario `journee-calme` |
| `GET /loans` | emprunts en cours, avec `auto` (déclenché par le simulateur) et `overdue` |

Évènements : `loan_started`, `loan_returned`, `overdue`, `offline`, `online`,
`door_open`. `locker` est le numéro peint sur la porte (1 à 8), ou `0` pour un
évènement de la borne entière (`offline`, `online`). `kind` accompagne les
évènements qui concernent un article.

### Scénarios

| Nom | Ce qui se passe |
|---|---|
| `journee-calme` | environ 2,5 emprunts par borne et par heure simulée, rendus au bout de 20 à 90 minutes |
| `pic-apres-midi` | environ 18 emprunts par borne et par heure, rendus plus tard (40 à 100 minutes) : les stocks s'épuisent, des bornes passent en `low_stock` |
| `panne-reseau` | SL-002 et SL-005 passent hors ligne pendant 30 minutes simulées (évènements `offline` puis `online`). Sur une borne hors ligne, emprunter ou rendre répond `502 locker_stuck` |
| `non-rendu` | six emprunts partent d'un coup et ne reviennent pas ; le premier `overdue` tombe 5 minutes simulées plus tard. Ensuite 60 % des nouveaux emprunts du simulateur ne reviennent pas non plus |

## Essayer avec curl

```bash
API=http://localhost:3000

# Le parc et le flux
curl -s $API/v1/sim/fleet | jq '.sites[0]'
curl -N $API/v1/sim/stream

# Parcours vacancier sur SL-001
curl -s $API/v1/kiosk/SL-001 | jq
STAY=$(curl -s -X POST $API/v1/kiosk/SL-001/identify \
  -H 'content-type: application/json' \
  -d '{"stayRef":"214","lastName":"Martin"}' | jq -r .stayId)
ITEM=$(curl -s $API/v1/kiosk/SL-001 | jq -r '.items[] | select(.available>0) | .itemTypeId' | head -1)
LOAN=$(curl -s -X POST $API/v1/kiosk/SL-001/loans \
  -H 'content-type: application/json' \
  -d "{\"stayId\":\"$STAY\",\"itemTypeId\":\"$ITEM\"}" | jq -r .id)
curl -s $API/v1/kiosk/loans/$LOAN | jq
sleep 21   # la porte se referme ; en vitesse 60, 1 s suffit
curl -s -X POST $API/v1/kiosk/loans/$LOAN/return | jq

# Provoquer une panne, puis tout remettre
curl -s -X POST $API/v1/sim/scenario -H 'content-type: application/json' -d '{"name":"panne-reseau"}'
curl -s -X POST $API/v1/sim/reset
```

Un retour tout de suite après l'emprunt peut répondre `409 no_free_locker` :
le casier d'où l'article est sorti reste « porte ouverte » 20 secondes
simulées, et c'est lui qui accueille le retour sur une borne sans autre casier
libre.

## Déployer la démo

Pour des rendez-vous sans ordinateur branché : un **second service Railway**, avec
la même image que l'API, qui ne sert que le simulateur. Il n'a ni base, ni Redis,
ni secret, ni route réelle (auth, admin, paiement, webhooks ne sont pas montées).

> **Ne jamais pointer l'app de production (app.sportlocker.fr) ni le dashboard
> (ops.sportlocker.fr) sur ce service.** Les emprunts y sont fictifs et repartent
> de zéro à chaque redémarrage. La démo n'accepte d'ailleurs aucune origine de
> production : le navigateur bloquerait ces appels.

1. **Créer le service.** Dans le projet Railway : *New → GitHub Repo →
   `stanislascorbanese/sportlocker`*. Nom conseillé : `api-demo`. **Ne pas lui
   attacher PostgreSQL ni Redis.**
2. **Config as code.** *Settings → Config-as-Code* : chemin
   `infra/railway/sim.railway.json` (même Dockerfile `services/api/Dockerfile`,
   contexte à la racine). Le healthcheck est `/health/`.
3. **Variables** (aucune valeur réelle, aucun secret de production) :

   | Variable | Valeur |
   | --- | --- |
   | `SIM_DEMO_SERVER` | `1` |
   | `SIM_FLEET` | `1` |
   | `SIM_SPEED` | `60` (une heure en une minute ; `1` = temps réel) |
   | `DATABASE_URL` | `postgres://demo:demo@localhost:5432/demo` (factice, jamais ouverte) |
   | `JWT_SESSION_SECRET` | une chaîne aléatoire **propre à la démo** (`openssl rand -base64 48`) |
   | `JWT_DEVICE_SECRET` | une autre chaîne aléatoire propre à la démo |
   | `CORS_ALLOWED_ORIGINS` | l'origine de l'app de démonstration, ex. `https://demo.sportlocker.fr` |
   | `MQTT_SUBSCRIBER_ENABLED` | `false` |

   Facultatives : `SIM_SEED`, `SIM_OVERDUE_MIN`, `LOG_LEVEL`. Ne pose **aucune**
   de ces variables : `STRIPE_*`, `FIREBASE_SERVICE_ACCOUNT_KEY`, `RESEND_API_KEY`,
   `MQTT_USERNAME`, `MQTT_PASSWORD`, `VAPID_PRIVATE_KEY`, `EXPO_ACCESS_TOKEN`.
   Pas de `REDIS_URL`, ni de `MQTT_URL` autre que local.
4. **Domaine.** *Settings → Networking → Generate Domain* (ou un sous-domaine
   dédié, ex. `api-demo.sportlocker.fr`). Contrôle :
   `curl https://<domaine>/health/` puis `curl https://<domaine>/v1/sim/fleet`.
5. **App de démonstration.** Sur le service de l'app usagers *de démonstration*
   (pas celui de production), poser `NEXT_PUBLIC_API_URL=https://<domaine>` puis
   redéployer. La variable est lue à la compilation : un redéploiement est
   nécessaire. Le domaine de cette app doit figurer dans `CORS_ALLOWED_ORIGINS`
   de la démo.

### Le garde-fou

`SIM_DEMO_SERVER=1` est la seule façon de monter le simulateur avec
`NODE_ENV=production` (valeur fixée par l'image). Le service **refuse de démarrer**
(code de sortie 1, raisons dans les journaux) dès qu'un seul critère échoue
(`services/api/src/sim/guard.ts`, testé dans `test/sim/demo-guard.test.ts`) :

- `SIM_FLEET` n'est pas activé ;
- `DATABASE_URL` est absent, illisible, ou vise un hôte réel. Seuls `localhost`,
  `127.0.0.1`, `::1` et les domaines `.invalid` / `.localhost` sont admis. Même
  règle pour `REDIS_URL` et `MQTT_URL` quand elles sont posées : une base
  Railway (`*.railway.internal`, `*.rlwy.net`) est refusée ;
- l'une des variables suivantes est posée, même avec une valeur de test :
  `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_WEBHOOK_SECRET`,
  `FIREBASE_SERVICE_ACCOUNT_KEY`, `RESEND_API_KEY`, `MQTT_USERNAME`,
  `MQTT_PASSWORD`, `VAPID_PRIVATE_KEY`, `EXPO_ACCESS_TOKEN` ;
- `PAYMENTS_PROVIDER=stripe` ;
- `CORS_ALLOWED_ORIGINS` est vide, contient `*`, ou contient une origine de
  production (`sportlocker.fr`, `www.`, `app.`, `ops.`, `espace.`).

Ce que le mode change : pas de migrations au démarrage (`entrypoint.sh`), pas de
crons ni de broker MQTT, et seules `/health`, `/v1/kiosk` (parc fictif) et
`/v1/sim` sont montées. Toute autre route répond 404. Sur le service de
production, `SIM_FLEET` seul reste ignoré. Si `SIM_DEMO_SERVER=1` y est posé par
erreur, le garde-fou voit sa vraie base ou ses secrets et refuse de démarrer :
l'erreur se voit tout de suite, sans exposer de route factice.

Limite connue : le garde-fou lit l'environnement, il ne peut pas deviner que
`JWT_SESSION_SECRET` a été recopié de la production. Génère des secrets neufs.

## Ce que le simulateur ne fait pas

- Il ne parle pas à MQTT et ne touche pas le firmware : pour tester la chaîne
  QR → JWT → porte, voir `services/firmware/README.md` (`firmware-sim`).
- Rien n'est écrit en base : un redémarrage de l'API remet le parc à zéro.
- Il ne simule ni paiement, ni caution, ni compte, ni libre-service.
- Le parc n'est pas visible des routes `/v1/admin/*` : la carte du dashboard
  qui le consomme lit `GET /v1/sim/fleet` et `GET /v1/sim/stream`.
