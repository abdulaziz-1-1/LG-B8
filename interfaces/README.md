# LG B8 interfaces

| Interface | Version | webOS package ID |
| --- | --- | --- |
| [Madar](madar/) | 0.5.1 | `local.madar.b8` |
| [Riwaq](riwaq/) | 2.0.1 | `local.riwaq.b8` |

Each interface includes editable files under `source/` and a complete webOS app directory under `app/`. Use the official webOS CLI to package an app directory, for example `ares-package madar/app` from this directory. The archived build scripts retain their original local dependency layout.

Riwaq's optional six-digit media-sharing feature uses a sample host (`192.0.2.1`). Configure your own server in the media source and rebuild if you use that feature. The preassembled app uses the same sample host. The TV and its current installation were not changed during this import.
