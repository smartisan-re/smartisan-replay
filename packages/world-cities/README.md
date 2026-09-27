# @sos/world-cities

国外主要城市数据。

- 参考[《公开地图内容表示规范》第十四条](https://ghzyj.gz.gov.cn/zwgk/newzcfg/xlcj/content/mpost_9456790.html)的括注名称约定。今后新增该条涉及的其他地点时，同样核对并保留对应括注；不因规范列出了地名就扩大城市名单。

## 来源与许可

坐标、源名称、国家代码及 IANA 时区来自 [GeoNames](https://www.geonames.org/) 的 [cities15000.zip](https://download.geonames.org/export/dump/cities15000.zip)，许可为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。本项目进行了固定名单筛选，并整理了中文名称。发布使用本数据的软件时应保留 GeoNames 来源及许可说明。

源文件下载日期：2026-09-27；SHA-256：`ee0bbb84af646f5f4bd792fc402b4df9b371048cfe3fe45c4ef69c4e219ceb62`。下载日期不等于每条记录的调查日期。

## 更新

`src/cities.ts` 即受维护的数据快照。每条记录以 GeoNames ID 标识；更新时只对照这些 ID 核对变更，不自动引入更多城市。新增城市时核对名称、国家、坐标和时区后显式添加。支持范围不是世界城市或所有首都的完整列表。
