# Contributing

Thanks for your interest in **AdGuard Compact Card**!

## Report a bug or suggest a feature

Use the [issue templates](https://github.com/PetziAt/adguard-compact-card/issues/new/choose). For bugs, the card's YAML, the card version (browser console: `adguard-compact-card - x.y.z`), the Home Assistant version and a screenshot help most.

## Translations

See [`TRANSLATIONS.md`](TRANSLATIONS.md) – corrections work without Git via the translation issue form.

## Code

Requirements: Node.js 24, Yarn 1.

```sh
git clone https://github.com/PetziAt/adguard-compact-card
cd adguard-compact-card
yarn install
yarn watch      # rebuild dist/adguard-compact-card.js on change
yarn pass       # format, typecheck, lint, test – run before every PR
```

Architecture and conventions: [`CLAUDE.md`](CLAUDE.md) and [`docs/design.md`](docs/design.md). Planned work: [`ROADMAP.md`](ROADMAP.md).

Pull requests:

- One topic per PR, tests for new behavior
- Keep `en.json` and `de.json` in sync (the test suite enforces identical keys)
- Colors only via Home Assistant theme variables, logical CSS properties (RTL-ready)

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
