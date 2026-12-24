interface RegionCoordinateOverride {
	longitude: number;
	latitude: number;
	sourceDistrict: string;
}

export const regionCoordinateOverrides = {
	"7101": { longitude: 121.5198839, latitude: 25.03240487, sourceDistrict: "臺北市中正區" },
	"7102": { longitude: 120.3209103, latitude: 22.62359448, sourceDistrict: "高雄市苓雅區" },
	"7103": { longitude: 120.1649949, latitude: 22.99008437, sourceDistrict: "臺南市安平區" },
	"7104": { longitude: 120.6270131, latitude: 24.18308895, sourceDistrict: "臺中市西屯區" },
	"7106": { longitude: 120.6787658, latitude: 23.92173537, sourceDistrict: "南投縣南投市" },
	"7107": { longitude: 121.7783549, latitude: 25.14365754, sourceDistrict: "基隆市中正區" },
	"7108": { longitude: 120.9491233, latitude: 24.82269542, sourceDistrict: "新竹市北區" },
	"7109": { longitude: 120.4706244, latitude: 23.48170334, sourceDistrict: "嘉義市東區" },
	"7111": { longitude: 121.4579675, latitude: 25.01186453, sourceDistrict: "新北市板橋區" },
	"7112": { longitude: 121.7569358, latitude: 24.75021184, sourceDistrict: "宜蘭縣宜蘭市" },
	"7113": { longitude: 120.9948704, latitude: 24.83816209, sourceDistrict: "新竹縣竹北市" },
	"7114": { longitude: 121.2996612, latitude: 25.00040024, sourceDistrict: "桃園市桃園區" },
	"7115": { longitude: 120.8112299, latitude: 24.56382141, sourceDistrict: "苗栗縣苗栗市" },
	"7117": { longitude: 120.5694208, latitude: 24.07532909, sourceDistrict: "彰化縣彰化市" },
	"7119": { longitude: 120.3440009, latitude: 23.4729191, sourceDistrict: "嘉義縣太保市" },
	"7121": { longitude: 120.5600044, latitude: 23.70651883, sourceDistrict: "雲林縣斗六市" },
	"7124": { longitude: 120.4799948, latitude: 22.6647375, sourceDistrict: "屏東縣屏東市" },
	"7125": { longitude: 121.1103647, latitude: 22.75165721, sourceDistrict: "臺東縣臺東市" },
	"7126": { longitude: 121.6071463, latitude: 23.99700271, sourceDistrict: "花蓮縣花蓮市" },
	"7127": { longitude: 119.59234, latitude: 23.55534, sourceDistrict: "澎湖縣馬公市" },
} as const satisfies Readonly<Record<string, RegionCoordinateOverride>>;
