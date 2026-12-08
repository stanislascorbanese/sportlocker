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
routes du parcours vacancier restent celles qui parlent à la base.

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

## Ce que le simulateur ne fait pas

- Il ne parle pas à MQTT et ne touche pas le firmware : pour tester la chaîne
  QR → JWT → porte, voir `services/firmware/README.md` (`firmware-sim`).
- Rien n'est écrit en base : un redémarrage de l'API remet le parc à zéro.
- Il ne simule ni paiement, ni caution, ni compte, ni libre-service.
- Le parc n'est pas visible des routes `/v1/admin/*` : la carte du dashboard
  qui le consomme lit `GET /v1/sim/fleet` et `GET /v1/sim/stream`.
