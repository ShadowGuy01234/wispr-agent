# 06. Seeding & Indian Railways Data Guide

All seed data lives in `shared/railwayData.ts` and `shared/fareRules.ts` so both the zero-key Local Engine and the Groq Agent validate against the exact same truth source.

---

## 1. Seeded Stations & Hinglish/Bhojpuri Aliases

Each station carries a `cityGroup` so saying *"Lucknow se Mumbai"* matches all trains serving Lucknow (`LKO`, `LJN`, `ASH`, `GTNR`) and Mumbai (`LTT`, `CSMT`, `MMCT`) without forcing the user to memorize terminal codes.

| Code | Official Name | City Group | Spoken / Mispronounced Aliases |
| :--- | :--- | :--- | :--- |
| `GKP` | Gorakhpur Jn | `GORAKHPUR` | `gorakhpur`, `gorakhpur jn`, `gkp`, `gorakpur`, `gorakhpur junction`, `गोरखपुर` |
| `CNB` | Kanpur Central | `KANPUR` | `kanpur`, `kanpur central`, `cnb`, `kanpur jn`, `kaanpur`, `कानपुर` |
| `LKO` | Lucknow NR | `LUCKNOW` | `lucknow`, `lko`, `charbagh`, `lucknow charbagh`, `lakhnau`, `लखनऊ` |
| `LJN` | Lucknow Jn | `LUCKNOW` | `lucknow jn`, `ljn`, `lucknow junction` |
| `ASH` | Aishbagh | `LUCKNOW` | `aishbagh`, `ash`, `aishbagh lucknow` |
| `GTNR` | Gomti Nagar | `LUCKNOW` | `gomti nagar`, `gtnr`, `gomtinagar` |
| `NDLS` | New Delhi | `DELHI` | `new delhi`, `delhi`, `ndls`, `dilli`, `nayi dilli`, `नई दिल्ली`, `दिल्ली` |
| `ANVT` | Anand Vihar Terminal | `DELHI` | `anand vihar`, `anvt`, `anand vihar delhi`, `आनंद विहार` |
| `LTT` | Lokmanya Tilak Terminus | `MUMBAI` | `ltt`, `kurla`, `lokmanya tilak`, `mumbai`, `bombay`, `bambai`, `मुंबई` |
| `CSMT` | Chhatrapati Shivaji Maharaj Terminus | `MUMBAI` | `csmt`, `cst`, `mumbai cst`, `vt`, `mumbai csmt` |
| `MMCT` | Mumbai Central | `MUMBAI` | `mmct`, `mumbai central`, `bct` |
| `BSB` | Varanasi Jn | `VARANASI` | `varanasi`, `banaras`, `kashi`, `bsb`, `वाराणसी`, `बनारस` |
| `PRYJ` | Prayagraj Jn | `PRAYAGRAJ` | `prayagraj`, `allahabad`, `pryj`, `प्रयागराज` |

---

## 2. Seeded Multi-Stop Train Catalog (11 Major Trains)

Route matching checks whether the user's origin stop appears **before** the user's destination stop in the train's `stops[]` array (matching either exact station code or `cityGroup`).

