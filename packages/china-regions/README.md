# @sos/china-regions

中国行政区划和补充地点数据。

行政区划由 `upstream` 中的 `ok_data_level3.csv` 与发行附件 `ok_geo.csv` 生成。只保留中国行政区划，排除上游的“国外”占位分支；同时只保留中心坐标，并将上游的 GCJ-02 坐标转换为 WGS84。

- 马祖列岛（别名：马祖、南竿、南竿乡），福建省福州市连江县，采用南竿乡中心点。
- https://data.gov.tw/dataset/25489。原始数据提供乡、镇、市、区中心点，因此县市采用其行政中心所在地的中心点。具体对应关系保存在 `scripts/region-coordinate-overrides.ts` 的 `sourceDistrict` 字段中。
- 生成时将六枝特区（`520203`）的上游简称“六枝特”修正为“六枝特区”，拼音同步为 `liu zhi te qu`。

## 更新生成数据

取得与 subtree 版本相同的 `ok_geo.csv` 后运行：

```sh
pnpm --filter @sos/china-regions generate -- --geo /path/to/ok_geo.csv
```
