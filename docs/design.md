# adguard-compact-card – Design v1

Stand: 2026-12-18 (v0.4.2) · Repo: `PetziAt/adguard-compact-card` · Lizenz: MIT

> Ursprüngliches Design-Dokument. Der aktuelle Funktionsumfang und alle Optionen stehen im [README](../README.md), die Planung in der [ROADMAP](../ROADMAP.md).

## Ziel

Kompakte Lovelace-Card für die **AdGuard-Home-Core-Integration**: höchstens 1/4 der Höhe der `adguard-card`, alle Funktionen der `adguard-card` außer dem Footer, dazu 24h-Sparklines und eine Zustandsanalyse im Stil der `ha-server-health-card`. Kein card-mod/UIX nötig, keine Abhängigkeiten.

## Nicht-Ziele (v1)

- Keine zusätzlichen Daten jenseits der Core-Integration (z. B. `/control/stats`-Stundenarrays). Erweiterung nur über eine Custom-Integration, die `adguard` überschreibt → bewusst außerhalb des Scopes.
- Kein Pi-hole-Support, kein Multi-Server-Tabbing (→ Roadmap).
- Keine Graphen > 24h.

## Basis & Quellen

| Quelle                                                         | Was übernommen wird                                                                                                                                                                |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `homeassistant-extras/adguard-card` (MIT, TS/Lit, Tests, i18n) | **Codebasis**: Build, Test-Setup, Entity-Discovery über `device_id`, Actions, Übersetzungs-Infrastruktur. Als neues Repo klonen (kein GitHub-Fork), Attribution in LICENSE/README. |
| `KroFR/ha-server-health-card` (MIT)                            | **UX-Ideen**: Health-Leiste (Healthy/Warning/Critical) mit Issue-Liste, einklappbare Sections, Schwellwert-Färbung. Kein Code.                                                     |
| `Marlboro62/serveur-ha-card` → `serveur-ha-dns-card` (MIT)     | **UX-Ideen**: Ring für Blockquote, Bestätigung beim Abschalten von „Schutz“ (zweiter Klick innerhalb 5 s). Kein Code (Single-File-Monolith, nur FR).                               |

## Datenquellen

Alle Entitäten über `device_id` → Entity-Registry; Rollenzuordnung über `translation_key` (sprachunabhängig, deutsche Entity-IDs egal). Keys gegen die aktuelle Core-Integration verifizieren.

| Rolle                                                                                 | Domain | Verwendung                         |
| ------------------------------------------------------------------------------------- | ------ | ---------------------------------- |
| DNS-Abfragen                                                                          | sensor | Kachel (Zahl, Graph optional)      |
| Blockierte Abfragen                                                                   | sensor | Kachel (Zahl, Graph optional)      |
| Anteil blockiert %                                                                    | sensor | Kachel + Sparkline                 |
| Ø Verarbeitungszeit ms                                                                | sensor | Kachel + Sparkline, Schwellwerte   |
| Safe Browsing / Jugendschutz / Safe Search Zähler                                     | sensor | Details                            |
| Anzahl Regeln                                                                         | sensor | Details                            |
| Schutz, Filterung, Abfrageprotokoll, Safe Browsing, Jugendschutz, Sichere Suche, DHCP | switch | Schalter-Chips                     |
| AdGuard Home Update                                                                   | update | Version + Update-Hinweis im Header |

**Hinweis Zähler:** DNS-Abfragen/Blockiert sind Summen über das AdGuard-Statistikfenster (bei Petzi: 7 d, rollend). Eine Rate ist daraus nicht ableitbar (Delta = neu − aus dem Fenster gefallen). Darum Graph für diese beiden standardmäßig aus.

## Layout

```
┌──────────────────────────────────────────────┐
│ 🛡 AdGuard            v0.107.71  ⬆ 0.107.72  │  Header: Titel, Version, Update-Hinweis
│ ● Gesund  ▸                                  │  Health-Leiste, tippbar → Issue-Liste
├──────────┬──────────┬──────────┬─────────────┤
│ Abfragen │ Blockiert│ 26,1 %   │ 9,6 ms      │  4 Kacheln, je eine Zeile Höhe
│ 249.949  │ 65.238   │ ▃▃▄▃▅    │ ▅▂▃▂▂       │  Sparkline 24h (wo aktiv)
├──────────┴──────────┴──────────┴─────────────┤
│ ▾ Schutz   [Schutz ●] [Filterung ●] [Log ●]  │  Schalter als Tile-Chips
│ ▸ Details                                    │  Safe Browsing 0 · Jugendschutz 0 · Regeln 729k
└──────────────────────────────────────────────┘
```