| Train No | Train Name | Aliases | Ordered Stops (Dep / Arr) | Classes | Base 3A / SL Fare (Full Route) | Divyangjan Eligible |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `15004` | Chauri Chaura Express | `chauri chaura`, `chori chora`, `chauri`, `15004`, `चौरी चौरा` | `GKP` (23:15) -> `BSB` (04:20) -> `PRYJ` (07:45) -> `CNB` (11:30) | `1A`, `2A`, `3A`, `SL` | 3A: Rs. 880, SL: Rs. 330 | Yes (Primary Demo Train) |
| `12555` | Gorakhdham SF Express | `gorakhdham`, `gorakdham`, `12555`, `गोरखधाम` | `GKP` (16:20) -> `LKO` (21:20) -> `CNB` (23:15) -> `NDLS` (05:15) | `1A`, `2A`, `3A`, `SL` | 3A: Rs. 1080, SL: Rs. 410 | Yes |
| `15565` | Vaishali SF Express | `vaishali`, `baishali`, `vaisali`, `15565`, `वैशाली` | `GKP` (17:00) -> `LKO` (22:00) -> `CNB` (23:55) -> `NDLS` (06:45) | `1A`, `2A`, `3A`, `3E`, `SL` | 3A: Rs. 1080, 3E: Rs. 990, SL: Rs. 410 | Yes |
| `12557` | Sapt Kranti SF Express | `sapt kranti`, `saptkranti`, `sat kranti`, `12557` | `GKP` (18:40) -> `LKO` (23:35) -> `ANVT` (07:45) | `1A`, `2A`, `3A`, `3E`, `SL` | 3A: Rs. 1050, SL: Rs. 395 | Yes |
| `22537` | Kushinagar SF Express | `kushinagar`, `kusinagar`, `22537`, `कुशीनगर` | `GKP` (17:35) -> `ASH` (22:45) -> `CNB` (00:35) -> `LTT` (00:20+1) | `1A`, `2A`, `3A`, `SL` | 3A: Rs. 1690, SL: Rs. 640 | Yes |
| `12541` | GKP LTT SF Express | `ltt express`, `gorakhpur mumbai`, `12541` | `GKP` (21:50) -> `ASH` (03:00) -> `CNB` (04:50) -> `LTT` (04:00+1) | `1A`, `2A`, `3A`, `SL` | 3A: Rs. 1690, SL: Rs. 640 | Yes |
| `15031` | GKP Lucknow Intercity | `intercity`, `lucknow intercity`, `15031` | `GKP` (05:45) -> `LJN` (11:25) | `CC`, `2S`, `SL` | CC: Rs. 440, 2S: Rs. 125 | Yes |
| `22549` | Gorakhpur Vande Bharat | `vande bharat`, `bande bharat`, `22549`, `वंदे भारत` | `GKP` (06:05) -> `LKO` (10:20) -> `PRYJ` (13:35) | `CC`, `EC` | CC: Rs. 920, EC: Rs. 1760 | **No** (Triggers Guardrail) |
| `12533` | Pushpak SF Express | `pushpak`, `puspak`, `12533`, `पुष्पक` | `LJN` (21:25) -> `CNB` (23:05) -> `CSMT` (22:45+1) | `1A`, `2A`, `3A`, `3E`, `SL` | 3A: Rs. 1580, SL: Rs. 595 | Yes |
| `12419` | Gomti Express | `gomti`, `gomati`, `12419`, `गोमती` | `LKO` (05:45) -> `CNB` (07:15) -> `NDLS` (15:00) | `1A`, `2A`, `CC`, `2S` | CC: Rs. 660, 2S: Rs. 185 | Yes |
| `12952` | Mumbai Tejas Rajdhani | `rajdhani`, `mumbai rajdhani`, `tejas rajdhani`, `12952` | `NDLS` (16:55) -> `MMCT` (08:35+1) | `1A`, `2A`, `3A` | 3A: Rs. 2150, 2A: Rs. 2950 | Yes (Partial/Standard Demo) |

*Note on partial-corridor fares:* When a user books a shorter segment of a long train (e.g., `LKO -> CNB` or `CNB -> NDLS` on Gorakhdham Express), scale the base fare proportionally by segment stop fraction (minimum Rs. 120 for SL / Rs. 450 for 3A).

---

## 3. Authentic Indian Railways Divyangjan Fare & Berth Rules (`shared/fareRules.ts`)

### Concession Discount Formula
- **Eligible Classes (75% off Base Fare):** `SL`, `3E`, `3A`, `CC`, `2S`.
- **Eligible Classes (50% off Base Fare):** `2A`, `1A`.
- **Escort Benefit:** Same concession percentage applies to **1 accompanying escort** (e.g., Saksham).
- **Non-Discounted Charges (Charged in Full per Passenger):**
  - Reservation Charge: `SL`: Rs. 20, `3A`/`3E`/`CC`: Rs. 40, `2A`: Rs. 50, `1A`: Rs. 60, `2S`: Rs. 15.
  - Superfast Surcharge (trains starting with `12` or `22`): `SL`: Rs. 30, `3A`/`3E`/`2A`/`CC`: Rs. 45, `1A`: Rs. 75.
  - GST: `5%` on total fare for AC classes (`1A`, `2A`, `3A`, `3E`, `CC`, `EC`), `0%` for `SL`/`2S`.
- **Quota Fallback Rule:** If Divyangjan quota (`HP`) seats = `0` and user explicitly accepts General (`GN`) quota, `concessionActive` stays `true` so the 75% discount still applies on the mock ticket.

### Guardrail Rejections
- **Tatkal (`TQ`):** Divyangjan concession is **not permitted** on Tatkal tickets.
- **Vande Bharat (`22549`):** Divyangjan concession is **not permitted** on Vande Bharat trains.
- When either is requested with concession active, Saarthi explains the rule aloud and offers an eligible alternative.

### Realistic Divyangjan Berth Allocation
- Divyangjan (`HP`) quota earmarks **Lower** and **Middle** berths (4 berths in 3AC: 2 Lower, 2 Middle).
- Mock PNR Generator outputs:
  - Primary passenger: e.g., `B3 / 17 (Lower Berth)`
  - Companion (if added): e.g., `B3 / 18 (Middle Berth)`

---

## 4. Default On-Device Passenger Vault (`localStorage`)
Seeded on first load under key `saarthi_passenger_vault_v1`:

```json
{
  "passengerName": "Anurag",
  "age": 21,
  "gender": "M",
  "railwayDisabilityId": "05042024821",
  "companions": [
    {
      "name": "Saksham",
      "age": 21,
      "gender": "M",
      "idRefLabel": "Saved Companion ID [Redacted - On-Device Only]"
    }
  ]
}
```
- **Masking Helper:** `maskDisabilityId("05042024821")` returns `"XXXXXXX4821"` and spoken text `"aakhiri chaar ank chaar aath do ek"`.
- **Zero-PII Rule:** Never include real or synthetic Aadhaar numeric digits anywhere in seed data, UI text, or logs.
