import aiDeLaoGongUrl from "../assets/generated/ringtones/aiDeLaoGong.mp3?url";
import banjoUrl from "../assets/generated/ringtones/Banjo.mp3?url";
import beiJinJiDeYouXiUrl from "../assets/generated/ringtones/beiJinJiDeYouXi.mp3?url";
import cartoonishUrl from "../assets/generated/ringtones/cartoonish.mp3?url";
import classicRingUrl from "../assets/generated/ringtones/classicRing.mp3?url";
import diPingXianUrl from "../assets/generated/ringtones/diPingXian.mp3?url";
import djembeUrl from "../assets/generated/ringtones/Djembe.mp3?url";
import electronicUrl from "../assets/generated/ringtones/electronic.mp3?url";
import electronic2Url from "../assets/generated/ringtones/electronic2.mp3?url";
import jumpNotesUrl from "../assets/generated/ringtones/JumpNotes.mp3?url";
import kaNongUrl from "../assets/generated/ringtones/kaNong.mp3?url";
import kyotoUrl from "../assets/generated/ringtones/kyoto.mp3?url";
import meiXinMeiFeiUrl from "../assets/generated/ringtones/meiXinMeiFei.mp3?url";
import miDianUrl from "../assets/generated/ringtones/miDian.mp3?url";
import shuiCheUrl from "../assets/generated/ringtones/shuiChe.mp3?url";
import theSunAlsoRisesUrl from "../assets/generated/ringtones/theSunAlsoRises.mp3?url";
import type { Ringtone } from "./types.ts";

/**
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/media/audio/ringtones/ — 原文件与内嵌 TITLE 标签
 * 播放地址使用 scripts/transcode.ts 从原始 Ogg 生成的 MP3。
 */
export const ringtones: readonly Ringtone[] = [
	{ id: "ringtones/Banjo", name: "Banjo", url: banjoUrl },
	{ id: "ringtones/Djembe", name: "Djembe", url: djembeUrl },
	{ id: "ringtones/JumpNotes", name: "Jump Notes", url: jumpNotesUrl },
	{ id: "ringtones/aiDeLaoGong", name: "爱的劳工", url: aiDeLaoGongUrl },
	{ id: "ringtones/beiJinJiDeYouXi", name: "被禁忌的游戏", url: beiJinJiDeYouXiUrl },
	{ id: "ringtones/cartoonish", name: "卡通铃声", url: cartoonishUrl },
	{ id: "ringtones/classicRing", name: "经典电话铃声", url: classicRingUrl },
	{ id: "ringtones/diPingXian", name: "地平线", url: diPingXianUrl },
	{ id: "ringtones/electronic", name: "电子铃声", url: electronicUrl },
	{ id: "ringtones/electronic2", name: "电子铃声 II", url: electronic2Url },
	{ id: "ringtones/kaNong", name: "卡农", url: kaNongUrl },
	{ id: "ringtones/kyoto", name: "京都", url: kyotoUrl },
	{ id: "ringtones/meiXinMeiFei", name: "没心没肺", url: meiXinMeiFeiUrl },
	{ id: "ringtones/miDian", name: "米店", url: miDianUrl },
	{ id: "ringtones/shuiChe", name: "水车", url: shuiCheUrl },
	{ id: "ringtones/theSunAlsoRises", name: "太阳照常升起", url: theSunAlsoRisesUrl },
];

/** @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/build.prop — ro.config.ringtone=miDian.ogg */
export const defaultRingtoneId = "ringtones/miDian";