- Kacheln: 4 Spalten ≥ 400 px Kartenbreite, sonst 2×2.
- Kein Footer. Version + Update-Hinweis im Header (Update-Hinweis = Badge, tippbar → more-info `update.*`).
- Sections-View-tauglich: `getGridOptions()` liefert sinnvolle Default-Zeilen/Spalten.
- Farben nur über HA-Theme-Variablen (`--success-color`, `--warning-color`, `--error-color`, `--state-*`).

## Zustandsanalyse (Health)

Zustand = höchster Schweregrad aller Checks. Tippen auf die Leiste listet die Issues.

| Check                                | Default                   | Schwere                         |
| ------------------------------------ | ------------------------- | ------------------------------- |
| Integration/Entitäten `unavailable`  | an                        | critical                        |
| Schalter in `expected_on` ist `off`  | `[protection, filtering]` | Schutz: critical, sonst warning |
| Ø Verarbeitungszeit über Schwellwert | warn 50 ms / crit 200 ms  | warning / critical              |
| Blockquote außerhalb Bereich         | aus                       | warning                         |
| Update verfügbar                     | an                        | info (nur Badge, kein Warning)  |

## Sparklines

- Nur 24h, fest.
- **Ein** WS-Call pro Refresh: `recorder/statistics_during_period`, alle `statistic_ids` gebündelt, `period: "5minute"`, `types: ["mean"]` → max. 288 Punkte pro Sensor.
- Refresh an der 5-Minuten-Grenze (+30 s Versatz, damit der Recorder-Lauf durch ist). Pausiert, wenn Card/Tab nicht sichtbar (`IntersectionObserver` + `visibilitychange`).
- Rendering: SVG-Polyline mit Fläche, ohne Chart-Library. Aktueller Wert kommt aus dem State, nicht aus der Statistik.
- Voraussetzung: `state_class: measurement` (bei der Core-Integration gegeben). Kurzzeitstatistik-Retention = `purge_keep_days` des Recorders (Default 10 d) → für 24h unkritisch.

## Schalter

- Darstellung als Tile-Chips (Icon + Name, Farbe nach State); Tap = toggle.
- `switches: active | all | [liste]` – `active` zeigt nur aktuell eingeschaltete **plus** alle aus `expected_on` (damit ein abgefallener Pflicht-Schalter sichtbar bleibt).
- Abschalten von **Schutz** erfordert einen Bestätigungs-Tap innerhalb 5 s.

## Config-Schema (v1, umgesetzt)

```yaml
type: custom:adguard-compact-card
device_id: ce76bd55d8e9587c90f289b0b3a7dddd # Pflicht (Liste möglich, Stats/Health vom ersten)
title: AdGuard # optional
icon: mdi:shield-check # optional
stats: # Reihenfolge = Anzeige, Default alle vier
  - dns_queries
  - dns_queries_blocked
  - dns_queries_blocked_ratio
  - average_processing_speed
sparklines: # Default: ratio + speed
  - dns_queries_blocked_ratio
  - average_processing_speed
tile_style: colored # colored | plain
tile_colors: { dns_queries: blue } # HA-Farbname oder CSS-Farbe
pause_durations: [5, 15] # Minuten, [] = aus; adguard.pause_protection
switches: active # active | all | list
switch_list: [protection, filtering] # nur bei switches: list
expected_on: [protection, filtering] # Default
thresholds:
  latency_warning: 50 # Default
  latency_critical: 200 # Default
  ratio_min: 10 # optional
  ratio_max: 60 # optional
exclude_sections: [] # header | health | statistics | switches | details
collapsed_sections: [details] # Default; statistics | switches | details
exclude_entities: []
entity_order: []
stat_actions: # Default: tap → more-info
  tap_action: { action: more-info }
```

Schalter: Tap = toggle (Schutz aus: zweiter Tap innerhalb 5 s), Hold/Double-Tap = more-info.

Visueller Editor deckt alle Optionen ab (`entity_order` nur YAML).

## i18n

v1: `en`, `de`. Danach `es`, `he` (RTL von Anfang an über logische CSS-Properties: `margin-inline-*`, `padding-inline-*`, `text-align: start`).

## Qualität

- Tests aus der Basis übernehmen/umbauen: Discovery, Health-Checks, Schalter-Filter, Statistik-Request (gemockt).
- HACS-Validation + Release-Workflow.
- README mit Screenshots hell/dunkel, Migrationsabschnitt von `adguard-card`.

## Roadmap (nach v1)

1. `es`, `he` inkl. RTL-Test.
2. ~~Mehrere AdGuard-Instanzen (`device_id` als Liste → Tabs).~~ umgesetzt in 0.4.0
3. Optional Pi-hole (eigene Rollen-Map).

## Offen

- `translation_key`s der Core-Integration (inkl. DHCP-Switch) am Registry verifizieren.
- Default-Schwellwerte für Latenz mit realen Werten (Unbound-Upstream) gegenprüfen.
