# LG B8 Home

[العربية](README.ar.md) · [Downloads](https://github.com/abdulaziz-1-1/LG-B8/releases/tag/b8-interfaces-2026-12)

Two home-screen projects for LG OLED B8 TVs running webOS 4.x.

| Interface | Version | Features |
| --- | --- | --- |
| [Madar · مدار](interfaces/madar/) | 0.5.1 | Family, cinema and game modes with separate favourites |
| [Riwaq · رواق](interfaces/riwaq/) | 2.0.1 | Arabic home screen, system panel and local media |

The target model is LG OLED65B8PVA. Other models and firmware versions are unverified.

## Build

Install the official [webOS TV CLI](https://webostv.developer.lge.com/develop/tools/cli-installation), then run:

```sh
ares-package interfaces/madar/app
ares-package interfaces/riwaq/app
```

Use a development device you can restore. Check [the interface notes](interfaces/README.md) before using Riwaq media sharing. Public preview packages require a hardware check before they can be called stable.

## License and notices

The original project code is provided for review. No additional reuse license has been granted. The bundled webOS library retains its Apache 2.0 license. See [THIRD-PARTY.md](THIRD-PARTY.md).

LG and webOS are trademarks of their respective owners.