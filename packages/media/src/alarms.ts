import aiDeLaoGongUrl from "../assets/generated/alarms/aiDeLaoGong.mp3?url";
import banjoUrl from "../assets/generated/alarms/Banjo.mp3?url";
import beiJinJiDeYouXiUrl from "../assets/generated/alarms/beiJinJiDeYouXi.mp3?url";
import boLiPingUrl from "../assets/generated/alarms/boLiPing.mp3?url";
import diPingXianUrl from "../assets/generated/alarms/diPingXian.mp3?url";
import djembeUrl from "../assets/generated/alarms/Djembe.mp3?url";
import jiXieNaoZhongUrl from "../assets/generated/alarms/jiXieNaoZhong.mp3?url";
import jumpNotesUrl from "../assets/generated/alarms/JumpNotes.mp3?url";
import kaNongUrl from "../assets/generated/alarms/kaNong.mp3?url";
import meiXinMeiFeiUrl from "../assets/generated/alarms/meiXinMeiFei.mp3?url";
import miDianUrl from "../assets/generated/alarms/miDian.mp3?url";
import shuiCheUrl from "../assets/generated/alarms/shuiChe.mp3?url";
import theSunAlsoRisesUrl from "../assets/generated/alarms/theSunAlsoRises.mp3?url";
import type { Ringtone } from "./types.ts";

/**
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/media/audio/alarms/ — 原文件与内嵌 TITLE 标签
 * 播放地址使用 scripts/transcode.ts 从原始 Ogg 生成的 MP3。
 */
export const alarms: readonly Ringtone[] = [
	{ id: "alarms/Banjo", name: "Banjo", url: banjoUrl },
	{ id: "alarms/Djembe", name: "Djembe", url: djembeUrl },
	{ id: "alarms/JumpNotes", name: "Jump Notes", url: jumpNotesUrl },
	{ id: "alarms/aiDeLaoGong", name: "爱的劳工", url: aiDeLaoGongUrl },
	{ id: "alarms/beiJinJiDeYouXi", name: "被禁忌的游戏", url: beiJinJiDeYouXiUrl },
	{ id: "alarms/boLiPing", name: "玻璃瓶", url: boLiPingUrl },
	{ id: "alarms/diPingXian", name: "地平线", url: diPingXianUrl },
	{ id: "alarms/jiXieNaoZhong", name: "机械闹钟", url: jiXieNaoZhongUrl },
	{ id: "alarms/kaNong", name: "卡农", url: kaNongUrl },
	{ id: "alarms/meiXinMeiFei", name: "没心没肺", url: meiXinMeiFeiUrl },
	{ id: "alarms/miDian", name: "米店", url: miDianUrl },
	{ id: "alarms/shuiChe", name: "水车", url: shuiCheUrl },
	{ id: "alarms/theSunAlsoRises", name: "太阳照常升起", url: theSunAlsoRisesUrl },
];

/** @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/build.prop — ro.config.alarm_alert=jiXieNaoZhong.ogg */
export const defaultAlarmId = "alarms/jiXieNaoZhong";
