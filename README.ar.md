<p align="center"><img src="interfaces/madar/app/largeIcon.png" width="90" alt="شعار مدار"></p>

# واجهات LG B8

واجهتان لتلفزيون LG OLED B8 بنظام webOS 4.x. اختَر الواجهة اللي تناسب استخدامك، وكل واحدة لها حزمة تثبيت مستقلة.

[English](README.md) · [التنزيل](https://github.com/abdulaziz-1-1/LG-B8/releases/tag/b8-interfaces-2026-12) · [ملاحظات الواجهات](interfaces/README.md)

| الواجهة | الإصدار | المزايا |
| --- | --- | --- |
| [مدار](interfaces/madar/) | 0.5.1 | أوضاع للعائلة والسينما والألعاب، مع مفضلة لكل وضع |
| [رواق](interfaces/riwaq/) | 2.0.1 | واجهة عربية، لوحة للنظام، وتشغيل وسائط محلية |

## التثبيت والتوافق

الطراز المستهدف هو **OLED65B8PVA**. الحزم متاحة كتجربة عامة، وتوافق الأجهزة الأخرى غير مؤكد. حمّل ملف IPK من صفحة الإصدارات وثبّته بأداة التثبيت التي تستخدمها على جهازك. إذا كنت تستخدم مشاركة الوسائط في رواق، راجع طريقة ضبط عنوان الخادم في [ملاحظات الواجهة](interfaces/README.md).

## البناء من المصدر

بعد تثبيت [أداة webOS TV CLI](https://webostv.developer.lge.com/develop/tools/cli-installation)، شغّل الأمر المناسب من جذر المستودع:

```sh
ares-package interfaces/madar/app
ares-package interfaces/riwaq/app
```

## الحقوق

نُشر الكود الأصلي للاطلاع. تراخيص مكتبات webOS المرفقة محفوظة لأصحابها. راجع [إشعارات الطرف الثالث](THIRD-PARTY.md).